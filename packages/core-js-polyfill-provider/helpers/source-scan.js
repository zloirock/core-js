import {
  SINGLE_STATEMENT_SLOTS,
  isASTNode,
  receiverSpineChild,
  sortedPrefixLength,
  statementListOf,
  unwrapRuntimeExpr,
  walkAstChildren,
  walkAstNodes,
} from './ast-patterns.js';

// A replacement owns its receiver spine, including wrappers and stored values, but not
// independent keys, prefixes or arguments. Directive-free files never walk that spine.
export function isDisabledByLines(node, disabledLines, offsetToLine = null, receiver = false) {
  if (!disabledLines?.size) return false;
  for (let current = node; current; current = receiver ? receiverSpineChild(current) : null) {
    // A sequence and its wrappers start at the prefix; only the tail supplies the receiver.
    if (receiver && unwrapRuntimeExpr(current)?.type === 'SequenceExpression') continue;
    const line = offsetToLine
      ? typeof current.start === 'number' ? offsetToLine(current.start) : null
      : current.loc?.start?.line;
    if (disabledLines.has(line)) return true;
  }
  return false;
}

// ES spec LineTerminator: U+000A, U+000D (skip the LF half of CRLF), U+2028, U+2029
function collectLineStarts(code) {
  const lineStarts = [0];
  const terminator = /\r\n|[\n\r\u2028\u2029]/g;
  while (terminator.test(code)) lineStarts.push(terminator.lastIndex);
  return lineStarts;
}

function lineIndexFor(lineStarts, offset) {
  return Math.max(sortedPrefixLength(lineStarts, start => start <= offset) - 1, 0);
}

// the line table is built on the FIRST query, not on construction: the directive scan asks for a
// line only when the file actually carries a core-js directive comment, which almost none do -
// eager construction spent a full source scan plus an O(lines) array per file, then threw it away
export function buildOffsetToLine(code) {
  let lineStarts = null;
  return offset => lineIndexFor(lineStarts ??= collectLineStarts(code), offset) + 1;
}

// ESTree/sourcemap `loc` positions: 1-based line, 0-BASED column (the two consumers of the
// diagnostics builder below want 1-based columns instead). eager and unguarded - the AST
// printer locates every node of every file, so the lazy build and the range check of the
// diagnostics twin would only add per-call cost
export function buildOffsetToLoc(code) {
  const lineStarts = collectLineStarts(code);
  let lineIndex = 0;
  return offset => {
    // Repeated or next-line positions need no search; jumps in either direction still do.
    const nextStart = lineStarts[lineIndex + 1] ?? Infinity;
    if (!(offset >= lineStarts[lineIndex] && offset < nextStart)) {
      if (offset >= nextStart && offset < (lineStarts[lineIndex + 2] ?? Infinity)) lineIndex++;
      else lineIndex = lineIndexFor(lineStarts, offset);
    }
    return { line: lineIndex + 1, column: offset - lineStarts[lineIndex] };
  };
}

// 1-based line + column; returns null when offset is not an in-range non-negative integer.
// shared lineStarts table lets column = offset - lineStarts[lineIndex] + 1 in O(log n).
// accepts offset === code.length so an EOF-anchored diagnostic still reports a valid position
export function buildOffsetToLineColumn(code) {
  const lineStarts = collectLineStarts(code);
  return offset => {
    if (!Number.isInteger(offset) || offset < 0 || offset > code.length) return null;
    const lineIndex = lineIndexFor(lineStarts, offset);
    return { line: lineIndex + 1, column: offset - lineStarts[lineIndex] + 1 };
  };
}

// Keep JSDoc indentation within one line: consuming line breaks would rescan the same
// suffix from every line start on a miss. `m` still finds directives on continuation lines.
const DIRECTIVE = /^(?:[^\S\n\r\u2028\u2029]|\*)*core-js-disable-(?<kind>file|line|next-line)(?:\s|$)/m;

// Only overlapping node types need normalization and phase chaining. Keep that work out
// of the common loop that copies disjoint visitor entries.
function combineVisitorHandlers(current, handler) {
  function toObject(v) {
    return typeof v === 'function' ? { enter: v } : v;
  }

  function chain(f, g) {
    return function (path, ...rest) {
      f.call(this, path, ...rest);
      g.call(this, path, ...rest);
    };
  }

  const a = toObject(current);
  const b = toObject(handler);
  const combined = {};
  for (const phase of ['enter', 'exit']) {
    if (a[phase] && b[phase]) combined[phase] = chain(a[phase], b[phase]);
    else if (a[phase] || b[phase]) combined[phase] = a[phase] || b[phase];
  }
  return combined;
}

