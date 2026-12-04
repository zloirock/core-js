// How this suite says what went wrong; the page programs answer the same in `harness/shared.js`.
// No zx globals: the child processes import this under a bare `node`.
import { inspect } from 'node:util';

const VALUE_MAX = 2048;
const WINDOW = 24;
// the POSITION is what makes a frame: without it a line opening `at least one ...` is dropped as one
const STACK_FRAME = /^at\s.*:\d+:\d+\)?$/;

// an exercise may throw anything, an `Error` or not
export function errorReason(err) {
  let text;
  try {
    text = String(err?.message || err);
  } catch {
    return 'failed without a message';
  }
  const lines = text.split('\n').map(line => line.trim()).filter(line => line && !STACK_FRAME.test(line));
  return lines.join(' ').slice(0, 3 * VALUE_MAX) || 'failed without a message';
}

export function renderValue(value) {
  let text;
  try {
    text = typeof value === 'string' ? JSON.stringify(value) : inspect(value, { depth: 6, breakLength: Infinity });
  } catch {
    return '<unrenderable>';
  }
  return text.length > VALUE_MAX ? `${ text.slice(0, VALUE_MAX - 3) }...` : text;
}

// A long string differs in one place, which the truncated rendering of the whole would hide: show
// the text around the first offset where the two part instead.
export function renderPair(actual, expected) {
  const rendered = [renderValue(actual), renderValue(expected)];
  if (typeof actual !== 'string' || typeof expected !== 'string' || rendered.every(text => !text.endsWith('...'))) return rendered;
  let offset = 0;
  while (offset < actual.length && actual[offset] === expected[offset]) offset++;
  const start = Math.max(0, offset - WINDOW);
  return [actual, expected].map(text => `at offset ${ offset } ${ renderValue(text.slice(start, offset + WINDOW)) }`);
}

export function checkFailureLine(check) {
  // the checker records where its comparison stopped; a row made by hand has only the two sides
  const { path = '', actual, expected, missing } = check.difference ?? check;
  const where = path && `at ${ path } `;
  const sides = renderPair(actual, expected);
  if (missing) sides[missing === 'actual' ? 0 : 1] = '<missing>';
  return `${ check.label } actual=${ where }${ sides[0] } expected=${ where }${ sides[1] }`;
}

// Only these rows cross IPC: a compared value may be anything, a function or a symbol included.
export function checkRows(checks) {
  return checks.map(check => ({ label: check.label, pass: check.pass, failure: check.pass ? null : checkFailureLine(check) }));
}

// With `expected`, the labels of the raw exercise in order: a realm reproducing other checks ran
// another exercise, and a count would let a lost check and an extra one cancel out.
export function checkResultProblem(checks, expected) {
  if (!Array.isArray(checks)) return 'run() did not return a checks array';
  for (let index = 0; index < checks.length; index++) {
    const check = checks[index];
    if (typeof check?.label !== 'string' || typeof check.pass !== 'boolean') return `run() returned a malformed check at index ${ index }`;
    if (!expected) continue;
    if (index >= expected.length) return `unexpected check ${ renderValue(check.label) } at #${ index + 1 }`;
    if (check.label !== expected[index]) {
      return `check #${ index + 1 } expected ${ renderValue(expected[index]) } from the raw exercise, got ${ renderValue(check.label) }`;
    }
  }
  if (expected && checks.length < expected.length) {
    return `check #${ checks.length + 1 } expected ${ renderValue(expected[checks.length]) } from the raw exercise, got no check`;
  }
  return null;
}
