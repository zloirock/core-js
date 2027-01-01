import { print } from 'esrap';
import ts from 'esrap/languages/ts';
import tsx from 'esrap/languages/tsx';
import { stripQueryHash } from '@core-js/polyfill-provider/helpers/path-normalize';
import {
  buildOffsetToLine,
  buildOffsetToLoc,
  disableDirectiveKind,
  firstSpelledOffset,
  isLineBoundDisableDirective,
  isNextLineDisableDirective,
  licenseHeaderEnd,
  ownedLeadingComments,
} from '@core-js/polyfill-provider/helpers/source-scan';
import { stampReplacementSpan } from './emit-shared.js';
import { restoreSourceMapColumns } from './source-maps.js';
import {
  isPrologueDirectiveStatement,
  sortedPrefixLength,
  STATEMENT_LIST_HOST_TYPES,
  unwrapRuntimeExpr,
  TRANSPARENT_EXPR_WRAPPER_TYPES,
} from '@core-js/polyfill-provider/helpers/ast-patterns';

// the esrap printer adapter: oxc-parser hands out offsets, esrap attaches comments and
// emits sourcemap segments by `loc` - this module synthesizes the locs and owns the
// esrap-facing quirks (hashbang, map field contract). the caller
// passes BOM-free source - the plugin strips the BOM before parsing, and the output stays
// BOM-free. The map keeps the original content and restores first-line BOM columns

const TS_CAST_LEFT_WRAP_OPS = new Set(['*', '/', '%', '+', '-', '<<', '>>', '>>>', '<']);

function newCalleeNeedsParens(node) {
  for (let cur = node, wrappedByExtra = false; ;) {
    switch (cur?.type) {
      case 'ImportExpression': return true;
      case 'CallExpression': return wrappedByExtra;
      case 'MemberExpression':
        cur = cur.object;
        break;
      case 'TaggedTemplateExpression':
        cur = cur.tag;
        wrappedByExtra = true;
        break;
      case 'TSNonNullExpression':
        cur = cur.expression;
        wrappedByExtra = true;
        break;
      default: return false;
    }
  }
}

function isPostfixParenHost(parent) {
  return parent?.type === 'UpdateExpression' && !parent.prefix
    || parent?.type === 'TSNonNullExpression'
    || parent?.type === 'TSAsExpression'
    || parent?.type === 'TSSatisfiesExpression';
}

// the parse keeps `preserveParens` for detection, but the PRINT normalizes parens to the
// minimal structural set, exactly like the babel leg: esrap re-derives every required paren
// from precedence. redundant source parens are formatting, not part of the emitted tree.
function peelParens({ child, parent, deepest, commentBetween, hasCommentBetween, directiveBetween, trailingLineBreakComment, innerEnd }) {
  if (!child || child.type !== 'ParenthesizedExpression' || parent?.type === 'ParenthesizedExpression') return child;
  const inner = deepest.expression;
  const keptInner = inner.type === 'SequenceExpression' && deepest !== child ? child.expression : inner;
  if ((parent?.type === 'ThrowStatement' || parent?.type === 'YieldExpression') && commentBetween(child, inner)
    || directiveBetween && (directiveBetween(child.start, inner.start) || directiveBetween(inner.end, child.end))) {
    child.expression = keptInner;
    child.commentInside = true;
    return child;
  }
  // Keep parens when a newline-bearing comment separates a postfix/cast operator from its operand.
  if (isPostfixParenHost(parent) && trailingLineBreakComment(innerEnd, child.end)) {
    child.expression = keptInner;
    return child;
  }
  // The opening parenthesis must precede an annotation on the sequence's first call,
  // and closing paren layers must stay separated around trailing annotations.
  if (inner.type === 'SequenceExpression' && (commentBetween(child, inner) || hasCommentBetween(innerEnd, child.end))) {
    child.expression = keptInner;
    return child;
  }
  if (typeof child.ownedCommentsAt === 'number') {
    Object.assign(inner, { ownedCommentsAt: child.ownedCommentsAt, ownedCommentsEnd: child.ownedCommentsEnd });
    stampReplacementSpan(inner, { start: child.ownedCommentsAt, end: child.ownedCommentsEnd });
  }
  return inner;
}

// the synthetic paren node the gap overrides hand to a base printer to restore grouping
function parenthesize(expression) {
  return { type: 'ParenthesizedExpression', expression, loc: expression.loc };
}