// merge two visitor objects - combine handlers for same node type
// supports function (shorthand for enter), { enter, exit }, and mixed formats.
// `$` is the estree-toolkit metadata key (e.g. `{ scope: true }`); it carries no enter/exit
// handlers and is merged shallowly so neither side's metadata is dropped
export function mergeVisitors(base, extra) {
  const merged = { ...base };
  for (const [key, handler] of Object.entries(extra)) {
    if (key === '$') {
      merged.$ = { ...merged.$, ...handler };
      continue;
    }
    // treat null/undefined on either side as "no handler" - `in merged` alone would pass
    // an explicit `base.X = null` into `toObject`, which later throws on `.enter`
    const current = merged[key];
    if (current === null || current === undefined) {
      merged[key] = handler;
    } else if (handler !== null && handler !== undefined) {
      const combined = combineVisitorHandlers(current, handler);
      // an all-empty combined handler (`{}` from two no-enter/exit sides) is inert on dispatch
      // (absent enter/exit = no-op); drop it for tidiness rather than keep a dead entry
      if (combined.enter || combined.exit) merged[key] = combined;
      else delete merged[key];
    }
  }
  return merged;
}

// the directive the anchors below emit - one spelling, so a re-parse of our own output reads it
// through the same scan as the author's
export const DISABLE_NEXT_LINE_DIRECTIVE = 'core-js-disable-next-line';

// the kind a comment's directive names - `file`, `line` or `next-line` - and null for a plain
// comment. a value that is no string names nothing: a sibling plugin's synthesized comment may
// lack `value` as it may lack a position, and every consumer reads it through here
export function disableDirectiveKind(value) {
  return typeof value === 'string' && value.includes('core-js-disable-') ? DIRECTIVE.exec(value)?.groups.kind ?? null : null;
}

// a `-line` / `-next-line` directive pins its LINE association; consumers that reflow
// text (the AST printer's roundtrip gate) need to know which comments carry one
export function isLineBoundDisableDirective(value) {
  const kind = disableDirectiveKind(value);
  return kind !== null && kind !== 'file';
}

// the leading spelling: a comment that covers the line under it, which is what an anchor is
export function isNextLineDisableDirective(value) {
  return disableDirectiveKind(value) === 'next-line';
}

// Move the actual directive between the key's line and the next statement. A block
// comment can mention the same spelling in prose before the line that declares it.
export function lineDisableDirectiveText({ type, value }, nextLine) {
  const directive = nextLine ? DISABLE_NEXT_LINE_DIRECTIVE : 'core-js-disable-line';
  const text = value.replace(DIRECTIVE, (match, kind) => match.replace(`core-js-disable-${ kind }`, directive));
  return type === 'Block' || type === 'CommentBlock' ? `/*${ text }*/` : `//${ text }`;
}

// the line a line-bound directive comment covers - ONE rule for the scan that decides coverage and
// for every channel that re-anchors an honoured directive: `-line` covers the line the comment
// OPENS on (the README's "current line"; a multi-line block that closes lower still covers where it
// began), `-next-line` covers the line after the one it CLOSES on. babel carries `loc`, oxc offsets;
// a comment with neither (a sibling plugin's synthesis) covers nothing
export function directiveCoveredLine(comment, offsetToLine) {
  let startLine, endLine;
  if (comment.loc) {
    startLine = comment.loc.start.line;
    endLine = comment.loc.end.line;
  } else if (offsetToLine && comment.start !== undefined && comment.end !== undefined) {
    startLine = offsetToLine(comment.start);
    endLine = offsetToLine(comment.end - 1);
  } else return null;
  return isNextLineDisableDirective(comment.value) ? endLine + 1 : startLine;
}

// `firstStmtStart`: `disable-file` fires only above all code (eslint-style scope).
// `ast`: enables multi-line expansion for `disable-next-line` so directives cover the
// whole following statement, not just its first line
export function parseDisableDirectives({ comments, offsetToLine, firstStmtStart, ast }) {
  if (!comments) return null;
  const lines = new Set();
  // Searches for different directives probe many of the same statement boundaries.
  // Babel supplies lines directly; only the offset-based parser needs the table.
  let lineAt;
  for (const comment of comments) {
    const kind = disableDirectiveKind(comment?.value);
    if (kind === null) continue;
    if (kind === 'file') {
      // `firstStmtStart` is conventionally undefined when the file has no statements;
      // accept null too (`a == null` covers both) so callers that prefer null-default
      // semantics don't silently fall through to a numeric comparison against 0
      if (firstStmtStart === undefined || firstStmtStart === null || comment.end <= firstStmtStart) return true;
      continue;
    }
    const covered = directiveCoveredLine(comment, offsetToLine);
    if (covered === null) continue;
    lines.add(covered);
    if (kind === 'line') continue;
    if (ast && !comment.loc && offsetToLine && !lineAt) {
      const byOffset = new Map();
      lineAt = offset => {
        let line = byOffset.get(offset);
        if (line === undefined) byOffset.set(offset, line = offsetToLine(offset));
        return line;
      };
    }
    const stmtEndLine = ast ? findStatementEndLine({ node: ast, targetLine: covered, offsetToLine: lineAt ?? offsetToLine }) : null;
    if (stmtEndLine > covered) {
      for (let i = covered + 1; i <= stmtEndLine; i++) lines.add(i);
    }
  }
  return lines.size ? lines : null;
}

