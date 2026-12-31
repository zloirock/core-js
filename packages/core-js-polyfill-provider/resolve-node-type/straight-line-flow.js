// Straight-line predecessor-assignment finder. given a binding + usage position, returns
// the last assignment, numeric update or `var` redeclaration whose execution
// is GUARANTEED to precede the usage in the same var-scope (possibly nested through plain
// blocks / synchronous IIFEs). consumers use the captured value to type-narrow `let`
// mutated in a deterministic prefix.
//
// O(V) cache build per binding (sorted by completion position), O(log V) per query.
import { ASSIGN_LEFT_TYPES, MAX_DEPTH, nodeRangeContains } from './base.js';
import { nodeAlwaysHardExits, subtreeLeavesThroughExit } from './exit-analysis.js';
import {
  bindingLoopAnchor,
  isForXStatement,
  usageCrossesLoopBackEdgeReassign,
  isDeferredContextStep,
  peelTransparentExpr,
  peelTransparentExprAncestorPath,
  peelTransparentWrapperPath,
  readRunsDeferredWithin,
  readStepIsDeferred,
  runsAtImmediateInvocation,
  isAlwaysEvaluatedSlot,
  anyWriteOutrunsUse,
  writeIsInOppositeBranch,
  writeNeverRuns,
  writeRunsPastRanked,
  declaratorInitRunsWithin,
  sortedPrefixLength,
  varScopeBlockOfBinding,
} from '../helpers/ast-patterns.js';

// statement wrappers `reachesStraightLine` treats as forward-transparent.
// LabeledStatement included - targeted break / continue caught by sibling scan;
// an export runs the declaration it wraps in place
const STRAIGHT_LINE_PASSTHROUGH_STMT_TYPES = new Set([
  'BlockStatement',
  'Program',
  'StaticBlock',
  'LabeledStatement',
  'ExportNamedDeclaration',
]);

// per-BODY position + first-exit index, built once per statement list: the per-query scan
// this replaces re-ran `indexOf` plus a linear exit sweep over the same list for every query -
// O(statements) each, quadratic across a large flat scope. same per-node staleness contract
const bodyFlowIndexCache = new WeakMap();
function bodyFlowIndex(body) {
  let index = bodyFlowIndexCache.get(body);
  if (index) return index;
  const positions = new Map();
  let firstExit = Infinity;
  for (let i = 0; i < body.length; i++) {
    positions.set(body[i], i);
    if (firstExit === Infinity && subtreeLeavesThroughExit(body[i])) firstExit = i;
  }
  index = { positions, firstExit };
  bodyFlowIndexCache.set(body, index);
  return index;
}

// no preceding sibling at any statement-list level exits before reaching `endNode`.
// catches `if (c) return; x = 1` shapes that an ancestor-only check would miss
export function precedingSiblingsExitFree(startStmt, endNode, ignoreExit = null) {
  for (let cur = startStmt; cur && cur.node !== endNode; cur = cur.parentPath) {
    const parentNode = cur.parentPath?.node;
    if (!parentNode || !Array.isArray(parentNode.body)) continue;
    const { positions, firstExit } = bodyFlowIndex(parentNode.body);
    const idx = positions.get(cur.node) ?? -1;
    if (firstExit < idx) {
      if (!ignoreExit) return false;
      for (let i = firstExit; i < idx; i++) {
        const statement = parentNode.body[i];
        if (subtreeLeavesThroughExit(statement) && !ignoreExit(statement, cur.parentPath)) return false;
      }
    }
  }
  return true;
}

// the statements a straight-line write stands in: an assignment in an expression statement or, through
// a declarator's initializer, in a declaration; a `var` re-declaration in its own declaration
const ASSIGNMENT_WRITE_HOSTS = new Set(['ExpressionStatement', 'VariableDeclaration']);
const DECLARATOR_WRITE_HOSTS = new Set(['VariableDeclaration']);

function writeHostTypes(ap) {
  return ap.node.type === 'VariableDeclarator' ? DECLARATOR_WRITE_HOSTS : ASSIGNMENT_WRITE_HOSTS;
}

