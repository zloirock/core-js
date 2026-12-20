// Discriminated-union narrowing. consolidates two collaborating sub-domains:
//   - guards collector (`findDiscriminantGuards`): walks enclosing if / ternary / `&&` /
//     preceding-exit constructs to collect `<obj>.kind === 'tag'` guards that narrow the
//     receiver's type inside the guarded body. Each guard records the discriminator field +
//     literal value (`{field: 'kind', value: 'a', positive: true}`).
//   - narrowing entry points:
//       `narrowDiscriminatedUnion`        - uses the guards above to filter the union to
//         branches whose literal-typed discriminant member agrees with each surviving guard.
//       `narrowUnionByAssignmentLiteral`  - inspects the variable's last preceding `=`
//         assignment; when the RHS is an ObjectExpression whose literal properties uniquely
//         match one branch's literal-typed members, narrows to that branch (mirrors TS's
//         flow-sensitive "narrowing by assignment").
//
// kept in one cluster because `narrowDiscriminatedUnion` calls `findDiscriminantGuards`
// internally - co-location avoids a forward-decl thunk between them.
//
// `findPrecedingBlockAssignment` is exposed for external callers (the broader assignment
// search; weaker invariant than `findLastStraightLineAssignment` from straight-line-flow,
// because it requires only block-child preceding-sibling reachability, not var-scope-wide
// straight-line execution).
import {
  aliasTargetName,
  bindingBoundName,
  climbTransparentWrapperPath,
  findNearestVarScopeOwner,
  getFallbackBranchSlots,
  memberChainKeys,
  isMemberAccessNode,
  isMemberWriteHost,
  logicalSlotPatchHost,
  identifierDeclaratorInit,
  noReassignmentReachesUsage,
  pathOfNode,
  cachedContainerPaths,
  SOURCE_ORDER_STATEMENT_HOST_TYPES,
  VALUE_FLOW_ASSIGN_OPS,
  unwrapRuntimeExpr,
  isDeferredContextStep,
  readRunsDeferredWithin,
  runsAtImmediateInvocation,
  anyWriteOutrunsUse,
  bindingLoopAnchor,
  loopReExecRegionHasViolation,
  violationNode,
  writeRunsPastRanked,
  alwaysEvaluatedSlotKey,
  stillWrites,
  declaratorInitRunsWithin,
  sortedPrefixLength,
} from '../helpers/ast-patterns.js';
import { scopeNode, bindingCrossesLoopBackEdge } from './straight-line-flow.js';
import { bodyRunsWhileTestHolds, isLoopStatement, nodeAlwaysHardExits } from './exit-analysis.js';
import { isUnionType, violationInCapturedFunction } from './ast-shapes.js';
import { MAX_DEPTH, hasRange } from './base.js';

// nullish-keyword annotation shapes: any property-access guard (`x.kind === 'a'`)
// would TypeError on these at runtime, so the branch is unreachable in the guarded
// scope. TS keywords + Flow type-annotation variants. `NullLiteral` deliberately omitted
// (runtime literal, only appears wrapped inside TSLiteralType, not as a direct union
// branch in either parser). bottom types (`never` / Flow `empty`) have no inhabitants,
// so their union branches are unreachable for the same reason - guard branch cannot
// fire on a value that does not exist
const NULLISH_BRANCH_TYPES = new Set([
  'TSNullKeyword',
  'TSUndefinedKeyword',
  'TSVoidKeyword',
  'TSNeverKeyword',
  'NullLiteralTypeAnnotation',
  'VoidTypeAnnotation',
  'EmptyTypeAnnotation',
]);

// Escape both the path separator and the escape character. A literal "a.b" is one field.
function fieldSegment(key) {
  return key.replaceAll('~', '~0').replaceAll('.', '~1');
}

function guardAcceptsLiteral({ value, positive, loose }, literal) {
  // Both values are primitive literals. A loose comparison follows the source operator.
  // eslint-disable-next-line eqeqeq -- model abstract equality between literal values
  return positive === (loose ? literal == value : literal === value);
}