// esrap 2.4.2 gaps, held by the printer and roundtrip checks; every override
// carries its reproducing shape and dies as upstream catches up
function withCorpusGapOverrides(language, tails, script, { blankBefore, hasOptionalSuffix, seqParenTails }) {
  // Grammar lookahead depends on the first expression, not only on precedence.
  // `new`, unary operators and explicit parens already spell a safe leading token.
  function expressionLeftEdge(node) {
    for (let cur = node; cur && typeof cur.type === 'string';) {
      switch (cur.type) {
        case 'BinaryExpression': case 'LogicalExpression': case 'AssignmentExpression': cur = cur.left; break;
        case 'MemberExpression': cur = cur.object; break;
        case 'CallExpression': cur = cur.callee; break;
        case 'ConditionalExpression': cur = cur.test; break;
        case 'SequenceExpression': [cur] = cur.expressions; break;
        case 'TaggedTemplateExpression': cur = cur.tag; break;
        case 'UpdateExpression':
          if (cur.prefix) return cur;
          cur = cur.argument;
          break;
        case 'ChainExpression': case 'TSAsExpression': case 'TSSatisfiesExpression':
        case 'TSNonNullExpression': case 'TSInstantiationExpression': cur = cur.expression; break;
        default: return cur;
      }
    }
    return null;
  }
  // An expression after `export default` must not become a hoisted declaration.
  const baseExportDefault = language.ExportDefaultDeclaration;
  language.ExportDefaultDeclaration = (node, context) => {
    const edge = expressionLeftEdge(node.declaration);
    if (edge?.type !== 'FunctionExpression' && edge?.type !== 'ClassExpression') return baseExportDefault(node, context);
    baseExportDefault({ ...node, declaration: parenthesize(node.declaration) }, context);
  };
  // Sloppy `let[...]` statements and `for` initializers need grouping. Modules forbid `let` as an identifier.
  if (script) {
    const baseExpressionStatement = language.ExpressionStatement;
    language.ExpressionStatement = (node, context) => {
      const edge = expressionLeftEdge(node.expression);
      if (edge?.type !== 'Identifier' || edge.name !== 'let' || edge === node.expression) return baseExpressionStatement(node, context);
      baseExpressionStatement({ ...node, expression: parenthesize(node.expression) }, context);
    };
    const baseForStatement = language.ForStatement;
    language.ForStatement = (node, context) => {
      if (!node.init || node.init.type === 'VariableDeclaration') return baseForStatement(node, context);
      const edge = expressionLeftEdge(node.init);
      if (edge?.type !== 'Identifier' || edge.name !== 'let' || edge === node.init) return baseForStatement(node, context);
      baseForStatement({ ...node, init: parenthesize(node.init) }, context);
    };
  }
  // esrap omits parens on `as`/`satisfies` left operands for operators tighter than relational and `<`.
  const baseBinary = language.BinaryExpression;
  language.BinaryExpression = (node, context) => {
    if ((node.left.type === 'TSAsExpression' || node.left.type === 'TSSatisfiesExpression')
      && TS_CAST_LEFT_WRAP_OPS.has(node.operator)) {
      return baseBinary({ ...node, left: parenthesize(node.left) }, context);
    }
    return baseBinary(node, context);
  };
  // `async` is also an identifier in modules; only `let` is confined to sloppy scripts.
  for (const type of ['ForOfStatement', 'ForInStatement']) {
    const baseFor = language[type];
    language[type] = (node, context) => {
      const edge = expressionLeftEdge(node.left);
      if (edge?.type !== 'Identifier' || !(edge.name === 'let'
        || type === 'ForOfStatement' && edge.name === 'async' && edge === node.left)) return baseFor(node, context);
      baseFor({ ...node, left: parenthesize(node.left) }, context);
    };
  }
  // esrap handles casts and lower-precedence bases, but adjacent instantiations still
  // fuse into invalid `f<T><U>` without a boundary around the inner instantiation
  const baseInstantiation = language.TSInstantiationExpression;
  language.TSInstantiationExpression = (node, context) => {
    if (node.expression.type !== 'TSInstantiationExpression') return baseInstantiation(node, context);
    baseInstantiation({ ...node, expression: parenthesize(node.expression) }, context);
  };
  // esrap shares the rest visitor with spread syntax and omits parameter decorators.
  const baseRest = language.RestElement;
  language.RestElement = (node, context) => {
    if (node.decorators?.length) {
      for (const decorator of node.decorators) {
        context.visit(decorator);
        context.write(' ');
      }
    }
    baseRest(node, context);
  };
  const baseProperty = language.Property;
  language.Property = (node, context) => {
    // esrap collapses `x: x` to shorthand on NAME equality alone, ignoring the parsed
    // `shorthand: false` - on an ES5-target reprint (the post side of the e2e sandwich,
    // where the input is already lowered) that rewrites the author's longhand back into
    // ES2015 syntax. spell the longhand the flag records
    const collapseTarget = node.value?.type === 'AssignmentPattern' ? node.value.left : node.value;
    if (node.disabledLoopKey) {
      context.newline();
      if (node.computed) context.write('[');
      context.visit(node.key);
      context.write(` ${ node.disabledLoopKey }`);
      context.newline();
      if (node.computed) context.write(']');
      context.write(': ');
      context.visit(node.value);
      return;
    }
    if (!node.shorthand && !node.computed && !node.method && node.kind === 'init'
      && node.key?.type === 'Identifier' && collapseTarget?.type === 'Identifier'
      && node.key.name === collapseTarget.name) {
      context.visit(node.key);
      context.write(': ');
      context.visit(node.value);
      return;
    }
    return baseProperty(node, context);
  };
  // The paren layer retained for a directive or commented `throw` / `yield` operand opens its
  // operand on a fresh line, the way the author wrote it: esrap flushes the comment right after
  // the `(` otherwise, and a line-bound directive that leaves its own line is what the roundtrip
  // gate holds against.
  const baseParenthesized = language.ParenthesizedExpression;
  language.ParenthesizedExpression = (node, context) => {
    if (!node.commentInside) return baseParenthesized(node, context);
    context.write('(');
    context.indent();
    context.newline();
    context.visit(node.expression);
    context.dedent();
    context.newline();
    context.write(')');
  };
  if (seqParenTails) {
    // esrap shares the outer `(` with SequenceExpression and writes `)` inside the sequence visit.
    const baseSequence = language.SequenceExpression;
    language.SequenceExpression = (node, context) => {
      const tail = seqParenTails.has(node) ? tails.byMember.get(node) : null;
      if (!tail || tails.written.has(tail)) return baseSequence(node, context);
      baseSequence(node, withWrites(context, (text, at) => {
        if (text === ')' && !tails.written.has(tail)) {
          writeListTail(tail, context, 'code');
          tails.written.add(tail);
        }
        context.write(text, at);
      }));
    };
  }
  // Intercept only this printer's writes; visiting children keeps their own context and mapping.
  function withWrites(context, write) {
    return new Proxy(context, {
      get(target, key) {
        if (key === 'write') return write;
        return typeof target[key] === 'function' ? target[key].bind(target) : target[key];
      },
    });
  }
  if (hasOptionalSuffix || tails.byHost.size || tails.byGap.size) {
    const baseMember = language.MemberExpression;
    language.MemberExpression = (node, context) => {
      const beforeOperator = tails.byHost.get(node);
      const beforeBracket = tails.byGap.get(node);
      if (!beforeOperator && !beforeBracket && node.optionalSuffixAfter === undefined) return baseMember(node, context);
      baseMember(node, withWrites(context, (text, at) => {
        const gap = text === memberOperator(node) ? beforeOperator : text === '[' && beforeBracket;
        if (gap) {
          writeListTail(gap, context, 'code');
          tails.written.add(gap);
        }
        context.write(text, text === '?.' && node.optionalSuffixAfter !== undefined ? node.property : at);
      }));
    };
  }
  // TypeScript orders access/static before abstract/override. Preserve the base printer's
  // decorators, key, async/generator markers and body; change only the modifier prefix.
  for (const type of ['MethodDefinition', 'TSAbstractMethodDefinition']) {
    const baseMethod = language[type];
    language[type] = (node, context) => {
      const abstract = node.abstract || type === 'TSAbstractMethodDefinition';
      if (!(abstract && node.accessibility || node.override && node.static)) return baseMethod(node, context);
      const modifiers = [node.accessibility, node.static && 'static', abstract && 'abstract', node.override && 'override'].filter(Boolean);
      let written = false;
      baseMethod(node, withWrites(context, (text, at) => {
        if (modifiers.every(modifier => !(text === `${ modifier } `))) return context.write(text, at);
        if (!written) context.write(`${ modifiers.join(' ') } `, at);
        written = true;
      }));
    };
  }
  // esrap omits computed enum brackets and the static index-signature modifier.
  const baseEnumMember = language.TSEnumMember;
  language.TSEnumMember = (node, context) => {
    if (!node.computed) return baseEnumMember(node, context);
    context.write('[');
    context.visit(node.id);
    context.write(']');
    if (node.initializer) {
      context.write(' = ');
      context.visit(node.initializer);
    }
  };
  const baseIndexSignature = language.TSIndexSignature;
  language.TSIndexSignature = (node, context) => {
    if (node.static) context.write('static ');
    baseIndexSignature(node, context);
  };
  // a list's tail follows its last member, inside the list (`List tails` below)
  const baseVisit = language._;
  language._ = (node, context, visit) => {
    baseVisit(node, context, blankBefore?.has(node) ? child => {
      context.margin();
      context.newline();
      visit(child);
    } : visit);
    const member = tails.byMember.get(node);
    const trailing = tails.byEnd.get(tails.ownerEnds.get(node));
    if (!member && !trailing) return;
    // A rebuilt call can own both its last argument's comment and the comment after the call.
    const ordered = member && trailing && member.indexes[0] < trailing.indexes[0]
      ? [member, trailing] : [trailing, member];
    for (const tail of ordered) if (tail && !tails.written.has(tail)) {
      writeListTail(tail, context, 'code');
      tails.written.add(tail);
    }
  };
  // an empty list has no member to follow: a carrier stands in for one. an empty switch body breaks
  // its line ahead of the carrier itself, an argument list does not
  language.ListTailCarrier = (node, context) => {
    writeListTail(node.tail, context, node.lead);
    tails.written.add(node.tail);
  };
  for (const [type, key, lead] of [
    ['CallExpression', 'arguments', 'open'],
    ['NewExpression', 'arguments', 'open'],
    ['SwitchStatement', 'cases', 'break'],
  ]) {
    const base = language[type];
    language[type] = (node, context) => {
      const tail = tails.byHost.get(node);
      const gap = tails.byGap.get(node);
      const wrapCallee = type === 'NewExpression' && newCalleeNeedsParens(node.callee);
      if (!tail && !gap && !wrapCallee) return base(node, context);
      base({
        ...node,
        ...wrapCallee ? { callee: parenthesize(node.callee) } : null,
        ...tail ? { [key]: [{ type: 'ListTailCarrier', tail, lead }] } : null,
        // the `?.` gap rides where the type arguments print, and there are none (`claimOptionalCallGap`)
        ...gap ? { typeArguments: { type: 'ListTailCarrier', tail: gap, lead: 'code' } } : null,
      }, context);
    };
  }
  return language;
}

