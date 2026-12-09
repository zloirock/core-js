// the structural identity the AST engine is held to, shared by the no-op roundtrip gate
// and the babel-baseline comparator. ignored as FORMATTING: positions, the literal `raw`
// spelling (a divergence THERE is a printed-byte defect no tree compare can own - the node
// builders keep `raw` trustworthy instead, and only where it is needed), paren nodes (value
// AND type level - the printer normalizes to the minimal structural set), statement-list
// `EmptyStatement`s (semantics-free in a LIST; a loop's empty BODY is a node field and
// survives), ordinary property shorthand, nested-sequence grouping
// (`(a, (b, c))` == `(a, b, c)` - babel's generator flattens it on reprint), and a sealed
// chain under an OPTIONAL continuation (`(a?.b)?.()` == `a?.b?.()` - runtime-equal for
// every nullish split, and babel prints the unsealed spelling; a seal under a NON-optional
// continuation stays load-bearing and IS compared). `directive` stays - a re-quoted
// prologue with escapes would change which directives the block carries
// Statement lists split comma declarations and expression statements without moving
// effects across a statement or scope boundary. Generated var lists without initializers
// have no evaluation order; their declarations sort before names are canonicalized.
// the MINTED names (`_ref3`, `_unused5`) number by emission order, which the two legs reach
// differently once any earlier statement differs - the number is formatting, the binding is what
// is compared. One map spans the program, so statement splits cannot erase reference identity.
// Only declared bindings and their references rename; property names and free names stay exact.
import { isDeepStrictEqual } from 'node:util';
import { coreJSImports, coreJSSourceFilter, isTypeOnlyModuleNode, moduleSpecifiers } from './phase-imports.mjs';
import { extractPluginOptions, fixtureAllowsModuleFallback, parseFixtureOrNull } from './fixture-lang.mjs';
import { traverse } from 'estree-toolkit';
import { unwrapRuntimeExpr } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { buildOffsetToLine, disableDirectiveAnchors, isLineBoundDisableDirective, parseDisableDirectives } from '../../packages/core-js-polyfill-provider/helpers/source-scan.js';