// the only wrappers a directive scan descends PAST: they share a start line with their first
// child, and their end is the end of the file - falling back to it would disable the rest of the
// file instead of the targeted statement. `File` is babel's wrapper around Program.
// everything else that OPENS on the target line spans to its own end, brace hosts included
const PROGRAM_WRAPPER_TYPES = new Set(['Program', 'File']);

// text between JSX children and the quasis of a template: nodes by shape, never hosts of anything a
// directive could cover. a whitespace run between two JSX children opens on one line and ends on the
// next, so taking it for a host spans the directive over the child on the line below it
const TEXT_NODE_TYPES = new Set(['JSXText', 'TemplateElement']);

// the scan descends the SOURCE's own nesting, so a depth budget answers "the user nested deeply"
// exactly as it answers a broken tree: the previous cap of 64 truncated at ~16 levels of nested
// callbacks and the directive silently lost its multi-line span there, revoking the opt-out and
// injecting on a line the user disabled. an explicit worklist keeps the depth off the JS stack, so
// the walk needs no budget; `visited` covers the only unbounded case left, a cyclic foreign tree.
// the recursion this replaces only ever propagated the MAX end-line upward, so one flat accumulator
// over the whole frontier is the same answer. the descent takes only the children that can hold
// the line (`pushChildrenHolding`): pushing every member of every list walked made the scan pay
// the whole top level per directive, (directives x top-level statements) - two line lookups per
// member on the offset-carrying parser - and a file with an opt-out per statement went quadratic
function findStatementEndLine({ node, targetLine, offsetToLine }) {
  const pending = isASTNode(node) ? [node] : [];
  // only nodes we DESCEND from need recording - the two `continue`s above are terminal, so a cycle
  // can only close through this set
  const descended = new Set();
  let best = null;
  while (pending.length) {
    const cur = pending.pop();
    if (TEXT_NODE_TYPES.has(cur.type)) continue;
    const lines = nodeLineSpan(cur, offsetToLine);
    if (!lines || lines.start > targetLine || lines.end < targetLine) continue;
    // a host OPENING on the target line spans the directive across its WHOLE body - decided BEFORE
    // descending: an inline first statement on the same line would otherwise return its own shorter
    // end-line and the directive would under-cover the block's trailing lines
    if (lines.start === targetLine && !PROGRAM_WRAPPER_TYPES.has(cur.type)) {
      // the FARTHEST matching end wins - siblings sharing the target line must not shorten it
      if (best === null || lines.end > best) best = lines.end;
      continue;
    }
    if (descended.has(cur)) continue;
    descended.add(cur);
    pushChildrenHolding(cur, targetLine, offsetToLine, pending);
  }
  return best;
}

// the children of `cur` that can hold `targetLine`, pushed for the scan above. a single-slot child
// goes as is - the pop filters it; a LIST child is a source-ordered run of non-overlapping siblings,
// so the members holding the line are contiguous: a binary search over their start lines finds the
// last one opening on or before it, and the run walks back while a member still reaches it. a list
// the search cannot order - a hole, a non-node, a member without a position (a sibling plugin's
// synthesis) at a probe - takes the element-wise push instead, which is the pop's own filter again
function pushChildrenHolding(cur, targetLine, offsetToLine, pending) {
  // eslint-disable-next-line no-restricted-syntax -- perf: AST hot path, plain objects
  for (const key in cur) {
    const value = cur[key];
    if (Array.isArray(value)) pushListMembersHolding(value, targetLine, offsetToLine, pending);
    else if (isASTNode(value)) pending.push(value);
  }
}