// walk the tree setting `node.loc` from the offsets; returns loc-carrying copies of the
// comments. `loc` values are skipped on re-entry via the `loc` key itself never carrying
// a `type`. mutating the parsed program is deliberate - the parse is transform-local
function synthesizeLocs(program, comments, source) {
  const directives = comments.filter(comment => isLineBoundDisableDirective(comment.value));
  // does a comment open inside `outer`'s span ahead of `inner`'s start? asked only of the two
  // line-terminator-sensitive paren hosts. the comment list is source-ordered and its members do not
  // overlap, so the first comment opening at or after `outer` is the only candidate: every later
  // one closes later too, and a file dense in such hosts pays a binary search per host, not a scan
  function commentBetween(outer, inner) {
    if (typeof outer.start !== 'number' || typeof inner.start !== 'number') return false;
    const comment = firstCommentFrom(outer.start);
    return !!comment && comment.end <= inner.start;
  }
  // the first comment opening at or after `offset`, or null: the list is source-ordered
  function firstCommentFrom(offset) {
    return comments[sortedPrefixLength(comments, comment => comment.start < offset)] ?? null;
  }
  // Only the gaps around the unwrapped value matter: comments inside it keep their own host.
  // Collapsing nested parens makes these disjoint gaps, not repeated scans of an expression.
  function directiveBetween(start, end) {
    if (typeof start !== 'number' || typeof end !== 'number' || start >= end) return false;
    const comment = directives[sortedPrefixLength(directives, item => item.start < start)];
    return !!comment && comment.end <= end;
  }
  // ... and a binding host's VALUE that a line-bound directive opens its own line ahead of
  // (`const x =\n  // core-js-disable-next-line\n  v`): esrap flushes the comment after the `=`, which
  // moves the directive off its line - the value prints in the kept paren layer instead, the throw /
  // yield operand's rule. `slots` is the host's entry (`DIRECTIVE_VALUE_SLOTS`), asked once per node by the walk
  function directiveLedValue(node, slots) {
    const left = node[slots[0]];
    const value = node[slots[1]];
    if (typeof left?.end !== 'number' || typeof value?.start !== 'number') return false;
    const comment = firstCommentFrom(left.end);
    return !!comment && comment.end <= value.start && isLineBoundDisableDirective(comment.value)
      && opensOwnLine(source, comment.start);
  }
  const locate = buildOffsetToLoc(source);
  let hasChainExpression = false;
  // Nodes marked to keep their own leading comments after a rewrite moves them.
  const heirs = [];
  // A moved declaration's first binding can also be the last property of its original pattern.
  const firstBindings = new WeakMap();
  // the positioned hosts of a list tail (`collectListTails`)
  const listHosts = [];
  // Statement lists whose siblings share esrap's trailing-comment cursor.
  const bodies = [];
  // where each trailing candidate's code ends, and the innermost node ending there (`collectTrailingComments`)
  const trailEnds = trailingCommentEnds(comments, source);
  const endOwners = new Map();
  const ownedEnds = new Set(trailEnds.values());
  function ownEnd(end, node) {
    const owners = endOwners.get(end);
    if (owners) owners.push(node);
    else endOwners.set(end, [node]);
  }
  const movedTails = [];
  let seqParenTails = null;
  function ownSourceEnd(node, end) {
    if (ownedEnds.has(end)) ownEnd(end, node);
    if (node.ownedCommentsAt === undefined || !comments.length) return;
    // A default can extend past its binding. The last property owns its tail up to the brace.
    const from = node.ownedPropertyEnd ?? end;
    const next = codeOffset(source, comments, from, 1);
    const comma = source[next] === ',';
    const close = comma ? codeOffset(source, comments, next + 1, 1) : next;
    if (source[close] === '}') {
      if (firstBindings.has(node)) firstBindings.set(node, true);
      if (node.ownedPropertyEnd !== undefined) movedTails.push({ member: node, from, to: close });
    } else if (comma && (ownedEnds.has(next + 1) || node.type === 'Property')) ownEnd(next + 1, node);
  }
  function recordMovedComments(node, blockStart) {
    const siblings = node.declarations ?? node.expressions ?? node.body;
    if (blankBefore && Array.isArray(siblings) && siblings.length > 1) bindingLists.push(siblings);
    const objectEnd = node.type === 'MemberExpression' && sourceOffset(node.object, 'end');
    if (Number.isInteger(objectEnd) && node.property.start > objectEnd + 2
      && firstCommentFrom(objectEnd)?.end <= node.property.start) {
      // Capture the gap before peeling the receiver's grouping parentheses.
      const from = objectEnd;
      const operator = codeOffset(source, comments, from, 1);
      if (source.startsWith(memberOperator(node), operator)) {
        movedTails.push({ host: node, from, to: operator });
        if (node.optional && node.computed) {
          const after = operator + 2;
          const bracket = codeOffset(source, comments, after, 1);
          if (source[bracket] === '[') movedTails.push({ host: node, gap: true, from: after, to: bracket });
        }
      }
    }
    if (node.type === 'CallExpression' && !node.typeArguments && !node.optional) {
      const member = node.callee;
      const from = member.end;
      if (member.type !== 'ParenthesizedExpression' && Number.isInteger(from) && source[from] !== '('
        && firstCommentFrom(from)?.end < node.end) {
        const to = codeOffset(source, comments, from, 1);
        if (source[to] === '(') movedTails.push({ member, from, to });
      }
    }
    if (node.trailingCommentSpans) {
      // A multiline comment and an outer annotation need the closing call parenthesis between them.
      const empty = node.type === 'CallExpression' && node.arguments.length === 1
        && node.trailingCommentSpans.find(([from, to]) => source[from - 1] === '(' && source[to] === ')'
          && locate(from).line < locate(to).line);
      let member = node;
      if (empty) {
        afterCall.lastIndex = empty[1] + 1;
        if (afterCall.test(source)) [member] = node.arguments;
      }
      for (const [from, to] of node.trailingCommentSpans) movedTails.push({ member, from, to });
    }
    if (node.type === 'CallExpression' && node.start === undefined && !node.arguments.length && node.emptyArgumentComments) {
      const [from, to] = node.emptyArgumentComments;
      movedTails.push({ host: node, from, to });
    }
    if (source[node.end - 1] === ';') {
      const value = node.declarations?.at(-1)?.init ?? node.expression ?? node.argument;
      // Comments before a written semicolon still belong to the value on the next pass.
      if (value && value.type !== 'ParenthesizedExpression' && Number.isInteger(value.end) && value.end < node.end - 1
        && firstCommentFrom(value.end)?.end < node.end && codeOffset(source, comments, value.end, 1) === node.end - 1) {
        movedTails.push({ member: value, from: value.end, to: node.end - 1 });
      }
    }
    if (node.type === 'VariableDeclaration') {
      const first = node.declarations[0]?.id;
      // Only a binding still in its source block can leave a trailing comment on its previous property.
      if (first?.ownedCommentsAt >= blockStart) firstBindings.set(first, false);
    } else if (node.type === 'ObjectPattern' && node.properties.length) {
      // A retained last property keeps its tail on both the original and the reprinted pattern.
      const member = node.properties.at(-1);
      const from = sourceOffset(member, 'end');
      const to = node.typeAnnotation ? codeOffset(source, comments, node.typeAnnotation.start - 1, -1) : node.end - 1;
      if (Number.isInteger(from) && source[to] === '}' && firstCommentFrom(from)?.end <= to) {
        const next = codeOffset(source, comments, from, 1);
        if (next === to || source[next] === ',' && codeOffset(source, comments, next + 1, 1) === to) {
          movedTails.push({ member, from, to });
        }
      }
    } else if (node.type === 'VariableDeclarator' || node.type === 'AssignmentExpression' && node.operator === '=') {
      // A second pass sees the extracted property's tail before the binding's equals sign.
      const member = node.id ?? node.left;
      const from = member.end;
      // An equals sign at either position leaves no room for a comment before it.
      const comment = Number.isInteger(from) && source[from] !== '=' && source[from + 1] !== '=' && firstCommentFrom(from);
      if (comment?.end <= (node.init ?? node.right)?.start) {
        // The parser can omit the parentheses around an asserted assignment target.
        const to = codeAfterClosingParens(source, comments, from);
        if (comment.end <= to && source[to] === '=') movedTails.push({ member, from, to });
      }
    }
  }
  function trailingLineBreakComment(start, end) {
    if (typeof start !== 'number' || typeof end !== 'number' || start >= end) return false;
    for (let i = sortedPrefixLength(comments, ({ start: at }) => at < start); i < comments.length; i++) {
      const comment = comments[i];
      if (comment.end > end) break;
      if (comment.type === 'Line' || /[\n\r\u{2028}\u{2029}]/u.test(comment.value)) return true;
    }
    return false;
  }
  function wrapCommentedPostfixUpdate(node) {
    if (!comments.length || node.type !== 'UpdateExpression' || node.prefix || node.argument?.type === 'ParenthesizedExpression'
      || source[node.start] !== '(') return;
    const lastClose = codeOffset(source, comments, node.end - 3, -1);
    const argEnd = sourceOffset(node.argument, 'end');
    if (source[lastClose] !== ')' || !trailingLineBreakComment(argEnd, lastClose + 1)) return;
    movedTails.push({ member: node.argument, from: argEnd, to: lastClose + 1 });
    node.argument = { type: 'ParenthesizedExpression', expression: node.argument, start: node.start, end: lastClose + 1 };
  }
  // a paren layer the print sheds leaves its closing offset to what it wrapped: a comment after
  // `(a || b)` trails the operator expression, as it does in the babel leg
  function peelOwnedParens(value, parent) {
    const nested = parent?.type === 'ParenthesizedExpression';
    let deepest = value;
    if (!nested) {
      while (deepest?.type === 'ParenthesizedExpression' && deepest.expression?.type === 'ParenthesizedExpression') {
        deepest = deepest.expression;
      }
    }
    const inner = deepest?.type === 'ParenthesizedExpression' ? deepest.expression : null;
    let innerEnd = nested && inner?.type === 'ParenthesizedExpression' ? inner.end : sourceOffset(inner, 'end');
    if (!Number.isInteger(innerEnd) && Number.isInteger(deepest?.end) && source[deepest.end - 1] === ')') {
      const lastCode = codeOffset(source, comments, deepest.end - 2, -1);
      if (lastCode >= deepest.start) innerEnd = lastCode + 1;
    }
    const peeled = nested ? value : peelParens({
      child: value,
      parent,
      deepest,
      commentBetween,
      hasCommentBetween: (start, end) => Number.isInteger(start) && firstCommentFrom(start)?.end <= end,
      directiveBetween: directives.length ? directiveBetween : null,
      trailingLineBreakComment,
      innerEnd,
    });
    const tailFrom = peeled === value && peeled.expression.type === 'ParenthesizedExpression'
      ? peeled.expression.end : innerEnd;
    if (peeled === value && Number.isInteger(tailFrom) && firstCommentFrom(tailFrom)?.end <= peeled.end) {
      movedTails.push({ member: peeled.expression, from: tailFrom, to: peeled.end });
      if (peeled.expression.type === 'SequenceExpression') (seqParenTails ??= new WeakSet()).add(peeled.expression);
    }
    if (peeled !== value && !Number.isInteger(sourceOffset(peeled, 'end')) && Number.isInteger(innerEnd) && ownedEnds.has(innerEnd)) {
      ownEnd(innerEnd, peeled);
    }
    for (let layer = value; layer !== peeled && layer?.type === 'ParenthesizedExpression'; layer = layer.expression) {
      if (ownedEnds.has(layer.end)) ownEnd(layer.end, peeled);
    }
    return peeled;
  }
  // A next-line directive followed by an empty line must still cover an empty line after print.
  let gaps;
  const bindingLists = [];
  const afterCall = /\s*\/[*/]/y;
  let hasOptionalSuffix = false;
  const restOfLine = /[^\n\r\u2028\u2029]*\s*/y;
  for (const comment of directives) if (isNextLineDisableDirective(comment.value)) {
    if (restOfLine.lastIndex <= comment.end) {
      restOfLine.lastIndex = comment.end;
      restOfLine.test(source);
      if (locate(restOfLine.lastIndex).line > locate(comment.end).line + 1) (gaps ??= new Set()).add(restOfLine.lastIndex);
    }
    const comma = codeOffset(source, comments, comment.end, 1);
    if (source[comma] === ',' && source[codeOffset(source, comments, comment.start - 1, -1)] === ')') {
      const next = codeOffset(source, comments, comma + 1, 1);
      if (next >= 0 && locate(next).line === locate(comment.end).line) (gaps ??= new Set()).add(next);
    }
  }
  const blankBefore = directives.some(comment => isNextLineDisableDirective(comment.value)) ? new WeakSet() : null;
  const sourceStarts = program.defaultCommentSpans?.length ? [] : null;
  // eslint-disable-next-line max-statements -- single-pass location synthesis with fast leaf exit
  (function walk(node, anchor, blockStart) {
    if (Array.isArray(node)) {
      for (const item of node) walk(item, anchor, blockStart);
      return;
    }
    if (!node || typeof node !== 'object') return;
    if (node.type === 'ChainExpression') hasChainExpression = true;
    if (node.optionalSuffixAfter !== undefined) {
      const at = codeOffset(source, comments, node.optionalSuffixAfter, 1);
      if (at >= 0 && source.startsWith('?.', at)) {
        hasOptionalSuffix = true;
        stampReplacementSpan(node.property, { start: at, end: at });
      }
    }
    if (typeof node.ownedCommentsAt === 'number') heirs.push(node);
    if (STATEMENT_LIST_HOST_TYPES.has(node.type) && typeof node.start === 'number') blockStart = node.start;
    if (comments.length) recordMovedComments(node, blockStart);
    if (typeof node.type === 'string') {
      if (gaps?.size && gaps.delete(sourceOffset(node, 'start'))) blankBefore.add(node.type === 'VariableDeclarator' ? node.id : node);
      if (sourceStarts) {
        const sourceStart = sourceOffset(node, 'start');
        if (Number.isInteger(sourceStart)) sourceStarts.push(sourceStart);
      }
      if (typeof node.start === 'number' && typeof node.end === 'number') {
        // Nested expressions often share a token boundary with their positioned parent.
        node.loc = {
          start: node.start === anchor?.start ? anchor.loc.start : locate(node.start),
          end: node.end === anchor?.end ? anchor.loc.end : locate(node.end),
        };
        anchor = node;
        if (Object.hasOwn(LIST_TAIL_HOSTS, node.type) || node.type === 'TemplateLiteral') listHosts.push(node);
        ownSourceEnd(node, node.end);
      } else if (node.replacedSpan) {
        // a drain REPLACEMENT carries the replaced host's span in the side channel - it maps
        // (and anchors its minted innards) exactly where the host stood
        node.loc = { start: locate(node.replacedSpan.start), end: locate(node.replacedSpan.end) };
        anchor = node;
        ownSourceEnd(node, node.replacedSpan.end);
      } else if (node.type === 'BlockStatement' && anchor) {
        // esrap resets its comment cursor on entering a body. A relocated loop body
        // without a location resets it to EOF and loses comments after the loop.
        node.loc = { start: anchor.loc.start, end: anchor.loc.end };
      } else if (/(?:Declaration|Statement)$/.test(node.type)) {
        // an INJECTED statement maps no user region of its own, and a span would drive esrap's
        // blank-line margins besides. one spelling a source node opens where that node does, as a
        // point: a comment ahead of the node flushes ahead of the statement, not inside it
        // (`const _ref = // note\nsrc.y;`)
        const spelled = firstSpelledOffset(node);
        if (spelled !== null) node.loc = { start: locate(spelled), end: locate(spelled) };
        // A returned synthetic getter still belongs to this activation. Its body needs
        // that source anchor or esrap advances its comment cursor to EOF on entry.
        if (node.type !== 'ReturnStatement') anchor = null;
      } else if (anchor) {
        // a SYNTHESIZED expression stands where the node it replaced stood: map it to the
        // nearest positioned ancestor's START, the way a text splice keeps the spelled
        // bytes mapped - without this a file whose every mapped token was rewritten (a bare
        // `globalThis;`) prints a VACUOUS map. a zero-width point, not the region: esrap
        // also reads loc SPANS for line-break decisions, and a borrowed span must not
        // reformat the minted spelling
        node.loc = { start: anchor.loc.start, end: anchor.loc.start };
      }
    }
    if (node.type === 'Literal' || node.type === 'ThisExpression' || node.type === 'Super'
      || (node.type === 'Identifier' && !node.decorators && !node.typeAnnotation)) return;
    wrapCommentedPostfixUpdate(node);
    const directiveSlots = directives.length && DIRECTIVE_VALUE_SLOTS[node.type];
    // eslint-disable-next-line no-restricted-syntax -- perf: AST hot path, plain objects
    for (const key in node) {
      if (key === 'loc' || key === 'replacedSpan') continue;
      const value = node[key];
      if (!value || typeof value !== 'object') continue;
      if (Array.isArray(value)) {
        for (let i = 0; i < value.length; i++) {
          if (value[i]?.type === 'ParenthesizedExpression') value[i] = peelOwnedParens(value[i], node);
          walk(value[i], anchor, blockStart);
        }
        continue;
      }
      let child = value.type === 'ParenthesizedExpression' ? peelOwnedParens(value, node) : value;
      if (directiveSlots && key === directiveSlots[1] && directiveLedValue(node, directiveSlots)) {
        child = { type: 'ParenthesizedExpression', expression: child, commentInside: true };
      }
      if (child !== value) node[key] = child;
      walk(child, anchor, blockStart);
    }
    // At a shared generated column TraceMap reads the first segment. The lookup's closing
    // position and the optional suffix's opening position describe the same boundary.
    if (node.optionalSuffixAfter !== undefined && node.object.loc && node.property.replacedSpan) {
      node.object.loc = { ...node.object.loc, end: node.property.loc.start };
    }
    if (comments.length && Array.isArray(node.body)
      && (STATEMENT_LIST_HOST_TYPES.has(node.type) || node.type === 'ClassBody')) bodies.push(node.body);
  })(program, null);
  // a multiline JSDoc cast followed on its closing line still accumulates a newline
  // inside the generated parens. ending the print-only comment loc one line earlier
  // makes the comment flush take its newline branch before opening the cast
  function printLoc(comment) {
    const loc = { start: locate(comment.start), end: locate(comment.end) };
    if (comment.type === 'Block' && comment.value.includes('\n') && !isNextLineDisableDirective(comment.value)
      && followsOnLine(source, comment.end)) loc.end.line -= 1;
    return loc;
  }
  // esrap indents every interior line of a block comment by the current indent and keeps the
  // indent the author's line carried, so a comment inside a block gained one level per pass
  // (`\t */` -> `\t\t */`). the print copy sheds up to that line's own indent from each interior
  // line and the print's indent stands alone. the LINE's indent, not the comment's column: a
  // comment deeper in its line (`const x = /**\n * @type {T}\n */ (v)`) keeps the alignment past it
  function printValue(comment) {
    if (comment.type !== 'Block' || !comment.value.includes('\n')) return comment.value;
    const lineStart = source.lastIndexOf('\n', comment.start - 1) + 1;
    let indent = 0;
    while (lineStart + indent < comment.start && isIndentChar(source.charCodeAt(lineStart + indent))) indent++;
    return indent ? comment.value.replace(new RegExp(`\\n[ \\t]{1,${ indent }}`, 'g'), '\n') : comment.value;
  }
  return {
    comments: comments.map(comment => ({ ...comment, loc: printLoc(comment), value: printValue(comment) })),
    bodies,
    blankBefore,
    hasChainExpression,
    hasOptionalSuffix,
    endOwners,
    heirs,
    firstBindings,
    bindingLists,
    listHosts,
    movedTails,
    seqParenTails,
    locate,
    sourceStarts: sourceStarts?.sort((a, b) => a - b),
    trailEnds,
  };
}