const ESLINT_LINE_DIRECTIVE = /^\s*eslint-disable-(?:next-)?line\b/u;
const PURE_ANNOTATION = /^\s*[#@]__PURE__\s*$/u;
const NO_SIDE_EFFECTS = /^\s*[#@]__NO_SIDE_EFFECTS__\s*$/u;
// These constructs keep their operand positions when a call within one operand is lowered.
const FIXTURE_SLOT_HOSTS = new Set([
  'ArrayExpression',
  'ArrowFunctionExpression',
  'AssignmentExpression',
  'AssignmentPattern',
  'BinaryExpression',
  'DoWhileStatement',
  'ForStatement',
  'FunctionDeclaration',
  'FunctionExpression',
  'IfStatement',
  'LogicalExpression',
  'MemberExpression',
  'ObjectExpression',
  'Property',
  'SwitchCase',
  'SwitchStatement',
  'WhileStatement',
]);
const MINTED_NAME = /^_(?:ref|unused)\d*$/;
let mintedNames = null;
let mintedBindings = null;

// Comments are a separate parser channel. Block indentation can reflow; text, kind,
// multiplicity and order still participate in fixture comparison.
function commentText(comment) {
  return comment.type === 'Block' ? comment.value.replaceAll(/\n[\t ]*/g, '\n') : comment.value;
}
export function commentSignature(comments) {
  return comments.map(comment => [comment.type, commentText(comment)]);
}
function canonicalMinted(node) {
  const binding = mintedBindings?.get(node);
  if (!binding) return node.name;
  if (!mintedNames.has(binding)) mintedNames.set(binding, `${ node.name.replace(/\d+$/, '') }#${ mintedNames.size }`);
  return mintedNames.get(binding);
}

// Declarations, defaults and assignments can give an anonymous function or class its .name.
function namesFunction({ key, parent }) {
  if (key === 'id' && parent.type !== 'VariableDeclarator') return true;
  const value = unwrapRuntimeExpr(key === 'id' ? parent.init : key === 'left' ? parent.right : null);
  return value?.type === 'ArrowFunctionExpression'
    || ((value?.type === 'FunctionExpression' || value?.type === 'ClassExpression') && !value.id);
}

// A roundtrip has no generated names. Only a host comparison supplies the original input.
export function strip(node, source) {
  if (node?.type !== 'Program' || source === undefined || source.includes('\\u')) return stripNode(node);
  const authored = new Set(source.match(/_(?:ref|unused)\d*/gu));
  const publicIds = node.body.filter(item => item.type === 'ExportNamedDeclaration' && item.declaration)
    .flatMap(({ declaration }) => declaration.declarations?.map(item => item.id) ?? [declaration.id]).filter(Boolean);
  let observable = false;
  mintedNames = new Map();
  const bindings = new WeakMap();
  try {
    try {
      traverse(node, {
        $: { scope: true },
        WithStatement() { observable = true; },
        Identifier(path) {
          if (path.node.name === 'eval') observable = true;
          if (!MINTED_NAME.test(path.node.name) || authored.has(path.node.name)) return;
          const binding = path.scope.getBinding(path.node.name);
          if (!binding || bindings.has(binding.identifierPath.node)) return;
          const id = binding.identifierPath.node;
          if (publicIds.some(item => item.start <= id.start && id.end <= item.end)
            || namesFunction(binding.identifierPath) || binding.constantViolations.some(namesFunction)) return;
          for (const site of [binding.identifierPath, ...binding.references, ...binding.constantViolations]) {
            bindings.set(site.node, binding);
          }
        },
      });
      if (!observable) mintedBindings = bindings;
    } catch {
      // Scope crawling does not support every TS signature. Keep all names exact on failure.
    }
    return stripNode(node);
  } finally {
    mintedNames = null;
    mintedBindings = null;
  }
}

function sequenceItems(expressions) {
  return expressions.flatMap(item => {
    const expression = peelSpelling(item);
    return expression?.type === 'SequenceExpression' ? sequenceItems(expression.expressions) : [item];
  });
}

// Only statement lists may split. A for head, unbraced body and a callee keep their shape.
function statementList(nodes) {
  return nodes.filter(item => item?.type !== 'EmptyStatement').flatMap(node => {
    if (node.type === 'VariableDeclaration') {
      if (node.kind === 'var' && node.declarations.every(item => !item.init && mintedBindings?.has(item.id))) {
        return [{ ...node, declarations: node.declarations.toSorted((a, b) => a.id.name.localeCompare(b.id.name, 'en')) }];
      }
      return node.declarations.map(declaration => ({ ...node, declarations: [declaration] }));
    }
    const expression = node.type === 'ExpressionStatement' && !node.directive && peelSpelling(node.expression);
    return expression?.type === 'SequenceExpression'
      ? sequenceItems(expression.expressions).map(item => ({ ...node, expression: item }))
      : [node];
  });
}

function stripNode(node) {
  while (node?.type === 'ParenthesizedExpression') node = node.expression;
  while (node?.type === 'TSParenthesizedType') node = node.typeAnnotation;
  if (Array.isArray(node)) return node.filter(item => item?.type !== 'EmptyStatement').map(item => strip(item));
  if (node && typeof node === 'object') {
    if (node.type === 'SequenceExpression') {
      return { expressions: sequenceItems(node.expressions).map(item => strip(item)), type: 'SequenceExpression' };
    }
    // spelling-normalization loop, to a fixed point (a lift can expose the other):
    // `new ((f || g)<string>)()` == `new ((f || g))<string>()` - the instantiation is
    // type-level spelling, babel hoists its arguments onto the call/new host; and a sealed
    // chain under an OPTIONAL continuation unseals (see the header)
    for (let normalized = true; normalized;) {
      normalized = false;
      if ((node.type === 'CallExpression' || node.type === 'NewExpression' || node.type === 'TaggedTemplateExpression') && !node.typeArguments) {
        const key = node.type === 'TaggedTemplateExpression' ? 'tag' : 'callee';
        let target = node[key];
        while (target?.type === 'ParenthesizedExpression') target = target.expression;
        if (target?.type === 'TSInstantiationExpression') {
          node = { ...node, [key]: target.expression, typeArguments: target.typeArguments ?? target.typeParameters };
          normalized = true;
          continue;
        }
      }
      if ((node.type === 'CallExpression' || node.type === 'MemberExpression') && node.optional) {
        const key = node.type === 'CallExpression' ? 'callee' : 'object';
        let target = node[key];
        while (target?.type === 'ParenthesizedExpression') target = target.expression;
        if (target?.type === 'ChainExpression') {
          node = { ...node, [key]: target.expression };
          normalized = true;
        }
      }
    }
    const out = {};
    for (const key of Object.keys(node).sort()) {
      if (key === 'start' || key === 'end' || key === 'loc' || key === 'range' || key === 'raw' || key === 'shorthand') continue;
      const value = Array.isArray(node[key]) && (key === 'body' || node.type === 'SwitchCase' && key === 'consequent')
        ? statementList(node[key]) : node[key];
      if (node.type === 'TemplateElement' && key === 'value') {
        // A tag observes the template's raw spelling even when the cooked strings match.
        out[key] = { cooked: value.cooked, raw: value.raw };
        continue;
      }
      if (node.type === 'ObjectExpression' && key === 'properties') {
        out[key] = value.map(property => {
          const result = strip(property);
          if (property.type === 'Property' && property.kind === 'init' && !property.shorthand && !property.method && !property.computed
            && (property.key.name ?? property.key.value) === '__proto__') result.protoSetter = true;
          return result;
        });
        continue;
      }
      out[key] = key === 'name' && node.type === 'Identifier' ? canonicalMinted(node) : strip(value);
    }
    return out;
  }
  if (typeof node === 'bigint') return `${ node }n`;
  return node;
}

// Cross-emitter reprints can split declarations or insert a prologue. A fixture comment
// still belongs to the same authored statement. A raw printer roundtrip also preserves
// expression slots, which commentPlacements checks below.
function fixtureCommentPlacements(program, code, comments, context, record = false) {
  if (!comments.length) return [];
  const { id: filename, imports, isCoreJS, names, entry, hasZero, authoredShapes, argumentComments, authoredHosts } = context;
  let loaders;
  function visible(node) {
    if (node.type === 'EmptyStatement') return false;
    const call = node.expression;
    if (entry && !hasZero && call?.type === 'Literal' && call.value === 0) return false;
    const specifier = node.type === 'ImportDeclaration' && !isTypeOnlyModuleNode(node) ? node.source.value
      : call?.type === 'CallExpression' && call.callee?.name === 'require' ? call.arguments[0]?.value : null;
    if (typeof specifier === 'string' && isCoreJS(specifier) && (entry || !imports.has(specifier))
      && (!call || (loaders ??= new Set(moduleSpecifiers(program, filename))).has(call.arguments[0]))) return false;
    if (node.type !== 'VariableDeclaration') return true;
    return node.declarations.some(({ id, init }) => init || id.type !== 'Identifier' || !MINTED_NAME.test(id.name) || names.has(id.name));
  }
  const tokens = maskComments(code, comments);
  const shapes = new WeakMap();
  const lists = [];
  const patterns = [];
  const calls = [];
  const callAt = new Map();
  const functionAt = new Map();
  let functions = 0;
  function visit(spelling) {
    const node = peelSpelling(spelling);
    if (node.type === 'CallExpression' || node.type === 'NewExpression') {
      // A PURE annotation can precede the call or parentheses around that whole call.
      for (let layer = spelling; ; layer = layer.expression) {
        if (!callAt.has(layer.start)) callAt.set(layer.start, calls.length);
        if (layer === node) break;
      }
      calls.push(node);
    } else if (node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression' || node.type === 'ArrowFunctionExpression') {
      // Parentheses around the function keep the annotation on it. A surrounding
      // sequence or conditional has a different start and cannot carry that annotation.
      for (let layer = spelling; ; layer = layer.expression) {
        functionAt.set(layer.start, functions);
        if (layer === node) break;
      }
      functions++;
    }
    if (node.type === 'ObjectPattern' && node.properties.length > 1
      || node.type === 'ArrayPattern' && node.elements.length > 1) patterns.push(node);
    const body = node.type === 'SwitchCase' ? node.consequent : node.body;
    if (Array.isArray(body) && ['Program', 'StaticBlock', 'BlockStatement', 'SwitchCase'].includes(node.type)) {
      const statements = body.filter(visible).flatMap(statement => {
        const declaration = statement.declaration ?? statement;
        if (declaration.type === 'VariableDeclaration' && declaration.declarations.length > 1) return declaration.declarations;
        const expression = statement.type === 'ExpressionStatement' && peelSpelling(statement.expression);
        return expression?.type === 'SequenceExpression' ? sequenceItems(expression.expressions) : [statement];
      });
      lists.push({ node, statements });
    } else if (node.type === 'ConditionalExpression') {
      lists.push({ node, statements: [node.test, node.consequent, node.alternate] });
    } else if (node.type === 'ForStatement') {
      const { init, test, update } = node;
      lists.push({ node: { start: node.start, end: node.body.start }, statements: [init, test, update].filter(Boolean) });
      const items = init?.declarations ?? peelSpelling(init)?.expressions;
      if (items) lists.push({ node: init, statements: items });
    }
    for (const [, child] of placementChildren(node, false)) visit(child);
  }
  visit(program);
  const whitespace = /\s*/uy;
  const occurrences = new Map();
  return comments.map(comment => {
    const list = lists.findLast(({ node }) => node.start <= comment.start && comment.end <= node.end) ?? lists[0];
    const index = list.statements.findIndex(statement => statement.end > comment.start);
    const owner = index === -1 ? list.statements.length : index;
    const previous = list.statements[owner - 1];
    const next = list.statements[owner];
    const sameLineNext = next && comment.end <= next.start && !/[\n\r;\u{2028}\u{2029}]/u.test(tokens.slice(comment.end, next.start));
    const trailing = previous && (!next || comment.end <= next.start) && !sameLineNext && !/[\n\r\u{2028}\u{2029}]/u.test(code.slice(previous.end, comment.start));
    const placement = [lists.indexOf(list), trailing ? owner - 1 : owner];
    if (isLineBoundDisableDirective(comment.value)) return placement;
    const text = commentText(comment);
    const occurrence = occurrences.get(text) ?? 0;
    occurrences.set(text, occurrence + 1);
    const commentId = `${ occurrence }:${ text }`;
    if (record) authoredHosts.set(commentId, new Set());
    const hosts = authoredHosts.get(commentId);
    for (let node = hosts && program; node;) {
      const children = placementChildren(node);
      const inner = children.find(([, child]) => child.start <= comment.start && comment.end <= child.end);
      if (FIXTURE_SLOT_HOSTS.has(node.type)) {
        if (record) hosts.add(node.type);
        else if (hosts.has(node.type)) {
          // A change on either side of the gap can rewrite a whole subtree. The
          // owning operand and its separator still identify the same source position.
          const prev = children.findLast(([, child]) => child.end <= comment.start);
          const nextChild = children.find(([, child]) => child.start >= comment.end);
          const separator = !inner && prev && nextChild ? placementSeparator(node, tokens, prev[1].end, comment.start) : '';
          placement.push([node.type, inner?.[0] ?? [prev?.[0], nextChild?.[0], separator]]);
        }
      }
      node = inner?.[1];
    }
    if (comment.value.startsWith('!') || /@(?:license|preserve)\b/iu.test(comment.value) || /[#@]__NO_SIDE_EFFECTS__/u.test(comment.value)) {
      placement.push('header', comment.end <= program.body[0]?.start, program.body.filter(node => node.end <= comment.start && !visible(node)).length);
    }
    const annotated = PURE_ANNOTATION.test(comment.value) ? callAt : NO_SIDE_EFFECTS.test(comment.value) ? functionAt : null;
    if (annotated) {
      whitespace.lastIndex = comment.end;
      whitespace.test(tokens);
      placement.push('annotation', annotated.get(whitespace.lastIndex) ?? -1);
    }
    // A lowered empty instance call has only its receiver. Babel may leave a
    // trailing comment just outside the closing parenthesis, including inside another call.
    let emptyTail;
    if (!record && argumentComments.get(commentId) === 0) {
      let before = comment.start;
      while (before && /\s/u.test(tokens[before - 1])) before--;
      emptyTail = calls.findLast(item => item.arguments.length === 1 && peelSpelling(item.callee).property?.name === 'call'
        && item.arguments[0].end <= comment.start && (comment.end < item.end || item.end === before));
    }
    const call = emptyTail || calls.findLast(item => {
      if (item.end <= comment.end || item.arguments.some(arg => !(arg.end <= comment.start || comment.end <= arg.start))) return false;
      const member = peelSpelling(item.callee);
      if (member.end <= comment.start) return true;
      return (record && member.object
        || argumentComments.get(commentId) === 0 && member.property?.name === 'call')
        && member.object.end <= comment.start && comment.end <= member.property.start;
    });
    // The opening parenthesis separates a comment on the callee from a comment
    // inside its arguments, including an empty argument list.
    if (emptyTail) placement.push('empty-call-tail', calls.indexOf(emptyTail));
    else if (call && record) argumentComments.set(commentId, call.arguments.length);
    else if (call && argumentComments.has(commentId)) {
      const open = tokens.indexOf('(', call.typeArguments?.end ?? call.callee.end);
      const receiverOnly = argumentComments.get(commentId) === 0 && call.arguments.length === 1 && peelSpelling(call.callee).property?.name === 'call';
      if (receiverOnly && comment.end <= open) placement.push('callee');
      else if (open !== -1 && open < comment.start) {
        placement.push('arguments', calls.indexOf(call), argumentGap(call, tokens, comment.start));
      }
    }
    if (!call && !record && argumentComments.has(commentId)) {
      whitespace.lastIndex = comment.end;
      whitespace.test(tokens);
      if (callAt.has(whitespace.lastIndex)) placement.push('callee');
    }
    for (let node = next; node && node.start < comment.start && comment.end < node.end;) {
      if (!shapes.has(node)) shapes.set(node, JSON.stringify(stripNode(node)));
      const shape = shapes.get(node);
      if (record) authoredShapes.add(shape);
      else if (authoredShapes.has(shape)) {
        // Keep the full path within the operand when a declaration or sequence splits.
        // Identical subtrees can occur in two different slots of that operand.
        const statement = next.declaration ?? next;
        const operand = statement.type === 'VariableDeclaration' ? statement.declarations[0]
          : statement.type === 'ExpressionStatement' ? peelSpelling(statement.expression) : null;
        const root = operand && operand.start < comment.start && comment.end < operand.end ? operand : next;
        placement.push(root.type, commentPlacement(root, code, comment.start, tokens));
        return placement;
      }
      node = placementChildren(node).find(([, child]) => child.start < comment.start && comment.end < child.end)?.[1];
    }
    const pattern = patterns.findLast(node => node.start < comment.start && comment.end < node.end);
    if (pattern) placement.push((pattern.properties ?? pattern.elements).findIndex(item => item && item.end > comment.start));
    const declaration = next?.declaration ?? next;
    const binding = declaration?.type === 'VariableDeclaration' ? declaration.declarations[0] : declaration;
    if (binding?.type === 'VariableDeclarator') {
      const slot = bindingCommentSlot(binding, tokens, comment.start);
      if (slot) placement.push(slot);
    }
    return placement;
  });
}

// Offsets still index the original source. Only syntax can separate an annotation from its target.
function maskComments(code, comments) {
  const characters = code.split('');
  for (const { start, end } of comments) characters.fill(' ', start, end);
  return characters.join('');
}

// The comma separates trailing trivia of one argument from leading trivia of the next.
function argumentGap(call, tokens, offset) {
  const count = call.arguments.filter(arg => arg.end <= offset).length;
  return count && count < call.arguments.length && tokens.indexOf(',', call.arguments[count - 1].end) >= offset ? `${ count }/before-comma` : count;
}

function bindingCommentSlot(node, tokens, offset) {
  const left = node.type === 'VariableDeclarator' ? node.id
    : node.type === 'AssignmentPattern' || node.type === 'AssignmentExpression' && node.operator === '=' ? node.left : null;
  const right = peelSpelling(node.init ?? node.right);
  if (!left || !right || offset < left.end || offset >= right.start) return '';
  return tokens.indexOf('=', left.end) < offset ? '/after-equals' : '/before-equals';
}

// A sequence or comma declaration can split into statements. Source order also accounts for
// statements inside an earlier operand, such as a callback passed to a call.
function directiveUnits(program, starts, groups) {
  const units = [];
  function visit(node) {
    starts?.push(node.start);
    if (groups) {
      // A line directive can move between members of one statement without
      // changing that statement's coverage.
      const items = node.arguments ?? node.properties ?? node.elements ?? (node.type === 'ClassBody' ? node.body : null);
      if (items?.length > 1) groups.push({ node, items: items.filter(Boolean) });
    }
    const items = node.type === 'VariableDeclaration' ? node.declarations.filter(item => item.init)
      : node.type === 'ExpressionStatement' ? sequenceItems([node.expression]) : [];
    for (const [index, item] of items.entries()) units.push({ node, item, index, length: items.length });
    for (const [, child] of placementChildren(node)) visit(child);
  }
  visit(program);
  return units.sort((a, b) => a.item.start - b.item.start || b.item.end - a.item.end);
}

// A line directive can stay in the same AST gap while losing its target. A generated
// next-line anchor can also preserve that target across a reprint.
function directiveNeighbors({ program, comments }, source) {
  const directives = comments.filter(comment => isLineBoundDisableDirective(comment.value) || ESLINT_LINE_DIRECTIVE.test(comment.value));
  const lint = [];
  if (!directives.length) return { neighbors: [], covered: [], lint };
  const line = buildOffsetToLine(source);
  const disabled = parseDisableDirectives({ comments, offsetToLine: line, firstStmtStart: program.body[0]?.start, ast: program });
  const characters = maskComments(source, comments);
  // A comma declaration or sequence can cross a disabled line when printed as separate statements.
  const coverage = new WeakMap();
  function covers(node) {
    if (!coverage.has(node)) {
      coverage.set(node, disabled === true || !!disabled?.has(line(node.start)) || placementChildren(node).some(([, child]) => covers(child)));
    }
    return coverage.get(node);
  }
  const neighbors = [];
  const groups = [];
  const units = directiveUnits(program, null, groups);
  for (const comment of directives) {
    let before = comment.start - 1;
    let after = comment.end;
    while (before >= 0 && /\s/u.test(characters[before])) before--;
    while (after < characters.length && /\s/u.test(characters[after])) after++;
    const left = before >= 0 ? line(before) : null;
    const right = after < characters.length ? line(after) : null;
    const value = comment.value.trim();
    const trailing = left === line(comment.start);
    const nextLine = right === line(comment.end) + 1;
    if (ESLINT_LINE_DIRECTIVE.test(value)) {
      const following = value.startsWith('eslint-disable-next-line');
      const target = line(comment.end) + Number(following);
      const covered = units.map(({ item }) => line(item.start) <= target && target <= line(item.end));
      lint.push([value, following ? nextLine : trailing, !following && right === line(comment.end), covered]);
    } else {
      const group = groups.findLast(({ node, items }) => node.start < comment.start && comment.end < node.end
        && items.every(item => item.end <= comment.start || comment.end <= item.start));
      neighbors.push({
        value,
        trailing,
        nextLine,
        slot: group && [groups.indexOf(group), group.items.filter(item => item.end <= comment.start).length],
        leftDisabled: disabled === true || !!disabled?.has(left),
        rightDisabled: disabled === true || !!disabled?.has(right),
      });
    }
  }
  const covered = neighbors.length ? units.map(({ item, index, length }) => ({ disabled: covers(item), index, length })) : [];
  return { neighbors, covered, lint };
}

function directiveTargetsAgree(a, actual, b, baseline) {
  const authored = directiveNeighbors(a, actual);
  const other = directiveNeighbors(b, baseline);
  if (!isDeepStrictEqual(authored.lint, other.lint)) return false;
  if (!authored.neighbors.length) return true;
  if (authored.covered.length !== other.covered.length) return false;
  // A generated anchor may extend an opt-out to its enclosing host. Across an actual
  // statement split, each normalized member must still have its original coverage.
  for (const [i, unit] of authored.covered.entries()) {
    const next = other.covered[i];
    if (unit.disabled !== next.disabled && (authored.neighbors.length === other.neighbors.length
      || unit.index !== next.index || unit.length !== next.length)) return false;
  }
  let index = 0;
  for (const expected of other.neighbors) {
    const current = authored.neighbors[index];
    // Text, order and any extra anchors are checked by the fixture comparator below.
    if (current?.value !== expected.value) continue;
    if (authored.neighbors.length === other.neighbors.length && !isDeepStrictEqual(current.slot, expected.slot)) return false;
    if (current.trailing !== expected.trailing && current.leftDisabled !== expected.leftDisabled
      || current.nextLine !== expected.nextLine && current.rightDisabled !== expected.rightDisabled) return false;
    index++;
  }
  return true;
}

// A directive over a sequence protects the same ordered operands after a statement split.
function nextDirectiveTarget(program, code, onSequenceOperand) {
  const starts = [];
  const units = new Map();
  for (const [target, { node, item, index, length }] of directiveUnits(program, starts).entries()) {
    if (node.type !== 'ExpressionStatement') continue;
    if (!index) units.set(node.start, target);
    units.set(item.start, target);
    units.set(peelSpelling(item).start, target);
    if (length > 1) onSequenceOperand?.(item, target);
  }
  starts.sort((left, right) => left - right);
  return offset => {
    const start = starts.find(at => at >= offset) ?? code.length;
    return units.get(start) ?? commentPlacement(program, code, start);
  };
}

export function fixtureOutputsAgree(source, actual, baseline, options, id) {
  const parseOptions = { allowModuleFallback: fixtureAllowsModuleFallback(id, source) };
  function parsed(text) {
    const result = parseFixtureOrNull(id, text, parseOptions);
    if (!result) throw new Error('output does not parse for the fixture compare');
    return result;
  }
  const a = parsed(actual);
  if (actual === baseline) return true;
  const b = parseFixtureOrNull(id, baseline, parseOptions);
  if (!b) {
    // A Babel baseline that parses as valid ESM disagrees with a strict `.cjs`/`.cts` actual output
    // (e.g. SFC `lang=cts` where Babel emits `import` and unplugin emits `require`); genuinely broken
    // baseline syntax must still throw.
    if (!parseOptions.allowModuleFallback && parseFixtureOrNull(id, baseline, { allowModuleFallback: true })) return false;
    throw new Error('output does not parse for the fixture compare');
  }
  const sibling = (options.plugins ?? []).some(plugin => {
    const name = Array.isArray(plugin) ? plugin[0] : plugin;
    return name !== '@core-js' && !(typeof name === 'string' && name.startsWith('@babel/plugin-syntax-'));
  });
  const pluginOptions = extractPluginOptions(options);
  if (sibling) return isDeepStrictEqual(coreJSImports(a.program, id, pluginOptions), coreJSImports(b.program, id, pluginOptions));
  const actualShape = strip(a.program, source);
  if (!isDeepStrictEqual(actualShape, strip(b.program, source))) return false;
  if (!a.comments.length && !b.comments.length) return true;
  if (!directiveTargetsAgree(a, actual, b, baseline)) return false;
  // A reprint may put an ordinary comment on the preceding line or on its own line in
  // the same AST gap. Preserve that exact gap before mapping across statement splits.
  const signatureA = commentSignature(a.comments);
  const signatureB = commentSignature(b.comments);
  const matchingGaps = isDeepStrictEqual(signatureA, signatureB)
    && isDeepStrictEqual(commentPlacements(a.program, actual, a.comments), commentPlacements(b.program, baseline, b.comments));
  function hasTarget(value) {
    return PURE_ANNOTATION.test(value) || NO_SIDE_EFFECTS.test(value);
  }
  if (matchingGaps && a.comments.every(comment => !hasTarget(comment.value))) return true;
  const input = parsed(source);
  const context = {
    id,
    imports: new Set(coreJSImports(input.program, id, pluginOptions)),
    isCoreJS: coreJSSourceFilter(pluginOptions),
    names: new Set(),
    entry: pluginOptions?.method === 'entry-global',
    hasZero: false,
  };
  context.authoredShapes = new Set();
  context.authoredHosts = new Map();
  context.argumentComments = new Map();
  function collect(node) {
    if (node.type === 'Identifier') context.names.add(node.name);
    if (node.type === 'ExpressionStatement' && node.expression.value === 0) context.hasZero = true;
    for (const [, child] of placementChildren(node)) collect(child);
  }
  collect(input.program);
  // A rewrite can change the surrounding statement while preserving a call or binding inside it.
  fixtureCommentPlacements(input.program, source, input.comments, context, true);
  function entries({ program, comments }, code) {
    const placements = fixtureCommentPlacements(program, code, comments, context);
    return commentSignature(comments).map((comment, index) => matchingGaps && !hasTarget(comment[1]) ? comment : [...comment, ...placements[index]]);
  }
  const authored = entries(a, actual);
  const expected = entries(b, baseline);
  if (isDeepStrictEqual(authored, expected)) return true;
  // Babel can add a next-line marker when it reprints an opt-out. A verbatim pass-through
  // must still match each authored comment and its statement, including authored opt-outs.
  if (actual.replaceAll('\r\n', '\n') !== source.trim().replaceAll('\r\n', '\n') || input.comments.every(comment => !comment.value.includes('core-js-disable-'))) return false;
  // Parentheses can disappear around the protected operand. Locate the next syntax node
  // on each printed tree so the marker still selects that operand after reformatting.
  const offsetToLine = buildOffsetToLine(actual);
  const disabledLines = parseDisableDirectives({ comments: a.comments, offsetToLine, firstStmtStart: a.program.body[0]?.start, ast: a.program });
  const directiveGaps = new Set();
  const inputTarget = nextDirectiveTarget(a.program, actual, (item, target) => {
    if (disabledLines === true || disabledLines?.has(offsetToLine(item.start))) directiveGaps.add(target);
  });
  const outputTarget = nextDirectiveTarget(b.program, baseline);
  for (const comment of a.comments) if (comment.value.trim() === 'core-js-disable-next-line') directiveGaps.add(inputTarget(comment.end));
  // A reprint may add a leading marker to the statement that owns a disabled source read.
  for (const host of disableDirectiveAnchors({ ast: a.program, disabledLines, offsetToLine, isLed: () => false })) {
    directiveGaps.add(inputTarget(host.start));
  }
  let index = 0;
  for (const [position, item] of expected.entries()) {
    const marker = item[0] === 'Line' && item[1].trim() === 'core-js-disable-next-line';
    const target = marker && outputTarget(b.comments[position].end);
    if (isDeepStrictEqual(item, authored[index]) && (!marker || target === inputTarget(a.comments[index].end))) index++;
    else if (!marker || !directiveGaps.has(target)) return false;
  }
  return index === authored.length;
}

// where each comment sits: the path of child slots from the program to the innermost node holding
// it, and how many of that node's children close ahead of it - the comment-channel half of the
// identity above, which the signature alone cannot see: a print that flushes a comment out of a call's
// argument list keeps its text, kind and order and moves it onto the next statement, a line-bound
// directive included. the skips are the structural ones: a paren node is spelling, so a node is
// entered by the span of what it wraps, and a list's `EmptyStatement` takes no index. a comment
// closing a statement ahead of its `;` sits after the statement - the terminator is the only token
// between them, and a print may spell it ahead of the comment
export function commentPlacements(program, source, comments) {
  if (!comments.length) return [];
  const tokens = maskComments(source, comments);
  return comments.map(comment => commentPlacement(program, source, comment.start, tokens));
}

const PLACEMENT_SKIPPED_KEYS = new Set(['start', 'end', 'loc', 'range', 'raw', 'type']);

function peelSpelling(node) {
  while (node?.type === 'ParenthesizedExpression' || node?.type === 'TSParenthesizedType') {
    node = node.type === 'ParenthesizedExpression' ? node.expression : node.typeAnnotation;
  }
  return node;
}

function placementChildren(node, normalize = true) {
  const children = [];
  for (const [key, value] of Object.entries(node)) {
    if (PLACEMENT_SKIPPED_KEYS.has(key)) continue;
    if (Array.isArray(value)) {
      let index = 0;
      for (const item of value) {
        if (typeof item?.type === 'string' && item.type !== 'EmptyStatement') children.push([`${ key }.${ index++ }`, normalize ? peelSpelling(item) : item]);
      }
    } else if (typeof value?.type === 'string') children.push([key, normalize ? peelSpelling(value) : value]);
  }
  return children;
}

// The receiver and key are compared after peeling grouping parentheses. In the gap
// between them only the member operators distinguish one comment position from another.
function placementSeparator(node, tokens, from, to) {
  const gap = tokens.slice(from, to);
  return node.type === 'MemberExpression' ? gap.replaceAll(/[\s()]/gu, '') : gap.trim();
}

function commentPlacement(program, source, offset, tokens) {
  const frames = [];
  let node = program;
  let children = placementChildren(node);
  for (let inner = children.find(([, child]) => child.start <= offset && offset < child.end); inner;
    inner = children.find(([, child]) => child.start <= offset && offset < child.end)) {
    const [slot, child] = inner;
    frames.push({ slot, node: child, siblings: children });
    node = child;
    children = placementChildren(node);
  }
  let before = children.filter(([, child]) => child.end <= offset).length;
  while (frames.length && before === children.length && source[node.end - 1] === ';') {
    const { node: closed, siblings } = frames.pop();
    before = siblings.findIndex(([, child]) => child === closed) + 1;
    children = siblings;
    node = frames.at(-1)?.node ?? program;
  }
  let binding = tokens && bindingCommentSlot(node, tokens, offset);
  if (tokens && !binding && before && before < children.length && FIXTURE_SLOT_HOSTS.has(node.type)) {
    const [, { end }] = children[before - 1];
    const [, { start }] = children[before];
    if (end <= offset && offset < start) binding = placementSeparator(node, tokens, end, offset);
  }
  if (tokens && (node.type === 'CallExpression' || node.type === 'NewExpression') && peelSpelling(node.callee).end <= offset) {
    const open = tokens.indexOf('(', node.typeArguments?.end ?? node.callee.end);
    binding = open !== -1 && open < offset ? `/arguments/${ argumentGap(node, tokens, offset) }` : '/callee';
  }
  return `${ frames.map(({ slot, node: { type } }) => `${ slot }:${ type }`).join('/') }#${ before }${ binding || '' }`;
}