// A numeric update writes its operand. Only assignments and declarators have a source RHS.
export function assignLeft(n) {
  if (n.type === 'UpdateExpression') return peelTransparentExpr(n.argument);
  return n.type === 'VariableDeclarator' ? n.id : n.left;
}
export function assignRightKey(n) {
  return n.type === 'VariableDeclarator' ? 'init' : 'right';
}
// Both spellings read the binding before the update writes it, including `++(x)`.
export function bindingReadStart(path) {
  const parent = peelTransparentExprAncestorPath(path).parentPath?.node;
  return (parent?.type === 'UpdateExpression' ? parent : path.node).start;
}
// scope-anchor AST node: babel exposes `.block`, estree-toolkit `.path.node`
export function scopeNode(s) {
  return s.block ?? s.path?.node;
}

// `usageCrossesLoopBackEdgeReassign` adapted to a binding: derives its reassignment nodes from
// `constantViolations` and its loop anchor. shared by the value-flow finders to bail a source-position
// narrow that a loop-carried reassignment makes stale from iteration 2
export function bindingCrossesLoopBackEdge(usagePath, binding) {
  return usageCrossesLoopBackEdgeReassign(usagePath, binding.constantViolations.map(v => v.node), bindingLoopAnchor(binding));
}

// nearest ancestor (inclusive) of one of `hostTypes`; shared by inner/outer checks. a DETACHED node
// (`.node` null - a stale constantViolation path into an in-place-rewritten subtree) ends the
// climb with no match, so the caller conservatively degrades instead of dereferencing null
function findEnclosingStatement(path, hostTypes) {
  let p = path;
  while (p && p.node && !hostTypes.has(p.node.type)) p = p.parentPath;
  return p?.node ? p : null;
}

// every wrapping statement from fromPath up to endNode is in the passthrough set -
// rejects if / switch / loop / try / etc. endNode is the binding's var-scope body (outer)
// or an IIFE function body (inner during lift). a detached ancestor (stale path) rejects -
// the straight-line reach cannot be proven through a dead chain.
// ONE conditional shape stays straight-line: climbing out of an if-BRANCH whose OTHER
// branch unconditionally HARD-exits (return / throw). statements after such an if run
// only via the fall-through branch, so its trailing assignment dominates every later
// position (`if (typeof x === "string") { x = 5; } else throw 0; x.at(0)` - the use
// always sees 5). climbs from the test slot or from the EXITING branch stay conditional;
// `else if` chains compose - each level requires its own sibling branch to hard-exit.
// a branch the build always takes (`armAlwaysTaken(ifPath, branchPath)`) passes the same way.
// `fromPath` is the child the climb leaves first: an unbraced branch is the statement itself
function reachesStraightLine(fromPath, endNode, armAlwaysTaken) {
  for (let prev = fromPath, p = fromPath.parentPath; p; prev = p, p = p.parentPath) {
    if (p.node === endNode) return true;
    if (!p.node) return false;
    if (STRAIGHT_LINE_PASSTHROUGH_STMT_TYPES.has(p.node.type)) continue;
    if (p.node.type === 'IfStatement' && prev
      && (prev.node === p.node.consequent || prev.node === p.node.alternate)) {
      const other = prev.node === p.node.consequent ? p.node.alternate : p.node.consequent;
      if ((other && nodeAlwaysHardExits(other)) || armAlwaysTaken(p, prev)) continue;
    }
    return false;
  }
  return false;
}

// the position from which an admitted assignment DOMINATES. normally its own end - but one the climb
// let out of an if-BRANCH through the hard-exit shortcut above dominates only past the whole `if`:
// inside it the sibling branch runs INSTEAD, so a use there never sees the assignment even though it
// is positioned after it. deliberately coarse - a use in the WRITING branch does see the assignment
// and is refused here all the same, which costs only precision: refusing hands that read to the
// other lanes rather than committing this one to a value the sibling branch may have skipped
function dominanceStart(startPath, endNode, fallback) {
  let from = fallback;
  // the caller has just proven this chain reaches `endNode`, so the climb breaks before the root;
  // the guard is what keeps it correct for a start path that has not been through that check
  for (let prev = null, p = startPath; p?.node; prev = p, p = p.parentPath) {
    if (p.node === endNode) break;
    if (p.node.type === 'IfStatement' && prev
      && (prev.node === p.node.consequent || prev.node === p.node.alternate)) from = p.node.end;
  }
  return from;
}