export function createDiscriminantNarrow({
  getScopeBinding,
  t,
  peelNegation,
  decidedLiveNode,
  visitArgumentWrites,
  getMemberProperty,
  flattenCondition,
  resolveComputedKeyName,
  getStatementSiblings,
  siblingExitCondition,
  literalExactValue,
  findPatternKeyPath,
  getKeyName,
  unwrapTypeAnnotation,
  canFallThrough,
  getTypeMembers,
  findTypeMember,
  followTypeAliasChain,
  applySubst,
  collectBindingReferences,
}) {
  // --- Guards collector ---

  // `<path>.field OP 'value'` where OP is `===` / `==` / `!==` / `!=`; returns null for
  // other shapes. `conditionTrue` flips the sign when the guard sits in an else-branch.
  // `scope` (optional) enables value-side resolution beyond bare literals: `Kind.A` /
  // `Kind['A']` enum-member access, identifier alias to a literal, single-quasi template
  // literal - all routed through `resolveComputedKeyName` which already handles them
  function parseDiscriminantCheck({ rawTest, targetKey, conditionTrue, scope }) {
    const { test, negated } = peelNegation(rawTest);
    if (negated) conditionTrue = !conditionTrue;
    if (test?.type !== 'BinaryExpression') return null;
    const isEq = test.operator === '===' || test.operator === '==';
    const isNeq = test.operator === '!==' || test.operator === '!=';
    if (!isEq && !isNeq) return null;
    // `unwrapRuntimeExpr` peels parens, `ChainExpression` (oxc optional-chain wrapper),
    // and TS expression wrappers (`as` / `satisfies` / `!`) - covers all transparent
    // adapters that may sit on either side of the equality. a peel that misses TS wrappers
    // would drop the narrow for `(box as A).kind === 'a'`
    const left = unwrapRuntimeExpr(test.left);
    const right = unwrapRuntimeExpr(test.right);
    const pair = memberLiteralPair({ memberExpr: left, literalNode: right, targetKey, scope })
      ?? memberLiteralPair({ memberExpr: right, literalNode: left, targetKey, scope });
    return pair && { ...pair, loose: test.operator.length === 2, positive: isEq === conditionTrue };
  }

  // the discriminant FIELD may sit behind nested hops (`u.m.k === 'a'` discriminates `u`):
  // collect the field path from the test's member chain down to the narrowed binding.
  // every hop needs a statically-named key (literal, or alias / enum-member via the
  // scope-aware resolver - mirroring the value side); the chain below the collected
  // fields must equal `targetKey` exactly, with TS wrappers peeled (`(box as A).kind`).
  // returns the root-first field path or null when the shape diverges
  function matchTargetFieldPath(memberExpr, targetKey, scope) {
    const fields = [];
    let current = memberExpr;
    while (current?.type === 'MemberExpression' || current?.type === 'OptionalMemberExpression') {
      const field = memberField(current, scope);
      if (field === null) return null;
      fields.unshift(field);
      current = unwrapRuntimeExpr(current.object);
      if (pathKey(current, scope) === targetKey) return fields;
    }
    return null;
  }

  // Discriminants use the comparison in the source, so they key off `literalExactValue` (runtime type kept)
  // rather than the coerced property key - `{ kind: 1 }` and `{ kind: '1' }` are distinct union
  // members. null / undefined discriminants are KEYWORD types (TSNullKeyword), not literal
  // nodes, and keep the permissive pass-through.
  //
  // bare literal first (cheap, no scope walk), then enum-member / alias-chain / template-literal
  // via `resolveComputedKeyName` - without that branch `box.kind === Kind.A` (and `Kind['A']` /
  // `Kind[`A`]`) stays unmatched and the narrowing falls back to the unrefined union receiver.
  // the fold is handed the same exact-value leaf so both sides of the comparison agree
  function resolveLiteralOrComputed(node, scope) {
    return literalExactValue(node) ?? (scope ? resolveComputedKeyName(node, scope, literalExactValue) : null);
  }

  function memberLiteralPair({ memberExpr, literalNode, targetKey, scope }) {
    const fieldPath = matchTargetFieldPath(memberExpr, targetKey, scope);
    if (fieldPath === null) return null;
    const value = resolveLiteralOrComputed(literalNode, scope);
    return value === null ? null : { fieldPath, value };
  }

  function memberField(node, scope) {
    return getMemberProperty(node) ?? (node.computed && scope ? resolveComputedKeyName(node.property, scope) : null);
  }

  function pathKey(node, scope) {
    if (node?.type === 'Identifier') return node.name;
    if (node?.type === 'ThisExpression') return 'this';
    if (!isMemberAccessNode(node)) return null;
    const { root, keys } = memberChainKeys(node, member => memberField(member, scope));
    const name = root?.type === 'ThisExpression' ? 'this' : root?.type === 'Identifier' ? root.name : null;
    return name && !keys.includes(null) ? [name, ...keys.map(fieldSegment)].join('.') : null;
  }

  // null when the binding's reference set could not be enumerated - distinct from an empty list,
  // which states there ARE no writes. the caller drops every guard on the null, because a write it
  // never saw is exactly what invalidates a narrow
  function memberPathWriteViolations({ objectBinding, anchorPath, targetKey }) {
    const out = [];
    const roots = new Map([[objectBinding, { key: targetKey.split('.', 1)[0], dynamic: false }]]);

    function record(host, key, value) {
      // A write can replace the payload without changing the tag. A simple assignment
      // also tells the member resolver which value may reach this read.
      if (key === targetKey || targetKey.startsWith(`${ key }.`)) out.push(host);
      else if (key.startsWith(`${ targetKey }.`)) out.push({
        node: host.node,
        parentPath: host.parentPath,
        canonicalRecovered: host.canonicalRecovered,
        writeKey: key,
        value,
      });
    }

    function captureAlias(path, key, dynamic) {
      const name = aliasTargetName(path.node);
      if (!name) return;
      const alias = getScopeBinding({ scope: path.scope, name, path });
      const seen = roots.get(alias);
      if (!alias || seen && (seen.key !== key || seen.dynamic !== dynamic)) record({ canonicalRecovered: true }, key);
      else if (!seen) roots.set(alias, { key, dynamic });
    }

    // An alias carries the object at the path it captured. Writes through it enter the
    // same interval checks as direct writes, at the write site rather than the alias declaration.
    for (const [binding, root] of roots) {
      const refs = collectBindingReferences(binding, anchorPath);
      if (!refs) {
        if (binding === objectBinding) return null;
        // A generated capture may not have indexed uses yet. Its unknown writes
        // can touch that captured field, without invalidating a guard on a sibling.
        record({ canonicalRecovered: true }, root.key);
        continue;
      }
      let uses = refs;
      const violations = binding.constantViolations;
      if (violations) for (const write of violations) {
        // Babel indexes the assignment but omits the read of its left operand. OXC indexes the read.
        if (write.node?.type !== 'AssignmentExpression' || (write.node.operator !== '||=' && write.node.operator !== '??=')
          || unwrapRuntimeExpr(write.node.left)?.name !== bindingBoundName(binding)) continue;
        if (uses === refs) uses = refs.slice();
        uses.push(write.get('left'));
      }
      const aliasOwner = binding !== objectBinding && binding.constantViolations?.length && objectBinding.kind === 'param'
        && !objectBinding.constantViolations?.length && root.key === bindingBoundName(objectBinding)
        ? findNearestVarScopeOwner(binding.path)?.node : null;
      for (const ref of uses) {
        // An object freshly allocated in this invocation cannot be its incoming parameter.
        if (aliasOwner && aliasOwner === objectBinding.scope.path?.node && findNearestVarScopeOwner(ref)?.node === aliasOwner) {
          const assigned = findPrecedingBlockAssignment(binding, ref);
          if (unwrapRuntimeExpr(assigned?.node.left)?.type === 'Identifier'
            && unwrapRuntimeExpr(assigned.node.right)?.type === 'ObjectExpression'
            || identifierDeclaratorInit(binding)?.type === 'ObjectExpression' && noReassignmentReachesUsage({
              reassignmentNodes: binding.constantViolations.map(violationNode),
              usagePath: ref,
              bindingScopeNode: scopeNode(binding.scope),
            })) continue;
        }
        let p = climbTransparentWrapperPath(ref);
        let { key, dynamic } = root;
        while (p.parentPath) {
          const parent = p.parentPath;
          const { node } = parent;
          if (isMemberAccessNode(node) && node.object === p.node) {
            const field = memberField(node, parent.scope);
            if (field === null) dynamic = true;
            if (!dynamic) key += `.${ fieldSegment(field) }`;
          } else if (getFallbackBranchSlots(node)?.some(slot => node[slot] === p.node)) {
            // The false left of && cannot pass an object to the writer.
            if (node.operator === '&&' && node.left === p.node) break;
            const live = decidedLiveNode(node, parent);
            if (live && live !== p.node) break;
          } else if (node.type === 'VariableDeclarator' && node.init === p.node
            || node.type === 'AssignmentExpression' && node.right === p.node && VALUE_FLOW_ASSIGN_OPS.has(node.operator)) {
            captureAlias(parent, key, dynamic);
            if (node.type === 'VariableDeclarator') break;
          } else if (node.type === 'AssignmentExpression' && logicalSlotPatchHost(p)) {
            if (isMemberAccessNode(unwrapRuntimeExpr(p.node))) record(parent, key, dynamic ? undefined : node.right);
          } else if (node.arguments?.includes(p.node)) {
            const forwarded = visitArgumentWrites(parent, p, (field, value = null) => {
              if (dynamic || field === null) record(parent, key);
              else record(parent, `${ key }.${ fieldSegment(field) }`, value);
            });
            if (!forwarded) break;
          } else if (node.type !== 'SequenceExpression' || node.expressions.at(-1) !== p.node) break;
          p = climbTransparentWrapperPath(parent);
        }
        const host = p.parentPath;
        if (isMemberAccessNode(unwrapRuntimeExpr(p.node)) && isMemberWriteHost(p)) {
          const value = host.node.operator === '=' ? host.node.right : null;
          record(host, key, dynamic ? undefined : value);
        }
      }
    }
    return out;
  }

  // narrowing-context: snapshot of varPath's binding-identity + reassignment history that
  // each candidate guard must clear before contributing. extracted into a single record so
  // both walk-up and preceding-exit collectors share one signature. `this` receivers are
  // not lexically bound - skip the scope lookup and seed empty violations rather than
  // re-resolving across each guard check
  function buildDiscriminantContext(varPath, targetKey, readKey) {
    const [rootName] = targetKey.split('.', 1);
    const objectBinding = rootName === 'this' ? null : getScopeBinding({ scope: varPath.scope, name: rootName, path: varPath });
    // `violations` = reassignments of the narrowed value's IDENTITY (binding reassignments + writes to
    // the exact narrowed path / a shallower prefix); they invalidate the narrow unconditionally and feed
    // the loop / function-boundary checks. `fieldWrites` = writes to a DIRECT field, kept apart because
    // each one counts against a guard only when it targets THAT guard's discriminant field
    const violations = [...objectBinding?.constantViolations ?? []];
    const fieldWrites = [];
    let writesUnknown = false;
    if (objectBinding) {
      const writes = memberPathWriteViolations({ objectBinding, anchorPath: varPath, targetKey });
      if (writes) for (const write of writes) (write.writeKey === undefined ? violations : fieldWrites).push(write);
      else writesUnknown = true;
    }
    return {
      rootName,
      objectBinding,
      violations,
      fieldWrites,
      writesUnknown,
      targetKey,
      readKey,
      varPath,
      objectStart: varPath.node.start,
    };
  }

  // the `<targetKey>.<field>` write-keys a guard's discriminant clauses test, so a field write only
  // counts against THIS guard when it targets one of them (`s.kind` flips `if (s.kind === ...)` / a
  // `switch (s.kind)`, an unrelated `s.data = ...` does not). a comparison guard parses through
  // `parseDiscriminantCheck`; a switch discriminant is the BARE member `s.kind`, so fall back to
  // `matchTargetFieldPath`. `fieldPath` is a segment array - join with `.` so a nested field addresses.
  // the parts are the ones the clause parser reads (`pushDiscriminantClauses`), asked from the same host
  function guardDiscriminantWriteKeys(testNode, targetKey, scope, hostPath) {
    const keys = new Set();
    for (const part of flattenCondition(testNode, '&&', hostPath).concat(flattenCondition(testNode, '||', hostPath))) {
      const fieldPath = parseDiscriminantCheck({ rawTest: part, targetKey, conditionTrue: true, scope })?.fieldPath
        ?? matchTargetFieldPath(unwrapRuntimeExpr(part), targetKey, scope);
      if (fieldPath?.length) keys.add(`${ targetKey }.${ fieldPath.map(fieldSegment).join('.') }`);
    }
    return keys;
  }

  // identity violations plus only the field writes whose key is a discriminant of THIS guard - an
  // unrelated field write must not invalidate the variant narrow
  function relevantGuardViolations({ violations, fieldWrites }, testNode, targetKey, hostPath) {
    if (!fieldWrites.length) return violations;
    const discriminantKeys = guardDiscriminantWriteKeys(testNode, targetKey, hostPath?.scope, hostPath);
    return violations.concat(fieldWrites.filter(w => writeAffectsDiscriminant(w.writeKey, discriminantKeys)));
  }

  // a write invalidates the variant narrow when it lands ON the discriminant (`u.kind = ...`)
  // or on any PREFIX of its path (`u.m = other.m` replaces the object holding `u.m.k`, so the
  // guarded `u.m.k === 'a'` no longer describes the value). an exact-key match alone let every
  // multi-hop discriminant keep a narrow its own write had already invalidated
  function writeAffectsDiscriminant(writeKey, discriminantKeys) {
    if (discriminantKeys.has(writeKey)) return true;
    for (const key of discriminantKeys) if (key.startsWith(`${ writeKey }.`)) return true;
    return false;
  }

  // ANY constantViolation whose `.node.start` falls inside one of `intervals`. each entry is
  // `{ from, to, inclusive }` - open `(from, to)` by default, closed `[from, to]` when
  // `inclusive`. undefined endpoints skip the entry rather than match-all. returns true
  // CONSERVATIVELY when a violation has no `.start` (synthetic AST nodes - we cannot tell
  // where they sit, so assume potentially-violating). consumers therefore drop the narrow
  // rather than retain it, matching the `hasMutationAfterGuards` polarity used elsewhere
  function violationsHitAnyInterval(violations, intervals) {
    if (!violations?.length) return false;
    for (const v of violations) {
      const start = v.node?.start;
      if (start === undefined || start === null) return true;
      for (const { from, to, inclusive } of intervals) {
        if (from === undefined || to === undefined) continue;
        if (inclusive ? (start >= from && start <= to) : (start > from && start < to)) return true;
      }
    }
    return false;
  }

  // a guard is valid for narrowing iff (a) `rootName` resolves to the same binding in the
  // guard's enclosing scope as at varPath (rejects inner-shadow leakage), and (b) no
  // reassignment of that binding sits in the open interval (testEnd, objectStart) (between
  // guard end and use site) OR in the closed interval [testStart, testEnd] (an SE inside
  // the guard expression itself, e.g. `if ((x = other, x.kind === 'a'))` invalidates narrow
  // because the binding at the use site is the post-SE value, not the pre-test one).
  // routed through `violationsHitAnyInterval` so synthetic violations conservatively drop
  // the guard - mirrors `hasMutationAfterGuards`' `isBefore` polarity
  // `testPath` (not a bare scope): the identity compare below must resolve `rootName` through the
  // SHARED lookup, and only that answers alike on both parsers for a nested-block `var` - the
  // synthesized hoisted twin needs a path to anchor its search
  function discriminantGuardApplies(testPath, testNode, ctx, deferredUpper, guard) {
    const { rootName, objectBinding, targetKey, objectStart, varPath } = ctx;
    const scope = testPath?.scope;
    if (rootName !== 'this' && objectBinding
      && getScopeBinding({ scope, name: rootName, path: testPath }) !== objectBinding) return false;
    const testStart = testNode?.start;
    const testEnd = testNode?.end;
    if (testEnd === undefined || objectStart === undefined) return false;
    // the upper bound normally ends at the use (objectStart), but when the use sits inside a loop / function
    // ABOVE which this guard lives, the use re-executes (per loop iteration) or defers (to invocation) AFTER
    // a relevant write that textually follows it - `deferredUpper` (loop body end / unbounded for a function)
    // extends the check so a DISCRIMINANT write in that region drops the guard. a non-discriminant write is
    // already filtered out by `relevantGuardViolations`, so it still keeps the narrow
    const intervals = [
      { from: testEnd, to: deferredUpper ?? objectStart, inclusive: false },
      { from: testStart, to: testEnd, inclusive: true },
    ];
    function reaches(writes, bounds) {
      return writes.length && (violationInCapturedFunction(writes, objectBinding?.scope?.path)
        || anyWriteOutrunsUse(writes.map(write => write.node), varPath) || violationsHitAnyInterval(writes, bounds));
    }
    const tagWrites = relevantGuardViolations(ctx, testNode, targetKey, testPath);
    if (reaches(tagWrites, intervals)) return false;
    // Testing the tag again does not restore a payload overwritten before the test.
    const pairedTag = guard && tagWrites.length === 1 && tagWrites[0].writeKey === `${ targetKey }.${ guard.fieldPath.map(fieldSegment).join('.') }`
      ? tagWrites[0] : null;
    for (const write of ctx.fieldWrites) if (write.writeKey === ctx.readKey && write.value !== undefined
      && reaches([write], [{ from: -Infinity, to: deferredUpper ?? objectStart }])) {
      // A conditional alias may have received both a different tag and its payload in one call.
      // Only the untouched object can pass this test unless a later write changed that tag again.
      if (pairedTag?.node === write.node && write.node.end <= testStart) {
        const literal = literalExactValue(pairedTag.value);
        if (literal !== null && !guardAcceptsLiteral(guard, literal)) continue;
      }
      const value = write.value && pathOfNode(write.parentPath, write.value);
      if (!value) return false;
      (ctx.values ??= new Set()).add(value);
    }
    return true;
  }

  // flatten `&&` (truthy) / `||` (falsy) chains so a discriminant clause embedded alongside
  // other tests (`if (x && f.kind === 'a')` / `if (!ready || f.kind !== 'b') return;`) still
  // contributes its narrowing. each clause goes through `parseDiscriminantCheck` (which peels
  // its own `!`/parens), survivors append to `out`. `hostPath` - the statement or expression the
  // test stands in - lends its scope to enum-member / alias-chain resolution on the literal side of
  // the comparison, and a selection this build decides tests as its live part (`flattenCondition`)
  function pushDiscriminantClauses({ test, conditionTrue, targetKey, out, hostPath, ctx, deferredUpper }) {
    const { scope } = hostPath;
    const parts = flattenCondition(test, conditionTrue ? '&&' : '||', hostPath);
    for (const part of parts) {
      const guard = parseDiscriminantCheck({ rawTest: part, targetKey, conditionTrue, scope });
      if (guard && discriminantGuardApplies(hostPath, part, ctx, deferredUpper, guard)) out.push(guard);
    }
  }

  // ROOT identifiers a discriminant test clause could ever narrow: the first dotted segment
  // of a member chain on either side of an eq/neq comparison (`u.m.kind !== 'a'` -> `u`,
  // `this.box.kind === X` -> `this`). purely syntactic - `matchTargetFieldPath` compares the
  // chain against the use's `pathKey` hop by hop, so a statement mentioning no member-chain
  // root can never produce a discriminant guard for ANY use. every operand of every `&&` / `||` /
  // `?:` is visited whatever the polarity: a clause the build's decisions leave live may stand
  // under any of them, and an index wider than the clauses only visits a statement more
  function collectDiscriminantRoots(testNode, out) {
    for (const stack = [testNode]; stack.length;) {
      const { test: peeled } = peelNegation(stack.pop());
      const test = unwrapRuntimeExpr(peeled);
      if (test?.type === 'LogicalExpression') stack.push(test.left, test.right);
      else if (test?.type === 'ConditionalExpression') stack.push(test.test, test.consequent, test.alternate);
      if (test?.type !== 'BinaryExpression') continue;
      const { operator } = test;
      if (operator !== '===' && operator !== '==' && operator !== '!==' && operator !== '!=') continue;
      for (const side of [test.left, test.right]) {
        let current = unwrapRuntimeExpr(side);
        while (current?.type === 'MemberExpression' || current?.type === 'OptionalMemberExpression') {
          current = unwrapRuntimeExpr(current.object);
        }
        if (current?.type === 'Identifier') out.push(current.name);
        else if (current?.type === 'ThisExpression') out.push('this');
      }
    }
  }

  // per statement-LIST index of early-EXIT statements keyed by the discriminant roots their
  // tests mention: the per-(use, key) sibling walk this replaces re-classified every
  // preceding statement per query - quadratic on discriminant-dense flat scopes. eager over
  // the whole list is sound here because the classification is purely syntactic (exit
  // analysis + root walk read no scopes). keyed on the exact paths ARRAY
  // `cachedContainerPaths` handed out - same staleness contract as the exit-guard index
  const exitDiscriminantIndexCache = new WeakMap();
  function exitDiscriminantIndex(siblings) {
    let byRoot = exitDiscriminantIndexCache.get(siblings);
    if (!byRoot) {
      byRoot = new Map();
      for (let i = 0; i < siblings.length; i++) {
        const { peeled, conditionTrue } = siblingExitCondition(siblings[i]);
        if (conditionTrue === null) continue;
        const roots = [];
        collectDiscriminantRoots(peeled.node.test, roots);
        for (const root of new Set(roots)) {
          let positions = byRoot.get(root);
          if (!positions) byRoot.set(root, positions = []);
          positions.push(i);
        }
      }
      exitDiscriminantIndexCache.set(siblings, byRoot);
    }
    return byRoot;
  }

  // scan preceding-sibling statements of `current` at its block level; for each one that
  // unconditionally exits (`if (X) return;` / `... else throw ...`), collect the narrowed
  // discriminant form into `out`. mirrors the exit-guard index but for discriminant kinds:
  // only the statements whose test mentions the use's ROOT are visited, nearest-first.
  // LabeledStatement wrappers (`outer: if (kind !== 'a') return;`) peel inside the shared
  // classification - the label is irrelevant to guard polarity
  function collectPrecedingExitDiscriminants({ current, targetKey, out, ctx, deferredUpper }) {
    const siblings = getStatementSiblings(current);
    if (!siblings) return;
    const positions = exitDiscriminantIndex(siblings).get(targetKey.split('.', 1)[0]);
    if (!positions) return;
    for (let p = positions.length - 1; p >= 0; p--) {
      const i = positions[p];
      if (i >= current.key) continue;
      const { peeled, conditionTrue } = siblingExitCondition(siblings[i]);
      pushDiscriminantClauses({ test: peeled.node.test, conditionTrue, targetKey, out, hostPath: peeled, ctx, deferredUpper });
    }
  }

  // `switch (<target>.<field>) { case 'value': ... }` - discriminant narrow via case test
  // value. emits `{field, value, positive: true}` for the current explicit case (with no
  // fall-through predecessor; fall-through requires OR-of-values which the AND-semantics
  // guards.every filter can't express - bail conservatively). default case with no
  // preceding fall-through emits negative guards for each explicit case value
  function collectSwitchCaseDiscriminants({ current, targetKey, out, ctx, deferredUpper }) {
    const switchCase = current.parentPath;
    if (!t.isSwitchCase(switchCase?.node)) return;
    // gate on consequent slot - mirror of the `if (current.key !== 'consequent' &&
    // current.key !== 'alternate') continue;` gate in `findDiscriminantGuards`'s
    // IfStatement / ConditionalExpression branches. a use INSIDE the case's `test`
    // expression hasn't entered the narrowed body yet; applying the case's narrow there
    // is wrong (`case w.val.at(-1):` shouldn't see `w` as already-narrowed). consequent
    // items are array entries (numeric `current.key`, `listKey === 'consequent'`)
    if (current.listKey !== 'consequent') return;
    const switchStmt = switchCase.parentPath;
    if (!t.isSwitchStatement(switchStmt?.node)) return;
    // the discriminant is evaluated OUTSIDE the case block: a case-level lexical shadowing the root is
    // not what it read, so both its key resolution and the binding-identity check anchor on the
    // statement's parent
    const outside = switchStmt.parentPath;
    const fieldPath = matchTargetFieldPath(unwrapRuntimeExpr(switchStmt.node.discriminant), targetKey, outside.scope);
    if (fieldPath === null) return;
    const { cases } = switchStmt.node;
    const { scope } = switchCase;
    const caseIndex = cases.indexOf(switchCase.node);
    if (caseIndex > 0 && canFallThrough(cases[caseIndex - 1])) return;
    // default branch (`test === null`): narrow by excluding every explicit case value. it is reached
    // only once EVERY case test has been evaluated and none matched, so the tests written AFTER it run
    // before this body - and their spans sit past the use, where the positional interval above cannot
    // look. a discriminant write in any of them drops the guards; a test with no source span could
    // stand anywhere, so it drops them too
    if (switchCase.node.test === null) {
      if (!discriminantGuardApplies(outside, switchStmt.node.discriminant, ctx, deferredUpper)) return;
      const tests = cases.map($case => $case.test).filter(Boolean);
      // `hasRange`, not an own `undefined` check: the question "does this node carry a span" has one
      // canonical answer, and a site that re-spells it drifts from the canon the moment either parser
      // changes how it marks the absence - here into collapsing the interval to [0, 0], which lets
      // the guards survive the very write they were meant to drop
      if (tests.some(test => !hasRange(test))) return;
      for (const $case of cases) {
        const value = resolveLiteralOrComputed($case.test, scope);
        if (value !== null) out.push({ fieldPath, value, positive: false });
      }
      return;
    }
    const value = resolveLiteralOrComputed(switchCase.node.test, scope);
    const guard = { fieldPath, value, positive: true };
    if (value !== null && discriminantGuardApplies(outside, switchStmt.node.discriminant, ctx, deferredUpper, guard)) out.push(guard);
  }

  // the deferred-execution upper bound a deferred context puts on a use inside it. a body that RUNS at
  // its immediate invocation runs at that position, so a discriminant write AFTER the call cannot reach
  // the (already-run) use - the bound is the call's end. a function bound to a name / passed / returned
  // could be invoked after ANY later write, an async or generator body runs after the call returns, and
  // an instance field initializer runs at `new`-time: all unbounded
  function deferredStepBound(contextPath) {
    const call = runsAtImmediateInvocation(contextPath);
    return typeof call?.node.end === 'number' ? call.node.end : Number.MAX_SAFE_INTEGER;
  }

  // every discriminant guard that reaches this use, collected by walking OUT: an enclosing if or
  // ternary arm, the right side of a `&&` (the condition holds positively) or an `||` (negatively),
  // a `switch` case, and a preceding sibling that exits early. `targetKey` names the guarded LHS in
  // any shape - an Identifier, `this.x`, `obj.a.b` - and the identity and mutation checks the
  // context carries reject an inner shadow and a narrow gone stale across a reassignment.
  // TWO answers are wholesale rather than per-guard: a writer set that cannot be enumerated leaves
  // none of them trustworthy, and walking out past a loop whose body reassigns the binding drops
  // every guard above it. And the mutation-check interval is not the use's own position - crossing a
  // loop or a function CONTAINING the use grows it to that region, so a write standing textually
  // BELOW the use still drops a guard above it
  function findDiscriminantGuards(varPath, targetKey, ctx) {
    const guards = [];
    // the writer set is not enumerable - every guard below rests on having seen the writes, so none
    // of them can be trusted
    if (ctx.writesUnknown) return guards;
    const anchor = ctx.objectBinding ? bindingLoopAnchor(ctx.objectBinding) : null;
    const violationNodes = ctx.violations.map(v => v.node);
    // beyond a back-edge loop whose body reassigns the binding, every guard above
    // it is outside the loop and cannot re-narrow per iteration - drop it (mirror narrow-by-guards)
    let crossedBackEdgeLoop = false;
    // upper bound for the guard mutation-check interval; grows past the use as the walk crosses a loop /
    // function CONTAINING the use, so a discriminant field write in that deferred-execution region (which
    // textually follows the use but runs before its re-execution / invocation) drops a guard ABOVE it
    let deferredUpper = ctx.objectStart;
    // a loop the use sits in the BODY of re-asks its own test before every run: its back edge and the
    // re-run region apply to the guards above it from the next level on, not to that test's guard
    let loopAbove = null;
    for (let current = varPath; current?.parentPath; current = current.parentPath) {
      const parent = current.parentPath;
      if (loopAbove) {
        crossedBackEdgeLoop ||= loopAbove.backEdge;
        if (typeof loopAbove.node.end === 'number') deferredUpper = Math.max(deferredUpper, loopAbove.node.end);
      }
      const loop = isLoopStatement(parent.node) ? parent.node : null;
      const backEdge = !!loop && loopReExecRegionHasViolation(loop, violationNodes, anchor);
      loopAbove = loop && current.key === 'body' ? { node: loop, backEdge } : null;
      if (backEdge && !loopAbove) crossedBackEdgeLoop = true;
      // guards above a deferred boundary fire at class-eval / call-evaluation time, but the use inside
      // runs at invocation / construction time, after any textually later write: the mutation-check
      // interval of every guard above grows to cover that region - a loop body re-runs to its end; a
      // deferred context defers to invocation / construction (any later write matters, identity and
      // field alike) unless it is a body run at its immediate invocation, which runs at the call
      if (loop) {
        if (!loopAbove && typeof loop.end === 'number') deferredUpper = Math.max(deferredUpper, loop.end);
      } else if (isDeferredContextStep(parent.node, current)) deferredUpper = Math.max(deferredUpper, deferredStepBound(parent));
      if (crossedBackEdgeLoop) continue;
      let test;
      let conditionTrue;
      if (t.isIfStatement(parent.node) || t.isConditionalExpression(parent.node)) {
        if (current.key !== 'consequent' && current.key !== 'alternate') continue;
        conditionTrue = current.key === 'consequent';
        test = parent.node.test;
      } else if (bodyRunsWhileTestHolds(parent.node) && current.key === 'body') {
        conditionTrue = true;
        test = parent.node.test;
      } else if (t.isLogicalExpression(parent.node) && current.key === 'right'
          && (parent.node.operator === '&&' || parent.node.operator === '||')) {
        // `&&` right side: left was truthy, condition holds positively
        // `||` right side: left was falsy, condition holds negatively
        // mirrors `findConditionalGuards`' LogicalExpression handling for typeof guards
        conditionTrue = parent.node.operator === '&&';
        test = parent.node.left;
      } else {
        collectSwitchCaseDiscriminants({ current, targetKey, out: guards, ctx, deferredUpper });
        collectPrecedingExitDiscriminants({ current, targetKey, out: guards, ctx, deferredUpper });
        continue;
      }
      pushDiscriminantClauses({ test, conditionTrue, targetKey, out: guards, hostPath: parent, ctx, deferredUpper });
    }
    return guards;
  }

  // --- Narrowing entry points ---

  // resolve the binding's identifier name across both runtime path libs (babel exposes
  // `.identifier`, estree-toolkit exposes `.name` directly). fall back to varPath's name
  // when the binding object is shaped without either - covers shorthand/destructured
  function bindingTargetName(binding, varPath) {
    return binding.identifier?.name ?? binding.name ?? varPath.node?.name ?? null;
  }

  // a parent.scope-bearing block context: BlockStatement / Program / StaticBlock children
  // are evaluated in source order, so a preceding sibling assignment is guaranteed to run
  // before the use site. all other parent shapes (IfStatement, function decl headers,
  // expression positions) skip the block-local assignment scan
  function isBlockChildPath(parent, current) {
    return SOURCE_ORDER_STATEMENT_HOST_TYPES.has(parent.node?.type)
      && current.listKey === 'body' && typeof current.key === 'number';
  }

  // An update of the identifier, a direct assignment, or a destructuring assignment that
  // binds the name. resolvePath extracts the matching RHS slot in the last case.
  function assignmentBindsTarget(expr, targetName, scope) {
    if (expr?.type === 'UpdateExpression') return unwrapRuntimeExpr(expr.argument)?.name === targetName;
    if (expr?.type !== 'AssignmentExpression' || expr.operator !== '=') return false;
    const { left } = expr;
    if (left?.type === 'Identifier') return left.name === targetName;
    return !!findPatternKeyPath(left, targetName, scope);
  }

  // any constantViolation whose source-position falls in the open interval (lowExcl, highExcl).
  // shares `violationsHitAnyInterval`'s synthetic-violation polarity (no `.start` -> assume
  // possible -> drop narrow)
  function hasReassignmentBetween(binding, lowExcl, highExcl) {
    return violationsHitAnyInterval(binding?.constantViolations, [
      { from: lowExcl, to: highExcl, inclusive: false },
    ]);
  }

  // the last write of `targetName` a statement runs every time it runs - one reached through the
  // always-evaluated slots alone (`alwaysEvaluatedSlotKey`: `x = 1, y = 2;`, `const { a } = (x = 1, o);`,
  // `({ a } = (x = 1, o));` alike), in evaluation order: an assignment after its value, a declarator
  // after its initializer - any write of the name the scan records (`stillWrites`). a statement holding
  // the use counts only the writes completed by `bound`, the use's start. the slot keys leading down to
  // the write come back with it - `-1` for a single slot
  function lastStatementLevelWrite(stmtNode, targetName, bound) {
    let last = null;
    const steps = [];
    function visit(node) {
      const key = alwaysEvaluatedSlotKey(node);
      const slot = key ? node[key] : null;
      if (Array.isArray(slot)) {
        for (const [index, child] of slot.entries()) {
          if (!child) continue;
          steps.push(key, index);
          visit(child);
          steps.length -= 2;
        }
      } else if (slot) {
        steps.push(key, -1);
        visit(slot);
        steps.length -= 2;
      }
      if ((bound === null || node.end <= bound) && stillWrites(node, targetName)) last = { node, steps: [...steps] };
    }
    visit(stmtNode);
    return last;
  }

  // the sorted source starts of a binding's writes: they tell a statement holding none of them, which needs no
  // walk, from one that does. null where a write has no position - a render's copy may stand anywhere. keyed
  // on the write list, which a repair replaces whole
  const writeStartsCache = new WeakMap();
  function writeStartsOf(binding) {
    const writes = binding.constantViolations;
    if (!writes) return null;
    if (!writeStartsCache.has(writes)) {
      const starts = writes.map(write => violationNode(write)?.start);
      writeStartsCache.set(writes, starts.every(start => typeof start === 'number') ? starts.sort((a, b) => a - b) : null);
    }
    return writeStartsCache.get(writes);
  }

  // does the statement `node` hold none of the binding's writes? read off its range, or off its expression's
  // where a render planted the statement around a source expression
  function holdsNoWrite(binding, node) {
    const starts = writeStartsOf(binding);
    const span = hasRange(node) ? node : node.type === 'ExpressionStatement' && hasRange(node.expression) ? node.expression : null;
    if (!starts || !span) return false;
    const lo = sortedPrefixLength(starts, start => start < span.start);
    return lo === starts.length || starts[lo] > span.end;
  }

  // a statement's last statement-level write when it assigns or updates `targetName`. ObjectPattern
  // destructure-assignment is only parseable as `({...} = R)` - the parens are an AST node in
  // oxc-parser, one more always-evaluated slot on the way down.
  // the name alone is not the binding: the fall-through descent below enters a nested block, where a
  // same-named declaration shadows the one asked about (`if (ok) { let d = 'x'; d = f(d); } else throw 0;`)
  // - the assignment must resolve to THAT binding where it stands, the identity compare every guard lane
  // applies
  function statementAssignmentPath(sibPath, targetName, binding, bound = null) {
    if (!sibPath?.node || (binding && holdsNoWrite(binding, sibPath.node))) return null;
    const last = lastStatementLevelWrite(sibPath.node, targetName, bound);
    if (!last || !assignmentBindsTarget(last.node, targetName, sibPath.scope)) return null;
    let path = sibPath;
    for (let i = 0; i < last.steps.length; i += 2) {
      path = path.get(last.steps[i]);
      if (last.steps[i + 1] >= 0) path = path[last.steps[i + 1]];
    }
    return !binding || getScopeBinding({ scope: sibPath.scope, name: targetName, path: sibPath }) === binding ? path : null;
  }

  // a preceding IF whose one branch unconditionally HARD-exits (return / throw) is
  // transparent toward its fall-through branch: post-if control came through that branch,
  // so its trailing assignment dominates the use like a same-level sibling
  // (`if (typeof x === "string") { x = 5; } else throw 0; x.at(0)` always sees 5).
  // recursion composes `else if` chains and nested such ifs; the label-immune hard-exit
  // test keeps `break outer` shapes conditional (the break resumes at the use). any write
  // positioned after the found assignment - the branch tail, the exiting branch, later
  // conditionals - is caught by the caller's positional reassignment guard
  function fallThroughBranchPath(sibPath) {
    const { node } = sibPath;
    if (node?.type !== 'IfStatement' || !node.alternate) return null;
    if (nodeAlwaysHardExits(node.alternate)) return sibPath.get('consequent');
    if (nodeAlwaysHardExits(node.consequent)) return sibPath.get('alternate');
    return null;
  }

  // does every statement of a list carry its source span, in source order? a statement the emitter built has
  // none, so a write it holds cannot be placed by position (`statementsHoldingWrites`). one answer per list:
  // a list the emitter changed comes back from the container cache as a new one
  const positionedStatementLists = new WeakMap();
  function statementsPositioned(stmtPaths) {
    let positioned = positionedStatementLists.get(stmtPaths);
    if (positioned === undefined) {
      positioned = stmtPaths.every((each, at) => hasRange(each.node)
        && (at === 0 || stmtPaths[at - 1].node.end <= each.node.start));
      positionedStatementLists.set(stmtPaths, positioned);
    }
    return positioned;
  }

  // the indices below `end` of the statements spanning a write of `binding`, ascending: no other statement can
  // hold the assignment the backward scan looks for, and reading every statement back from each use would cost a
  // long list its length per use. null - read them all - where a write carries no position, or a statement list
  // does not place it: one the emitter built, or a write in no statement's span
  function statementsHoldingWrites(stmtPaths, end, binding) {
    const starts = binding ? writeStartsOf(binding) : null;
    if (!starts || !end || !statementsPositioned(stmtPaths)) return null;
    const from = stmtPaths[0].node.start;
    const to = stmtPaths[end - 1].node.end;
    const holders = [];
    for (const start of starts) {
      if (start < from || start >= to) continue;
      const low = sortedPrefixLength(stmtPaths, each => each.node.start <= start, 0, end) - 1;
      if (start >= stmtPaths[low].node.end) return null;
      // the starts ascend, so the statements holding them do too
      if (holders.at(-1) !== low) holders.push(low);
    }
    return holders;
  }

  function scanStatementsForAssignment(stmtPaths, targetName, binding, depth, end = stmtPaths.length) {
    if (depth > MAX_DEPTH) return null;
    const holders = statementsHoldingWrites(stmtPaths, end, binding);
    for (let at = (holders?.length ?? end) - 1; at >= 0; at--) {
      const sib = stmtPaths[holders ? holders[at] : at];
      const direct = statementAssignmentPath(sib, targetName, binding);
      if (direct) return direct;
      // a plain nested block runs whenever its enclosing statement list does. follow it through
      // the same scan as a guaranteed branch, retaining binding identity and intervening writes.
      const branch = sib?.node?.type === 'BlockStatement' ? sib : sib?.node ? fallThroughBranchPath(sib) : null;
      if (branch) {
        const inner = branch.node.type === 'BlockStatement' ? cachedContainerPaths(branch, 'body') : [branch];
        const hit = scanStatementsForAssignment(inner, targetName, binding, depth + 1);
        if (hit) return hit;
      }
    }
    return null;
  }

  // scan preceding ExpressionStatement siblings within a block-child parent, returning the
  // path of the first AssignmentExpression that re-binds `targetName`. when a candidate hit is
  // found, validate no intermediate sibling reassigns the binding (`f = X; if (cond) f = Y;
  // f.use()`): the intermediate `if-f=Y` may have rebound `f` to a different shape, so the
  // candidate's RHS no longer represents the value at the use site. bail to null so the caller
  // falls back to the declared type. without this, narrowing unsoundly picks the FIRST preceding
  // match and ignores conditional shadowing
  function findPrecedingSiblingAssignment({ parent, currentKey, targetName, binding, varPath }) {
    const hit = scanStatementsForAssignment(cachedContainerPaths(parent, 'body'), targetName, binding, 0, currentKey);
    return hit && !assignmentOverwrittenBefore(binding, hit, varPath) ? hit : null;
  }

  // the statement holding the use runs its statement-level writes completed ahead of the use first
  // (`const { a } = (x = 1, o), b = x.at(0)`) - the same as a preceding sibling holding them would
  function findOwnStatementAssignment({ current, targetName, binding, varPath }) {
    if (!hasRange(varPath.node)) return null;
    const hit = statementAssignmentPath(current, targetName, binding, varPath.node.start);
    return hit && !assignmentOverwrittenBefore(binding, hit, varPath) ? hit : null;
  }

  // a write positioned between the assignment and the use - the binding's own initializer included
  // (`declaratorInitRunsWithin`) - or one placed above the assignment that runs after it all the same
  // (`writeRunsPastRanked`), replaces the value it installed
  function assignmentOverwrittenBefore(binding, hit, varPath) {
    return hasReassignmentBetween(binding, hit.node.end, varPath.node?.start)
      || declaratorInitRunsWithin(binding, hit.node.end, varPath.node?.start)
      || !!binding.constantViolations?.some(write => writeRunsPastRanked(write, hit.node, varPath));
  }

  // `for (x = R; ...) { use x; }` - the init slot's AssignmentExpression runs before ANY
  // iteration body, so a use inside the body is preceded by the init assignment. sibling-scan
  // only covers block bodies; without this branch, for-init reassignments slip past and the
  // narrow-by-assignment falls back to the unrefined declared type.
  // for-UPDATE slot (`for (w = R1; cond; w = R2) { use w }`) reassigns the binding on every
  // iteration after the first - the body's narrow can no longer trust init's RHS for iter 2+.
  // `hasReassignmentBetween` over (init.end, body.start) catches both an `=` AE in `.update`
  // and any other rebind shape (`++`, `+=`, destructure-LHS)
  function findForInitAssignment(parent, currentKey, targetName, binding) {
    if (!t.isForStatement(parent.node) || currentKey !== 'body') return null;
    const { init, body } = parent.node;
    if (!init || !t.isAssignmentExpression(init)) return null;
    if (!assignmentBindsTarget(init, targetName, parent.scope)) return null;
    if (binding && hasReassignmentBetween(binding, init.end, body?.start)) return null;
    return parent.get('init');
  }

  // walk varPath's ancestors looking for an assignment or update at a preceding-sibling statement
  // that's GUARANTEED to have run before varPath. unlike `findLastStraightLineAssignment`,
  // which insists on straight-line reachability all the way to the binding's var-scope, this
  // accepts assignments in any enclosing block of the use site - those are guaranteed because
  // the use site is in the same control-flow path. starts at the closest block-child ancestor
  // and walks outward until the binding's declaration scope
  function findPrecedingBlockAssignment(binding, varPath) {
    if (!binding.constantViolations?.length) return null;
    // a captured-function reassignment can run between the preceding assignment and the use, so the
    // assignment-literal narrow is not safe to keep - mirror discriminantGuardApplies / narrow-by-guards
    if (violationInCapturedFunction(binding.constantViolations, binding.scope.path)) return null;
    // the same evaluation-order rule the straight-line lane applies: a write in a slot that runs
    // ahead of the use's own is not ranked by the sibling walk below either
    if (anyWriteOutrunsUse(binding.constantViolations.map(v => v.node), varPath)) return null;
    const targetName = bindingTargetName(binding, varPath);
    if (!targetName) return null;
    const limit = scopeNode(binding.scope);
    // the READ side of the same rule: a use in a deferred context below the binding's scope - a
    // closure invoked after later outer reassignments, an instance field initializer run at `new`-time -
    // is not preceded by anything positionally; a body run at its immediate invocation is
    if (readRunsDeferredWithin(varPath, limit)) return null;
    // loop back-edge: an assignment in an enclosing block OUTSIDE the loop is stale from iteration 2
    // once the loop body reassigns the binding on the back-edge - degrade to generic
    if (bindingCrossesLoopBackEdge(varPath, binding)) return null;
    for (let current = varPath; current?.parentPath; current = current.parentPath) {
      const parent = current.parentPath;
      if (isBlockChildPath(parent, current)) {
        const hit = findOwnStatementAssignment({ current, targetName, binding, varPath })
          ?? findPrecedingSiblingAssignment({ parent, currentKey: current.key, targetName, binding, varPath });
        if (hit) return hit;
      }
      const forInit = findForInitAssignment(parent, current.key, targetName, binding);
      if (forInit) return forInit;
      if (parent.node === limit) return null;
    }
    return null;
  }

  // Collect own properties with a known key whose value is a
  // primitive literal (string / number) - the RHS projection used to discriminate which
  // union branch the assignment shape commits to. Spreads and unknown keys erase earlier
  // facts; an explicit key after them establishes a new value.
  function collectObjectLiteralProps(rhs, scope) {
    const literals = new Map();
    for (const p of rhs.properties) {
      if (!p) continue;
      const key = p.computed ? resolveComputedKeyName(p.key, scope) : p.key ? getKeyName(p.key) : null;
      if (key === null) {
        // A spread or an unknown key may replace any field seen so far.
        literals.clear();
        continue;
      }
      const value = literalExactValue(p.value);
      if (value === null) literals.delete(key);
      else literals.set(key, value);
    }
    return literals;
  }

  // shared narrowing pipeline: flatten nested-union branches first so `type Outer = (X|Y)`
  // aliases surface inner branches at the top level; filter by `predicate`; assemble.
  // baseline for the all-pass check is the FLATTENED branch count - using `aliased.types.length`
  // (the pre-flatten outer-union count) would false-positive `type Outer = (X|Y) | (Z|W)`
  // (outer length 2) when 2 of 4 inner branches survive. preserves accumulated type-param
  // substitutions through the narrowed result - without applying subst, `T[]` inside a
  // surviving branch of `type Foo<T> = { kind: 'a'; val: T[] } | ...` would stay unresolved
  // and downstream dispatch would see Array(null) instead of Array<string>
  function narrowUnionWithPredicate(aliased, subst, scope, predicate) {
    const flattened = flattenUnionBranches(aliased.types, scope);
    const filtered = flattened.filter(predicate);
    if (!filtered.length || filtered.length === flattened.length) return null;
    const narrowed = filtered.length === 1
      ? unwrapTypeAnnotation(filtered[0])
      : { type: aliased.type, types: filtered };
    return applySubst(narrowed, subst);
  }

  // narrow a union annotation by inspecting the variable's last preceding `=` assignment:
  // when the RHS is an ObjectExpression whose literal-property values uniquely match one
  // branch's literal-typed members, narrow to that branch. mirrors TS's flow-sensitive
  // "narrowing by assignment" so post-mutation accesses see the new shape rather than the
  // declared union. permissive: branches with non-literal members or missing RHS keys pass
  // through, single-branch result wins
  function narrowUnionByAssignmentLiteral(varPath, annotation, scope) {
    const binding = getScopeBinding({ scope: varPath.scope, name: varPath.node?.name, path: varPath });
    if (!binding) return null;
    const lastAssign = findPrecedingBlockAssignment(binding, varPath);
    const rhs = lastAssign?.node?.right;
    if (rhs?.type !== 'ObjectExpression') return null;
    const { node: aliased, subst } = followTypeAliasChain(unwrapTypeAnnotation(annotation), scope);
    if (!isUnionType(aliased)) return null;
    const rhsLiterals = collectObjectLiteralProps(rhs, lastAssign.scope);
    if (rhsLiterals.size === 0) return null;
    return narrowUnionWithPredicate(aliased, subst, scope, branch => branchMatchesLiterals(branch, rhsLiterals, scope));
  }

  // a union branch survives if every literal-typed member with a key present in `rhsLiterals`
  // matches the projected RHS value. members with non-literal types / missing RHS keys /
  // unresolvable types pass through (permissive; same convention as discriminant narrow)
  function branchMatchesLiterals(branch, rhsLiterals, scope) {
    const members = getTypeMembers({ objectType: unwrapTypeAnnotation(branch), scope });
    if (!members) return true;
    for (const m of members) {
      if (m.type !== 'TSPropertySignature' || m.computed) continue;
      const memberType = m.typeAnnotation && unwrapTypeAnnotation(m.typeAnnotation);
      if (memberType?.type !== 'TSLiteralType') continue;
      const expected = literalExactValue(memberType.literal);
      const keyName = getKeyName(m.key);
      if (expected === null || keyName === null || !rhsLiterals.has(keyName)) continue;
      if (rhsLiterals.get(keyName) !== expected) return false;
    }
    return true;
  }

  function narrowDiscriminatedUnion(objectPath, annotation, scope, member) {
    // cheap early exit before `followTypeAliasChain` spins up the alias walker
    const targetKey = pathKey(unwrapRuntimeExpr(objectPath.node), objectPath.scope);
    if (!targetKey) return null;
    const { node: aliased, subst } = followTypeAliasChain(annotation, scope);
    if (!isUnionType(aliased)) return null;
    const readKey = typeof member === 'string' ? `${ targetKey }.${ fieldSegment(member) }` : null;
    const ctx = buildDiscriminantContext(objectPath, targetKey, readKey);
    const guards = findDiscriminantGuards(objectPath, targetKey, ctx);
    if (!guards.length) return null;
    // permissive: branches with unresolvable discriminant members pass through
    const narrowed = narrowUnionWithPredicate(aliased, subst, scope, branch => branchMatchesGuards(branch, guards, scope));
    return narrowed && { annotation: narrowed, values: ctx.values };
  }

  // recursively expand alias chains that resolve to unions so each inner branch appears
  // at the top-level filter list. non-union branches push the RESOLVED alias body (with
  // accumulated subst applied) rather than the raw ref - that way `type N = null; type
  // Outer = Inner | N` surfaces N as `TSNullKeyword` to the downstream `NULLISH_BRANCH_TYPES`
  // filter instead of as a `TSTypeReference` the filter doesn't recognise.
  // `applySubst` is null-safe (`type-subst.js`) so non-generic aliases pay no extra alloc.
  // cycle protection: `visited` tracks already-expanded UnionType node identities;
  // cyclic alias chains (`type A = B | C; type B = A`) resolve B and C both to the same
  // UnionType identity, and re-expanding it would recurse forever. on hit, push the raw
  // ref so the downstream filter sees an un-expanded TypeReference and bails permissively
  // expansions a cycle cut contributed to - never promoted to the black set (see below)
  const cutTaintedExpansions = new WeakSet();
  // `visited` is the GREY set - unions open ABOVE this descent, dropped on the way out. only that
  // scoping tells a real cycle from a sibling: a set that merely grows leaves the second branch
  // reaching the SAME union alias unflattened, and a discriminant then reads a union where it expects
  // a member. `expanded` is the BLACK set - unions already flattened on this walk, so a shared branch
  // is expanded once instead of re-descended per reference. both are keyed on the resolved union node:
  // the recursion runs on that node's OWN types and each caller applies its own `subst` afterwards, so
  // the expansion itself carries no substitution and one entry serves every reference to it
  function flattenUnionBranches(types, scope, keepCycles = true, visited = new Set(), expanded = new Map()) {
    const out = [];
    const pushed = new Set();
    // an expansion that had to CUT a cycle carries a branch left unflattened only because its target
    // was open above THIS descent. that answer is true here and nowhere else, so it must not reach the
    // black set - a later reference from outside the cycle would inherit a cut that never applied to it
    let cutCycle = false;
    function take(node) {
      // a union is a SET of types, so the same branch reaching `out` twice adds nothing - dropping it
      // keeps `A | A` the size of `A` instead of doubling per nesting level. identity is the whole
      // test: a substituted branch is a fresh node and stays, which is right - it is a different type
      if (pushed.has(node)) return;
      pushed.add(node);
      out.push(node);
    }
    for (const branch of types) {
      const { node: resolved, subst } = followTypeAliasChain(unwrapTypeAnnotation(branch), scope);
      if (!isUnionType(resolved)) {
        take(applySubst(resolved, subst));
        continue;
      }
      if (visited.has(resolved)) {
        if (keepCycles) take(branch);
        cutCycle = true;
        continue;
      }
      let inners = expanded.get(resolved);
      if (!inners) {
        visited.add(resolved);
        try {
          inners = flattenUnionBranches(resolved.types, scope, keepCycles, visited, expanded);
          if (cutTaintedExpansions.has(inners)) cutCycle = true;
          else expanded.set(resolved, inners);
        } finally {
          visited.delete(resolved);
        }
      }
      for (const inner of inners) take(applySubst(inner, subst));
    }
    if (cutCycle) cutTaintedExpansions.add(out);
    return out;
  }

  // a branch survives discriminant filtering when every guard's expected value agrees with
  // the branch's literal-typed member at the same key. nullish-keyword branches (`null`,
  // `undefined`, `void`) are excluded outright -- runtime evaluation of any property-
  // access guard (`x.kind === 'a'`) would TypeError before the comparison, so the branch
  // is unreachable in the guarded scope. non-literal / unresolvable members pass through
  // permissively (matches the existing precedent for unknown member types)
  function branchMatchesGuards(branch, guards, scope) {
    const unwrapped = unwrapTypeAnnotation(branch);
    if (NULLISH_BRANCH_TYPES.has(unwrapped?.type)) return false;
    return guards.every(guard => guardMatchesBranchMember(guard, unwrapped, scope));
  }

  function guardMatchesBranchMember(guard, objectType, scope) {
    // walk the guard's field path hop by hop; an unresolvable hop passes permissively,
    // matching the single-hop precedent for unknown member types
    let current = objectType;
    for (const field of guard.fieldPath) {
      const memberType = findTypeMember({ objectType: current, key: field, scope });
      if (!memberType) return true;
      current = followTypeAliasChain(unwrapTypeAnnotation(memberType), scope).node;
    }
    const literal = current?.type === 'TSLiteralType' ? literalExactValue(current.literal) : null;
    return literal === null || guardAcceptsLiteral(guard, literal);
  }

  return {
    flattenUnionBranches,
    findPrecedingBlockAssignment,
    narrowUnionByAssignmentLiteral,
    narrowDiscriminatedUnion,
  };
}
