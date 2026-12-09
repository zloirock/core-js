// Unit tests for the COMPLETENESS of the escape analysis' position domain. the two walks decide what
// a tracked object can reach by looking at the position it sits in, and both are hand-written case
// lists - the failure mode that list has is silent: a position nobody thought about falls through to
// the default and nobody notices. the equivalence suite next door checks the verdicts it was told to
// check; this one checks that the list of positions is the whole list. the domain is taken from the
// fixture corpus rather than from a parser's node table: it is what this project's syntax surface
// actually contains, and it grows exactly when a fixture introduces a shape nobody has classified
/* eslint-disable node/no-sync -- a one-shot corpus scan at test time: the async forms would buy
   nothing here and babel's parse / traverse are sync anyway */
import { createRequire } from 'node:module';
import { adapters, createChecker, scenarioSource } from './harness.mjs';
import { LITERAL, POSITIONS } from './holder-shape-equivalence.mjs';
import { createTypeAnnotationChecker } from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import plugin from '../../packages/core-js-babel-plugin/index.js';

const { parseSync, transformAsync, traverse } = createRequire(import.meta.url)('@babel/core');
const { join, relative, resolve } = path;

const { check, checkTruthy, finish } = createChecker('holder-position-domain');

// every position an object literal can occupy, with the verdict the analyses owe it:
//   consumes  - evaluated here and unreachable afterwards, so the field narrow stands
//   forwards  - the value flows ON from here, and the position it lands in decides
//   hands-out - a reference (or a copy of the own properties) reaches code the scan cannot see
//   inspects  - the callee is a known static, and what it does with the slot is the registry's answer
//   type-only - the literal belongs to erased type syntax and is never a runtime holder
// a position missing from this table is the finding: it means the walks answer for it by default,
// with nobody having said what the right answer is
const DOMAIN = new Map(Object.entries({
  'ArrayExpression.elements': 'forwards',
  'ArrowFunctionExpression.body': 'hands-out',
  'AssignmentExpression.right': 'forwards',
  'AssignmentPattern.right': 'forwards',
  'BinaryExpression.left': 'consumes',
  'BinaryExpression.right': 'consumes',
  'CallExpression.arguments': 'inspects',
  'ClassPrivateProperty.value': 'hands-out',
  'ClassProperty.value': 'hands-out',
  'ConditionalExpression.alternate': 'forwards',
  'ConditionalExpression.consequent': 'forwards',
  'ConditionalExpression.test': 'consumes',
  'ExportDefaultDeclaration.declaration': 'hands-out',
  'ExpressionStatement.expression': 'consumes',
  'ForInStatement.right': 'consumes',
  'ForOfStatement.right': 'consumes',
  'ForStatement.init': 'consumes',
  'ImportExpression.options': 'hands-out',
  'JSXExpressionContainer.expression': 'hands-out',
  'JSXSpreadAttribute.argument': 'hands-out',
  'JSXSpreadChild.expression': 'hands-out',
  'LogicalExpression.left': 'forwards',
  'LogicalExpression.right': 'forwards',
  'MemberExpression.object': 'consumes',
  'NewExpression.arguments': 'inspects',
  'ObjectProperty.value': 'forwards',
  'OptionalCallExpression.arguments': 'inspects',
  'OptionalMemberExpression.object': 'consumes',
  'ReturnStatement.argument': 'hands-out',
  'SequenceExpression.expressions': 'forwards',
  'SpreadElement.argument': 'hands-out',
  'SwitchCase.test': 'consumes',
  'SwitchStatement.discriminant': 'consumes',
  'TSAsExpression.expression': 'forwards',
  'TSImportType.options': 'type-only',
  'TSNonNullExpression.expression': 'forwards',
  'TSSatisfiesExpression.expression': 'forwards',
  'TemplateLiteral.expressions': 'consumes',
  'ThrowStatement.argument': 'hands-out',
  'TypeCastExpression.expression': 'forwards',
  'UnaryExpression.argument': 'consumes',
  'UpdateExpression.argument': 'consumes',
  'VariableDeclarator.init': 'forwards',
  'YieldExpression.argument': 'hands-out',
}));

// what the plugin actually gets handed in this repo: the shared fixture inputs and the end-to-end
// sources it transforms for the runtime legs. a corpus of code nobody transpiles would widen the
// domain with positions the analyses never see
const CORPUS = [
  { root: resolve('../transpiler-fixtures'), takes: name => name === 'input.mjs' },
  { root: resolve('../e2e-usage-pure'), takes: name => name.endsWith('.js') },
];
const PARSER_PLUGINS = ['jsx', 'typescript', 'decorators'];
const FLOW_PLUGINS = ['jsx', 'flow', 'decorators'];

