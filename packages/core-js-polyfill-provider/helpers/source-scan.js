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
    // Repeated positions on one line need no search; jumps in either direction still do.
    if (!(offset >= lineStarts[lineIndex] && offset < (lineStarts[lineIndex + 1] ?? Infinity))) {
      lineIndex = lineIndexFor(lineStarts, offset);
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
    expected = span?.start;
  }
  return comments.slice(at);
}

// A leading file license includes the attribution above it. A statement pragma
// ends the movable header so its association survives import injection.
export function licenseHeaderEnd(comments, first = 0, end = Infinity) {
  let through = first;
  for (let i = first; i < comments.length && (comments[i].end ?? 0) <= end; i++) {
    const { value } = comments[i];
    if (isLineBoundDisableDirective(value) || /@(?:satisfies|ts-(?:expect-error|ignore)|type)\b|eslint-disable-(?:next-)?line|prettier-ignore\b|[#@]__(?:NO_SIDE_EFFECTS|PURE)__/u.test(value)) break;
    if (value.startsWith('!') || /@(?:license|preserve)\b/iu.test(value)) through = i + 1;
  }
  return through;
}

// JSX consumers read the file prefix. Stop at the first source token, even when
// a preceding transform inserted a helper without a source range.
export function leadingFileComments(comments, source, hashbangEnd = 0, includeLicenses = true) {
  if (!comments?.length) return [];
  const prefix = [];
  const whitespace = /\s*/y;
  let end = hashbangEnd;
  for (const comment of comments) {
    if (comment.end <= end) continue;
    if (source) {
      whitespace.lastIndex = end;
      whitespace.test(source);
      if (whitespace.lastIndex !== comment.start) break;
    }
    prefix.push(comment);
    end = comment.end;
  }
  const header = includeLicenses ? licenseHeaderEnd(prefix) : 0;
  const pragmas = prefix.slice(0, header);
  for (let i = header; i < prefix.length; i++) {
    const comment = prefix[i];
    if (!/@jsx(?:Frag|ImportSource|Runtime)?\s/.test(comment.value)) continue;
    // A mixed block still owns its opted-out statement. Copy only the JSX directives into
    // the file header, leaving the original line-bound directive at its source site.
    pragmas.push(isLineBoundDisableDirective(comment.value)
      ? { ...comment, value: comment.value.matchAll(/@jsx(?:Frag|ImportSource|Runtime)?\s+[^\s*]+/g).map(match => match[0]).toArray().join('\n') }
      : comment);
  }
  return pragmas;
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