// A replayed key keeps the comment before its closing bracket. A folded suffix travels with the binding.
function ownedSpanStart(heir, source, comments) {
  if (heir.retainedKeyEnd === undefined) return heir.ownedCommentsAt;
  const next = codeAfterClosingParens(source, comments, heir.retainedKeyEnd);
  return source[next] === ']' ? next + 1 : heir.retainedKeyEnd;
}

// Comments each heir owns, by index: a statement's annotation (`ownedLeadingComments`),
// or a moved default's leading run (across opening parentheses) and comments inside its source span.
// Additional source spans use the same innermost-owner sweep without claiming a leading run.
function ownedCommentIndexes({ heirs, firstBindings, endOwners, movedTails, comments, source, spans = [] }) {
  const owned = new Map();
  if (!(heirs.length || spans.length) || !comments.length) return owned;
  const lineOf = heirs.length ? buildOffsetToLine(source) : null;
  for (const heir of heirs) {
    const expression = !/(?:Declaration|Statement)$/.test(heir.type);
    let end = heir.ownedCommentsAt;
    const closed = sortedPrefixLength(comments, comment => comment.end <= end);
    let first = closed;
    while (first > 0) {
      const from = comments[first - 1].end;
      let at = end - 1;
      while (at >= from) {
        const char = source[at];
        if (char.trim() && !(expression && char === '(')) break;
        at--;
      }
      if (at >= from) break;
      end = comments[--first].start;
    }
    let code = end - 1;
    while (code >= 0 && !source[code].trim()) code--;
    const statementLine = lineOf(heir.ownedCommentsAt);
    // A block starting beside the previous comma can end beside the next binding.
    const leading = comments.slice(first, closed);
    const afterComma = leading.length && source[code] === ',';
    const firstAfterComma = afterComma && firstBindings?.has(heir);
    const previousProperty = afterComma && firstBindings?.get(heir) && leading[0].type === 'Block'
      && lineOf(leading[0].end) === statementLine && endOwners?.get(code + 1)?.find(node => node.type === 'Property');
    if (previousProperty) movedTails.push({ member: previousProperty, from: code + 1, to: heir.ownedCommentsAt });
    const lineDirective = afterComma && leading.some(comment => lineOf(comment.start) === lineOf(code)
      && (disableDirectiveKind(comment.value) === 'line' || /^\s*eslint-disable-line\b/u.test(comment.value)));
    const run = previousProperty ? [] : ownedLeadingComments({
      comments: leading,
      statementLine,
      codeLine: code >= 0 && (!expression || lineDirective || firstAfterComma && lineOf(leading[0].end) < statementLine)
        ? lineOf(code) : 0,
      offsetToLine: lineOf,
    });
    if (run.length) owned.set(heir, run.map(comment => comments.indexOf(comment, first)));
    if (typeof heir.ownedCommentsEnd === 'number') {
      spans.push({ heir, start: ownedSpanStart(heir, source, comments), end: heir.ownedCommentsEnd });
    }
  }
  // Source spans nest or stand apart. Sweep them once so deeply nested frames
  // do not repeatedly collect every descendant comment; the innermost frame owns each one.
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  const owners = new Map();
  const active = [];
  let next = 0;
  for (let index = 0; index < comments.length; index++) {
    const comment = comments[index];
    while (next < spans.length && spans[next].start <= comment.start) {
      const span = spans[next++];
      while (active.length && active.at(-1).end <= span.start) active.pop();
      active.push(span);
    }
    while (active.length && active.at(-1).end < comment.end) active.pop();
    if (active.length) owners.set(index, active.at(-1).heir);
  }
  // Explicit leading ownership, including a statement inside a default, is more specific.
  for (const [heir, indexes] of owned) for (const index of indexes) owners.set(index, heir);
  owned.clear();
  for (let index = 0; index < comments.length; index++) {
    const heir = owners.get(index);
    if (!heir) continue;
    if (!owned.has(heir)) owned.set(heir, []);
    owned.get(heir).push(index);
  }
  return owned;
}