const FLOW_POSITIONS = [
  ['flow-type-cast-escapes', 'const held = (@: any); sink(held);', 'escapes'],
  ['flow-type-cast-local', 'const held = (@: any); held.read();', 'local'],
];

for (const [id, shape, expected] of FLOW_POSITIONS) {
  for (const [kind, source] of [
    ['bound to a name', `const holder = ${ LITERAL };\n${ shape.replace('@', 'holder') }`],
    ['written inline', shape.replace('@', LITERAL)],
  ]) {
    const { code: out } = await transformAsync(source, {
      configFile: false,
      babelrc: false,
      filename: 'flow-holder.js',
      sourceType: 'module',
      parserOpts: { plugins: FLOW_PLUGINS },
      plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
    });
    const verdict = /actual\/array\/instance\/at/.test(out) ? 'local'
      : /actual\/instance\/at/.test(out) ? 'escapes' : 'unexpected';
    check(`${ id } (usage-pure, ${ kind })`, verdict, expected);
  }
}

// Import-type attributes require a literal: replacing it with a binding is not valid syntax, so
// the named/inline equivalence cannot apply. Check erasure on both parsers instead, with the same
// nested literal in a runtime import as the control for the ancestor predicate.
const IMPORT_OPTIONS = [
  ['type import', 'export type Value = typeof import("holder-types", { with: { "resolution-mode": "import" } }).default;', true],
  ['runtime import', 'void import("holder-types", { with: { type: "json" } });', false],
].map(([label, code, erased]) => [label, `// @ts-expect-error The external package is intentionally absent.\n${ code }`, erased]);

for (const adapter of adapters) {
  for (const [label, source, erased] of IMPORT_OPTIONS) {
    const program = adapter.parseAndScope(source, 'module', PARSER_PLUGINS);
    const objects = adapter.collectPaths(program, 'ObjectExpression');
    const isInTypeAnnotation = createTypeAnnotationChecker();
    check(`${ label } (${ adapter.name }) has both option literals`, objects.length, 2);
    for (const [index, object] of objects.entries()) {
      check(`${ label } (${ adapter.name }) option ${ index } erasure`, isInTypeAnnotation(object), erased);
    }
  }
}

function collectPositions(dir, takes, found) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectPositions(file, takes, found);
      continue;
    }
    if (!takes(entry.name)) continue;
    const source = fs.readFileSync(file, 'utf8');
    let ast = null;
    for (const plugins of [PARSER_PLUGINS, FLOW_PLUGINS]) {
      try {
        ast = parseSync(source, {
          configFile: false,
          babelrc: false,
          filename: file,
          sourceType: 'unambiguous',
          parserOpts: { plugins },
        });
        break;
      } catch { /* try next dialect */ }
    }
    if (!ast) continue;
    traverse(ast, {
      ObjectExpression(path) {
        found.set(`${ path.parent.type }.${ path.parentKey }`, file);
      },
    });
  }
  return found;
}

const found = new Map();
for (const { root, takes } of CORPUS) collectPositions(root, takes, found);
// a corpus that suddenly yields almost nothing means the walk stopped finding fixtures, not that the
// domain shrank - without this the whole suite would pass vacuously
checkTruthy(
  'the fixture corpus yields a position domain',
  found.size >= 25,
  `expected at least 25 object-literal positions, found ${ found.size }`,
);

for (const [position, file] of [...found].sort()) {
  checkTruthy(`${ position } is classified`, DOMAIN.has(position), `unclassified position, first seen in ${ relative(resolve('..'), file) }`
    + ' - decide it and add it to DOMAIN as consumes | forwards | hands-out | inspects | type-only');
}

// the domain being written down is only half of it: a position nobody exercises is classified on
// paper only. derive coverage from the target `@` literal of each equivalence shape (never wrapper
// literals around it) and the import-options probes above - a hand-kept column would drift
const covered = new Set();
for (const [entries, plugins, filename, register] of [
  [POSITIONS, PARSER_PLUGINS, 'shape.jsx', true],
  [FLOW_POSITIONS, FLOW_PLUGINS, 'shape.js', false],
]) {
  for (const [, shape] of entries) {
    const targetStart = shape.indexOf('@');
    const substituted = shape.replace('@', LITERAL);
    const source = register ? scenarioSource(substituted, { extraPlugins: plugins }) : substituted;
    const ast = parseSync(source, {
      configFile: false,
      babelrc: false,
      filename,
      sourceType: 'module',
      parserOpts: { plugins },
    });
    traverse(ast, {
      ObjectExpression(path) {
        if (path.node.start === targetStart) {
          covered.add(`${ path.parent.type }.${ path.parentKey }`);
        }
      },
    });
  }
}
for (const [, code] of IMPORT_OPTIONS) {
  const ast = parseSync(scenarioSource(code, { extraPlugins: PARSER_PLUGINS }), {
    configFile: false,
    babelrc: false,
    filename: 'shape.jsx',
    sourceType: 'module',
    parserOpts: { plugins: PARSER_PLUGINS },
  });
  traverse(ast, {
    ObjectExpression(path) {
      if (path.parent.type === 'TSImportType' || path.parent.type === 'ImportExpression') {
        covered.add(`${ path.parent.type }.${ path.parentKey }`);
      }
    },
  });
}
for (const position of found.keys().toArray().sort()) {
  checkTruthy(
    `${ position } is exercised`,
    covered.has(position),
    'the corpus puts an object literal here but no position probe does - add a probe for it',
  );
}