// the list half of the descent above: the search, the walk back, and the element-wise fallback
function pushListMembersHolding(list, targetLine, offsetToLine, pending) {
  let lo = 0;
  let hi = list.length - 1;
  let last = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const span = isASTNode(list[mid]) ? nodeLineSpan(list[mid], offsetToLine) : null;
    if (!span) {
      // element-wise, never a spread: a generated file's statement list can exceed the argument limit
      for (const member of list) if (isASTNode(member)) pending.push(member);
      return;
    }
    if (span.start <= targetLine) {
      last = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  for (let i = last; i >= 0; i--) {
    const member = list[i];
    const span = isASTNode(member) ? nodeLineSpan(member, offsetToLine) : null;
    // a hole or a position-less member carries no order of its own; the members around it keep theirs
    if (!span) continue;
    if (span.end < targetLine) break;
    pending.push(member);
  }
}

// babel carries `node.loc.start/end.line`; oxc carries offsets only
function nodeLineSpan(node, offsetToLine) {
  if (node.loc) return { start: node.loc.start?.line, end: node.loc.end?.line };
  if (offsetToLine && typeof node.start === 'number' && typeof node.end === 'number') {
    return { start: offsetToLine(node.start), end: offsetToLine(node.end - 1) };
  }
  return null;
}

// The comments a statement owns as its own annotation: the run directly above it, unbroken by a
// blank line, below the line the code ahead of them ends on (`codeLine`). A block the author separated
// reads as a file or section header and stays where it was written; a comment sharing a line with that
// code trails it. `comments` stand between that code and the statement, in source order. A rewrite
// that lifts effects out of a host's initializers prints them above what the host owns: the comments
// keep leading the first statement that binds, so a JSDoc type keeps typing the declaration
export function ownedLeadingComments({ comments, statementLine, codeLine = 0, offsetToLine = null }) {
  let at = comments.length;
  let expected = statementLine;
  for (; at > 0; at--) {
    // a synthesized comment carries no position and joins the run it stands in
    const span = nodeLineSpan(comments[at - 1], offsetToLine);
    if (span && (span.end + 1 < expected || span.start <= codeLine)) break;
    if (span) expected = span.start;
  }
  return comments.slice(at);
}

// Minifier/bundler annotations that mark only the immediately following call or function as pure.
export function isCallPurityPragma(value) {
  return typeof value === 'string' && /[#@]__(?:NO_SIDE_EFFECTS|PURE)__/u.test(value);
}

function isTSSuppressionPragma(value, type) {
  if (type === 'CommentLine' || type === 'Line') return /^\/?\s*@ts-(?:expect-error|ignore)/u.test(value);
  const breakAt = Math.max(
    value.lastIndexOf('\n'),
    value.lastIndexOf('\r'),
    value.lastIndexOf('\u2028'),
    value.lastIndexOf('\u2029'),
  );
  const line = breakAt === -1 ? value : value.slice(breakAt + 1).trimStart();
  return /^[*/]*\s*@ts-(?:expect-error|ignore)/u.test(line);
}

const NON_BLOCK_ESLINT_PRAGMA = /(?<![\w$\-/])@(?:satisfies|type)(?=$|[\s(*:{])|eslint-disable-(?:next-)?line|prettier-ignore\b/u;
const ESLINT_BLOCK_DIRECTIVE = /^\s*eslint(?:-(?:dis|en)able)?(?=$|[\s:])/u;

function isEslintBlockDirective(value, type) {
  return type !== 'Line' && type !== 'CommentLine' && ESLINT_BLOCK_DIRECTIVE.test(value);
}

// Comments whose meaning is bound to the immediately following statement, call, or binding.
export function isStatementPragma(value, type) {
  return typeof value === 'string' && (
    isLineBoundDisableDirective(value)
    || isCallPurityPragma(value)
    || isTSSuppressionPragma(value, type)
    || (!isEslintBlockDirective(value, type) && NON_BLOCK_ESLINT_PRAGMA.test(value))
  );
}

// A leading file license includes the attribution above it. A statement pragma
// ends the movable header so its association survives import injection.
export function licenseHeaderEnd(comments, first = 0, end = Infinity) {
  let through = first;
  for (let i = first; i < comments.length && (comments[i].end ?? 0) <= end; i++) {
    const { type, value } = comments[i];
    if (isStatementPragma(value, type)) break;
    if (value.startsWith('!') || /@(?:license|preserve)\b/iu.test(value)) through = i + 1;
  }
  return through;
}

const JSX_PRAGMA_CHECK = /@jsx(?:frag|importsource|runtime)?\s/iu;
const JSX_PRAGMA_TAG = /@jsx(?:frag|importsource|runtime)?(?=\s|$)/giu;
const JSX_PRAGMA_WITH_ARG = /@jsx(?:frag|importsource|runtime)?(?=\s|$)(?:\s+(?!@(?:jsx(?:frag|importsource|runtime)?|ts-(?:expect-error|ignore))(?:\s|$))\S+)?/giu;
const JSX_PRAGMA_TOKEN = /@jsx(?:frag|importsource|runtime)?(?=\s|$)(?:\s+(?!@(?:jsx(?:frag|importsource|runtime)?|ts-(?:expect-error|ignore))(?:\s|$))\S+)?|@\S+|[^\s*@]+(?:[^\S\n\r\u{2028}\u{2029}]+[^\s*@]+)*/giu;
const JSX_DIRECTIVE_HEAD = /^@jsx(?:frag|importsource|runtime)?(?:\s|$)/iu;
const TS_CHECK_LEAD = /^\/?\s*@ts-(?:no)?check(?::|(?=$|\s))/iu;
const TRIPLE_SLASH_XML_LEAD = /^\/\s*<(?:amd-(?:dependency|module)|reference)\s(?:"[^"]*"|'[^']*'|[^"'/]|\/(?!>))*\/>/iu;
const JSDOC_NON_JSX_TAG = /@(?!_(?:\s|$)|jsx(?:frag|importsource|runtime)?(?:\s|$))\S/iu;

function isLineComment(comment) {
  return comment.type === 'Line' || comment.type === 'CommentLine';
}

function isTsCheckLine(comment) {
  return isLineComment(comment) && TS_CHECK_LEAD.test(comment.value);
}

function isTripleSlashXmlLine(comment) {
  return isLineComment(comment) && TRIPLE_SLASH_XML_LEAD.test(comment.value);
}

export function isTsFileDirective(comment) {
  return isTsCheckLine(comment) || isTripleSlashXmlLine(comment);
}

// SWC couples `@jsxImportSource` and `@jsxRuntime` (either can switch the active runtime).
function commentTagGroups(comment, hasJsx, hasTsCheck) {
  const groups = [];
  if (hasJsx) for (const match of comment.value.matchAll(JSX_PRAGMA_TAG)) {
    const tag = match[0].toLowerCase();
    groups.push(tag === '@jsx' || tag === '@jsxfrag' ? tag : 'runtime');
  }
  if (hasTsCheck) groups.push('tscheck');
  if (isEslintBlockDirective(comment.value, comment.type)) groups.push('eslint');
  return groups;
}

function isMixedJsxComment(comment) {
  const { type, value } = comment;
  if (isStatementPragma(value, type)) return true;
  if (isLineComment(comment) || !value.startsWith('*')) return false;
  return JSDOC_NON_JSX_TAG.test(value.replaceAll(JSX_PRAGMA_WITH_ARG, ''));
}

function neutralizeTokens(text) {
  return text.replaceAll(
    JSX_PRAGMA_TOKEN,
    token => JSX_DIRECTIVE_HEAD.test(token) ? token : token.startsWith('@') ? '@_' : '_',
  );
}

// Replace non-JSX tokens with neutral placeholders so statement-bound directives, JSDoc tags,
// licenses, and purity annotations stay on their original statement while every JSX consumer
// sees the exact line breaks, leading `*`, whitespace, casing, `@tag` slots, and `*/` boundary.
// Keep leading single-line `@ts-check`/`@ts-nocheck` (and TS triple-slash XML directives when
// the caller strips them from the stayed comment), and demote `/**` to `/* *` so TSDoc skips it.
function neutralizeMixedJsxComment(value, isLine, keepXmlLead = false) {
  const lead = isLine
    ? (TS_CHECK_LEAD.exec(value) ?? (keepXmlLead ? TRIPLE_SLASH_XML_LEAD.exec(value) : null))?.[0] ?? ''
    : '';
  const body = lead + neutralizeTokens(lead ? value.slice(lead.length) : value);
  return !isLine && body.startsWith('*') ? ` ${ body }` : body;
}

function sameComment(a, b) {
  return a.type === b.type && a.value === b.value;
}

function sameHeaderComment(prior, copy) {
  if (sameComment(prior, copy)) return true;
  if (prior.type !== copy.type) return false;
  const isLine = isLineComment(prior);
  if (JSX_PRAGMA_CHECK.test(prior.value)) {
    return neutralizeMixedJsxComment(prior.value, isLine) === copy.value
      || (isLine && TRIPLE_SLASH_XML_LEAD.test(prior.value)
        && neutralizeMixedJsxComment(prior.value.replace(TRIPLE_SLASH_XML_LEAD, '_'), true) === copy.value);
  }
  return isLine && TS_CHECK_LEAD.exec(prior.value)?.[0] === copy.value;
}

// Return the byte shift between Babel AST offsets (e.g. parserOpts.startIndex) and `file.code`.
export function babelSourceBaseOffset(file) {
  const code = file?.code;
  if (typeof code !== 'string') return 0;
  const root = file.ast?.start === undefined ? file.ast?.program : file.ast;
  const start = root?.start ?? root?.loc?.start?.index;
  const end = root?.end ?? root?.loc?.end?.index;
  const hasSpan = typeof start === 'number' && typeof end === 'number';
  if (hasSpan && end - start === code.length) return start;
  const startIndex = file.opts?.parserOpts?.startIndex;
  return Number.isInteger(startIndex) && (!hasSpan || end > code.length) ? startIndex : 0;
}

// Count ECMAScript line terminators (LF, CR, CRLF, LS, PS) in `text.slice(start, end)`.
export function countLineBreaks(text, start, end) {
  let count = 0;
  for (let i = start; i < end; i++) {
    const ch = text.charCodeAt(i);
    if (ch === 13) {
      count++;
      if (text.charCodeAt(i + 1) === 10) i++;
    } else if (ch === 10 || ch === 0x2028 || ch === 0x2029) count++;
  }
  return count;
}

const NEXT_LINE_SUPPRESSION = /^\s*(?:deno-lint-ignore|eslint-disable-next-line)(?=$|\s)/u;
const SAME_LINE_SUPPRESSION = /^\s*eslint-disable-line(?=$|\s)/u;

function prefixLineSpans(prefix, source, baseOffset) {
  if (prefix.every(comment => comment.loc)) {
    return prefix.map(comment => ({ start: comment.loc.start.line, end: comment.loc.end.line }));
  }
  if (typeof source !== 'string') return null;
  const spans = [];
  let line = 1;
  let cursor = 0;
  for (const comment of prefix) {
    const rawStart = comment.start ?? comment.loc?.start?.index;
    const rawEnd = comment.end ?? comment.loc?.end?.index;
    if (typeof rawStart !== 'number' || typeof rawEnd !== 'number') return null;
    const startOffset = rawStart - baseOffset;
    const endOffset = rawEnd - baseOffset;
    if (startOffset < cursor || endOffset > source.length) return null;
    line += countLineBreaks(source, cursor, startOffset);
    const start = line;
    line += countLineBreaks(source, startOffset, endOffset);
    spans.push({ start, end: line });
    cursor = endOffset;
  }
  return spans;
}

function lineSuppressedBy(prefix, source, baseOffset, lastSharesCodeLine) {
  if (prefix.every(comment => !NEXT_LINE_SUPPRESSION.test(comment.value) && !SAME_LINE_SUPPRESSION.test(comment.value))) {
    return null;
  }
  const spans = prefixLineSpans(prefix, source, baseOffset);
  if (!spans) return {
    collect(comment, index, out) {
      let found = false;
      if (index > 0 && NEXT_LINE_SUPPRESSION.test(prefix[index - 1].value)) {
        found = true;
        out.push([prefix[index - 1], prefix[index - 1].value]);
      }
      if (index + 1 < prefix.length && SAME_LINE_SUPPRESSION.test(prefix[index + 1].value)) {
        found = true;
        out.push([prefix[index + 1], prefix[index + 1].value]);
      }
      return found;
    },
  };
  const firstCodeLine = lastSharesCodeLine ? spans.at(-1).end : null;
  const targets = new Map();
  for (let i = 0; i < prefix.length; i++) {
    const comment = prefix[i];
    const isNext = NEXT_LINE_SUPPRESSION.test(comment.value);
    const line = isNext ? spans[i].end + 1
      : SAME_LINE_SUPPRESSION.test(comment.value) ? spans[i].start : null;
    if (line === null || (isNext && line === firstCodeLine)) continue;
    const list = targets.get(line);
    if (list) list.push(comment);
    else targets.set(line, [comment]);
  }
  if (!targets.size) return null;
  const recorded = new Set();
  return {
    collect(comment, index, out) {
      const { start, end } = spans[index];
      let found = false;
      for (let line = start; line <= end; line++) {
        const list = targets.get(line);
        if (!list || (list.length === 1 && list[0] === comment)) continue;
        found = true;
        if (recorded.has(list)) continue;
        recorded.add(list);
        for (const sup of list) out.push([sup, sup.value]);
      }
      return found;
    },
  };
}

function recordStayed(stayedValues, pending, unchanged = false) {
  if (!stayedValues) return;
  for (const [comment, value] of pending) stayedValues.set(comment, unchanged ? comment.value : value);
}

function collectLeadingPragmas(prefix, header, stayedValues, source, baseOffset, lastSharesCodeLine) {
  const pragmas = prefix.slice(0, header);
  const rest = prefix.slice(header);
  const includeTsChecks = pragmas.some(isTsCheckLine)
    || rest.some(comment => JSX_PRAGMA_CHECK.test(comment.value) && isTsCheckLine(comment));
  if (!includeTsChecks && rest.every(comment => !JSX_PRAGMA_CHECK.test(comment.value))) return pragmas;
  const includeXml = rest.some(comment => JSX_PRAGMA_CHECK.test(comment.value) && isTripleSlashXmlLine(comment));
  const includeEslint = rest.some(comment => JSX_PRAGMA_CHECK.test(comment.value) && isEslintBlockDirective(comment.value, comment.type));
  const suppressedBy = stayedValues ? lineSuppressedBy(prefix, source, baseOffset, lastSharesCodeLine) : null;
  const mixedGroups = new Set();
  const copySlots = [];
  const pendingStayed = [];
  let firstCopy = -1;
  for (let i = header; i < prefix.length; i++) {
    const comment = prefix[i];
    const hasJsx = JSX_PRAGMA_CHECK.test(comment.value);
    const hasTsCheck = isTsCheckLine(comment);
    const hasXml = isTripleSlashXmlLine(comment);
    const hasEslint = isEslintBlockDirective(comment.value, comment.type);
    if (!hasJsx && !(includeTsChecks && hasTsCheck) && !(includeXml && hasXml) && !(includeEslint && hasEslint)) continue;
    const isMixed = Boolean(suppressedBy?.collect(comment, i, pendingStayed))
      || (hasJsx ? isMixedJsxComment(comment) : isStatementPragma(comment.value, comment.type));
    const groups = commentTagGroups(comment, hasJsx, hasTsCheck);
    // Keep mixed (and line-suppressed) comments in place with a neutralized header copy. For plain
    // colliding pragmas, move the full comment (preserving XML directives, licenses, prose, and
    // ESLint scope) to the header and leave only a neutralized JSX/@ts-check copy behind.
    if (isMixed || groups.some(group => mixedGroups.has(group))) {
      const keepOriginalInHeader = !isMixed && Boolean(stayedValues) && !(mixedGroups.has('eslint') && hasEslint);
      for (const group of groups) mixedGroups.add(group);
      const isLine = isLineComment(comment);
      const xmlLead = isMixed && hasXml && stayedValues ? TRIPLE_SLASH_XML_LEAD.exec(comment.value)?.[0] : null;
      if (!hasJsx && !hasTsCheck && !xmlLead) {
        pendingStayed.push([comment, comment.value]);
        continue;
      }
      const value = keepOriginalInHeader ? comment.value
        : hasJsx ? neutralizeMixedJsxComment(comment.value, isLine, Boolean(xmlLead))
        : hasTsCheck ? TS_CHECK_LEAD.exec(comment.value)[0]
        : xmlLead;
      const bodyValue = keepOriginalInHeader
        ? hasJsx ? neutralizeMixedJsxComment(comment.value, isLine) : TS_CHECK_LEAD.exec(comment.value)[0]
        : xmlLead ? `_${ comment.value.slice(xmlLead.length) }` : comment.value;
      const copy = { ...comment, value };
      if (!isMixed || xmlLead || !copySlots.length || !sameComment(pragmas[copySlots.at(-1)], copy)) {
        if (firstCopy === -1) firstCopy = pragmas.length;
        copySlots.push(pragmas.length);
        pragmas.push(copy);
        pendingStayed.push([comment, bodyValue]);
      } else pendingStayed.push([comment, comment.value]);
      continue;
    }
    pragmas.push(comment);
  }
  if (copySlots.length) {
    const prior = pragmas.slice(header, firstCopy).filter(item => commentTagGroups(
      item,
      JSX_PRAGMA_CHECK.test(item.value),
      isTsCheckLine(item),
    ).some(group => mixedGroups.has(group)));
    const offset = prior.length - copySlots.length;
    if (offset >= 0 && copySlots.every((slot, index) => sameHeaderComment(prior[offset + index], pragmas[slot]))) {
      recordStayed(stayedValues, pendingStayed, true);
      const dropped = new Set(copySlots);
      return pragmas.filter((_, index) => !dropped.has(index));
    }
  }
  recordStayed(stayedValues, pendingStayed);
  return pragmas;
}

// JSX consumers read the file prefix. Stop at the first source token, even when
// a preceding transform inserted a helper without a source range.
export function leadingFileComments(comments, source, hashbangEnd = 0, includeLicenses = true, baseOffset = 0, stayedValues = null) {
  if (!comments?.length) return [];
  const prefix = [];
  const whitespace = /\s*/y;
  let end = Math.max(hashbangEnd, baseOffset);
  for (const comment of comments) {
    const start = comment.start ?? comment.loc?.start?.index;
    const commentEnd = comment.end ?? comment.loc?.end?.index;
    if (commentEnd <= end) continue;
    if (source) {
      if (typeof start !== 'number' || end < baseOffset || start < baseOffset) break;
      whitespace.lastIndex = end - baseOffset;
      whitespace.test(source);
      if (whitespace.lastIndex !== start - baseOffset) break;
    }
    prefix.push(comment);
    if (typeof commentEnd === 'number') end = commentEnd;
  }
  let lastSharesCodeLine = false;
  if (source && prefix.length && end >= baseOffset && end - baseOffset < source.length) {
    whitespace.lastIndex = end - baseOffset;
    whitespace.test(source);
    lastSharesCodeLine = whitespace.lastIndex < source.length
      && countLineBreaks(source, end - baseOffset, whitespace.lastIndex) === 0;
  }
  return collectLeadingPragmas(
    prefix,
    includeLicenses ? licenseHeaderEnd(prefix) : 0,
    stayedValues,
    source,
    baseOffset,
    lastSharesCodeLine,
  );
}

export function leadingJsxPragmas(comments, source, hashbangEnd) {
  return leadingFileComments(comments, source, hashbangEnd, false);
}

// the source offset the first node under `root`, itself included, that carries a span opens at, or
// null. a zero-width span counts: it is the place a rewrite stamped where its host stood
export function firstSpelledOffset(root) {
  let at = null;
  walkAstNodes({ root, visit(node) {
    if (typeof node.start === 'number' && typeof node.end === 'number') at = node.start;
    return at === null;
  } });
  return at;
}

// the member lists both printers lay out one per line besides the statement lists
const OWN_LINE_MEMBER_LISTS = new Map([
  ['ClassBody', 'body'],
  ['ObjectExpression', 'properties'],
  ['ObjectPattern', 'properties'],
]);

// a line comment can open a line ahead of a node the printers lay out one per line - a statement
// (a list member or an unbraced body), a class member, an object or pattern property - and nowhere
// else: a template quasi and a JSX child are text, and the members of every other list (arguments,
// array elements, declarators, template substitutions) share a line, where a comment dropped
// between two of them covers whatever the printer puts after it. a node in any other position takes
// its anchor from the nearest ancestor in one that qualifies
function anchorsOwnLine(child, parent, key, listMember) {
  if (child.type.startsWith('JSX') || parent.type.startsWith('JSX') || TEXT_NODE_TYPES.has(child.type)) return false;
  // the keyed spelling of `isStatementPosition` - this walk holds the key, so no list scan
  if (!listMember) return SINGLE_STATEMENT_SLOTS.get(parent.type)?.includes(key) ?? false;
  return statementListOf(parent) === parent[key] || OWN_LINE_MEMBER_LISTS.get(parent.type) === key;
}

// the pass's own output has to carry every opt-out it honoured. coverage is decided by SOURCE LINES
// (`parseDisableDirectives`), and a reprint lays the nodes that shared a covered line one per line -
// two statements under a `-next-line`, two object or pattern properties, two class members, or the
// one-line block a trailing `-line` closed, which expands and leaves the directive under its `}` -
// so only the first of them stays under the directive and the NEXT pass over our output claims the
// rest. the anchor is the node: every OUTERMOST node opening on a covered line is led by its own
// `-next-line` directive, which covers it whole however the reprint lays it out (over a `-line` a
// superset, harmless on a second pass: everything else inside it was already transformed). the
// directive lands where a line comment may open a line (`anchorsOwnLine`), so a node anywhere else
// hands it to the nearest such ancestor. `isLed(node)` is the binding's own answer whether its print
// already puts such a directive directly above the node - babel reads the attached leading run, oxc
// the flat comment list - and `settled` holds the nodes another channel already anchored, pruned
// whole. a synthesized node without a position never anchors; its children are asked on their own.
// the walk is a worklist, not a recursion, for the same reason as the span scan above: the depth is
// the source's. returns the targets in tree order, each once
export function disableDirectiveAnchors({ ast, disabledLines, offsetToLine, isLed, settled = null }) {
  const anchors = [];
  if (!(disabledLines instanceof Set) || !isASTNode(ast)) return anchors;
  const claimed = new Set();
  const descended = new Set();
  // an entry carries the nearest anchorable ancestor-or-self, decided at the push, where the
  // child's own position is known
  const pending = [[ast, null]];
  while (pending.length) {
    const [node, host] = pending.pop();
    if (settled?.has(node)) continue;
    const line = nodeLineSpan(node, offsetToLine)?.start;
    if (typeof line === 'number' && disabledLines.has(line) && !PROGRAM_WRAPPER_TYPES.has(node.type)) {
      if (host !== null && !claimed.has(host)) {
        claimed.add(host);
        if (!isLed(host)) anchors.push(host);
      }
      continue;
    }
    if (descended.has(node)) continue;
    descended.add(node);
    const children = childEntries(node, host);
    // pushed in reverse so the stack pops them in source order
    for (let i = children.length - 1; i >= 0; i--) pending.push(children[i]);
  }
  return anchors;
}

// the worklist entries for a node's children, each with the anchorable ancestor-or-self it will
// hand an anchor to. babel hangs its comments on the nodes, and a directive comment opens on the
// very line it covers - never a child to look at
function childEntries(node, host) {
  const entries = [];
  walkAstChildren(node, (child, key, listMember) => {
    if (child.type.startsWith('Comment')) return;
    entries.push([child, anchorsOwnLine(child, node, key, listMember) ? child : host]);
  });
  return entries;
}