// a comment laid out like esrap's own: a block one source line per printed line
function writeComment(comment, context) {
  if (typeof comment === 'string') context.write(comment);
  else if (comment.type === 'Line') context.write(`//${ comment.value }`);
  else {
    const lines = comment.value.split('\n');
    for (let index = 0; index < lines.length; index++) {
      if (index > 0) context.newline();
      context.write(`${ index === 0 ? '/*' : '' }${ lines[index] }${ index === lines.length - 1 ? '*/' : '' }`);
    }
  }
}

// An inline next-line directive stays beside the binding: moving it above would disable that binding.
function writeAnchoredComment(comment, context, node) {
  writeComment(comment, context);
  if ((node?.type === 'Identifier' || node?.type === 'Literal') && comment.type === 'Block' && comment.loc.end.line === node.loc?.start.line
    && disableDirectiveKind(comment.value) !== 'line') context.write(' ');
  else context.newline();
}

// --- List tails ---

// esrap closes these lists without flushing the comments ahead of the closing token, and its
// cursor flushes a comment only ahead of the next positioned node: a comment after the last member,
// or inside an empty list, printed after the statement or ahead of the one below it - a commented-out
// last argument left its call, and a `core-js-disable-next-line` closing an argument list came to
// cover the next statement. each list's tail is printed inside it instead, in source order and on
// the lines it opened on: [members, closing token, opening token of an empty list]. an arrow's
// parameters need no entry: a comment between their `)` and the `=>` prints ahead of the `)`, the
// same place to the roundtrip gate - inside the arrow, after its last parameter
const LIST_TAIL_HOSTS = {
  CallExpression: node => [node.arguments, ')', '('],
  NewExpression: node => [node.arguments, ')', '('],
  ImportExpression: node => [[node.source, ...node.arguments ?? [], node.options].filter(Boolean), ')', '('],
  SwitchStatement: node => [node.cases, '}', '{'],
  TSTypeParameterInstantiation: node => [node.params, '>', '<'],
};

