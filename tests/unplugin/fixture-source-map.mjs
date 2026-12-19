import { TraceMap, decodedMappings } from '@jridgewell/trace-mapping';

function lineStartOffsets(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      starts.push(i + 1);
    } else if (ch === '\n' || ch === '\u2028' || ch === '\u2029') {
      starts.push(i + 1);
    }
  }
  return starts;
}

function lineIndexForOffset(starts, offset) {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

const IGNORED_STATEMENT_TYPES = new Set([
  'BlockStatement',
  'EmptyStatement',
  'ImportDeclaration',
  'Program',
  'StaticBlock',
  'TSModuleBlock',
]);

function isCountedStatement(node) {
  const type = node?.type;
  if (!type || IGNORED_STATEMENT_TYPES.has(type)) return false;
  return type.endsWith('Statement') || type.endsWith('Declaration');
}

function statementLineSet(source, program) {
  const starts = lineStartOffsets(source);
  const lines = new Set();
  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (node.type === 'ImportDeclaration') return;
    if (typeof node.start === 'number' && isCountedStatement(node)) {
      lines.add(lineIndexForOffset(starts, node.start));
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === 'loc' || key === 'range') continue;
      if (value && typeof value === 'object') walk(value);
    }
  }
  walk(program);
  return lines;
}

function countNonImportStatements(program) {
  let total = 0;
  function walk(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) walk(item);
      return;
    }
    if (node.type === 'ImportDeclaration') return;
    if (isCountedStatement(node)
        && !((node.type === 'ExportNamedDeclaration' || node.type === 'ExportDefaultDeclaration')
          && isCountedStatement(node.declaration))) {
      total++;
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === 'loc' || key === 'range') continue;
      if (value && typeof value === 'object') walk(value);
    }
  }
  walk(program);
  return total;
}

// TraceMap tolerates invalid base64 and pads incomplete segments. Validate raw VLQ
// boundaries first, then check decoded index bounds across every segment in the map
// (including entry-global), and finally verify non-collapsed user-code line coverage.
export function fixtureMappingsError(map, method, context = null) {
  const field = /[+/0-9g-z]*[A-Za-f]/y;
  // Six digits use 30 bits. The seventh has two bits left, followed only by zero extension.
  const highDigits = /[A-D]|[g-j]g*A/y;
  const { mappings } = map;
  for (let i = 0; i < mappings.length;) {
    if (mappings[i] === ';') {
      i++;
      continue;
    }
    let fields = 0;
    field.lastIndex = i;
    while (field.test(mappings)) {
      if (field.lastIndex - i > 6) {
        highDigits.lastIndex = i + 6;
        if (!highDigits.test(mappings)) return 'VLQ value exceeds 32 bits';
      }
      fields++;
      i = field.lastIndex;
    }
    if (fields !== 1 && fields !== 4 && fields !== 5) return 'invalid VLQ segment width';
    if (i === mappings.length || mappings[i] === ';') continue;
    if (mappings[i++] !== ',' || i === mappings.length || mappings[i] === ';') return 'invalid VLQ segment';
  }
  const tm = new TraceMap(map);
  const decoded = decodedMappings(tm);
  const sourcesLength = map.sources.length;
  const namesLength = map.names?.length ?? 0;
  const sourceLineCounts = (map.sourcesContent ?? []).map(
    content => typeof content === 'string' ? lineStartOffsets(content).length : null,
  );
  const outputLines = typeof context?.code === 'string' ? context.code.split(/\r\n|[\n\r\u{2028}\u{2029}]/u) : null;
  const mappedOriginalLines = new Set();
  const primaryOriginalLines = new Set();
  for (let lineIndex = 0; lineIndex < decoded.length; lineIndex++) {
    if (outputLines !== null && decoded[lineIndex].length && lineIndex >= outputLines.length) {
      return `out-of-bounds generated line ${ lineIndex + 1 } (output has ${ outputLines.length } lines)`;
    }
    const maxGeneratedColumn = outputLines === null ? null : outputLines[lineIndex]?.length ?? 0;
    for (const segment of decoded[lineIndex]) {
      if (segment[0] < 0) return `negative generated column at line ${ lineIndex + 1 }`;
      if (maxGeneratedColumn !== null && segment[0] > maxGeneratedColumn) {
        return `out-of-bounds generated column ${ segment[0] } at line ${ lineIndex + 1 } (length ${ maxGeneratedColumn })`;
      }
      if (segment.length >= 4) {
        const [, sourceIndex, originalLine, originalColumn] = segment;
        if (sourceIndex < 0 || sourceIndex >= sourcesLength) {
          return `out-of-bounds source index ${ sourceIndex } at line ${ lineIndex + 1 }`;
        }
        if (originalLine < 0 || originalColumn < 0) {
          return `negative original position at line ${ lineIndex + 1 }`;
        }
        const lineCount = sourceLineCounts[sourceIndex];
        if (lineCount !== null && lineCount !== undefined && originalLine >= lineCount) {
          return `out-of-bounds original line ${ originalLine + 1 } at line ${ lineIndex + 1 }`;
        }
        if (segment.length === 5 && (segment[4] < 0 || segment[4] >= namesLength)) {
          return `out-of-bounds name index ${ segment[4] } at line ${ lineIndex + 1 }`;
        }
        mappedOriginalLines.add(originalLine);
        if (sourceIndex === 0) primaryOriginalLines.add(originalLine);
      }
    }
  }
  if (method === 'entry-global') return null;
  if (!mappedOriginalLines.size) {
    return `no user-code mapping resolves to a valid source position (${ decoded.length } lines)`;
  }
  if (context?.source && context.sourceProgram) {
    const statementLines = statementLineSet(context.source, context.sourceProgram);
    if (statementLines.size) {
      let mappedStatements = 0;
      for (const line of statementLines) {
        if (primaryOriginalLines.has(line)) mappedStatements++;
      }
      const outputStatements = context.outputProgram ? countNonImportStatements(context.outputProgram) : statementLines.size;
      const required = Math.min(statementLines.size, outputStatements, 2);
      if (mappedStatements < required) {
        return `source map covers ${ mappedStatements } of ${ statementLines.size } statement lines (need at least ${ required })`;
      }
    }
  }
  return null;
}