// --- Calling-convention convergence of `positionDisposition` ---
// two conventions are live at the call sites: a caller that climbed a reference to its outermost
// transparent wrapper hands the WRAPPER as `node`, one that did not hands the RAW node under an
// unpeeled slot. every slot-comparing arm must answer both alike - a raw identity compare answered
// each convention on a different half of the arms, and the misses fell on different defaults
// (a WRAPPED sequence tail read as consumes kept a narrow on a value that flows on)
{
  const { positionDisposition } = await import('@core-js/polyfill-provider/helpers/ast-patterns');
  function inner() {
    return { type: 'Identifier', name: 'x' };
  }
  function wrap(node) {
    return { type: 'ParenthesizedExpression', expression: node };
  }
  const other = { type: 'Identifier', name: 'other' };
  // [label, makeParent(slotNode), expected disposition of the slot]
  const ARMS = [
    ['ForInStatement.right', slot => ({ type: 'ForInStatement', left: other, right: slot, body: null }), 'consumes'],
    ['SwitchStatement.discriminant', slot => ({ type: 'SwitchStatement', discriminant: slot, cases: [] }), 'consumes'],
    ['SwitchCase.test', slot => ({ type: 'SwitchCase', test: slot, consequent: [] }), 'consumes'],
    ['IfStatement.test', slot => ({ type: 'IfStatement', test: slot, consequent: null }), 'consumes'],
    ['WhileStatement.test', slot => ({ type: 'WhileStatement', test: slot, body: null }), 'consumes'],
    ['DoWhileStatement.test', slot => ({ type: 'DoWhileStatement', test: slot, body: null }), 'consumes'],
    ['ConditionalExpression.test', slot => ({ type: 'ConditionalExpression', test: slot, consequent: other, alternate: other }), 'consumes'],
    ['ConditionalExpression.consequent', slot => ({ type: 'ConditionalExpression', test: other, consequent: slot, alternate: other }), 'forwards'],
    ['SequenceExpression tail', slot => ({ type: 'SequenceExpression', expressions: [other, slot] }), 'forwards'],
    ['SequenceExpression prefix', slot => ({ type: 'SequenceExpression', expressions: [slot, other] }), 'consumes'],
    ['ObjectProperty.value', slot => ({ type: 'ObjectProperty', key: other, value: slot, computed: false }), 'forwards'],
    ['ObjectProperty computed key', slot => ({ type: 'ObjectProperty', key: slot, value: other, computed: true }), 'consumes'],
    ['CallExpression argument', slot => ({ type: 'CallExpression', callee: other, arguments: [slot] }), 'inspects'],
    ['CallExpression callee', slot => ({ type: 'CallExpression', callee: slot, arguments: [other] }), 'consumes'],
  ];
  for (const [label, makeParent, expected] of ARMS) {
    const raw = inner();
    // convention A: raw node under an UNPEELED (wrapped) slot
    const wrappedSlotParent = makeParent(wrap(raw));
    checkTruthy(
      `${ label }: raw node under a wrapped slot -> ${ expected }`,
      positionDisposition(wrappedSlotParent, raw, null) === expected,
      `got ${ positionDisposition(wrappedSlotParent, raw, null) }`,
    );
    // convention B: the outermost WRAPPER handed as the node
    const wrapped = wrap(inner());
    const plainSlotParent = makeParent(wrapped);
    checkTruthy(
      `${ label }: wrapper handed as the node -> ${ expected }`,
      positionDisposition(plainSlotParent, wrapped, null) === expected,
      `got ${ positionDisposition(plainSlotParent, wrapped, null) }`,
    );
    // control: the unwrapped convention pair agrees too
    const bare = inner();
    const bareParent = makeParent(bare);
    checkTruthy(
      `${ label }: bare pair -> ${ expected }`,
      positionDisposition(bareParent, bare, null) === expected,
      `got ${ positionDisposition(bareParent, bare, null) }`,
    );
  }
}

finish();