// a node's `start` or `end` offset in the source: its own, or that of the span a rebuilt node stands in for
function sourceOffset(node, edge) {
  return Number.isInteger(node?.[edge]) ? node[edge] : node?.replacedSpan?.[edge];
}

// The nearest code character on either side of an offset, past whitespace and parser comments.
function codeOffset(source, comments, offset, step) {
  for (let i = offset; i >= 0 && i < source.length; i += step) {
    const comment = comments[sortedPrefixLength(comments, ({ start }) => start <= i) - 1];
    if (comment?.end > i) i = step > 0 ? comment.end - 1 : comment.start;
    else if (source[i].trim()) return i;
  }
  return -1;
}

// A lowered member call can consume two separate gaps. Comments inside its arguments stay there.
export function markMemberCallComments(call, comments, source) {
  const member = unwrapRuntimeExpr(call.callee);
  const hasMember = member?.type === 'MemberExpression';
  if (!hasMember && !call.optional) return;
  // Replacing the complete callee by an imported identifier also consumes trivia
  // inside the receiver and computed key. Keep it ahead of the actual arguments.
  const afterCallee = codeOffset(source, comments, call.callee.end, 1);
  if (hasMember) {
    const inside = comments[sortedPrefixLength(comments, comment => comment.start < member.start)];
    if (inside && inside.end <= afterCallee) member.consumedCallComments = [member.start, afterCallee];
  }
  const from = hasMember ? member.object.end : call.callee.end;
  const first = comments[sortedPrefixLength(comments, comment => comment.start < from)];
  if (!first || first.start >= call.end) return;
  if (!call.arguments.length) {
    const close = call.end - 1;
    const open = codeOffset(source, comments, close - 1, -1);
    if (source[open] === '(' && open + 1 < close) call.emptyArgumentComments = [open + 1, close];
  }
  if (hasMember && first.end <= afterCallee) member.sourceMemberComments = [from, afterCallee];
  if (!call.optional || !source.startsWith('?.', afterCallee)) return;
  const after = afterCallee + 2;
  const open = codeOffset(source, comments, after, 1);
  const gap = comments[sortedPrefixLength(comments, comment => comment.start < after)];
  if ((source[open] === '(' || open === call.typeArguments?.start) && gap?.end <= open) call.sourceCallComments = [after, open];
}

function memberOperator(node) {
  return node.optional ? '?.' : node.computed ? '[' : '.';
}

// Closing parentheses shed by the parser or printer can separate runs of comments.
function codeAfterClosingParens(source, comments, from) {
  let to = codeOffset(source, comments, from, 1);
  while (source[to] === ')') to = codeOffset(source, comments, to + 1, 1);
  return to;
}

// the tails of the positioned hosts the print walk met, keyed by the member they follow - or by the
// host, for an empty list. a comment another channel owns (`taken`) stays there, and a comment two
// hosts would claim (a copied span) goes to the first
function collectListTails({ hosts, movedTails, comments, taken, source, locate }) {
  const tails = {
    byMember: new Map(),
    byHost: new Map(),
    byGap: new Map(),
    byEnd: new Map(),
    ownerEnds: new Map(),
    indexes: new Set(),
    written: new Set(),
  };
  if (!comments.length) return tails;
  // the gap between an optional call's `?.` and its `(` prints after the `?.` as its type arguments
  // would (`f?. /* c */(x)`): with none to print, the cursor flushed it into the argument list
  function claimOptionalCallGap(host) {
    const calleeEnd = sourceOffset(host.callee, 'end');
    if (!Number.isInteger(calleeEnd)) return;
    const opt = codeAfterClosingParens(source, comments, calleeEnd);
    if (opt < 0 || !source.startsWith('?.', opt)) return;
    const open = codeOffset(source, comments, opt + 2, 1);
    if (source[open] === '(') claim({ host, gap: true, from: opt + 2, to: open });
  }
  function claimRun(from, to) {
    const run = [];
    for (let index = sortedPrefixLength(comments, ({ start }) => start < from); index < comments.length; index++) {
      if (comments[index].end > to) break;
      if (!taken.has(index) && !tails.indexes.has(index)) run.push(index);
    }
    for (const index of run) tails.indexes.add(index);
    return run;
  }
  function tail(run, from, to) {
    return { comments: run.map(index => comments[index]), indexes: run, fromLine: locate(from).line, toLine: locate(to).line };
  }
  function claim({ host, member, gap, from, to }) {
    const run = claimRun(from, to);
    if (!run.length) return;
    const map = member ? tails.byMember : gap ? tails.byGap : tails.byHost;
    const key = member ?? host;
    const previous = map.get(key);
    const next = tail(run, from, to);
    if (previous) {
      next.indexes = [...previous.indexes, ...run].sort((a, b) => a - b);
      next.comments = next.indexes.map(index => comments[index]);
      next.fromLine = Math.min(previous.fromLine, next.fromLine);
      next.toLine = Math.max(previous.toLine, next.toLine);
    }
    map.set(key, next);
  }
  for (const moved of movedTails) claim(moved);
  for (const host of hosts) {
    if (host.type === 'CallExpression' && host.optional && !host.typeArguments) claimOptionalCallGap(host);
    if (host.type === 'TemplateLiteral') {
      // each substitution is a list of one, closed by its own `}`
      for (const member of host.expressions) {
        const from = sourceOffset(member, 'end');
        const to = Number.isInteger(from) ? codeAfterClosingParens(source, comments, from) : -1;
        if (source[to] === '}') claim({ host, member, from, to });
      }
      continue;
    }
    const [members, close, open] = LIST_TAIL_HOSTS[host.type](host);
    const to = host.end - 1;
    if (source[to] !== close) continue;
    const member = members.at(-1) ?? null;
    const from = member ? sourceOffset(member, 'end') : codeOffset(source, comments, to - 1, -1) + 1;
    if (!Number.isInteger(from) || (!member && source[from - 1] !== open)) continue;
    claim({ host, member, from, to });
  }
  return tails;
}

// a list's tail where it closes: a comment opening on a later line than the code before it keeps
// its own line, a line comment ends one, and so does a block whose list closes on a later line.
// `lead` is what the tail follows - a member (`code`), the opening token (`open`), or a line break
// the host already wrote (`break`)
function writeListTail({ comments, fromLine, toLine }, context, lead) {
  let line = fromLine;
  let fresh = lead === 'break';
  let separated = lead !== 'code';
  for (const [index, comment] of comments.entries()) {
    if (comment.loc.start.line > line) {
      if (!fresh) context.newline();
    } else if (!fresh && !separated) context.write(' ');
    writeComment(comment, context);
    fresh = comment.type === 'Line' || comment.loc.end.line < (comments[index + 1]?.loc.start.line ?? toLine);
    if (fresh) context.newline();
    separated = false;
    line = comment.loc.end.line;
  }
}

