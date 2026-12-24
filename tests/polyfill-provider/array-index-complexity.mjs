// Repeated indexed reads must not rescan the same binding's whole reference set per read.
// Count member-object and reference-name reads after parsing and scope setup, independently of time.
import { adapters, createChecker } from './harness.mjs';
import { collectFileCensus } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { escapedCtorReferencesReducer, mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';

const { check, checkTruthy, finish } = createChecker('array-index-complexity');

for (const parser of adapters) for (const [kind, setup, source = 'rows', tail = ''] of [
  ['pristine', ''],
  ['held', 'const box = { rows: [[1]] };', 'box.rows'],
  ['unrelated write', 'const box = { rows: [[1]], other: 0 }; box.other = 1;', 'box.rows'],
  ['held write', 'const box = { rows: [[1]] };', 'box.rows', 'box.rows[0] = [2];'],
  ['iterated', 'for (const el of rows) void el; void [...rows];'],
  ['extracted', 'use(rows.includes);'],
]) {
  const label = `${ parser.name }/${ kind }`;
  const counts = { members: [], references: [] };
  for (const size of [48, 96, 192]) {
    const readsSource = `${ source }[0].at(0);`.repeat(size);
    const program = parser.parseAndScope(`const rows = [[1]]; ${ setup } ${ readsSource } ${ tail }`);
    const paths = parser.collectPaths(program, 'MemberExpression', path => path.node.computed
      && path.parentPath.node.type === 'MemberExpression');
    const resolver = parser.makeResolver({ spellsMemberKey: () => false });
    let reads = 0;
    let names = 0;
    for (const path of paths) {
      const { object } = path.node;
      const id = object.object ?? object;
      const { name } = id;
      Object.defineProperty(path.node, 'object', {
        configurable: true,
        enumerable: true,
        get() { reads++; return object; },
      });
      Object.defineProperty(id, 'name', {
        configurable: true,
        enumerable: true,
        get() { names++; return name; },
      });
    }
    paths.forEach(path => {
      const { object } = path.node;
      return (object.object ?? object).name;
    });
    check(`${ label }/${ size }/counter control`, reads, size);
    check(`${ label }/${ size }/reference counter control`, names, size);
    reads = 0;
    names = 0;
    for (const path of paths) {
      if (kind === 'iterated') check(`${ label }/${ size }/indexed dispatcher`, resolver.resolvePropertyUnionHints(path.parentPath)?.has('array'), true);
      else check(`${ label }/${ size }/indexed receiver`, resolver.resolveNodeType(path)?.constructor, tail ? undefined : 'Array');
    }
    checkTruthy(`${ label }/${ size }/analysis reads the members`, reads > 0);
    checkTruthy(`${ label }/${ size }/analysis reads the references`, names > 0);
    counts.members.push(reads);
    counts.references.push(names);
  }
  for (const [counter, values] of Object.entries(counts)) for (let at = 1; at < values.length; at++) {
    checkTruthy(`${ label }/${ counter }/doubling reads stays linear/${ at }`, values[at] <= 2.5 * values[at - 1], values.join(' -> '));
  }
}

// A proof belongs to the reference bag and its binding, not to the source spelling alone.
for (const parser of adapters) for (const refresh of ['scope crawl', 'resolver reset']) {
  const program = parser.parseAndScope('const rows = [[1]]; rows.slice(); rows[0]; rows[0];');
  const resolver = parser.makeResolver();
  const paths = parser.collectPaths(program, 'MemberExpression', path => path.node.computed);
  const method = parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'slice');
  check(`${ parser.name }/${ refresh }/initial clean references`, resolver.resolveNodeType(paths[0])?.constructor, 'Array');
  method.node.property.name = 'unshift';
  if (refresh === 'scope crawl') program.scope.crawl();
  else resolver.reset();
  const current = parser.collectPaths(program, 'MemberExpression', path => path.node.computed).at(-1);
  check(`${ parser.name }/${ refresh }/new mutator invalidates the proof`, resolver.resolveNodeType(current), null);
}

