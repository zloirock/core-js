// Consuming a member must preserve the complete lexical comment sequence, including nested calls.
import { rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { transform as transformRolldown } from 'rolldown/experimental';
import { createChecker, repeatsDefaultPass } from '../polyfill-provider/harness.mjs';
import { createTestDirectory } from '../transpiler-differential/temporary-directory.mjs';
import { checkLeadingComments } from '../unplugin/leading-comments.mjs';
import plugin from '../../packages/core-js-babel-plugin/index.js';
import createUnplugin from '../../packages/core-js-unplugin/internals/plugin.js';

const requireBabel = process.env.BABEL_REQUIRE_FROM
  ? createRequire(pathToFileURL(`${ path.resolve(process.env.BABEL_REQUIRE_FROM) }/`).href)
  : createRequire(import.meta.url);
const { parseAsync, parseSync, transformAsync, transformFromAstAsync, transformFromAstSync, transformSync } = requireBabel('@babel/core');
const { checkDeep, check, checkTruthy, finish } = createChecker('consumed-member-comments');
const config = { filename: 'input.mjs', configFile: false, babelrc: false };
async function signature(source) {
  return (await parseAsync(source, { ...config, parserOpts: { plugins: ['typescript'] } })).comments.map(({ type, value }) => [type, value]);
}
check('missing comment detector', (await signature('Array /* a */.from([])')).length === (await signature('Array.from([])')).length, false);
check('reordered comment detector', JSON.stringify(await signature('x /* a */ /* b */')) === JSON.stringify(await signature('x /* b */ /* a */')), false);

for (const source of [
  'Array /* a */ . /* b */ from /* c */ (/* arg */ [1]);',
  'globalThis /* a */ . /* b */ Array /* c */ . /* d */ from /* e */ ([1]);',
  '[1] /* a */ . /* b */ at /* c */ (/* arg */ 0);',
  '[1] /* a */ . /* b */ slice(0) /* c */ . /* d */ at /* e */ (0);',
  'list /* a */ ?. /* b */ at /* c */ (/* arg */ 0);',
  'obj /* a */.m?.().at(0);',
  'arr /* a */.flat?.().at(0);',
  'arr /* a */?.flat?.().at(0);',
  'arr /* a */?.at?.(0);',
  'arr /* a */[(effect(), "at")](0);',
  '(effect(), arr /* a */)[(effect(), "at")](0);',
  '(arr /* a */).m?.().at(0);',
  '((arr /* a */))?.flat?.().at(0);',
  '(arr /* a */ as /* type */ any).flat?.().at(0);',
  '(arr /* a */!)[(effect(), "at")](0);',
  '(arr /* a */ as /* type */ any)[(effect(), "at")](0);',
  '((effect(), arr /* a */) as /* type */ any)[(effect(), "at")](0);',
  '((0, arr /* a */) as /* type */ any)[(effect(), "at")](0);',
  'Array /* a */ [/* b */ "from" /* c */](/* arg */ [1]);',
  '[1] /* a */ [/* b */ "at" /* c */](/* arg */ 0);',
  '[1][Symbol.iterator](/* inner */);',
  "Array['fr' /* key */ + 'om']([1]);",
  "[1]['a' /* key */ + 't'](0);",
  "Array[(() => /* key */ 'from')()]([1]);",
  '(() => /* receiver */ Array)().from([1]);',
  "Array /* receiver */ [/* effect */ effect(), /* key */ 'from']([1]);",
  "[1] /* receiver */ [/* effect */ effect(), /* key */ 'at'](0);",

]) for (const parens of [false, true]) for (const method of ['usage-global', 'usage-pure']) {
  let output = `(/* head */ 0, ${ source.slice(0, -1) } /* tail */);`;
  const expected = await signature(output);
  for (let pass = 1; pass <= 2; pass++) {
    output = (await transformAsync(output, {
      ...config,
      parserOpts: { plugins: ['typescript'], createParenthesizedExpressions: parens },
      plugins: [[plugin, { method, version: '4.0', targets: { ie: 11 } }]],
    })).code;
    checkDeep(`${ method }: parens ${ parens }: pass ${ pass }: ${ source }`, await signature(output), expected);
  }
}

// Copies of a receiver own separate AST nodes, but each source comment prints once.
for (const [label, source] of [
  ['kept store', 'let held; (held /* store */ = globalThis).self.Array.from([1]);'],
  ['stored hop write', 'let held; (held /* store */ = globalThis.window).self.Map = 2; export { held };'],
  ['harvested alias', 'const realm = globalThis; let held; (held = realm /* store */, realm).self.Array.from([1]);'],
  ['synth receiver', 'export function read({ at, flat, length } = Array /* receiver */.prototype) { return [at, flat, length]; }'],
  ['synth parameter siblings', `function read(first = 0, { at, flat } = Array /* receiver */.prototype, last = 0) {
    return [at, flat];
  } export const result = read(effect(), undefined, effect());`],
  ['equal comment texts', `const realm = globalThis; let held;
    (held = realm /* repeated */, realm).self.Array.from([1]);
    (held = realm /* repeated */, realm).self.Array.of(2);`],
  ['iterator key', `const events = []; const row = [[], 0];
    Object.defineProperty(row, 1, { get() { events.push(typeof method); return 9; } });
    const { w: [{ at /* key */: method }, tail] } = { w: row }; use(method, tail, events);`],
  ['static key', 'const { from /* key */: method } = Array; export { method };'],
  ['instance key', 'const { at /* key */: method } = source; export { method };'],
  ['assignment key', 'let method; ({ at /* key */: method } = source); export { method };'],
  ['rest key', 'const { at /* key */: method, ...rest } = source; export { method, rest };'],
]) for (const parens of [false, true]) for (const method of ['usage-pure', 'usage-global']) {
  let output = source;
  const expected = await signature(source);
  for (let pass = 1; pass <= 2; pass++) {
    output = (await transformAsync(output, {
      ...config,
      parserOpts: { createParenthesizedExpressions: parens },
      plugins: [[plugin, { method, version: '4.0', targets: { ie: 11 } }]],
    })).code;
    checkDeep(`receiver copies/${ label }/${ method }/parens ${ parens }/pass ${ pass }`, await signature(output), expected);
  }
}

// A consumed key hands its comments to its binding. A surviving default or
// rest exclusion still prints the comments on the source it actually evaluates.
for (const [label, source] of [
  ['nested siblings', 'const { Array: { from /* same */: a, of /* same */: b }, ...rest } = globalThis;'],
  ['rest capture', 'const { /* head */ from /* key */: /* value */ f, /* rest */ ...rest } = Array;'],
  ['computed brackets', 'const { [/* head */ "from" /* key */] /* end */: /* value */ f } = Array;'],
  ['nested store', 'let f, rest; ({ Array: { from: /* target */ f /* tail */ }, ...rest } = globalThis);'],
  ['anchored decl license', 'const { /*! @license Example */ Map: { prototype } } = globalThis; export { prototype };'],
  ['anchored decl init license', 'const { Map: { prototype } } = /*! @license Example */ globalThis; export { prototype };'],
  ['anchored decl replayed effect', 'const { /* p */ Map: { prototype } } = /* r */ (/* e */ eff(), globalThis /* t */); export { prototype };'],
  ['anchored assign folded comments', 'let x; ({ /* ctor */ Map /* key */: /* pattern */ { prototype: x } } = /* realm */ globalThis); export { x };'],
  ['anchored assign sequence effect', 'let x; ({ Map: { prototype: x } } = (/* eff */ effect(), /* realm */ globalThis /* tail */)); export { x };'],
  ['anchored assign nested sequence', 'let x; ({ Map: { prototype: x } } = (/* a */ e1(), (/* b */ e2(), /* c */ globalThis /* d */) /* e */)); export { x };'],
  ['anchored assign dropped literal license', 'let prototype; ({ Map: { prototype } } = (effect(), /*! @license X */ 0, globalThis)); export { prototype };'],
  [
    'anchored assign dropped scoped type package license',
    'let prototype; ({ Map: { prototype } } = (effect(), /*! @license @type-challenges/utils | MIT */ 0, globalThis)); export { prototype };',
  ],
  [
    'anchored assign dropped compound before effect',
    'let prototype; ({ Map: { prototype } } = (/* a */ e1(), /* b */ (/* c */ [/* d */ 0] /* e */, /* f */ e2(), /* g */ globalThis /* h */) /* i */)); export { prototype };',
  ],
  ['surviving residual nested sequence', 'const { Map: m, other } = (/* a */ e1(), (/* b */ e2(), /* c */ globalThis /* d */) /* e */); export { m, other };'],
  ['surviving residual logical sequence', 'const { Map: m, other } = (/* a */ e1(), globalThis) || fallback; export { m, other };'],
  ['surviving residual conditional sequence', 'const { Map: m, other } = (/* a */ e1(), true ? (/* b */ e2(), globalThis /* c */) /* d */ : fallback); export { m, other };'],
  [
    'surviving residual conditional dead license',
    'const browser = true; const { Map: m, other } = (setup(), browser ? globalThis : /*! @license X */ fallback); export { m, other };',
  ],
  [
    'surviving residual conditional false license',
    'const browser = false; const { Map: m, other } = (setup(), /* t */ browser ? /*! @license A */ fallback : /* c */ globalThis); export { m, other };',
  ],
  ['surviving residual logical dead license', 'const { Map: m, other } = (setup(), globalThis || /*! @license R */ fallback); export { m, other };'],
  ['split multi declarator nested sequence', 'const x = 1, { Map: m, other } = (/* a */ e1(), (/* b */ e2(), /* c */ globalThis /* d */) /* e */); export { x, m, other };'],
  ['array capture', 'const [{ at /* key */: f }, { includes /* key */: g }] = [box, box];'],
  ['parameter capture', 'function read({ row: { at /* key */: f } = fallback() }) { return f; }'],
  ['bodyless store', 'if (active) ({ row: { at /* key */: sink.value } } = box);'],
  ['used assignment', 'const r = (touch(), ({ from /* key */: f } = Array), 1);'],
  ['line key', 'const { Array: { from // key\n : f }, ...rest } = globalThis;'],
]) for (const parens of [false, true]) {
  let output = source;
  const expected = await signature(source);
  for (let pass = 1; pass <= 2; pass++) {
    output = (await transformAsync(output, {
      ...config,
      parserOpts: { createParenthesizedExpressions: parens },
      plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
    })).code;
    checkDeep(`extracted property/${ label }/parens ${ parens }/pass ${ pass }`, await signature(output), expected);
  }
}

// A matching count is not enough: check the token each comment actually leads.
const pureOptions = { method: 'usage-pure', version: '4.0', targets: { ie: 11 } };
const commentOwners = [
  ['after exported rest', `export const { Array: { from }, ...rest } = globalThis.window;
    // next export
    export const result = 1;`, [['next export', 'export']]],
  ['siblings', 'const { Array: { from /* same */: a, of /* same */: b }, ...rest } = globalThis;', [
    ['same', 'a'],
    ['same', 'b'],
  ]],
  ['folded keys', 'const { self /* rest */: { Array /* ctor */: { from /* key */: fn } }, ...rest } = globalThis;', [
    ['ctor', 'fn'],
    ['key', 'fn'],
    ['rest', ':'],
  ]],
  ['folded parent alone', 'const { self /* rest */: { Array /* ctor */: { from: fn } }, ...rest } = globalThis;', [
    ['ctor', 'fn'],
    ['rest', ':'],
  ]],
  ...['touch(), /*#__PURE__*/ magic()', 'touch(/*#__PURE__*/ magic())', '/*#__PURE__*/ magic()'].map(effect => [
    effect,
    `const { [(${ effect }, "from")] /* key */: fn, name } = Array;`,
    [['key', 'fn'], ['#__PURE__', 'magic']],
  ]),
];
const unplugin = createUnplugin(pureOptions);
for (const [label, source, expected] of commentOwners) for (const host of ['babel', 'babel/parens', 'unplugin']) {
  if (repeatsDefaultPass(host)) continue;
  let code = source;
  for (const stage of ['pre', 'post']) {
    code = host === 'unplugin' ? unplugin.transform(code, '/input.mjs', stage)?.code ?? code
      : (await transformAsync(code, {
        ...config,
        parserOpts: { createParenthesizedExpressions: host === 'babel/parens' },
        plugins: [[plugin, pureOptions]],
      })).code;
    const { comments, tokens } = await parseAsync(code, { ...config, parserOpts: { tokens: true } });
    const starts = new Set(comments.map(comment => comment.start));
    const spelled = tokens.filter(token => !starts.has(token.start));
    checkDeep(`extracted comment owner/${ label }/${ host }/${ stage }`, comments.map(comment => {
      const next = spelled.find(token => token.start >= comment.end);
      return [comment.value.trim(), code.slice(next.start, next.end)];
    }), expected);
    if (source.includes('#__PURE__')) check(
      `annotated call/${ label }/${ host }/${ stage }`,
      /\/\*#__PURE__\*\/\s*magic\(/.test(code),
      true,
    );
  }
}

// Babel prints a retained shorthand default through its value. The main visitor
// keeps its key comments there after usage walks, including on later passes.
for (const [label, source] of [
  ['custom key', 'function read({custom /* key */ = /* right */ 7} = {}) { /* body */ return custom; } export const r = read();'],
  ['shorthand default', `function read({at /* key */ = /* right */ (() => { /* inside */ return 7; })()} = [1]) {
    /* body */ return at;
  } export const r = typeof read();`],
  ['aliased arrow', 'const read = ({at /* key */ = /* right */ 7} = [1]) => at; export const r = typeof read();'],
  ['renamed slot', `function read({at /* key */: /* value */ method = /* right */ 7} = [1]) {
    /* body */ return method;
  } export const r = typeof read();`],
  ['computed key', `function read({['at' /* key */]: /* value */ method = /* right */ 7} = [1]) {
    /* body */ return method;
  } export const r = typeof read();`],
  ['bound key', `const K = 'at'; function read({[K /* key */]: /* value */ method = /* right */ 7} = [1]) {
    const K = 'length'; /* body */ return method;
  } export const r = typeof read();`],
  ['binding comment', `function read({at /* key */: /* value */ method /* binding */ = /* right */ 7} = [1]) {
    /* body */ return method;
  } export const r = typeof read();`],
  ['sibling defaults', `function read({at /* first key */ = /* first right */ 7,
    flat /* next key */ = /* next right */ 9} = [1]) {
    /* body */ return [typeof at, typeof flat];
  } export const r = read();`],
  ['supplied undefined', `function read({at /* key */ = /* right */ (() => 17)} = [1]) {
    /* body */ return at.call([9], 0);
  } export const r = [read(), read({at: undefined}), read({at: () => 8})];`],
  ['leaf default', `function read({at /* key */ = /* right */ 17}) {
    /* body */ return at;
  } export const r = read({at: undefined});`],
]) for (const parens of [false, true]) for (const method of ['usage-pure', 'usage-global', 'entry-global']) {
  let output = source;
  const expected = await signature(source);
  for (let pass = 1; pass <= 2; pass++) {
    output = (await transformAsync(output, {
      ...config,
      parserOpts: { createParenthesizedExpressions: parens },
      plugins: [[plugin, { method, version: '4.0', targets: { ie: 11 } }]],
    })).code;
    checkDeep(`parameter default comments/${ method }/${ label }/parens ${ parens }/pass ${ pass }`, await signature(output), expected);
  }
}
// A synth swaps only the receiver: its retained pattern owns ordinary key comments.
for (const [label, source] of [
  ['plain native key', 'export function read({from,length /* native key */:size}=Array){return[from([4])[0],size]} export const r=read();'],
  ['selected native key', `const flag=Function('return true')();
    export function read({from,length /* native key */:size}=flag?Array:Object){return[from([4])[0],size]}
    export const r=read();`],
  ['quoted native key', "export function read({from,'length' /* native key */:size}=Array){return[from([4])[0],size]} export const r=read();"],
  ['effectful native key', `const events=[];
    export function read({from,[(events.push('key'),'length')] /* native key */:size}=Array){return[from([4])[0],size,events]}
    export const r=read();`],
  ['computed instance key', "export function read({at,['length'] /* native key */:size}=[1]){return[at.call([4],0),size]} export const r=read();"],
]) for (const parens of [false, true]) {
  let output = source;
  const expected = await signature(source);
  for (let pass = 1; pass <= 2; pass++) {
    output = (await transformAsync(output, {
      ...config,
      parserOpts: { createParenthesizedExpressions: parens },
      plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
    })).code;
    checkDeep(`synth key comments/${ label }/parens ${ parens }/pass ${ pass }`, await signature(output), expected);
  }
}

// Opted-out native reads still need their anchors in the synthesized receiver on re-entry.
for (const directive of ['from /* opted key */ /* core-js-disable-line */', '// core-js-disable-next-line\nfrom /* opted key */']) {
  const source = `function fallback(){return['fallback']}
    export function read({
      ${ directive }=fallback,
      of,
      'length' /* native key */:size
    }=Array){return[from([4])[0],of(4)[0],size]}
    export const r=read();`;
  let output = source;
  for (let pass = 1; pass <= 2; pass++) {
    output = (await transformAsync(output, {
      ...config,
      plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
    })).code;
    const ast = await parseAsync(output, config);
    checkDeep(
      `synth opt-out/${ directive }/pass ${ pass }/only the covered sibling imports`,
      ast.program.body.filter(node => node.type === 'ImportDeclaration').map(node => node.source.value),
      ['@core-js/pure/actual/array/of'],
    );
    const readFn = ast.program.body.find(node => node.type === 'ExportNamedDeclaration' && node.declaration?.id?.name === 'read')?.declaration;
    const properties = readFn?.params[0]?.left?.properties ?? [];
    function keyComments(name) {
      return (properties.find(prop => (prop.key?.name ?? prop.key?.value) === name)?.key?.trailingComments ?? [])
        .map(comment => comment.value.trim());
    }
    check(
      `synth opt-out/${ directive }/pass ${ pass }/ordinary comments stay single`,
      ast.comments.filter(comment => comment.value.trim() === 'native key').length,
      1,
    );
    check(
      `synth opt-out/${ directive }/pass ${ pass }/native key owns its ordinary comment`,
      keyComments('length').includes('native key'),
      true,
    );
    check(
      `synth opt-out/${ directive }/pass ${ pass }/opted comment stays single`,
      ast.comments.filter(comment => comment.value.trim() === 'opted key').length,
      1,
    );
    check(
      `synth opt-out/${ directive }/pass ${ pass }/the original opted-out key owns its ordinary comment`,
      keyComments('from').includes('opted key'),
      true,
    );
  }
}

// A split retires sequence and paren containers, plus quiet literals. Their trivia stays
// beside the surviving products, using the original comment identities for printer deduplication.
for (const [label, source] of [
  ['receiver prefix', `import readMethod from '@core-js/pure/actual/string/instance/ends-with';
    let ctor,proto,method,memo,sibling;const receiver={Ctor:String,sibling:7};
    (/* receiver prefix */ (touch(),receiver),({Ctor:ctor}=receiver),({prototype:proto}=ctor),
    method=(memo=readMethod(proto))===void 0?/* method default */fallback():memo,({sibling:sibling}=receiver));`],
  ['ordered heads', `export function read(receiver,value){
    // statement head
    (/* sequence head */ (/* inner head */ receiver,value),({value:value}=receiver) /* tail */);return value;}`],
  ['nested split', '(/* outer head */(before(),({custom}=source)),/* nested head */(after(),({other}=source))/* outer tail */);'],
  ['nested tail owners', '(before(),(tick(),({custom}=source)/* leaf tail */)/* nested tail */,after());'],
  ['paren head', '(/* wrapper */((before(),source),({custom}=source)));'],
  ['paren tail', '((before(),source),({custom}=source))/* wrapper tail */;'],
  ['quiet middle', '(({custom}=source),/* quiet middle */0,use(custom));'],
  ['quiet tail', '(({custom}=source),/* quiet tail */0/* quiet end */);'],
  ['quiet wrapper', '(/* quiet wrapper */((0)),({custom}=source));'],
  ['quiet string', 'export function read(){let custom;(/* quiet string */"use strict",({custom}=source));return this;}'],
  ['entry joined require', '/* entry statement */(/* entry outer */require("core-js/actual/array/at"),/* entry quiet */0,use());'],
]) for (const parens of [false, true]) for (const method of ['usage-pure', 'usage-global', 'entry-global']) {
  const expected = await signature(source);
  let output = source;
  for (let pass = 1; pass <= 2; pass++) {
    output = (await transformAsync(output, {
      ...config,
      parserOpts: { createParenthesizedExpressions: parens },
      plugins: [[plugin, { method, version: '4.0', targets: { ie: 11 } }]],
    })).code;
    checkDeep(`split comments/${ label }/${ method }/parens ${ parens }/pass ${ pass }`, await signature(output), expected);
    if (label === 'quiet string') {
      const ast = await parseAsync(output, config);
      const fn = ast.program.body.find(node => node.type === 'ExportNamedDeclaration').declaration;
      check(`split comments/${ method }/parens ${ parens }/pass ${ pass }/no promoted directive`, fn.body.directives.length, 0);
    }
  }
}

// Retired containers forward the source comment objects across the Babel insertion boundary.
for (const parens of [false, true]) {
  let owners;
  await transformAsync('(/* sequence head */before(),({custom}=source),after())/* sequence tail */;', {
    ...config,
    parserOpts: { createParenthesizedExpressions: parens },
    plugins: [() => ({ post(file) {
      const { comments } = file.ast;
      const { body } = file.ast.program;
      owners = ['sequence head', 'sequence tail'].map((value, index) => {
        const comment = comments.find(item => item.value.trim() === value);
        return (index ? body.at(-1).trailingComments : body[0].leadingComments)?.includes(comment);
      });
    } }), [plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
  });
  checkDeep(`split comments/parens ${ parens }/source identities survive insertion`, owners, [true, true]);
}

// Source-line coverage is kept by the existing directive anchors when splitting reflows it.
// A prefix next-line over the sequence's first literal covers the entire source sequence.
for (const [label, source, names] of [
  ['line', 'let at,flat;\n(({at}=[1]),({flat}=[[1]])/* core-js-disable-line */);', []],
  ['wrapper next-line', 'let at,flat;\n(\n// core-js-disable-next-line\n(({at}=[1]),({flat}=[[1]]))\n);', []],
  ['removed prefix', 'let at,flat;\n(\n// core-js-disable-next-line\n0,\n({at}=[1]),({flat}=[[1]])\n);', []],
  ['removed tail', 'let at,flat;\n(\n({at}=[1]),\n({flat}=[[1]]),0 // core-js-disable-line\n);', ['at']],
  ['uncovered inverse', 'let at,flat;\n(({at}=[1]),({flat}=[[1]]));', ['at', 'flat']],
]) for (const parens of [false, true]) for (const method of ['usage-pure', 'usage-global']) {
  const expected = names.map(name => method === 'usage-pure'
    ? `@core-js/pure/actual/array/instance/${ name }` : `core-js/modules/es.array.${ name }`);
  if (method === 'usage-global' && names.includes('flat')) expected.push('core-js/modules/es.array.species', 'core-js/modules/es.array.unscopables.flat');
  let output = source;
  for (let pass = 1; pass <= 2; pass++) {
    output = (await transformAsync(output, {
      ...config,
      parserOpts: { createParenthesizedExpressions: parens },
      plugins: [[plugin, { method, version: '4.0', targets: { ie: 11 } }]],
    })).code;
    const ast = await parseAsync(output, config);
    checkDeep(
      `split opt-out/${ label }/${ method }/parens ${ parens }/pass ${ pass }`,
      ast.program.body.filter(node => node.type === 'ImportDeclaration').map(node => node.source.value).sort(),
      expected.toSorted(),
    );
  }
}

// Target-bound pragmas inside dropped pure prefix elements never relocate onto kept statements.
for (const [label, source] of [
  ['dropped arrow pure', 'let prototype; ({ Map: { prototype } } = (() => /*#__PURE__*/makeDebug(), register(), globalThis));'],
  ['dropped arrow no-side-effects', 'let prototype; ({ Map: { prototype } } = (/*#__NO_SIDE_EFFECTS__*/ () => makeDebug(), register(), globalThis));'],
  ['anchored decl dropped pure', 'const { Map: { prototype } } = (() => /*#__PURE__*/makeDebug(), globalThis);'],
  ['residual conditional dead pure', 'const browser = true; const { Map: m, other } = (setup(), browser ? globalThis : (() => /*#__PURE__*/foo()));'],
  ['wrapper pure surviving residual', 'const { Map: m, other } = /*#__PURE__*/ (register(), globalThis);'],
  ['wrapper pure se-prefix swap', 'let m, o; ({ Map: m, other: o } = /*#__PURE__*/ (register(), globalThis));'],
  ['wrapper pure anchored assign', 'let p; ({ Map: { prototype: p } } = /*#__PURE__*/ (register(), globalThis));'],
  ['wrapper pure logical fallback', 'const { Map: m, other } = /*#__PURE__*/ ((register(), globalThis) || fb);'],
  ['wrapper pure double paren', 'const { Map: m, other } = (/*#__PURE__*/ (register(), globalThis));'],
  ['wrapper pure double paren wrapped call', 'const { Map: m, other } = (/*#__PURE__*/ ((register()), globalThis));'],
]) for (const parens of [false, true]) {
  const { code } = await transformAsync(source, {
    ...config,
    parserOpts: { createParenthesizedExpressions: parens },
    plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
  });
  check(`dropped pragma/${ label }/parens ${ parens }`, /__NO_SIDE_EFFECTS__|__PURE__/u.test(code), false);
}
for (const [label, source, pattern] of [
  ['direct', 'const { Map: m, other } = (/*#__PURE__*/ register(), globalThis);', /\/\*#__PURE__\*\/\s*register\(/u],
  ['parenthesized call', 'const { Map: m, other } = (/*#__PURE__*/ (register()), globalThis);', /\/\*#__PURE__\*\/\s*\(?register\(/u],
  ['intervening comment', 'const { Map: m, other } = (/*#__PURE__*/ /* keep */ register(), globalThis);', /\/\*#__PURE__\*\/\s*\/\* keep \*\/\s*register\(/u],
  ['nested sequence tail', 'const { Map: m, other } = (setup(), (/*#__PURE__*/ register(), globalThis));', /\/\*#__PURE__\*\/\s*register\(/u],
]) for (const parens of [false, true]) {
  const { code } = await transformAsync(source, {
    ...config,
    parserOpts: { createParenthesizedExpressions: parens },
    plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
  });
  check(`owned first-call pure kept/${ label }/parens ${ parens }`, pattern.test(code), true);
}
{
  const { code } = await transformAsync(
    'const { Map: m, other } = (/*#__PURE__*/ (register(),\n    globalThis));',
    {
      ...config,
      parserOpts: { startIndex: 8, startColumn: 8, startLine: 1 },
      plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
    },
  );
  check('non-zero startIndex drops sequence pure', code.includes('__PURE__'), false);
  const src16 = 'const { Map: m, other } = (/*#__PURE__*/ (register(),\n    globalThis));';
  const ast16 = await parseAsync(src16, { ...config, parserOpts: { startIndex: 16, startColumn: 16, startLine: 1 } });
  const { code: mismatched } = await transformFromAstAsync(ast16, src16, {
    ...config,
    parserOpts: { startIndex: 8, startColumn: 8, startLine: 1 },
    plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
  });
  check('mismatched transformFromAst startIndex uses AST span', mismatched.includes('__PURE__'), false);
}
for (const [label, source] of [
  ['ts as type license', 'let prototype; ({ Map: { prototype } } = (setup(), globalThis as /* @license MIT */ typeof globalThis));'],
  ['ts satisfies type license', 'let prototype; ({ Map: { prototype } } = (setup(), globalThis satisfies /* @license MIT */ typeof globalThis));'],
  ['ts assertion type license', 'let prototype; ({ Map: { prototype } } = (setup(), </* @license MIT */ typeof globalThis>globalThis));'],
  ['ts instantiation type license', 'const { from, length } = (setup(), Array</* @license MIT */ number>);'],
]) {
  const { code } = await transformAsync(source, {
    filename: 'input.ts',
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: ['typescript'] },
    plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
  });
  check(`ts wrapper comment/${ label }`, code.match(/@license MIT/gu)?.length, 1);
}
{
  const { code } = await transformAsync(
    'const browser = true;\n'
    + 'const { Map: m, other } = (setup(), browser ? globalThis : (() => {\n'
    + '// @ts-expect-error[TS2322]\nconst a: number = "";\nreturn a;\n})());\nexport { m, other };',
    {
      filename: 'input.ts',
      babelrc: false,
      configFile: false,
      parserOpts: { plugins: ['typescript'] },
      plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
    },
  );
  check('dropped branch strips bracketed @ts-expect-error', code.includes('@ts-expect-error'), false);
  const { code: glued } = await transformAsync(
    'const browser = true;\n'
    + 'const { Map: m, other } = (setup(), browser ? globalThis : (() => {\n'
    + '// @ts-expect-errorTS2322\nconst a: number = "";\nreturn a;\n})());\nexport { m, other };',
    {
      filename: 'input.ts',
      babelrc: false,
      configFile: false,
      parserOpts: { plugins: ['typescript'] },
      plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
    },
  );
  check('dropped branch strips unseparated @ts-expect-error', glued.includes('@ts-expect-error'), false);
}
{
  const { code } = await transformAsync(
    'let prototype; ({ Map: { prototype } } = (/*! @license Keep */ () => /*#__PURE__*/makeDebug(), register(), globalThis));',
    { ...config, plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]] },
  );
  check('dropped pragma keeps sibling license', code.includes('@license Keep') && !code.includes('__PURE__'), true);
}
for (const withoutLoc of [false, true]) {
  function cloneFirst({ types: t }) {
    return {
      pre(file) {
        let [{ init }] = file.ast.program.body[0].declarations;
        while (init.type === 'ParenthesizedExpression') init = init.expression;
        init.expressions[0] = t.cloneNode(init.expressions[0], true, withoutLoc);
      },
    };
  }
  const { code: dropped } = await transformAsync(
    'const { Map: m, other } = (/*#__PURE__*/ (register(), globalThis));',
    { ...config, plugins: [cloneFirst, [plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]] },
  );
  check(`cloned first call noLoc=${ withoutLoc } drops sequence pure`, dropped.includes('__PURE__'), false);
  if (!withoutLoc) {
    const { code: kept } = await transformAsync(
      'const { Map: m, other } = (/*#__PURE__*/ register(), globalThis);',
      { ...config, plugins: [cloneFirst, [plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]] },
    );
    check('cloned first call with loc keeps owned pure', /\/\*#__PURE__\*\/\s*register\(/u.test(kept), true);
  }
}
{
  const tsOpts = {
    filename: 'input.ts',
    babelrc: false,
    configFile: false,
    parserOpts: { plugins: ['typescript'] },
    plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]],
  };
  const { code: example } = await transformAsync(
    'const { from, isArray } = (register(), Array</*\n * @license MIT\n * @example\n'
    + ' * // @ts-expect-errorTS2322\n * const y = 1;\n */ number>);',
    tsOpts,
  );
  check('license block with @ts-expect-error example preserved', example.includes('@license MIT'), true);
  const { code: active } = await transformAsync(
    'const { from, isArray } = (register(), Array</*\n * @license MIT\n * @ts-expect-errorTS2322 */ number>);',
    tsOpts,
  );
  check('active last-line multiline @ts-expect-error dropped', active.includes('@ts-expect-errorTS2322'), false);
  const { code: fourSlash } = await transformAsync(
    'const { from, length } = (register(), Array<\n//// @ts-expect-errorTS2322 (disabled)\nnumber>);',
    tsOpts,
  );
  check('four-slash @ts-expect-error line comment preserved', fourSlash.includes('@ts-expect-errorTS2322'), true);
  const { code: slashBlock } = await transformAsync(
    'const { from, length } = (register(), Array</*// @ts-expect-errorTS2322 (disabled) */ number>);',
    tsOpts,
  );
  check('block comment starting with // @ts-expect-error dropped', slashBlock.includes('@ts-expect-errorTS2322'), false);
}

// Optional computed member `innerComments` (between `?.` and `[`) follow the surviving receiver
// just like dot-access `property.leadingComments`, and keep source order when receiver is consumed.
{
  const opts = { ...config, plugins: [[plugin, { method: 'usage-pure', version: '4.0', targets: { ie: 11 } }]] };
  const { code: inst } = await transformAsync("const b = arr?./* a *//* b */['flatMap'](x => [x]);", opts);
  check(
    'optional computed member innerComments attach after surviving receiver',
    inst.includes('arr /* a */ /* b */ == null ? void 0 : _flatMapMaybeArray(arr)'),
    true,
  );
  const { code: stat } = await transformAsync("const f = Array/* obj */?./* inner */[/* prop */'from'];", opts);
  const order = ['obj', 'inner', 'prop'].map(tag => stat.indexOf(`/* ${ tag } */`));
  check(
    'optional computed static member keeps obj -> inner -> prop comment order',
    order[0] !== -1 && order[0] < order[1] && order[1] < order[2],
    true,
  );
}

// File pragmas, license headers and real CRLF directives run against whichever Babel host this pass selects.
{
  const host = process.env.BABEL_REQUIRE_FROM ? 'babel-plugin-v7' : 'babel-plugin';
  const baseOptions = { version: '4.0', targets: { ie: 11 } };
  const pragmaSource = '/** @jsx h */\n/** @jsxFrag Fragment */\nexport const r = <>{[7].at(0)}</>;';
  const pragmaConfig = { filename: '/view.tsx', babelrc: false, configFile: false, parserOpts: { plugins: ['jsx'] } };
  // eslint-disable-next-line node/no-sync -- Exercise the synchronous transform and parser contracts.
  const astResult = transformFromAstSync(parseSync(pragmaSource, pragmaConfig), undefined, {
    ...pragmaConfig,
    plugins: [[plugin, { ...baseOptions, method: 'usage-pure' }]],
  });
  const loweredAst = await transformRolldown('view.tsx', astResult.code, { jsx: { runtime: 'classic' } });
  check(`${ host }/AST without source retains both pragmas`, loweredAst.code.includes('React'), false);
  {
    /* eslint-disable node/no-sync -- Exercise the synchronous transform and parser contracts. */
    const version = host;
    const options = baseOptions;
    const babelPlugin = plugin;
    const parseBabel = parseSync;
    const autoSource = '/** @jsxImportSource react */\n[1].at(0);\n';
    const autoConfig = { filename: '/view.mjs', babelrc: false, configFile: false };
    const fromProgram = transformFromAstSync(parseBabel(autoSource, autoConfig).program, autoSource, {
      ...autoConfig,
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    });
    checkTruthy(`${ version }/Program AST with source hoists JSX pragma`, fromProgram.code.startsWith('/** @jsxImportSource react */'));
    let repeated = autoSource;
    for (let round = 0; round < 3; round++) {
      repeated = transformFromAstSync(parseBabel(repeated, autoConfig), repeated, {
        ...autoConfig,
        plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
      }).code;
      check(`${ version }/cloned File AST keeps single pragma/round ${ round + 1 }`, repeated.match(/@jsxImportSource/g)?.length, 1);
    }
    const syntheticAst = parseBabel(autoSource, autoConfig);
    for (const comment of [...syntheticAst.comments ?? [], ...syntheticAst.program.body[0].leadingComments ?? []]) {
      delete comment.start;
      delete comment.end;
      delete comment.loc;
    }
    const fromSynthetic = transformFromAstSync(syntheticAst, undefined, {
      ...autoConfig,
      cloneInputAst: true,
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    check(`${ version }/spanless cloned AST keeps single pragma`, fromSynthetic.match(/@jsxImportSource/g)?.length, 1);
    const lateNoCodeSrc = 'export const a = [1].at(0);\n/** @jsxImportSource preact */\n/*! @license Inner MIT */\nexport const b = 2;\n';
    const lateNoCode = transformFromAstSync(parseBabel(lateNoCodeSrc, autoConfig), undefined, {
      ...autoConfig,
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    check(`${ version }/File AST without source keeps late pragma in place`, /^\/\*\* @jsxImportSource preact/.test(lateNoCode), false);
    check(`${ version }/File AST without source keeps single late pragma`, lateNoCode.match(/@jsxImportSource preact/g)?.length, 1);
    check(`${ version }/File AST without source keeps single inner license`, lateNoCode.match(/@license Inner MIT/g)?.length, 1);
    const prependedSrc = '/** @jsxImportSource preact */\nexport const v = [1].at(0);\n';
    function prependHelper({ types: t }) {
      return {
        pre(file) {
          file.path.unshiftContainer('body', t.variableDeclaration('const', [t.variableDeclarator(t.identifier('helper'), t.numericLiteral(1))]));
        },
      };
    }
    for (const [kind, astNode] of [
      ['Program', parseBabel(prependedSrc, autoConfig).program],
      ['File', parseBabel(prependedSrc, autoConfig)],
    ]) {
      const out = transformFromAstSync(astNode, prependedSrc, {
        ...autoConfig,
        cloneInputAst: true,
        plugins: [prependHelper, [babelPlugin, { ...options, method: 'usage-global' }]],
      }).code;
      checkTruthy(`${ version }/${ kind } with prepended helper keeps pragma above imports`, out.startsWith('/** @jsxImportSource preact */'));
      check(`${ version }/${ kind } with prepended helper keeps single pragma`, out.match(/@jsxImportSource preact/g)?.length, 1);
    }
    const twoStmtSrc = '/** @jsxImportSource preact */\nexport const a = 1;\nexport const b = [1].at(0);\n';
    function cloneFirstStmt({ types: t }) {
      return {
        pre(file) {
          file.ast.program.body[0] = t.cloneNode(file.ast.program.body[0]);
        },
      };
    }
    function prependPragmaHelper({ types: t }) {
      return {
        pre(file) {
          const helper = t.variableDeclaration('const', [t.variableDeclarator(t.identifier('helper'), t.numericLiteral(1))]);
          t.addComment(helper, 'leading', '* @jsxImportSource preact ');
          file.path.unshiftContainer('body', helper);
        },
      };
    }
    for (const [kind, pick] of [['Program', ast => ast.program], ['File', ast => ast]]) {
      for (const codeArg of [undefined, twoStmtSrc]) {
        const out = transformFromAstSync(pick(parseBabel(twoStmtSrc, autoConfig)), codeArg, {
          ...autoConfig,
          cloneInputAst: true,
          plugins: [cloneFirstStmt, [babelPlugin, { ...options, method: 'usage-global' }]],
        }).code;
        checkTruthy(`${ version }/${ kind }/code=${ !!codeArg } cloned first stmt keeps pragma above imports`, out.startsWith('/** @jsxImportSource preact */'));
        check(`${ version }/${ kind }/code=${ !!codeArg } cloned first stmt keeps single pragma`, out.match(/@jsxImportSource preact/g)?.length, 1);
      }
      const noPragmaSrc = 'export const b = [1].at(0);\n';
      const outSynth = transformFromAstSync(pick(parseBabel(noPragmaSrc, autoConfig)), undefined, {
        ...autoConfig,
        cloneInputAst: true,
        plugins: [prependPragmaHelper, [babelPlugin, { ...options, method: 'usage-global' }]],
      }).code;
      checkTruthy(`${ version }/${ kind } prepended pragma helper stays above imports`, outSynth.startsWith('/** @jsxImportSource preact */'));
      check(`${ version }/${ kind } prepended pragma helper stays single`, outSynth.match(/@jsxImportSource preact/g)?.length, 1);
    }
    const fullySpanlessSrc = 'export const a = [1].at(0);\n// note about b\nexport const b = 2;\n'
      + '/*! @license Inner MIT */\nexport const c = 3;\n/** @jsx h */\nexport const d = 4;\n';
    function stripPositions(node) {
      if (!node || typeof node !== 'object') return;
      delete node.start;
      delete node.end;
      delete node.loc;
      for (const value of Object.values(node)) {
        if (Array.isArray(value)) for (const item of value) stripPositions(item);
        else stripPositions(value);
      }
    }
    for (const codeArg of [undefined, fullySpanlessSrc]) {
      const stripped = parseBabel(fullySpanlessSrc, autoConfig);
      stripPositions(stripped);
      const out = transformFromAstSync(stripped, codeArg, {
        ...autoConfig,
        cloneInputAst: true,
        plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
      }).code;
      checkTruthy(`${ version }/spanless AST code=${ !!codeArg } keeps late comments below import`, out.startsWith('import '));
    }
    const partialSpanlessSrc = 'export const a = [1].at(0);\n/** @jsxImportSource preact */\nexport const b = 2;\n';
    function cloneFirstWithoutLoc({ types: t }) {
      return {
        pre(file) {
          file.ast.program.body[0] = t.cloneNode(file.ast.program.body[0], true, true);
        },
      };
    }
    for (const codeArg of [undefined, partialSpanlessSrc]) {
      const partial = parseBabel(partialSpanlessSrc, autoConfig);
      const out = transformFromAstSync(partial, codeArg, {
        ...autoConfig,
        cloneInputAst: true,
        plugins: [cloneFirstWithoutLoc, [babelPlugin, { ...options, method: 'usage-global' }]],
      }).code;
      checkTruthy(
        `${ version }/cloned first stmt without loc code=${ !!codeArg } keeps late pragma below import`,
        out.indexOf('@jsxImportSource preact') > out.indexOf('import '),
      );
    }
    const clonedLicenseOut = transformSync('/*! @license MIT */\nexport const a = [1].at(0);\n', {
      ...autoConfig,
      plugins: [cloneFirstWithoutLoc, [babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    check(`${ version }/cloned first stmt without loc keeps single license`, clonedLicenseOut.match(/@license MIT/gu)?.length, 1);
    const sharedSecondSrc = '/** @jsxImportSource preact */\n/* istanbul ignore next */\nexport const a = [1].at(0);\n';
    function prependWithTrailing({ types: t }) {
      return {
        pre(file) {
          const stmt = t.expressionStatement(t.callExpression(t.identifier('init'), []));
          t.addComment(stmt, 'trailing', ' istanbul ignore next ');
          file.path.unshiftContainer('body', stmt);
        },
      };
    }
    const sharedSecondOut = transformFromAstSync(parseBabel(sharedSecondSrc, autoConfig), undefined, {
      ...autoConfig,
      cloneInputAst: true,
      plugins: [prependWithTrailing, [babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    checkTruthy(
      `${ version }/prepended trailing matching second comment keeps earlier pragma`,
      sharedSecondOut.startsWith('/** @jsxImportSource preact */'),
    );
    const clonedMixedOut = transformSync('// core-js-disable-next-line @jsxImportSource preact\nexport const a = [1].at(0);\n', {
      ...autoConfig,
      plugins: [cloneFirstWithoutLoc, [babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    check(
      `${ version }/cloned mixed JSX pragma hoists once`,
      clonedMixedOut.match(/^\/\/ _ @jsxImportSource preact$/gmu)?.length,
      1,
    );
    const sharedFirstSrc = '/* istanbul ignore next */\n/** @jsxImportSource preact */\nexport const a = [1].at(0);\n';
    const sharedFirstOut = transformFromAstSync(parseBabel(sharedFirstSrc, autoConfig), undefined, {
      ...autoConfig,
      cloneInputAst: true,
      plugins: [prependWithTrailing, [babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    checkTruthy(
      `${ version }/prepended trailing matching first comment keeps following pragma`,
      sharedFirstOut.startsWith('/** @jsxImportSource preact */'),
    );
    const startIndexOut = transformSync('/** @jsxImportSource preact */\nexport const a = [1].at(0);\n', {
      ...autoConfig,
      parserOpts: { startIndex: 8, startColumn: 8, startLine: 1 },
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    checkTruthy(`${ version }/non-zero startIndex keeps file pragma above import`, startIndexOut.startsWith('/** @jsxImportSource preact */'));
    const overrideSrc = '/** @jsxImportSource preact */\n/** @jsxImportSource react */\n'
      + '// core-js-disable-next-line @jsxImportSource preact\nexport const a = 1;\nexport const v = [1].at(0);\n';
    const overrideOut = transformSync(overrideSrc, {
      ...autoConfig,
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    const overrideHeader = overrideOut.slice(0, overrideOut.indexOf('import '));
    check(
      `${ version }/mixed JSX pragma restores overridden value`,
      overrideHeader.match(/@jsxImportSource\s+\S+/gu)?.at(-1),
      '@jsxImportSource preact',
    );
    const blockPadOut = transformSync(
      '/** @jsxImportSource preact */\n// @jsxImportSource react\n/* core-js-disable-next-line @jsxImportSource preact */\n'
      + 'export const a = 1;\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-global' }]] },
    ).code;
    checkTruthy(`${ version }/extracted block JSX pragma pads closing delimiter`, blockPadOut.includes('/* _ @jsxImportSource preact */'));
    const lineThenBlockOut = transformSync(
      '// @jsxImportSource preact\n/* core-js-disable-next-line @jsxImportSource preact */\nexport const a = 1;\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-global' }]] },
    ).code;
    checkTruthy(
      `${ version }/line JSX pragma does not suppress block JSX pragma`,
      lineThenBlockOut.slice(0, lineThenBlockOut.indexOf('import ')).includes('/* _ @jsxImportSource preact */'),
    );
    const clonedOverrideSrc = '// @jsxImportSource preact\n// @jsxImportSource react\n'
      + '// core-js-disable-next-line @jsxImportSource preact\nexport const a = 1;\nexport const v = [1].at(0);\n';
    for (const [kind, pick, codeArg] of [
      ['File/no-code', ast => ast, undefined],
      ['Program/code', ast => ast.program, clonedOverrideSrc],
    ]) {
      const out = transformFromAstSync(pick(parseBabel(clonedOverrideSrc, autoConfig)), codeArg, {
        ...autoConfig,
        cloneInputAst: true,
        plugins: [cloneFirstWithoutLoc, [babelPlugin, { ...options, method: 'usage-global' }]],
      }).code;
      const hdr = out.slice(0, out.indexOf('import '));
      check(
        `${ version }/cloned override ${ kind } keeps final preact`,
        hdr.match(/@jsxImportSource\s+\S+/gu)?.at(-1),
        '@jsxImportSource preact',
      );
    }
    const mixedFirstSrc = '/* core-js-disable-next-line @jsxImportSource preact */\n'
      + '/* @jsxImportSource react */\n/* @jsxImportSource preact */\nexport const a = 1;\nexport const v = [1].at(0);\n';
    for (const [kind, pick, codeArg] of [
      ['File/no-code', ast => ast, undefined],
      ['Program/no-code', ast => ast.program, undefined],
      ['File/code', ast => ast, mixedFirstSrc],
    ]) {
      const out = transformFromAstSync(pick(parseBabel(mixedFirstSrc, autoConfig)), codeArg, {
        ...autoConfig,
        cloneInputAst: true,
        plugins: [cloneFirstWithoutLoc, [babelPlugin, { ...options, method: 'usage-global' }]],
      }).code;
      const hdr = out.slice(0, out.indexOf('import '));
      check(
        `${ version }/cloned mixed-first override ${ kind } keeps final preact`,
        hdr.match(/@jsxImportSource\s+\S+/gu)?.at(-1),
        '@jsxImportSource preact',
      );
    }
    const compactThenMixedOut = transformSync(
      '/*@jsxImportSource preact*/\n/* core-js-disable-next-line @jsxImportSource preact\n * @jsxFrag Fragment */\n'
      + 'export const a = 1;\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-global' }]] },
    ).code;
    checkTruthy(
      `${ version }/unpadded block JSX pragma does not suppress mixed block pragma`,
      compactThenMixedOut.slice(0, compactThenMixedOut.indexOf('import ')).includes('/* _ @jsxImportSource preact\n * @jsxFrag Fragment */'),
    );
    for (const [label, pragmaPrefix, expected] of [
      [
        'same-line mixed block line-0 pragma keeps line structure and neutral prefix',
        '// @jsxImportSource preact\n/* core-js-disable-next-line @jsxRuntime automatic @jsxImportSource preact */\n',
        '/* _ @jsxRuntime automatic @jsxImportSource preact */',
      ],
      [
        'same-line mixed block line-1 pragmas keep star prefix and single line',
        '// @jsxImportSource preact\n/* core-js-disable-next-line\n * @jsxRuntime automatic @jsxImportSource preact */\n',
        '/* _\n * @jsxRuntime automatic @jsxImportSource preact */',
      ],
      [
        'active anchor retained ahead of second same-line line-1 pragma',
        '/* @jsxRuntime automatic */\n/* core-js-disable-next-line\n * @jsxRuntime automatic @jsxImportSource preact */\n',
        '/* _\n * @jsxRuntime automatic @jsxImportSource preact */',
      ],
      [
        'compact mixed block keeps tight closing boundary for TS',
        '/* @jsxRuntime classic */\n/* core-js-disable-next-line\n * @jsxRuntime automatic*/\n',
        '/* _\n * @jsxRuntime automatic*/',
      ],
      [
        'tag-swallowed line-1 block pragma keeps neutral @_ slot and block form',
        '/* @jsxRuntime classic */\n/* core-js-disable-next-line @internal\n * @jsxRuntime automatic */\n',
        '/* _ @_\n * @jsxRuntime automatic */',
      ],
      [
        'non-ASCII separator preserved verbatim in neutralized line pragma',
        '// core-js-disable-next-line @jsxImportSource\u00A0preact\n',
        '// _ @jsxImportSource\u00A0preact',
      ],
      [
        'uppercase TS JSX pragma preserved verbatim',
        '/* core-js-disable-next-line @JSXImportSource preact */\n',
        '/* _ @JSXImportSource preact */',
      ],
      [
        'mixed factory comment stays before later factory in source order',
        '/* core-js-disable-next-line @jsx h\n * @jsxFrag F */\n/* @jsx g */\n',
        '/* _ @jsx h\n * @jsxFrag F */\n/* @jsx g */',
      ],
      [
        'mixed importSource stays before later classic runtime in source order',
        '/* core-js-disable-next-line\n * @jsxImportSource preact */\n/* @jsxRuntime classic */\n',
        '/* _\n * @jsxImportSource preact */\n/* @jsxRuntime classic */',
      ],
      [
        'compact line-0 @jsx pragma keeps leading neutral token so SWC automatic skips it',
        '/* core-js-disable-next-line @jsx h*/\n',
        '/* _ @jsx h*/',
      ],
      [
        'JSDoc @param comment stays on declaration while neutralized non-TSDoc copy hoists',
        '/** @param {number} x\n * @JSXImportSource preact */\n',
        '/* * @_ _\n * @JSXImportSource preact */',
      ],
      [
        'mixed line comment preserves leading @ts-nocheck when @type appears in text',
        '// @ts-nocheck -- generated with @type annotations and @jsxImportSource preact\n',
        '// @ts-nocheck _ @_ _ @jsxImportSource preact',
      ],
      [
        'mixed triple-slash line comment preserves leading @ts-check with colon',
        '/// @ts-check: @type annotations @jsxImportSource preact\n',
        '/// @ts-check: @_ _ @jsxImportSource preact',
      ],
      [
        'plain JSX pragma after mixed JSDoc keeps original copy order below import',
        '/** @param x - Value.\n * @jsxImportSource preact */\n/** @jsxImportSource react */\n',
        '/* * @_ _\n * @jsxImportSource preact */\n/** @jsxImportSource react */',
      ],
      [
        'trailing @ts-check without JSX stays hoisted after mixed @ts-nocheck',
        '// @ts-nocheck -- @type annotations and @JSXImportSource preact\n// @ts-check\n',
        '// @ts-nocheck _ @_ _ @JSXImportSource preact\n// @ts-check',
      ],
      [
        'colliding ESLint directive comment moves verbatim to header with neutralized body copy',
        '/* core-js-disable-next-line @jsxImportSource react */\n/* eslint no-alert: "error" -- @jsxImportSource preact */\n',
        '/* _ @jsxImportSource react */\n/* eslint no-alert: "error" -- @jsxImportSource preact */',
      ],
      [
        'non-JSX @tag before pragma stays neutralized on the same line',
        '/* core-js-disable-next-line @note @jsxImportSource preact */\n',
        '/* _ @_ @jsxImportSource preact */',
      ],
      [
        'multiline pragma argument preserves newline',
        '/* core-js-disable-next-line @jsxImportSource\npreact */\n',
        '/* _ @jsxImportSource\npreact */',
      ],
    ]) {
      const out = transformSync(
        `${ pragmaPrefix }export const a = 1;\nexport const v = [1].at(0);\n`,
        { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-global' }]] },
      ).code;
      const hdr = out.slice(0, out.indexOf('import '));
      checkTruthy(`${ version }/${ label }`, hdr.includes(expected));
      if (pragmaPrefix.includes('@param')) {
        const bodyAfterImport = out.slice(out.indexOf('import '));
        checkTruthy(`${ version }/JSDoc @param stays after import`, bodyAfterImport.includes('@param'));
        if (pragmaPrefix.includes('@jsxImportSource react')) {
          check(
            `${ version }/trailing plain JSX pragma stays last after mixed JSDoc`,
            out.match(/@jsxImportSource\s+\S+/gu)?.at(-1),
            '@jsxImportSource react',
          );
        }
      }
    }
    let noInjectRepeated = '/* core-js-disable-next-line @jsxImportSource preact*/\n'
      + '/* core-js-disable-next-line @jsxImportSource preact */\nexport const a = 1;\n';
    const noInjectCounts = [];
    for (let round = 0; round < 4; round++) {
      noInjectRepeated = transformSync(noInjectRepeated, {
        ...autoConfig,
        plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]],
      }).code;
      noInjectCounts.push(noInjectRepeated.match(/@jsxImportSource/gu)?.length);
    }
    check(`${ version }/repeated compact+padded mixed pragmas without injection stay stable`, noInjectCounts.join(','), '4,4,4,4');
    let jsdocOverrideRepeated = '/** @param x - Value.\n * @jsxImportSource preact */\n/** @jsxImportSource react */\nexport const a = 1;\n';
    const jsdocOverrideCounts = [];
    for (let round = 0; round < 4; round++) {
      jsdocOverrideRepeated = transformSync(jsdocOverrideRepeated, {
        ...autoConfig,
        plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]],
      }).code;
      jsdocOverrideCounts.push(jsdocOverrideRepeated.match(/@jsxImportSource/gu)?.length);
    }
    check(`${ version }/mixed JSDoc followed by plain pragma without injection stays stable`, jsdocOverrideCounts.join(','), '4,4,4,4');
    check(
      `${ version }/mixed JSDoc followed by plain pragma without injection keeps react last`,
      jsdocOverrideRepeated.match(/@jsxImportSource\s+\S+/gu)?.at(-1),
      '@jsxImportSource react',
    );
    for (const [label, sample] of [
      ['JSDoc', '#!/usr/bin/env node\n/** @param x\n * @jsx h */\n/** @jsx g */\nexport const a = 1;\n'],
      ['directive', '#!/usr/bin/env node\n/* core-js-disable-next-line @jsx h */\n/** @jsx g */\nexport const a = 1;\n'],
      ['ts-check', '#!/usr/bin/env node\n// @ts-nocheck -- @type @jsxImportSource preact\n// @ts-check\nexport const a = 1;\n'],
    ]) {
      let hashbangOut = sample;
      const hashbangCounts = [];
      for (let round = 0; round < 4; round++) {
        hashbangOut = transformSync(hashbangOut, {
          ...autoConfig,
          plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]],
        }).code;
        hashbangCounts.push(hashbangOut.match(/@jsx(?:ImportSource)?|@ts-(?:no)?check/gu)?.length);
      }
      check(`${ version }/hashbang ${ label } without injection stays stable`, hashbangCounts.join(','), label === 'ts-check' ? '6,6,6,6' : '4,4,4,4');
    }
    const disjointFragOut = transformSync(
      '/** @internal\n * @jsx h */\n// @ts-expect-error\n/* @jsxFrag F */ export const a = 1;\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    check(
      `${ version }/disjoint @jsxFrag moves out from between @ts-expect-error and export`,
      disjointFragOut.match(/@jsxFrag/gu)?.length,
      1,
    );
    checkTruthy(
      `${ version }/disjoint @jsxFrag keeps @ts-expect-error adjacent to export`,
      disjointFragOut.includes('// @ts-expect-error\nexport const a = 1;'),
    );
    const sameLineSuppressOut = transformSync(
      '/* @ts-expect-error @JSXImportSource preact */ /* @jsxFrag F */\nexport const a = 1;\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/hoisting same-line @jsxFrag keeps newline after @ts-expect-error block comment`,
      sameLineSuppressOut.includes('/* @ts-expect-error @JSXImportSource preact */\nexport const a = 1;'),
    );
    const disjointAmdOut = transformSync(
      '/* core-js-disable-next-line @jsx h */\n/// <amd-module name="View" /> // @jsxImportSource preact\nexport const a = 1;\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    check(`${ version }/disjoint triple-slash amd-module is not duplicated without injection`, disjointAmdOut.match(/<amd-module/gu)?.length, 1);
    const hashbangJsdocOut = transformSync(
      '#!/usr/bin/env node\n/** @param {number} x\n * @jsx h */\n/* @jsxFrag F */\nexport function id(x) { return [x].at(0); }\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/hashbang disjoint @jsxFrag keeps JSDoc @param below injected import`,
      hashbangJsdocOut.slice(hashbangJsdocOut.indexOf('import ')).includes('@param {number} x'),
    );
    const tripleTsCheckOut = transformSync(
      '// @ts-nocheck\n// @ts-nocheck -- @jsxFrag F\n// @ts-check\nexport const a = 1;\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    check(
      `${ version }/three leading @ts-(no)check comments keep final @ts-check last without injection`,
      tripleTsCheckOut.match(/@ts-(?:no)?check/gu)?.at(-1),
      '@ts-check',
    );
    const sameTagAmdSrc = '/* core-js-disable-next-line @jsxImportSource react */\n'
      + '/// <amd-module name="View" /> // @jsxImportSource preact\nexport const a = 1;\nexport const v = [1].at(0);\n';
    const sameTagAmdBabel = transformSync(sameTagAmdSrc, {
      ...autoConfig,
      plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]],
    }).code;
    checkTruthy(
      `${ version }/colliding triple-slash amd-module stays above injected import`,
      sameTagAmdBabel.slice(0, sameTagAmdBabel.indexOf('import ')).includes('/// <amd-module name="View" />'),
    );
    check(`${ version }/colliding triple-slash amd-module appears once`, sameTagAmdBabel.match(/<amd-module/gu)?.length, 1);
    check(
      `${ version }/colliding triple-slash amd-module keeps neutralized preact last for whole-file readers`,
      sameTagAmdBabel.match(/@jsxImportSource\s+\S+/gu)?.at(-1),
      '@jsxImportSource preact',
    );
    function cloneHashbangPlugin({ types: t }) {
      return {
        pre(file) {
          file.ast.program.body[0] = t.cloneNode(file.ast.program.body[0], true, true);
        },
      };
    }
    let clonedHb = '#!/usr/bin/env node\n/** @internal\n * @jsx h */\n/** @jsx g */\nexport const a = 1;\n';
    const clonedHbCounts = [];
    for (let round = 0; round < 4; round++) {
      clonedHb = transformSync(clonedHb, {
        ...autoConfig,
        plugins: [cloneHashbangPlugin, [babelPlugin, { ...options, method: 'usage-pure' }]],
      }).code;
      clonedHbCounts.push(clonedHb.match(/@jsx\b/gu)?.length);
    }
    check(`${ version }/hashbang with sibling cloneNode without injection stays 4,4,4,4`, clonedHbCounts.join(','), '4,4,4,4');
    function soleClonedWithHelper({ types: t }) {
      return {
        pre(file) {
          file.ast.program.body[0] = t.cloneNode(file.ast.program.body[0], true, true);
          file.path.unshiftContainer('body', t.variableDeclaration('var', [t.variableDeclarator(t.identifier('helper'))]));
        },
      };
    }
    const progCodeSrc = '/** @jsxImportSource preact */\nexport const v = [1].at(0);\n';
    const progCodeOut = transformFromAstSync(parseBabel(progCodeSrc, autoConfig).program, progCodeSrc, {
      ...autoConfig,
      plugins: [soleClonedWithHelper, [babelPlugin, { ...options, method: 'usage-pure' }]],
    }).code;
    checkTruthy(
      `${ version }/Program+code with sole cloned statement and prepended helper keeps preact above import`,
      progCodeOut.slice(0, progCodeOut.indexOf('import ')).includes('@jsxImportSource preact'),
    );
    const midFileNoHoistSrc = 'var existing = 1;\n/** @jsxImportSource preact */\nexport const v = [1].at(0);\n';
    const midFileNoHoistOut = transformFromAstSync(parseBabel(midFileNoHoistSrc, autoConfig).program, midFileNoHoistSrc, {
      ...autoConfig,
      plugins: [({ types: t }) => ({
        pre(file) {
          file.ast.program.body = file.ast.program.body.map(node => t.cloneNode(node, true, true));
        },
      }), [babelPlugin, { ...options, method: 'usage-pure' }]],
    }).code;
    check(
      `${ version }/Program+code does not hoist mid-file pragma from all-synthetic body`,
      midFileNoHoistOut.slice(0, midFileNoHoistOut.indexOf('import ')).includes('@jsxImportSource preact'),
      false,
    );
    const detachedHeaderOut = transformSync(
      '#!/usr/bin/env node\n// @ts-check\n/** @jsxImportSource preact */\n\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/hashbang keeps detached @ts-check header above injected import`,
      detachedHeaderOut.slice(0, detachedHeaderOut.indexOf('import ')).includes('// @ts-check'),
    );
    const emptyAmdOut = transformSync(
      '/// <amd-module name="View" /> // @type and @jsxImportSource preact\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    check(`${ version }/empty program does not duplicate triple-slash amd-module`, emptyAmdOut.match(/<amd-module/gu)?.length, 1);
    const trailingOverlapSrc = '/* istanbul ignore next */\n/** @jsxImportSource preact */\nexport const v = [1].at(0);\n';
    const trailingOverlapOut = transformFromAstSync(parseBabel(trailingOverlapSrc, autoConfig).program, trailingOverlapSrc, {
      ...autoConfig,
      plugins: [({ types: t }) => ({
        pre(file) {
          file.ast.program.body[0] = t.cloneNode(file.ast.program.body[0], true, true);
          const init = t.expressionStatement(t.callExpression(t.identifier('init'), []));
          t.addComment(init, 'trailing', ' istanbul ignore next ');
          file.path.unshiftContainer('body', init);
        },
      }), [babelPlugin, { ...options, method: 'usage-pure' }]],
    }).code;
    checkTruthy(
      `${ version }/Program+code advances boundary across matching synthetic trailing comment`,
      trailingOverlapOut.slice(0, trailingOverlapOut.indexOf('import ')).includes('@jsxImportSource preact'),
    );
    const upperAmdSrc = '/* core-js-disable-next-line @jsxImportSource react */\n'
      + '/// <AMD-MODULE name="View" /> // @license MIT @jsxImportSource preact\nexport const v = [1].at(0);\n';
    for (const [hostLabel, outCode] of [
      ['babel', transformSync(upperAmdSrc, { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] }).code],
    ]) {
      const hdr = outCode.slice(0, outCode.indexOf('import '));
      checkTruthy(
        `${ version }/${ hostLabel } preserves uppercase <AMD-MODULE> and @license MIT in header`,
        hdr.includes('<AMD-MODULE name="View" />') && hdr.includes('@license MIT'),
      );
      check(
        `${ version }/${ hostLabel } keeps single <AMD-MODULE> and single @license`,
        `${ outCode.match(/<AMD-MODULE/gu)?.length }:${ outCode.match(/@license MIT/gu)?.length }`,
        '1:1',
      );
    }
    const adjacentBadgeOut = transformSync(
      '#!/usr/bin/env node\n/** Renders the status badge. */\n/** @jsxImportSource preact */\nexport function Badge() { return [1].at(0); }\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/hashbang keeps adjacent tagless JSDoc below injected import`,
      adjacentBadgeOut.slice(adjacentBadgeOut.indexOf('import ')).includes('Renders the status badge.'),
    );
    const clonedDetachedOut = transformSync(
      '#!/usr/bin/env node\n// @ts-check\n/** @jsxImportSource preact */\n\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [cloneHashbangPlugin, [babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/hashbang with cloned first stmt keeps detached @ts-check above import once`,
      clonedDetachedOut.slice(0, clonedDetachedOut.indexOf('import ')).includes('// @ts-check')
        && clonedDetachedOut.match(/@ts-check/gu)?.length === 1,
    );
    const detachedRefsOut = transformSync(
      '#!/usr/bin/env node\n/// <reference path="./a.d.ts" /> // @jsxImportSource preact\n/// <reference path="./b.d.ts" />\n\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/hashbang keeps detached reference order a before b above import`,
      detachedRefsOut.indexOf('a.d.ts') !== -1
        && detachedRefsOut.indexOf('a.d.ts') < detachedRefsOut.indexOf('b.d.ts')
        && detachedRefsOut.indexOf('b.d.ts') < detachedRefsOut.indexOf('import '),
    );
    const eslintTypeOut = transformSync(
      '/* eslint-disable no-restricted-imports -- prefer @type with @jsxImportSource preact */\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/eslint-disable mentioning @type still hoists above injected import`,
      eslintTypeOut.slice(0, eslintTypeOut.indexOf('import ')).includes('eslint-disable no-restricted-imports'),
    );
    const emptyUnshiftOut = transformSync(
      '/// <amd-module name="View" /> // @type and @jsxImportSource preact\n',
      {
        ...autoConfig,
        plugins: [({ types: t }) => ({
          pre(file) {
            file.path.unshiftContainer('body', t.expressionStatement(t.callExpression(t.identifier('init'), [])));
          },
        }), [babelPlugin, { ...options, method: 'usage-pure' }]],
      },
    ).code;
    check(`${ version }/comment-only file with sibling unshift keeps single amd-module`, emptyUnshiftOut.match(/<amd-module/gu)?.length, 1);
    const sharedPragmaSrc = '/** @jsxImportSource preact */\nexport const v = [1].at(0);\n';
    const sharedPragmaOut = transformFromAstSync(parseBabel(sharedPragmaSrc, autoConfig).program, sharedPragmaSrc, {
      ...autoConfig,
      plugins: [({ types: t }) => ({
        pre(file) {
          const { body } = file.ast.program;
          const first = body[0] = t.cloneNode(body[0], true, true);
          const init = t.expressionStatement(t.callExpression(t.identifier('init'), []));
          init.trailingComments = first.leadingComments;
          file.path.unshiftContainer('body', init);
        },
      }), [babelPlugin, { ...options, method: 'usage-pure' }]],
    }).code;
    checkTruthy(
      `${ version }/Program+code keeps source-confirmed JSX pragma shared with synthetic trailingComments`,
      sharedPragmaOut.slice(0, sharedPragmaOut.indexOf('import ')).includes('@jsxImportSource preact'),
    );
    const cjsTsCheckSrc = '#!/usr/bin/env node\n// @ts-check\n/** @jsxImportSource preact */\n\nmodule.exports = missing;\n[1].at(0);\n';
    const cjsTsCheckP1 = transformSync(cjsTsCheckSrc, {
      ...autoConfig,
      filename: 'a.cjs',
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    const cjsTsCheckP2 = transformSync(cjsTsCheckP1, {
      ...autoConfig,
      filename: 'a.cjs',
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    checkTruthy(
      `${ version }/cjs usage-global keeps @ts-check above require on second pass`,
      cjsTsCheckP2.slice(0, cjsTsCheckP2.indexOf('require(')).includes('// @ts-check'),
    );
    const customPkgP1 = transformSync(
      '#!/usr/bin/env node\n// @ts-check\n/** @jsxImportSource preact */\n\nexport const v = missing;\n[1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-global', package: 'my-polyfills', version: '4.0' }]] },
    ).code;
    const customPkgP2 = transformSync(customPkgP1, {
      ...autoConfig,
      plugins: [[babelPlugin, { ...options, method: 'usage-global', package: 'my-polyfills', version: '4.0' }]],
    }).code;
    checkTruthy(
      `${ version }/custom package usage-global keeps @ts-check above import on second pass`,
      customPkgP2.slice(0, customPkgP2.indexOf('import ')).includes('// @ts-check'),
    );
    const adjacentTsCheckOut = transformSync(
      '#!/usr/bin/env node\n// @ts-check\n/** @jsxImportSource preact */\nexport const v = missing;\n[1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/hashbang keeps adjacent @ts-check above injected import`,
      adjacentTsCheckOut.slice(0, adjacentTsCheckOut.indexOf('import ')).includes('// @ts-check'),
    );
    const clonedWithLocOut = transformSync(
      '#!/usr/bin/env node\n/** @jsxImportSource preact */\n/** @param {number} x */\nexport function f(x) { return x; }\n[1].at(0);\n',
      {
        ...autoConfig,
        plugins: [({ types: t }) => ({
          pre(file) {
            file.ast.program.body[0] = t.cloneNode(file.ast.program.body[0], true);
          },
        }), [babelPlugin, { ...options, method: 'usage-pure' }]],
      },
    ).code;
    checkTruthy(
      `${ version }/hashbang cloneNode preserving loc keeps @param below injected import`,
      clonedWithLocOut.slice(clonedWithLocOut.indexOf('import ')).includes('@param {number} x'),
    );
    const mixedRefsSrc = '#!/usr/bin/env node\n/// <reference path="a.d.ts" /> // @type and @jsxImportSource preact\n'
      + '/// <reference path="b.d.ts" />\n\nmodule.exports = pick();\n[1].at(0);\n';
    const mixedRefsP1 = transformSync(mixedRefsSrc, {
      ...autoConfig,
      filename: 'a.cjs',
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    const mixedRefsP2 = transformSync(mixedRefsP1, {
      ...autoConfig,
      filename: 'a.cjs',
      plugins: [[babelPlugin, { ...options, method: 'usage-global' }]],
    }).code;
    for (const [passLabel, outCode] of [['pass1', mixedRefsP1], ['pass2', mixedRefsP2]]) {
      checkTruthy(
        `${ version }/hashbang mixed xml reference keeps a before b above require (${ passLabel })`,
        outCode.indexOf('a.d.ts') !== -1
          && outCode.indexOf('a.d.ts') < outCode.indexOf('b.d.ts')
          && outCode.indexOf('b.d.ts') < outCode.indexOf('require('),
      );
    }
    const detachedInnerOut = transformSync(
      '/** @jsxImportSource preact */\nexport const v = [1].at(0);\n',
      {
        ...autoConfig,
        parserOpts: { ...autoConfig.parserOpts, attachComment: false },
        plugins: [({ types: t }) => ({
          pre(file) {
            t.addComment(file.ast.program, 'inner', ' generated module ');
          },
        }), [babelPlugin, { ...options, method: 'usage-pure' }]],
      },
    ).code;
    checkTruthy(
      `${ version }/attachComment:false with program.innerComments still hoists pragma in non-empty module`,
      detachedInnerOut.slice(0, detachedInnerOut.indexOf('import ')).includes('@jsxImportSource preact'),
    );
    const emptyUnshiftLeadingOut = transformSync(
      '/// <amd-module name="View" /> // @type and @jsxImportSource preact\n',
      {
        ...autoConfig,
        plugins: [({ types: t }) => ({
          pre(file) {
            const init = t.expressionStatement(t.callExpression(t.identifier('init'), []));
            t.addComment(init, 'leading', ' generated helper ');
            file.path.unshiftContainer('body', init);
          },
        }), [babelPlugin, { ...options, method: 'usage-pure' }]],
      },
    ).code;
    check(
      `${ version }/comment-only file with sibling unshift leading comment keeps single amd-module`,
      emptyUnshiftLeadingOut.match(/<amd-module/gu)?.length,
      1,
    );
    const eslintPairSrc = '/* eslint-disable no-alert */\n/* eslint-enable no-alert -- @type with @jsxImportSource preact */\nalert(1);\n[1].at(0);\n';
    for (const [hostLabel, outCode] of [
      ['babel', transformSync(eslintPairSrc, { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] }).code],
    ]) {
      checkTruthy(
        `${ version }/${ hostLabel } keeps eslint-disable before eslint-enable when first lacks JSX`,
        outCode.indexOf('eslint-disable no-alert') !== -1
          && outCode.indexOf('eslint-disable no-alert') < outCode.indexOf('eslint-enable no-alert'),
      );
    }
    const eslintPrettierOut = transformSync(
      '/* eslint-disable no-restricted-imports -- prettier-ignore @jsxImportSource preact */\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/eslint-disable mentioning prettier-ignore still hoists above injected import`,
      eslintPrettierOut.slice(0, eslintPrettierOut.indexOf('import ')).includes('eslint-disable no-restricted-imports'),
    );
    const userPureImportOut = transformSync(
      '#!/usr/bin/env node\n/** @jsxImportSource preact */\n// deno-lint-ignore no-unused-vars\nimport at from "@core-js/pure/actual/instance/at";\n[1].includes(1);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-global' }]] },
    ).code;
    checkTruthy(
      `${ version }/hashbang keeps deno-lint-ignore on user pure core-js import below injected global import`,
      userPureImportOut.slice(userPureImportOut.indexOf('import "core-js/')).includes('// deno-lint-ignore no-unused-vars'),
    );
    const unattachedPragmaEmptyOut = transformSync(
      '/** @jsxImportSource preact */\n',
      {
        ...autoConfig,
        parserOpts: { ...autoConfig.parserOpts, attachComment: false },
        plugins: [({ types: t }) => ({
          pre(file) {
            const stmt = t.exportDefaultDeclaration(t.numericLiteral(1));
            t.addComment(stmt, 'leading', ' generated ');
            file.path.unshiftContainer('body', stmt);
          },
        }), [babelPlugin, { ...options, method: 'usage-pure' }]],
      },
    ).code;
    checkTruthy(
      `${ version }/attachComment:false keeps pragma from comment-only source when sibling inserts body`,
      unattachedPragmaEmptyOut.includes('@jsxImportSource preact'),
    );
    const unattachedLicenseOnlyOut = transformSync(
      '/*! Copyright Example | MIT */\n',
      {
        ...autoConfig,
        parserOpts: { ...autoConfig.parserOpts, attachComment: false },
        plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]],
      },
    ).code;
    checkTruthy(
      `${ version }/attachComment:false preserves sole license banner in comment-only file`,
      unattachedLicenseOnlyOut.includes('Copyright Example | MIT'),
    );
    const eslintTodoSrc = '// eslint-disable-next-line no-warning-comments\n'
      + '/* eslint-disable no-console -- TODO: remove debug logging */\n'
      + '/* eslint-disable no-alert -- @jsxImportSource preact */\nconsole.log([1].at(0));\nalert(1);\n';
    for (const [hostLabel, outCode] of [
      ['babel', transformSync(eslintTodoSrc, { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] }).code],
    ]) {
      const body = outCode.slice(outCode.indexOf('import '));
      checkTruthy(
        `${ version }/${ hostLabel } keeps eslint-disable-next-line glued to suppressed eslint-disable TODO`,
        body.includes('// eslint-disable-next-line no-warning-comments\n/* eslint-disable no-console -- TODO: remove debug logging */'),
      );
    }
    const eslintGapSrc = '/* eslint-disable no-console -- @jsxImportSource preact */\n'
      + '// eslint-disable-next-line no-alert\n/* eslint-enable no-console */\nalert(1);\n[1].at(0);\n';
    for (const [hostLabel, outCode] of [
      ['babel', transformSync(eslintGapSrc, { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] }).code],
    ]) {
      checkTruthy(
        `${ version }/${ hostLabel } keeps eslint-enable under eslint-disable-next-line instead of exposing alert`,
        outCode.includes('// eslint-disable-next-line no-alert\n/* eslint-enable no-console */'),
      );
    }
    const tsCheckTypeProseOut = transformSync(
      '#!/usr/bin/env node\n// @ts-check -- validate JSDoc @type annotations\n/** @jsxImportSource preact */\nexport const v = missing;\n[1].at(0);\n',
      { ...autoConfig, plugins: [cloneHashbangPlugin, [babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/hashbang cloneNode keeps @ts-check mentioning @type above injected import`,
      tsCheckTypeProseOut.slice(0, tsCheckTypeProseOut.indexOf('import ')).includes('// @ts-check -- validate JSDoc @type annotations'),
    );
    const eslintNextLineJsxSrc = '// eslint-disable-next-line no-alert\n/** @jsxImportSource preact */\nalert(1);\n[1].at(0);\n';
    for (const [hostLabel, outCode] of [
      ['babel-cloned', transformSync(eslintNextLineJsxSrc, { ...autoConfig, plugins: [cloneHashbangPlugin, [babelPlugin, { ...options, method: 'usage-pure' }]] }).code],
    ]) {
      checkTruthy(
        `${ version }/${ hostLabel } keeps JSX comment under eslint-disable-next-line so alert stays unsuppressed`,
        outCode.slice(outCode.indexOf('import ')).includes('// eslint-disable-next-line no-alert\n/** @jsxImportSource preact */'),
      );
    }
    const pureInEslintCjsOut = transformSync(
      '/* eslint-disable no-restricted-imports -- #__PURE__ @jsxImportSource preact */\nmodule.exports = [1].at(0);\n',
      { ...autoConfig, filename: 'a.cjs', plugins: [[babelPlugin, { ...options, method: 'usage-global' }]] },
    ).code;
    check(
      `${ version }/does not hoist #__PURE__ inside eslint-disable above injected require`,
      pureInEslintCjsOut.slice(0, pureInEslintCjsOut.indexOf('require(')).includes('#__PURE__'),
      false,
    );
    const sameLinePragmaAlertOut = transformSync(
      '// eslint-disable-next-line no-alert\n/** @jsxImportSource preact */ alert(1);\n[1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]] },
    ).code;
    checkTruthy(
      `${ version }/inline JSX pragma sharing line with alert keeps eslint-disable-next-line adjacent`,
      sameLinePragmaAlertOut.includes('// eslint-disable-next-line no-alert\nalert(1);'),
    );
    const denoInlineEslintSrc = '// deno-lint-ignore no-unused-vars\n'
      + '/* eslint-disable no-restricted-imports -- @jsxImportSource preact */ import unused from "banned";\n[1].at(0);\n';
    for (const [hostLabel, outCode] of [
      ['babel', transformSync(denoInlineEslintSrc, { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-global' }]] }).code],
    ]) {
      checkTruthy(
        `${ version }/${ hostLabel } hoists inline eslint-disable sharing line with import under deno-lint-ignore`,
        outCode.slice(0, outCode.indexOf('import "core-js/')).includes('eslint-disable no-restricted-imports'),
      );
    }
    const unattachedSuppressedLicOut = transformSync(
      '// eslint-disable-next-line no-warning-comments\n/*! Copyright Example | MIT | TODO: update year | @jsxImportSource preact */\nexport const v = [1].at(0);\n',
      {
        ...autoConfig,
        parserOpts: { ...autoConfig.parserOpts, attachComment: false },
        plugins: [[babelPlugin, { ...options, method: 'usage-pure' }]],
      },
    ).code;
    checkTruthy(
      `${ version }/attachComment:false preserves suppressed license text when nothing is attached to statement`,
      unattachedSuppressedLicOut.includes('Copyright Example | MIT'),
    );
    const partialInnerAttachOut = transformSync(
      '/*! MIT */\n/** @jsxImportSource preact */\n',
      {
        ...autoConfig,
        parserOpts: { ...autoConfig.parserOpts, attachComment: false },
        plugins: [({ types: t }) => ({
          pre(file) {
            t.addComments(file.ast.program, 'inner', [file.ast.comments[0]]);
            file.path.unshiftContainer('body', t.exportDefaultDeclaration(t.numericLiteral(1)));
          },
        }), [babelPlugin, { ...options, method: 'usage-pure' }]],
      },
    ).code;
    checkTruthy(
      `${ version }/attachComment:false partial program.innerComments still hoists remaining JSX pragma`,
      partialInnerAttachOut.includes('@jsxImportSource preact'),
    );
    const manualLeadingAmdOut = transformSync(
      '/// <amd-module name="View" /> // @type and @jsxImportSource preact\n',
      {
        ...autoConfig,
        parserOpts: { ...autoConfig.parserOpts, attachComment: false },
        plugins: [({ types: t }) => ({
          pre(file) {
            t.addComments(file.ast.program, 'leading', file.ast.comments);
          },
        }), [babelPlugin, { ...options, method: 'usage-pure' }]],
      },
    ).code;
    check(
      `${ version }/attachComment:false manual program.leadingComments does not duplicate amd-module`,
      manualLeadingAmdOut.match(/<amd-module/gu)?.length,
      1,
    );
    const overwrittenByCompactOut = transformSync(
      '/* @jsxImportSource preact */\n/*@jsxImportSource other*/\n/* core-js-disable-next-line @jsxImportSource preact */\n'
      + 'export const a = 1;\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-global' }]] },
    ).code;
    checkTruthy(
      `${ version }/unpadded pragma invalidates earlier TS block pragma (line 0 keeps neutral lead)`,
      overwrittenByCompactOut.slice(0, overwrittenByCompactOut.indexOf('import ')).includes('/* _ @jsxImportSource preact */'),
    );
    const overwrittenByCompactLine1Out = transformSync(
      '/* @jsxImportSource preact */\n/*@jsxImportSource other*/\n/* core-js-disable-next-line\n * @jsxImportSource preact */\n'
      + 'export const a = 1;\nexport const v = [1].at(0);\n',
      { ...autoConfig, plugins: [[babelPlugin, { ...options, method: 'usage-global' }]] },
    ).code;
    checkTruthy(
      `${ version }/unpadded pragma invalidates earlier TS block pragma (line 1 keeps star lead)`,
      overwrittenByCompactLine1Out.slice(0, overwrittenByCompactLine1Out.indexOf('import ')).includes('/* _\n * @jsxImportSource preact */'),
    );
    const headerSource = "'use client';\n/* File header */\n\nexport const v = [1].at(0);\n";
    for (const method of ['usage-global', 'usage-pure']) {
      const withSpanless = transformSync(headerSource, {
        filename: '/header.mjs',
        babelrc: false,
        configFile: false,
        plugins: [
          () => ({ pre(file) {
            const [first] = file.ast.program.body;
            first.leadingComments = [...first.leadingComments ?? [], { type: 'CommentBlock', value: ' synth ' }];
          } }),
          [babelPlugin, { ...options, method }],
        ],
      }).code;
      checkTruthy(
        `${ version }/${ method }/spanless comment keeps blank-line header above imports`,
        withSpanless.indexOf('/* File header */') < withSpanless.indexOf('import '),
      );
    }
    /* eslint-enable node/no-sync -- Synchronous Babel checks end here. */
  }

  const directory = await createTestDirectory('leading-comments-babel-');
  try {
    await checkLeadingComments({
      host,
      // eslint-disable-next-line node/no-sync -- Exercise the synchronous transform contract.
      compile: (source, method, sibling = false) => transformSync(source, {
        filename: '/view.tsx',
        babelrc: false,
        configFile: false,
        parserOpts: { plugins: ['jsx', 'typescript'] },
        plugins: [
          ...sibling ? [({ types }) => ({ pre(file) {
            file.path.unshiftContainer('body', types.variableDeclaration('const', [types.variableDeclarator(types.identifier('sibling'), types.numericLiteral(1))]));
          } })] : [],
          [plugin, { ...baseOptions, method }],
        ],
      }),
      directory,
      check,
      checkTruthy,
      checkEarlierSibling: true,
    });
  } finally {
    try {
      await rm(directory, { recursive: true, force: true });
    } catch (error) {
      console.error(error);
    }
  }
}

finish();