// a comment that opens on the line a node closes on, with nothing but blanks and other such comments
// between them, trails that node: esrap flushes a comment only ahead of the next positioned node, so
// every token in between used to print first (`f /* c */ (x)` as `f(/* c */ x)`, `x /* c */ = 1` as
// `x = /* c */ 1`, a comment ahead of `?.` past the type arguments an instantiation fold moved behind
// it). the offset the code before each such comment ends at, by comment index
function trailingCommentEnds(comments, source) {
  const ends = new Map();
  for (let index = 0; index < comments.length; index++) {
    let at = comments[index].start - 1;
    while (at >= 0 && isIndentChar(source.charCodeAt(at))) at--;
    const previous = comments[index - 1];
    if (previous?.end === at + 1) {
      if (ends.has(index - 1) && !/[\n\r\u2028\u2029]/.test(previous.value)) ends.set(index, ends.get(index - 1));
    } else if (at >= 0 && !isLineTerminator(source.charCodeAt(at))) ends.set(index, at + 1);
  }
  return ends;
}

// the trailing comments by the offset their code ends at, behind the list tails. every node closing
// there owns them, and the first whose visit completes - the innermost the printer spells as a node -
// writes them
function collectTrailingComments({ tails, trailEnds, endOwners, comments, taken, locate }) {
  for (const [index, end] of trailEnds) {
    const owners = endOwners.get(end);
    if (!owners || taken.has(index) || tails.indexes.has(index)) continue;
    tails.indexes.add(index);
    const comment = comments[index];
    const tail = tails.byEnd.get(end);
    if (tail) {
      tail.comments.push(comment);
      tail.indexes.push(index);
      tail.toLine = Math.max(tail.toLine, comment.loc.end.line);
      continue;
    }
    tails.byEnd.set(end, { comments: [comment], indexes: [index], fromLine: locate(end).line, toLine: comment.loc.end.line });
    for (const owner of owners) tails.ownerEnds.set(owner, end);
  }
}

// esrap's body trailing flush reaches the NEXT statement's end, not its start.
// Give that statement's interior its own cursor when the previous sibling ends on
// the first interior comment's line, even across injected unpositioned siblings.
// Innermost spans claim first; moved defaults and explicit tails keep their existing
// ownership. Text equality is irrelevant.
function localizeBodyComments({ bodies, comments, taken, tails }) {
  const spans = [];
  for (const body of bodies) {
    let previousLine;
    for (const node of body) {
      const trailingLine = previousLine;
      previousLine = node.loc?.end.line ?? previousLine;
      // A comment inside this span cannot start before its node. Keep checking relocated
      // spans and unknown locations; injected siblings still carry the last positioned line.
      if (trailingLine === undefined || node.loc?.start.line > trailingLine) continue;
      const start = sourceOffset(node, 'start');
      const end = sourceOffset(node, 'end');
      if (start === undefined || end === undefined) continue;
      const first = comments[sortedPrefixLength(comments, comment => comment.start < start)];
      if (!first || first.start >= end || first.loc.start.line !== trailingLine) continue;
      spans.push({ heir: node, start, end });
    }
  }
  const localized = new Map();
  for (const [node, indexes] of ownedCommentIndexes({ heirs: [], spans, comments })) {
    const owned = [];
    for (const index of indexes) if (!taken.has(index) && !tails.indexes.has(index)) {
      taken.add(index);
      owned.push(comments[index]);
    }
    if (owned.length) localized.set(node, owned);
  }
  return localized;
}

// An extracted binding owns its discarded source range. A retained expression can still
// print a comment in its original list or after its original token inside that range.
function collectOwnedTails(heirComments, layout, source) {
  const { listHosts, movedTails, comments, locate, trailEnds, endOwners, bindingLists, blankBefore } = layout;
  // Splitting the original line must not make its next-line directive cover a sibling.
  for (const siblings of bindingLists) for (let i = 1; i < siblings.length; i++) {
    const previous = siblings[i - 1].declaration ?? siblings[i - 1];
    const last = previous.declarations?.at(-1) ?? previous;
    const binding = last.id ?? last.left;
    if (heirComments.get(binding)?.some(index => isNextLineDisableDirective(comments[index].value)
      && comments[index].loc.end.line === locate(binding.ownedCommentsAt).line)) {
      const next = siblings[i];
      blankBefore.add(next.type === 'VariableDeclarator' ? next.id : next);
    }
  }
  const taken = new Set();
  for (const [heir, indexes] of heirComments) for (const index of indexes) {
    const { start, end } = comments[index];
    if (!(heir.start <= start && end <= heir.end)) taken.add(index);
  }
  // a list's tail prints where the list closes, and a comment trailing a node on its line right after
  // that node - both off the cursor like an owned run
  const tails = collectListTails({ hosts: listHosts, movedTails, comments, taken, source, locate });
  collectTrailingComments({ tails, trailEnds, endOwners, comments, taken, locate });
  for (const [heir, indexes] of heirComments) {
    const remaining = indexes.filter(index => !tails.indexes.has(index));
    if (remaining.length) heirComments.set(heir, remaining);
    else heirComments.delete(heir);
    for (const index of remaining) taken.add(index);
  }
  return { taken, tails };
}

// the tails no visit wrote go back to the cursor; true when there were any
function dropUnwrittenTails(tails) {
  let dropped = false;
  for (const map of [tails.byMember, tails.byHost, tails.byGap, tails.byEnd]) {
    for (const [key, tail] of map) {
      if (tails.written.has(tail)) continue;
      map.delete(key);
      for (const index of tail.indexes) tails.indexes.delete(index);
      dropped = true;
    }
  }
  tails.written.clear();
  return dropped;
}

function isLineTerminator(code) {
  return code === 0x0A || code === 0x0D || code === 0x2028 || code === 0x2029;
}

// horizontal whitespace - what an indent is made of and what a same-line scan steps over
function isIndentChar(code) {
  return code === 0x20 || code === 0x09;
}

// the binding hosts whose value slot a directive may lead: [the slot ahead of the `=`, the value slot]
const DIRECTIVE_VALUE_SLOTS = {
  VariableDeclarator: ['id', 'init'],
  AssignmentPattern: ['left', 'right'],
  AssignmentExpression: ['left', 'right'],
};

// does nothing but horizontal whitespace precede `offset` on its line?
function opensOwnLine(source, offset) {
  for (let i = offset - 1; i >= 0; i--) {
    const code = source.charCodeAt(i);
    if (isIndentChar(code)) continue;
    return code === 0x0A || code === 0x0D || code === 0x2028 || code === 0x2029;
  }
  return true;
}

// does a token follow `offset` on the same line? horizontal whitespace is skipped; a line
// terminator or the end of the source says no
function followsOnLine(source, offset) {
  for (let i = offset; i < source.length; i++) {
    const code = source.charCodeAt(i);
    if (isIndentChar(code)) continue;
    return code !== 0x0A && code !== 0x0D && code !== 0x2028 && code !== 0x2029;
  }
  return false;
}