// A child scope can refresh captured uses without changing the outer binding or reference bag.
for (const parser of adapters) {
  const program = parser.parseAndScope('const rows = [[1]]; function read() { rows.slice(); } read(); rows[0]; rows[0];');
  const resolver = parser.makeResolver();
  const paths = parser.collectPaths(program, 'MemberExpression', path => path.node.computed);
  const binding = program.scope.getBinding('rows');
  const references = binding.referencePaths ?? binding.references;
  const { length } = references;
  check(`${ parser.name }/captured reference/initial read`, resolver.resolveNodeType(paths[0])?.constructor, 'Array');
  parser.pickPath(program, 'MemberExpression', path => path.node.property.name === 'slice').node.property.name = 'fill';
  parser.pickPath(program, 'FunctionDeclaration').scope.crawl();
  const current = program.scope.getBinding('rows');
  check(`${ parser.name }/captured reference/binding identity control`, current, binding);
  check(`${ parser.name }/captured reference/bag identity control`, current.referencePaths ?? current.references, references);
  check(`${ parser.name }/captured reference/bag size control`, references.length, length);
  check(`${ parser.name }/captured reference/partial crawl observes the mutator`, resolver.resolveNodeType(paths[1]), null);
}

// A loop-scope crawl can change the iterable's role without refreshing the outer binding.
for (const parser of adapters) {
  const program = parser.parseAndScope('const rows = [[1]]; for (const el of rows) void el; rows[0].at; rows[0].at;');
  const resolver = parser.makeResolver({ spellsMemberKey: () => false });
  const reads = parser.collectPaths(program, 'MemberExpression', path => path.node.property?.name === 'at');
  check(`${ parser.name }/iterable read`, resolver.resolvePropertyUnionHints(reads[0])?.has('array'), true);
  const loop = parser.pickPath(program, 'ForOfStatement');
  loop.node.right = { type: 'CallExpression', callee: { type: 'Identifier', name: 'consume' }, arguments: [loop.node.right] };
  loop.scope.crawl();
  check(`${ parser.name }/outer array handed to a call`, resolver.resolvePropertyUnionHints(reads[1]), null);
}

// Even a write to another slot makes the answer depend on which element is being read.
for (const parser of adapters) for (const alias of [false, true]) {
  const program = parser.parseAndScope(`const rows = [[1], [2]]; ${ alias ? 'const other = rows;' : '' }
    ${ alias ? 'other' : 'rows' }[1] = 'xy'; rows[0].at; rows[1].at;`);
  const resolver = parser.makeResolver();
  const reads = parser.collectPaths(program, 'MemberExpression', path => path.node.property.name === 'at');
  for (const [index, expected] of ['Array', 'string'].entries()) {
    const type = resolver.resolveNodeType(reads[index].get('object'));
    check(`${ parser.name }/${ alias }/slot ${ index }`, type?.primitive ? type.type : type?.constructor, expected);
  }
}

// Each spread asks whether the file changed the length of its list. The keys read off that list are not walked again per spread.
for (const parser of adapters) {
  const iterator = Object.getPrototypeOf(new Set().values());
  const { next } = iterator;
  const steps = [48, 96, 192].map(size => {
    const reads = Array.from({ length: size }, (_, i) => `use(prev[${ i }].length);`).join(' ');
    const spreads = Array.from({ length: size }, (_, i) => `const list${ i } = [...prev, row]; list${ i }[0][0] = [7];`).join(' ');
    const { node } = parser.parseAndScope(`function seed(prev) { prev.push(1); } seed([]); class G { rows = [['ab']];
      run() { const row = this.rows[0], prev = [['x']]; ${ reads } ${ spreads } return this.rows[0][0].at(0); } } use(new G().run());`);
    let count = 0;
    iterator.next = function () {
      count++;
      return next.call(this);
    };
    try {
      collectFileCensus(node, [mutationShapesReducer(null), escapedCtorReferencesReducer()]);
    } finally {
      iterator.next = next;
    }
    return count;
  });
  checkTruthy(`${ parser.name }/spread list/counter control`, steps[0] > 0);
  for (let at = 1; at < steps.length; at++) {
    checkTruthy(`${ parser.name }/spread list/doubling spreads stays linear/${ at }`, steps[at] <= 2.5 * steps[at - 1], steps.join(' -> '));
  }
}

finish();
