// Canonical syntax retains token boundaries and automatic semicolon insertion.
import { parse } from '@babel/parser';
import { generate } from '@babel/generator';

function parseOutput(code, tokens = false) {
  return parse(code, { sourceType: 'unambiguous', plugins: ['typescript', 'jsx'], tokens });
}

export function collapseWhitespace(code) {
  return generate(parseOutput(code), { compact: true, comments: false }).code;
}

// Trailing commas are spelling and disappear on reprint. Read the actual token channel for
// assertions about separators, ignoring punctuation inside comments and literal values.
export function separatorCount(code, next) {
  const tokens = parseOutput(code, true).tokens.filter(token => token.type.label);
  return tokens.filter((token, index) => token.type.label === ',' && code.slice(tokens[index + 1].start, tokens[index + 1].end) === next).length;
}