// print a parsed program back to source. `jsx` picks the tsx language - the caller owns
// the id-to-dialect decision, same as it owns it for the parse. the returned map keeps
// the plugin's map contract: `sources[0]` keeps the full id (SFC sub-block
// identity), `file` is the query-stripped basename. The printer includes original content;
// the post stage owns its omission when chaining through a pre-stage map.
export function printProgram({
  program,
  comments,
  source,
  id,
  jsx = false,
  anchoredComments = null,
  leadingPragmas = [],
  originalSource = source,
}) {
  // for a `.mjs`/`.cjs` parse oxc reports the hashbang BOTH as `program.hashbang` and as a
  // comment; printing both would double it - the re-emission below owns it
  const hashbangStart = program.hashbang?.start;
  let ownComments = hashbangStart === undefined && !leadingPragmas.length ? comments
    : comments.filter(comment => comment.start !== hashbangStart && !leadingPragmas.includes(comment));
  const anchors = new Map(anchoredComments);
  // A file license ahead of the first authored body statement stays ahead of
  // injected imports and temporaries, after any original hashbang and directives.
  if (ownComments.length) {
    const prefix = program.body.findIndex(node => node.start === undefined && !node.replacedSpan);
    if (prefix !== -1
      && program.body.slice(0, prefix).every(node => node.type === 'ImportDeclaration' || isPrologueDirectiveStatement(node))) {
      const start = program.body[prefix - 1]?.end ?? program.hashbang?.end ?? 0;
      const end = codeOffset(source, comments, start, 1);
      let first = sortedPrefixLength(ownComments, comment => comment.start < start);
      // A comment trailing the last authored import or directive stays on that line.
      if (prefix) {
        const line = /[^\n\r\u2028\u2029]*/y;
        line.lastIndex = start;
        line.test(source);
        while (first < ownComments.length && ownComments[first].end <= end && ownComments[first].start < line.lastIndex) first++;
      }
      const through = licenseHeaderEnd(ownComments, first, end);
      if (through > first) {
        const target = program.body[prefix];
        anchors.set(target, [...ownComments.slice(first, through), ...anchors.get(target) ?? []]);
        ownComments = ownComments.toSpliced(first, through - first);
      }
    }
  }
  // a ChainExpression whose every `?.` an emission erased is a dead wrapper: esrap prints
  // it transparently, so an assignment left inside loses its required parens and the
  // output stops parsing - unwrap before printing (babel never emits the bare wrapper).
  // a wrapper owns exactly the links on its OWN spine (down through objects and callees,
  // stopping at a nested wrapper, which owns its own): asking whether any `?.` sits ANYWHERE
  // inside called a wrapper live off a chain it does not own - a store whose VALUE is a chain
  // kept the wrapper the render had emptied, and `null == (q = g?.self)` printed unparenthesized
  function chainOwnsLiveOptional(node) {
    for (let cur = node; cur && typeof cur === 'object';) {
      if (cur.optional === true) return true;
      if (cur.type === 'MemberExpression') cur = cur.object;
      else if (cur.type === 'CallExpression' || cur.type === 'NewExpression') cur = cur.callee;
      else if (TRANSPARENT_EXPR_WRAPPER_TYPES.has(cur.type)) cur = cur.expression;
      else return false;
    }
    return false;
  }
  const layout = synthesizeLocs(program, ownComments, source);
  const {
    comments: locatedComments,
    bodies,
    blankBefore,
    hasChainExpression,
    hasOptionalSuffix,
    heirs,
    seqParenTails,
    sourceStarts,
  } = layout;
  // A surviving source node keeps its default's comments, including a rewritten default's span.
  // No source node in the span means the default was removed: do not annotate a lifted effect.
  const spans = program.defaultCommentSpans;
  if (spans) for (const [start, end] of spans) {
    const next = sortedPrefixLength(sourceStarts, offset => offset < start);
    if (next === sourceStarts.length || sourceStarts[next] >= end) {
      heirs.push({ ownedCommentsAt: start, ownedCommentsEnd: end, discardedComments: true });
    }
  }
  // Owned comments leave the offset flush: moved defaults keep theirs, removed defaults drop theirs.
  const heirComments = ownedCommentIndexes({ ...layout, comments: ownComments, source });
  const { taken, tails } = collectOwnedTails(heirComments, layout, source);
  const localized = localizeBodyComments({ bodies, comments: locatedComments, taken, tails });
  for (const [heir, indexes] of heirComments) {
    if (heir.discardedComments) continue;
    const owned = indexes.map(index => locatedComments[index]);
    // A range ending at the binding consists entirely of leading comments. The outer cursor
    // must flush its earlier comments before printing them; only an interior needs a local cursor.
    if (heir.type !== 'Literal' && typeof heir.ownedCommentsEnd === 'number' && heir.ownedCommentsEnd !== sourceOffset(heir, 'start')) {
      localized.set(heir, owned);
    } else anchors.set(heir, [...owned, ...anchors.get(heir) ?? []]);
  }
  // the dead-chain unwrap pays a full-tree walk - a file with no ChainExpression at all
  // (the loc walk already looked at every node) has nothing to unwrap
  if (hasChainExpression) (function unwrapDeadChains(node) {
    if (Array.isArray(node)) {
      node.forEach(item => unwrapDeadChains(item));
      return;
    }
    if (!node || typeof node !== 'object') return;
    // eslint-disable-next-line no-restricted-syntax -- perf: AST hot path, plain objects
    for (const key in node) {
      if (key === 'loc' || key === 'range') continue;
      const value = node[key];
      let child = value;
      while (child?.type === 'ChainExpression' && !chainOwnsLiveOptional(child.expression)) {
        child = child.expression;
      }
      if (child !== value) node[key] = child;
      unwrapDeadChains(node[key]);
    }
  })(program);

  // the print proper, over whatever the tails left on the cursor
  function render() {
    const printComments = taken.size || tails.indexes.size
      ? locatedComments.filter((comment, index) => !taken.has(index) && !tails.indexes.has(index)) : locatedComments;
    // Moved defaults and same-line statements have their own comment cursors. A receiver or
    // sibling must not flush their interiors, including annotations inside call arguments.
    function createLanguage(dialectComments) {
      const dialect = withCorpusGapOverrides((jsx ? tsx : ts)({ comments: dialectComments }), tails, program.sourceType === 'script', {
        blankBefore,
        hasOptionalSuffix,
        seqParenTails,
      });
      for (const type of new Set(anchors.keys().map(node => node.type))) {
        const base = dialect[type];
        if (typeof base !== 'function') continue;
        dialect[type] = (node, context) => {
          const anchored = anchors.get(node);
          if (anchored) for (const comment of anchored) writeAnchoredComment(comment, context, node);
          base(node, context);
        };
      }
      return dialect;
    }
    const language = createLanguage(printComments);
    if (leadingPragmas.length) {
      const base = language.Program;
      language.Program = (node, context) => {
        for (const comment of leadingPragmas) writeAnchoredComment(comment, context);
        base(node, context);
      };
    }
    function visitLocalized(node, context, visit, base) {
      const frameComments = localized.get(node);
      if (!frameComments?.length) return base(node, context, visit);
      const previous = { ...language };
      const local = createLanguage(frameComments);
      Object.assign(language, local, { _: (child, ctx, next) => visitLocalized(child, ctx, next, local._) });
      try {
        local._(node, context, child => local[child.type](child, context));
        // Empty argument lists have no child to flush their interior comments. End the local
        // cursor here, as the next source token would, before restoring the enclosing frame.
        if (node.loc) local._(
          { type: 'EmptyStatement', loc: { start: node.loc.end, end: node.loc.end } },
          context,
          () => { /* Flush comments without a source token. */ },
        );
      } finally {
        Object.assign(language, previous);
      }
    }
    if (localized.size) {
      const base = language._;
      language._ = (node, context, visit) => visitLocalized(node, context, visit, base);
    }
    return print(program, language, {
      sourceMapSource: id,
      sourceMapContent: originalSource,
    });
  }
  let printed = render();
  // a tail rides its node's visit, and a node the printer spells without visiting it would take the
  // tail down with it: such a tail goes back to the cursor, and the file prints again
  if (dropUnwrittenTails(tails)) printed = render();
  let { code } = printed;
  const { map } = printed;
  // esrap has no Hashbang handler; re-emit it and shift the map one generated line down
  // (a leading `;` in the mappings string is exactly one empty line)
  if (program.hashbang) {
    code = `#!${ program.hashbang.value }\n${ code }`;
    map.mappings = `;${ map.mappings }`;
  }
  if (id !== undefined) map.file = stripQueryHash(id).split(/[/\\]/).pop() || id;
  restoreSourceMapColumns(map, code, originalSource.length - source.length);
  return { code, map };
}