// the finder above, bound to the type layer's node classification and the build's decisions (`decidedLiveNode`,
// `getDecisionAdapter`): a write in an arm the build never takes precedes nothing
export function createStraightLineFlow({ t, babelNodeType, decidedLiveNode = () => null, getDecisionAdapter = () => null }) {
  // is `branchPath` the arm of the selection `hostPath` - an `if`, a ternary, an `&&` / `||` / `??` -
  // this build always takes (`decidedLiveNode`)
  function armAlwaysTaken(hostPath, branchPath) {
    return decidedLiveNode(hostPath.node, hostPath) === branchPath.node;
  }

  // walk a constant violation up to the assignment, update or declarator that writes it.
  // babel: violation IS the AE / VD. estree-toolkit: violation is LHS Identifier,
  // walk up through Property / ObjectPattern - depth scales with destructure nesting
  function violationToAssignment(v) {
    // a canonically-recovered extra carries no parent chain - it can never serve as a narrow
    // SOURCE (only as dirt); the positional gap-scan still sees it through `.node`
    if (v.canonicalRecovered) return null;
    for (let p = v, i = 0; p && i < MAX_DEPTH; p = p.parentPath, i++) {
      const type = babelNodeType(p.node);
      if (type === 'AssignmentExpression' || type === 'UpdateExpression' || type === 'VariableDeclarator') {
        // After a split the binding still points to the live declarator of a moved initializer.
        const decl = peelTransparentExprAncestorPath(p).parentPath;
        const live = decl?.node?.type === 'VariableDeclarator' && !decl.parentPath?.node && decl.node.id.type === 'Identifier'
          && peelTransparentExpr(decl.node.init) === p.node ? decl.scope?.getBinding(decl.node.id.name)?.path : null;
        return live && live.node === decl.node && live.parentPath?.node ? peelTransparentWrapperPath(live.get('init')) : p;
      }
      // A loop head writes on each iteration. An enclosing declarator can own the
      // closure that runs the loop, but it never supplies the value of the head.
      if (isForXStatement(p.node) || type === 'ExpressionStatement' || type === 'BlockStatement' || type === 'Program') return null;
    }
    return null;
  }

  // the immediately invoked function wrapping `path` within `targetScope` whose body RUNS at the
  // invocation -> { call, fnBody }, through the canonical recogniser: a `new` on a non-constructible
  // callee, an async or a generator body never runs at the call, so its writes reach no post-call
  // position. body peeled through ParenthesizedExpression / TS wrappers so the identity check
  // `effectiveAp.node === fnBody` works under oxc which keeps `() => (expr)` parens
  function findEnclosingIIFE(path, targetScope) {
    for (let cur = path; cur; cur = cur.parentPath) {
      if (cur.scope === targetScope) return null;
      if (!t.isFunction(cur.node)) continue;
      const call = runsAtImmediateInvocation(cur);
      return call ? { call, fnBody: peelTransparentExpr(cur.node.body) } : null;
    }
    return null;
  }

  // Plain blocks share the enclosing var-scope, so a hoisted var write there counts.
  // Compare AST owners along the path: scope object identity is not portable across
  // both dialects and a missed match would keep lifting immediate invocations.
  // A function or static block starts a new var-scope. An instance initializer
  // runs at construction, even when it shares the binding's enclosing function.
  function isInBindingVarScope(path, bindingScope) {
    const targetNode = scopeNode(bindingScope);
    for (let p = path, child; p?.node; child = p, p = p.parentPath) {
      if (p.node === targetNode) return true;
      if (p === path) continue;
      // a static block is its own var-scope, but the two dialects disagree on which node
      // OWNS a `let` declared inside one: babel names the block, estree-toolkit the class.
      // treat the block as reached-target when the class it belongs to IS the target, so the
      // same source classifies identically either way
      if (t.isStaticBlock?.(p.node)) return p.parentPath?.parentPath?.node === targetNode;
      if (t.isFunction(p.node) || isDeferredContextStep(p.node, child)) return false;
    }
    return false;
  }

  // every step from `path` up to `stmt` (exclusive) enters an always-evaluated slot, or a selection's
  // arm this build always takes, as `reachesStraightLine` reads an `if`. catches
  // `false && (x = 'hi')`, `cond ? (x = 'hi') : 0`, `flag ||= (x = 'hi', flag)`, `const [a = (x = 'hi')] = o`
  function isStraightLineExpressionChain(path, stmt) {
    for (let child = path, cur = path.parentPath; cur && cur.node !== stmt.node; child = cur, cur = cur.parentPath) {
      if (!isAlwaysEvaluatedSlot(cur.node, child.node) && !armAlwaysTaken(cur, child)) return false;
    }
    return true;
  }

  // reachability from `effectiveAp` to `endNode`: ancestor chain passthrough, expression
  // chain always-evaluating, and no preceding sibling at any block level exits before
  // the enclosing statement. sibling layer catches labeled break / continue at outer
  // var-scope and return / throw / break / continue inside IIFE body
  function passesStraightLineCheck(effectiveAp, endNode, hostTypes) {
    const stmt = findEnclosingStatement(effectiveAp, hostTypes);
    if (!stmt || !reachesStraightLine(stmt, endNode, armAlwaysTaken)) return false;
    if (!precedingSiblingsExitFree(stmt, endNode)) return false;
    return isStraightLineExpressionChain(effectiveAp, stmt);
  }

  // lift `ap` through nested synchronous IIFE wrappers until it lands in binding's
  // var-scope. arrow-with-expression-body short-circuits when the assignment IS the body
  function liftThroughIIFEs(ap, hostTypes, bindingScope) {
    let effectiveAp = ap;
    while (effectiveAp && !isInBindingVarScope(effectiveAp, bindingScope)) {
      const { call, fnBody } = findEnclosingIIFE(effectiveAp, bindingScope) ?? {};
      if (!call) return null;
      if (effectiveAp.node !== fnBody
        && !passesStraightLineCheck(effectiveAp, fnBody, hostTypes)) return null;
      effectiveAp = call;
    }
    return effectiveAp;
  }

  // lazy per-binding cache: valid assignments pre-filtered, sorted by completion; binary-searched
  let sortedAssignmentCache = new WeakMap();
  let deferredViolationAnswers = new WeakMap();

  // Writes lifted to the same invocation still complete in order inside its body.
  function byCompletion(a, b) {
    return a.end - b.end || a.ap.node.end - b.ap.node.end;
  }
  function buildSortedAssignments(binding) {
    const { scope: bindingScope, constantViolations } = binding;
    // A tracker can file namespace/static-block locals on the surrounding scope.
    // Their straight-line writes are bounded by the declaration's own body.
    const bindingScopeNode = varScopeBlockOfBinding(binding) ?? scopeNode(bindingScope);
    // Program / Block / StaticBlock host statements at `.body` directly; functions wrap in
    // BlockStatement. ancestor walk compares `p.node === endNode` - array-bodied scopes
    // must compare against the scope node itself, not its `.body` array
    // A lexical declared directly in a case shares the switch scope, but its statements
    // run in order only for a read reached through that same consequent.
    const declarationHost = binding.kind === 'let' && binding.path?.parentPath?.parentPath?.node;
    const caseNode = declarationHost?.type === 'SwitchCase' ? declarationHost : null;
    const varScopeBody = caseNode ?? (Array.isArray(bindingScopeNode.body) ? bindingScopeNode : bindingScopeNode.body);
    const out = [];
    for (const v of constantViolations) {
      const ap = violationToAssignment(v);
      // `var x;` without init is a runtime no-op - binding keeps its previous value
      if (!ap || ap.node.type === 'VariableDeclarator' && !ap.node.init) continue;
      if (!ASSIGN_LEFT_TYPES.has(assignLeft(ap.node)?.type)) continue;

      const hostTypes = writeHostTypes(ap);
      const effectiveAp = liftThroughIIFEs(ap, hostTypes, bindingScope);
      const end = effectiveAp?.node.end;
      if (end === undefined || end === null) continue;

      // lifted effectiveAp is the IIFE call - an expression, standing where an assignment does
      const outerHostTypes = effectiveAp === ap ? hostTypes : ASSIGNMENT_WRITE_HOSTS;
      if (!passesStraightLineCheck(effectiveAp, varScopeBody, outerHostTypes)) continue;
      out.push({ ap, node: effectiveAp.node, end, caseNode, from: dominanceStart(effectiveAp, varScopeBody, end) });
    }
    // ranked by COMPLETION: a write takes effect when its assignment completes, so one enclosing another
    // of the same binding (`var x = (x = 'a', [1])`, `x = (x = 'a', [1]), 0`) ranks after the inner one
    return out.sort(byCompletion);
  }

  // A captured write can run before a use even when the write appears later.
  // Cache one upper bound per write and binding scope so repeated reads do
  // not revisit the enclosing calls or the references to a field's class.
  // Conditional writes use the call end. Direct and lifted writes use
  // ordinary ranking (0), captured writes have no finite upper bound. Only a
  // standalone nested call can keep its own bound across a write-free argument list.
  function violationRunsDeferred(v, bindingScope, from = Infinity) {
    const stop = scopeNode(bindingScope);
    const memo = deferredViolationAnswers.get(v);
    if (memo && memo.stop === stop) return memo.end >= from;
    let end = v.canonicalRecovered ? Infinity : 0;
    for (let p = v.parentPath, child = v, inner; p && p.node !== stop && end !== Infinity; child = p, p = p.parentPath) {
      if (!isDeferredContextStep(p.node, child)) continue;
      if (t.isFunction(p.node)) {
        const call = runsAtImmediateInvocation(p);
        if (inner?.parentPath?.node !== p.node.body || readStepIsDeferred(p, child)) end = call?.node.end ?? Infinity;
        inner = call?.parentPath?.node?.type === 'ExpressionStatement' && call.parentPath;
      } else if (!getDecisionAdapter()?.unreferencedClass?.(p.parentPath?.parentPath)) end = Infinity;
    }
    const ap = end && end !== Infinity && violationToAssignment(v);
    if (ap && liftThroughIIFEs(ap, writeHostTypes(ap), bindingScope)) end = 0;
    deferredViolationAnswers.set(v, { stop, end });
    return end >= from;
  }

  // the READ-side mirror: a use captured in a closure BELOW the binding's scope re-runs on every
  // invocation, so a write textually AFTER it is still observable on a later call (`let O = null;
  // const f = () => O.at(0); O = []; f()` reads the array). the positional "every write follows the
  // use" test then no longer proves the declarator init describes the receiver. bounded at the
  // binding's own scope - a use in the SAME activation as the writes stays positionally ordered -
  // and an IIFE body is excluded for the same reason the write side excludes it: it runs at its
  // definition position, so it stays straight-line
  function usageRunsDeferred(usagePath, bindingScope) {
    return readRunsDeferredWithin(usagePath, scopeNode(bindingScope));
  }

  // last straight-line assignment before usagePath: `x = v`, `x += v`, `x++`, `({x} = v)`, or a
  // `var x = v` redecl in the same var-scope (possibly through plain blocks / sync IIFEs).
  // O(V) build per binding (cached), O(log V) per query.
  // `extraViolations` are write paths the parser did NOT record on the binding (the stale-redecl
  // race feeds its gap declarators in this way). they arrive as a SEPARATE list rather than
  // spliced into a synthesized `{ ...binding }`: the cache keys on binding IDENTITY, so a fresh
  // object per query missed it every time and rebuilt the whole sorted list per query
  function findLastStraightLineAssignment(binding, usagePath, extraViolations = null) {
    const violations = extraViolations?.length
      ? [...binding.constantViolations ?? [], ...extraViolations] : binding.constantViolations;
    if (!violations?.length) return null;
    const beforePos = bindingReadStart(usagePath);
    if (beforePos === undefined || beforePos === null) return null;
    // a reassignment in a deferred (non-IIFE) function runs at an unknown time - possibly before the
    // use even when textually later - so the positional narrow below cannot be trusted
    // a recovered extra has no parent chain to prove it is NOT deferred - bail like one
    if (violations.some(v => v.canonicalRecovered || violationRunsDeferred(v, binding.scope))) return null;
    // a write whose evaluation slot runs ahead of the use's own - a class computed key, a case test a
    // `default` body is reached through - sits past the use by position and cannot be ranked here
    if (anyWriteOutrunsUse(violations.map(v => v.node), usagePath)) return null;
    // the READ side of the same rule: a use in a deferred context below the binding's scope (an
    // instance field initializer runs at `new`-time) observes writes textually after it, so no
    // positional order holds - the same gate the declarator-init narrow beside this one applies
    if (usageRunsDeferred(usagePath, binding.scope)) return null;
    if (!isInBindingVarScope(usagePath, binding.scope)) return null;
    // loop back-edge: a reassignment inside an enclosing loop body re-runs before the next-iteration
    // use, so the positional "last assignment before use" is stale from iteration 2 - degrade to generic
    if (bindingCrossesLoopBackEdge(usagePath, binding)) return null;

    let sortedAssigns = sortedAssignmentCache.get(binding);
    if (!sortedAssigns) {
      sortedAssigns = buildSortedAssignments(binding);
      sortedAssignmentCache.set(binding, sortedAssigns);
    }
    // the extras are per-query, so they build fresh and merge into the cached base by completion
    if (extraViolations?.length) {
      sortedAssigns = [...sortedAssigns, ...buildSortedAssignments({ ...binding, constantViolations: extraViolations })]
        .sort(byCompletion);
    }
    if (!sortedAssigns.length) return null;

    // largest entry completed by beforePos - an assignment whose own RHS textually ENCLOSES the use
    // (`x = ("" + x.at(-1))`) has not executed yet, so the receiver comes from the prior value
    let idx = sortedPrefixLength(sortedAssigns, entry => entry.end <= beforePos) - 1;
    while (idx >= 0 && sortedAssigns[idx].from > beforePos) idx--;
    if (idx < 0) return null;
    const chosen = sortedAssigns[idx];
    if (chosen.caseNode && !nodeRangeContains(chosen.caseNode, usagePath.node)) return null;
    // ... and the binding's own initializer installed between the two replaces what the ranked write left
    if (declaratorInitRunsWithin(binding, chosen.end, beforePos)) return null;
    // a CONDITIONAL reassignment (not straight-line, so absent from sortedAssigns) positioned between
    // the chosen assignment and the use - or placed above it in a slot running after it all the same, a
    // pattern its host fills past the chosen right-hand side - can overwrite it at runtime, except in
    // the opposite arm of the same conditional or in an arm the build never takes - otherwise degrade
    // to the generic / union path
    const adapter = getDecisionAdapter();
    for (const v of violations) {
      const vStart = v.node?.start;
      if (((vStart < beforePos && (vStart >= chosen.end || violationRunsDeferred(v, binding.scope, chosen.ap.node.end)))
        || writeRunsPastRanked(v, chosen.node, usagePath))
        && !writeIsInOppositeBranch(v.node, usagePath) && !writeNeverRuns({ write: v, usagePath, adapter })) return null;
    }
    return chosen.ap;
  }

  function reset() {
    sortedAssignmentCache = new WeakMap();
    deferredViolationAnswers = new WeakMap();
  }

  return {
    findLastStraightLineAssignment,
    violationRunsDeferred,
    usageRunsDeferred,
    reset,
  };
}
