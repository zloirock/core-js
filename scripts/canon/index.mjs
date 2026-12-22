// Canonical-helper search over the plugin packages, the mechanical half of the
// "no new branch without canon check" rule: `find` opens with name/contract matches from the
// cached AST index, then probe text search over code and comments; `show` prints a found
// function whole; `dupes` / `contracts` enumerate the index.
import { createHash, hash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { parse } from '@babel/parser';
import parserPackage from '@babel/parser/package.json' with { type: 'json' };
import { getOuterBindingIdentifiers, traverseFast } from '@babel/types';
import typesPackage from '@babel/types/package.json' with { type: 'json' };

const { cyan, green, red } = chalk;

// --- Constants ---

const PACKAGES = [
  'packages/core-js-babel-plugin',
  'packages/core-js-unplugin',
  'packages/core-js-polyfill-provider',
  'packages/core-js-compat',
];

const CACHE_DIR = path.join(os.homedir(), '.cache', 'core-js-canon');
// Keep a cache per checkout, extractor and Babel versions. loadIndex checks the paths and contents
// of that checkout's sources. Under zxi, __filename names the bootstrap and import.meta.url names this script.
const INDEX_KEY = createHash('sha256')
  .update(await fs.readFile(new URL(import.meta.url)))
  .update(`${ parserPackage.version }/${ typesPackage.version }`)
  .update(process.cwd())
  .digest('hex')
  .slice(0, 12);
const INDEX_PATH = path.join(CACHE_DIR, `helpers-index-${ INDEX_KEY }.json`);

const FUNCTION_EXPRESSION_TYPES = new Set(['FunctionExpression', 'ArrowFunctionExpression']);
// every scope-opening function form - the NAME chain is not a scope proxy: anonymous callbacks
// and static blocks carry no name, and their locals would leak into "module scope"
const SCOPE_NODE_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'ObjectMethod',
  'ClassMethod',
  'ClassPrivateMethod',
  'StaticBlock',
]);

const [command, ...rest] = argv._.map(String);
const asJSON = !!argv.json;

// --- File scan ---

async function scanFiles() {
  const files = await glob(PACKAGES.map(pkg => `${ pkg }/**/*.{js,mjs}`), { ignore: ['**/node_modules/**'] });
  return files.sort();
}

// --- Index build ---

function tokenize(name) {
  return name
    .replaceAll(/(?<lower>[0-9a-z])(?<upper>[A-Z])/gu, '$<lower> $<upper>')
    .replaceAll(/[#$_]/gu, ' ')
    .toLowerCase()
    .split(/\s+/u)
    .filter(Boolean);
}

// prefix-tolerant name-token match: `resolver` finds `resolve*`; the 4-char floor keeps `re`
// inert, the length-gap cap keeps `name` off `namespace`
function tokensMatch(a, b) {
  return a === b
    || (a.length >= 4 && b.length >= 4 && Math.abs(a.length - b.length) <= 2
      && (a.startsWith(b) || b.startsWith(a)));
}

// coverage scoring over the AST index: each DISTINCT query word counts once - name match
// (weight 2, prefix-tolerant) over word-boundary contract match (weight 1); a multi-word query
// must cover 2+ words, so a lone `resolve` cannot flood the tail with every resolver
function scoreIndex(entries, query, cap) {
  const queryTokens = [...new Set(tokenize(query))];
  const needCoverage = Math.min(2, queryTokens.length);
  return entries
    .map(entry => {
      const contractWords = entry.contract ? new Set(entry.contract.toLowerCase().split(/[^0-9a-z]+/u)) : null;
      let score = 0;
      let coverage = 0;
      let exactLong = false;
      for (const token of queryTokens) {
        if (entry.tokens.some(name => tokensMatch(name, token))) {
          score += 2;
          coverage += 1;
          // an EXACT hit on a distinctive name token stands alone: contract-less helpers
          // (`semver`) must not need a second word to surface; scoring still ranks them below
          if (token.length >= 5 && entry.tokens.includes(token)) exactLong = true;
        } else if (contractWords?.has(token)) {
          score += 1;
          coverage += 1;
        }
      }
      return { entry, score, coverage, exactLong };
    })
    .filter(({ coverage, exactLong }) => coverage >= needCoverage || exactLong)
    .sort((a, b) => b.score - a.score || b.coverage - a.coverage)
    .slice(0, cap);
}

// transparent directive comments - they keep the adjacency walk going and never become the
// contract. spellings measured from the repo, not guessed: `eslint-*` (this corpus), `@ts-*`
// (TS checker, present in fixture inputs), `@dependency:` / `@types:` (core module directives,
// exact forms from scripts/build-entries-and-types/get-dependencies.mjs), `@type-options:`
// (d.ts sources), and the plugins' user-facing disable family - a manual mirror of the
// unexported DIRECTIVE canon in polyfill-provider/helpers/source-scan.js (a dev script must
// not add exports to a shipped package). prose contracts NAMING a directive stay: they start
// with a backtick, not with the directive itself
const DIRECTIVE_COMMENT = /^[\s*]*(?:eslint-|@ts-|@dependency: |@types: |@type-options:|core-js-disable-(?:file|line|next-line)(?:\s|$))/u;

function isStandaloneComment(comments, index, sourceLines) {
  const comment = comments[index];
  let { line, column: col } = comment.loc.start;
  for (let cursor = index - 1; cursor >= 0 && comments[cursor].loc.end.line === line; cursor--) {
    if (/\S/u.test(sourceLines[line - 1].slice(comments[cursor].loc.end.column, col))) return false;
    ({ line, column: col } = comments[cursor].loc.start);
  }
  if (/\S/u.test(sourceLines[line - 1].slice(0, col))) return false;
  return !/\S/u.test(sourceLines[comment.loc.end.line - 1].slice(comment.loc.end.column));
}

// first line of the comment run that ends directly above the node - the contract by convention
function contractOf(comments, startLine, sourceLines) {
  if (!comments?.length) return null;
  const runOfComments = [];
  let expected = startLine - 1;
  let index = comments.length - 1;
  while (index >= 0) {
    const comment = comments[index];
    if (comment.loc.end.line !== expected) break;
    if (!isStandaloneComment(comments, index, sourceLines)) break;
    let start = comment.loc.start.line;
    let firstIndex = index;
    while (firstIndex > 0 && comments[firstIndex - 1].loc.end.line === start) {
      firstIndex -= 1;
      start = comments[firstIndex].loc.start.line;
    }
    for (let cursor = index; cursor >= firstIndex; cursor--) {
      if (!DIRECTIVE_COMMENT.test(comments[cursor].value)) runOfComments.unshift(comments[cursor]);
    }
    expected = start - 1;
    index = firstIndex - 1;
  }
  const first = runOfComments
    .flatMap(comment => comment.value.split('\n'))
    .map(line => line.replaceAll(/^[\s*]+/gu, '').trim())
    .find(Boolean);
  return first || null;
}

function collectExports(body) {
  const names = new Set();
  let defaultExport;
  for (const statement of body) {
    if (statement.type === 'ExportDefaultDeclaration') {
      defaultExport = statement;
      if (statement.declaration.type === 'Identifier') names.add(statement.declaration.name);
      continue;
    }
    if (statement.type !== 'ExportNamedDeclaration' || statement.source) continue;
    for (const name of Object.keys(getOuterBindingIdentifiers(statement))) names.add(name);
    for (const specifier of statement.specifiers) names.add(specifier.local?.name ?? specifier.exported.name);
  }
  return { names, defaultExport };
}

function namedFunctionOf(node, isDefault) {
  // Named expressions include callbacks and recursive IIFEs. An anonymous default gets its export name.
  if (node.type === 'FunctionDeclaration' || FUNCTION_EXPRESSION_TYPES.has(node.type)) {
    if (node.id) return { name: node.id.name };
    return isDefault ? { name: 'default' } : null;
  }
  if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && node.init && FUNCTION_EXPRESSION_TYPES.has(node.init.type)) {
    return { name: node.id.name };
  }
  if ((node.type === 'ObjectMethod' || node.type === 'ClassMethod') && !node.computed && node.key.type === 'Identifier') {
    return { name: node.key.name };
  }
  if (node.type === 'ClassPrivateMethod' && node.key?.type === 'PrivateName') {
    return { name: `#${ node.key.id.name }` };
  }
  if (node.type === 'ObjectProperty' && !node.computed && node.key.type === 'Identifier' && node.value
    && FUNCTION_EXPRESSION_TYPES.has(node.value.type)) {
    return { name: node.key.name };
  }
  // module-scope data canon (`PRIMITIVE_HINTS`-style Sets / tables): the name and the comment
  // above it are searchable; the module-scope gate lives in `visit` - locals are noise
  if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && node.init) {
    return { name: node.id.name, data: true };
  }
  // `adapter.helper = function (...) {}` - the member key names the function
  if (node.type === 'AssignmentExpression' && node.operator === '=' && node.left.type === 'MemberExpression'
    && !node.left.computed && node.left.property.type === 'Identifier'
    && (FUNCTION_EXPRESSION_TYPES.has(node.right.type) && !node.right.id)) {
    return { name: node.left.property.name };
  }
  return null;
}

// A malformed working file still leaves the rest of the review index available.
function parseSource(source, file) {
  try {
    return parse(source, { sourceType: 'module', errorRecovery: true });
  } catch (error) {
    console.error(red(`parse failed: ${ file } - ${ error.message }`));
    return null;
  }
}

function indexSource({ source, file, entries }) {
  const ast = parseSource(source, file);
  if (!ast) return;
  const sourceLines = source.split(/\r\n|[\n\r\u{2028}\u{2029}]/u);
  const { body } = ast.program;
  const { names, defaultExport } = collectExports(body);
  const moduleDeclarations = new Set(body.map(statement => statement.declaration ?? statement));
  const ancestors = [];

  // A var can bind outside a block, but its initializer still writes to a shadowing catch parameter.
  function isModuleBinding(node) {
    const declaration = node.type === 'VariableDeclarator' ? ancestors.at(-1) : node;
    if (moduleDeclarations.has(declaration)) return true;
    return declaration.kind === 'var' && ancestors.every(ancestor => !SCOPE_NODE_TYPES.has(ancestor.type)
      && (ancestor.type !== 'CatchClause' || ancestor.param?.name !== node.id.name));
  }

  // `inherited` forwards leading comments from export / variable-declaration wrappers one level down
  function visit(node, chain, inherited) {
    if (Array.isArray(node)) {
      for (const item of node) visit(item, chain, inherited);
      return;
    }
    if (!node || typeof node.type !== 'string') return;
    const isDefault = node === defaultExport?.declaration;
    const named = namedFunctionOf(node, isDefault);
    const moduleBinding = named && isModuleBinding(node);
    if (named && (!named.data || moduleBinding)) {
      entries.push({
        name: named.name,
        file,
        line: node.loc.start.line,
        endLine: node.loc.end.line,
        parent: chain.join(' > ') || null,
        exported: isDefault || (moduleBinding && names.has(named.name)),
        contract: contractOf(node.leadingComments ?? inherited, node.loc.start.line, sourceLines)
          ?? (isDefault ? contractOf(defaultExport.leadingComments, defaultExport.loc.start.line, sourceLines) : null),
        tokens: tokenize(named.name),
        ...named.data ? { data: true } : {},
      });
    }
    const forwards = node.type === 'ExportNamedDeclaration' || node.type === 'ExportDefaultDeclaration'
      || node.type === 'VariableDeclaration' || node.type === 'ExpressionStatement';
    const nextComments = forwards ? node.leadingComments ?? inherited : undefined;
    const nextChain = named && !named.data ? [...chain, named.name] : chain;
    ancestors.push(node);
    for (const [key, value] of Object.entries(node)) {
      if (key === 'leadingComments' || key === 'trailingComments' || key === 'loc') continue;
      if (value && typeof value === 'object') visit(value, nextChain, nextComments);
    }
    ancestors.pop();
  }
  visit(body, []);
}

// hash-keyed caches of dead branches / edited scripts accumulate - sweep the old ones in passing
async function pruneStaleCaches() {
  try {
    const cutoff = Date.now() - 14 * 24 * 60 * 60 * 1000;
    for (const name of await fs.readdir(CACHE_DIR)) {
      if (!/^helpers-index.*\.json(?:\.\d+\.tmp)?$/u.test(name) || INDEX_PATH.endsWith(name)) continue;
      const file = path.join(CACHE_DIR, name);
      if ((await fs.stat(file)).mtimeMs < cutoff) await fs.remove(file);
    }
  } catch { /* a cache sweep must never break the command */ }
}

async function loadIndex({ force = false } = {}) {
  const files = await scanFiles();
  const sources = await Promise.all(files.map(async file => ({ file, source: await fs.readFile(file) })));
  const fingerprints = sources.map(({ file, source }) => [file, hash('sha256', source)]);
  if (!force && await fs.pathExists(INDEX_PATH)) {
    try {
      const cached = await fs.readJson(INDEX_PATH);
      if (Array.isArray(cached.entries) && isDeepStrictEqual(cached.fingerprints, fingerprints)) return cached;
    } catch { /* corrupt or concurrently half-written cache - fall through to a rebuild */ }
  }
  const started = Date.now();
  const entries = [];
  for (const { file, source } of sources) indexSource({ source: source.toString('utf8'), file, entries });
  const index = { fingerprints, entries };
  // tmp + rename keeps a concurrent reader off a half-written cache
  const tmp = `${ INDEX_PATH }.${ process.pid }.tmp`;
  await fs.outputJson(tmp, index);
  await fs.rename(tmp, INDEX_PATH);
  await pruneStaleCaches();
  console.error(green(`index rebuilt: ${ cyan(entries.length) } entries from ${ cyan(files.length) } files in ${ cyan(Date.now() - started) } ms`));
  return index;
}

// --- Commands ---

// probe blocks can be mid-function fragments with no name in sight; the AST index knows the
// enclosing function - containment by [line, endLine], innermost (latest-starting) entry wins.
// nearest-preceding-start would misattribute after any closed nested sibling - half the corpus is nested
function buildFunctionLocator(entries) {
  const byFile = new Map();
  for (const entry of entries) {
    if (!byFile.has(entry.file)) byFile.set(entry.file, []);
    byFile.get(entry.file).push(entry);
  }
  return function locate(file, line) {
    let best = null;
    const fileEntries = byFile.get(file);
    if (fileEntries) for (const entry of fileEntries) {
      if (entry.line <= line && line <= entry.endLine && (!best || entry.line > best.line)) best = entry;
    }
    return best;
  };
}

// fragments of a body this long are matched by bulk, not by meaning - BM25 favours megafunctions
const GIANT_SPAN = 200;
// comment lines shown per result - lines 2-3 carry canon mentions, ten-line walls do not fit a scan
const COMMENT_CAP = 4;
const PROBE_OPERATOR_WORDS = new Set(['and', 'not', 'or']);

function stripExtendedPathPrefix(value) {
  return value
    .replace(/^\\\\\?\\unc\\/iu, '\\\\')
    .replace(/^\\\\\?\\/u, '');
}

function normalizeRelativePath(filePath, cwd = process.cwd()) {
  const cleanFile = stripExtendedPathPrefix(filePath);
  const cleanCwd = stripExtendedPathPrefix(cwd);
  if (!path.isAbsolute(cleanFile)) return path.posix.normalize(cleanFile.replaceAll('\\', '/')).replace(/^\.\//u, '');
  return path.relative(cleanCwd, cleanFile).replaceAll('\\', '/');
}

// Single-stem multi-word queries (`resolve resolver`, `walk walking`, `apply applies`) have 2+
// raw tokens that probe folds into one stem. When a plain multi-word query yields only
// single-keyword hits, confirm the whole query with an explicit AND so probe's stemmer decides.
function confirmAllTermsPattern(query) {
  const trimmed = query.trim();
  const isPlain = !/\b(?:AND|NOT|OR)\b/u.test(trimmed)
    && /^[\s\w#$\-.]+$/u.test(trimmed)
    && !/(?:^|\s)-/u.test(trimmed);
  if (!isPlain) return null;
  const terms = [...new Set(
    trimmed
      .replaceAll(/(?<lower>[0-9a-z])(?<upper>[A-Z])/gu, '$<lower> $<upper>')
      .toLowerCase()
      .split(/[^0-9a-z]+/u)
      .filter(term => term && !PROBE_OPERATOR_WORDS.has(term)),
  )];
  return terms.length >= 2 ? `(${ terms.join(' AND ') })` : null;
}

// one row per LOCATED FUNCTION (probe may return several fragments of one body), with name +
// parent from the index and the leading comment capped at COMMENT_CAP lines; fragments of
// megafunction bodies collapse into one-line stubs at the section tail - their signature and
// comment describe the fragment, not the function; bodies stay behind --full
function renderCompact(results, locate) {
  const groups = new Map();
  for (const result of results) {
    const { file } = result;
    const codeLines = result.code.split('\n');
    const sigIndex = codeLines.findIndex(line => line.trim() && !/^\s*(?:\/\/|\/\*|\*)/u.test(line));
    // aim at the first CODE line: a whole-function block starts at its LEADING COMMENT, which sits
    // outside the function's own [line, endLine] and would mislocate the block into the enclosing factory
    const codeLine = result.lines[0] + Math.max(0, sigIndex);
    const entry = locate(file, codeLine);
    const key = `${ file }:${ entry ? entry.line : result.lines[0] }`;
    if (groups.has(key)) groups.get(key).matches += 1;
    else groups.set(key, { entry, file, result, matches: 1, codeLine, signature: (codeLines[sigIndex] ?? '').trim() });
  }
  const rows = [];
  const giants = [];
  for (const group of groups.values()) {
    const { entry, file, result, matches, codeLine, signature } = group;
    if (entry && codeLine > entry.line && entry.endLine - entry.line > GIANT_SPAN) {
      giants.push(group);
      continue;
    }
    const where = entry ? `${ cyan(entry.name) }${ entry.parent ? ` (in ${ entry.parent })` : '' }  ` : '';
    const suffix = matches > 1 ? `  [+${ matches - 1 } matches]` : '';
    if (entry && codeLine > entry.line) {
      // fragment of a located function: the index describes the function, the fragment's own
      // lines and comments describe an arbitrary spot inside it - render the index view
      rows.push(`${ where }${ file }:${ cyan(entry.line) }${ entry.contract ? `  - ${ entry.contract.slice(0, 120) }` : '' }${ suffix }`);
      continue;
    }
    rows.push(`${ where }${ file }:${ cyan(result.lines[0]) }  ${ signature.slice(0, 100) }${ suffix }`);
    const commentLines = [];
    const comments = result.leading_comments;
    if (comments) for (const comment of comments) {
      for (const line of comment.text.split('\n')) {
        const text = line.replaceAll(/^[\s*/]+|\*\/\s*$/gu, '').trim();
        if (text) commentLines.push(text);
      }
    }
    for (const text of commentLines.slice(0, COMMENT_CAP)) rows.push(`  ${ text.slice(0, 140) }`);
    if (commentLines.length > COMMENT_CAP) rows.push('  ...');
  }
  for (const { entry, file, result, matches } of giants) {
    rows.push(`${ cyan(entry.name) }  ${ file }:${ cyan(result.lines[0]) }  [${ matches } match(es) in a ${ entry.endLine - entry.line }-line body]`);
  }
  return rows.join('\n');
}

async function runProbeJson({ pattern, pkg, limit }) {
  // the ext filter keeps generated, gitignored artifacts out - probe does not respect .gitignore
  // here, and the compat package root holds multi-megabyte generated .json
  const filtered = `${ pattern } AND (ext:js OR ext:mjs)`;
  const result = await $({ nothrow: true, quiet: true })`probe search ${ filtered } ${ pkg } --max-results ${ limit } --format json`;
  if (result.exitCode !== 0) {
    console.error(red(`probe failed on ${ pkg }: ${ (result.stderr || result.stdout).trim() }`));
    return { results: null, failed: true };
  }
  try {
    // parse from the first brace: on the first run after an install the probe wrapper
    // self-downloads its native binary and logs the progress to stdout AHEAD of the json
    const raw = result.stdout.slice(Math.max(0, result.stdout.indexOf('{')));
    // compat data tables (`src/*.mjs` megaliterals) match any query by bulk and carry no code canon;
    // also enforce `.js`/`.mjs` here because lowercase operator words can defeat probe's ext filter
    const results = (JSON.parse(raw).results ?? [])
      .map(entry => ({ ...entry, file: normalizeRelativePath(entry.file) }))
      .filter(entry => /\.m?js$/u.test(entry.file) && !/core-js-compat\/src\//u.test(entry.file));
    return { results, failed: false };
  } catch (error) {
    console.error(red(`probe json failed on ${ pkg }: ${ error.message }`));
    return { results: null, failed: true };
  }
}

async function probeSearch({ query, pkg, limit, full, locate }) {
  if (full) {
    const filtered = `${ query } AND (ext:js OR ext:mjs)`;
    const result = await $({ nothrow: true, quiet: true })`probe search ${ filtered } ${ pkg } --max-results ${ limit }`;
    if (result.exitCode !== 0) {
      console.error(red(`probe failed on ${ pkg }: ${ (result.stderr || result.stdout).trim() }`));
      return { text: '', failed: true };
    }
    // drop the `Pattern: / Path: / Using ...` preamble up to the first block separator
    const cut = result.stdout.indexOf('---\n');
    return { text: cut === -1 ? result.stdout : result.stdout.slice(cut + 4), failed: false };
  }
  const initial = await runProbeJson({ pattern: query, pkg, limit });
  if (initial.failed) return { text: '', failed: true };
  const rawTokens = [...new Set(tokenize(query))];
  const contentTokens = rawTokens.filter(term => !PROBE_OPERATOR_WORDS.has(term));
  const need = Math.min(2, contentTokens.length || rawTokens.length);
  let results = initial.results.filter(entry => (entry.matched_keywords?.length ?? need) >= need);
  if (!results.length && initial.results.length && need >= 2) {
    const confirmPattern = confirmAllTermsPattern(query);
    if (confirmPattern) {
      const confirmed = await runProbeJson({ pattern: confirmPattern, pkg, limit });
      if (confirmed.failed) return { text: '', failed: true };
      results = confirmed.results;
    }
  }
  return { text: renderCompact(results, locate), failed: false };
}

async function commandFind(query) {
  const full = !!argv.full;
  const limit = argv.limit ?? (full ? 5 : 10);
  const index = await loadIndex();
  if (asJSON) {
    const scored = scoreIndex(index.entries, query, limit * PACKAGES.length);
    echo(JSON.stringify({ mode: 'index', results: scored.map(({ entry }) => entry) }));
    return;
  }
  // names and contracts are the strongest canon signal - they open the output, probe text search
  // follows; 12 slots because word-rich queries fill 8 with coverage-4 names and push the
  // coverage-3 canon out - score sorting leaves the extra slots empty on sparse queries
  const nameHits = scoreIndex(index.entries, query, 12);
  if (nameHits.length) {
    echo(green('== index: names and contracts =='));
    for (const { entry } of nameHits) {
      const where = entry.parent ? ` (in ${ entry.parent })` : '';
      echo(`${ cyan(entry.name) }${ where }  ${ entry.file }:${ cyan(entry.line) }${ entry.contract ? `  - ${ entry.contract.slice(0, 120) }` : '' }`);
    }
  }
  const locate = full ? null : buildFunctionLocator(index.entries);
  const sections = await Promise.all(PACKAGES.map(pkg => probeSearch({ query, pkg, limit, full, locate })));
  let printed = nameHits.length;
  let failed = false;
  for (const [at, pkg] of PACKAGES.entries()) {
    if (sections[at].failed) failed = true;
    if (!sections[at].text.trim()) continue;
    echo(green(`== ${ pkg } ==`));
    echo(sections[at].text);
    printed += 1;
  }
  if (failed) process.exitCode = 1;
  if (!printed && !failed) echo('no matches');
  // a silent NAME block is the vocabulary-mismatch signal, whatever the text legs matched -
  // and this output is the one guaranteed documentation channel for a run-only consumer
  if (!nameHits.length) {
    echo('hint: rephrase - name the entities involved and the operation on them; the canon may word it differently');
  }
}

// `canon show file:line` - the follow-up read for a compact `find` row: prints the whole
// enclosing function via probe extract, no manual line-range guessing
async function commandShow(targets) {
  for (const target of targets) {
    const result = await $({ nothrow: true, quiet: true })`probe extract ${ target }`;
    // probe reports bad targets on stdout WITH exit 0 - a missing block header is the failure signal
    const cut = result.stdout.indexOf('File:');
    if (result.exitCode !== 0 || cut === -1) {
      const reason = (result.stderr || result.stdout).split('\n').find(line => line.includes('Error')) ?? 'no result';
      console.error(red(`probe extract failed on ${ target }: ${ reason.trim() }`));
      process.exitCode = 1;
      continue;
    }
    echo(result.stdout.slice(cut));
  }
}

// Different modules can export unrelated anonymous functions under the same `default` label.
function symbolKey(entry) {
  return entry.exported && entry.name === 'default' ? `${ entry.file }#default` : entry.name;
}

async function commandDupes() {
  const min = argv.min ?? 2;
  const byName = Map.groupBy((await loadIndex()).entries, symbolKey);
  const dupes = [];
  for (const entries of byName.values()) {
    const files = new Set(entries.map(entry => entry.file)).size;
    if (files >= min) dupes.push({ name: entries[0].name, entries, files });
  }
  dupes.sort((a, b) => b.files - a.files || (a.name < b.name ? -1 : 1));
  if (asJSON) {
    echo(JSON.stringify(dupes));
    return;
  }
  for (const { name, entries, files } of dupes) {
    echo(`${ cyan(name) } - ${ cyan(files) } files`);
    for (const entry of entries) echo(`  ${ entry.file }:${ entry.line }${ entry.parent ? ` (in ${ entry.parent })` : '' }`);
  }
  echo(green(`${ dupes.length } names defined in ${ min }+ files`));
}

async function commandContracts() {
  // data tables are not doc-debt - the backfill queue stays functions-only
  const missing = (await loadIndex()).entries.filter(entry => entry.exported && !entry.contract && !entry.data);
  if (asJSON) {
    echo(JSON.stringify(missing));
    return;
  }
  for (const entry of missing) echo(`${ cyan(entry.name) } ${ entry.file }:${ entry.line }`);
  echo(green(`${ missing.length } exported functions without a contract line`));
}

// --- Wrapper sets ---

// the canon file OWNS the wrapper sets and the peels over them; everything else reads them
const WRAPPER_SET_NAMES = ['TS_EXPR_WRAPPERS', 'TRANSPARENT_EXPR_WRAPPER_TYPES', 'SKIPPABLE_WRAPPER_TYPES'];
const WRAPPER_SET_NAME_SET = new Set(WRAPPER_SET_NAMES);
const WRAPPER_TYPE_LITERALS = [
  'ParenthesizedExpression',
  'ChainExpression',
  'TSAsExpression',
  'TSSatisfiesExpression',
  'TSTypeAssertion',
  'TSNonNullExpression',
  'TSInstantiationExpression',
  'TypeCastExpression',
];
const WRAPPER_TYPE_LITERAL_SET = new Set(WRAPPER_TYPE_LITERALS);
const CANON_HOME = 'helpers/ast-patterns.js';

// A canonical peel tests and advances the same cursor. Extra predicates or work keep a loop distinct.
function isWrapperPeel(loop) {
  const guard = loop.test.type === 'LogicalExpression' && loop.test.operator === '&&' && loop.test.left;
  const test = guard ? loop.test.right : loop.test;
  const { callee } = test;
  if (test.type !== 'CallExpression' || callee.computed || callee.property?.name !== 'has'
    || !WRAPPER_SET_NAMES.includes(callee.object?.name) || test.arguments.length !== 1) return false;
  const [argument] = test.arguments;
  if (argument.computed || argument.property?.name !== 'type') return false;
  const receiver = argument.object;
  const cursor = receiver.type === 'Identifier' ? receiver.name
    : !receiver.computed && receiver.property?.name === 'node' && receiver.object.name;
  if (!cursor || (guard && guard.name !== cursor
    && (guard.computed || guard.object?.name !== cursor || guard.property?.name !== 'node'))) return false;
  const statements = loop.body.type === 'BlockStatement' ? loop.body.body : [loop.body];
  const assignment = statements[0]?.expression;
  if (statements.length !== 1 || assignment?.type !== 'AssignmentExpression' || assignment.operator !== '='
    || assignment.left.name !== cursor) return false;
  const rhs = assignment.right;
  return rhs.type === 'MemberExpression' && receiver.name === cursor && (!guard || guard.name === cursor)
      && !rhs.computed && rhs.object.name === cursor && rhs.property.name === 'expression'
    || rhs.type === 'CallExpression' && !rhs.callee.computed && rhs.callee.object?.name === cursor
      && rhs.callee.property?.name === 'get' && rhs.arguments.length === 1 && rhs.arguments[0].value === 'expression';
}

function collectOrAlternatives(node, out) {
  if (node.type === 'LogicalExpression' && node.operator === '||') {
    collectOrAlternatives(node.left, out);
    collectOrAlternatives(node.right, out);
  } else {
    out.push(node);
  }
}

function inspectWrapperAlternative(node, spelled, sets) {
  if (!node) return;
  if (node.type === 'LogicalExpression' && node.operator === '&&') {
    inspectWrapperAlternative(node.left, spelled, sets);
    inspectWrapperAlternative(node.right, spelled, sets);
    return;
  }
  if (node.type === 'BinaryExpression' && (node.operator === '===' || node.operator === '==')) {
    function match(member, literal) {
      return (member.type === 'MemberExpression' || member.type === 'OptionalMemberExpression') && !member.computed
        && member.property.type === 'Identifier' && member.property.name === 'type'
        && literal.type === 'StringLiteral' && WRAPPER_TYPE_LITERAL_SET.has(literal.value);
    }
    if (match(node.left, node.right)) spelled.add(node.right.value);
    else if (match(node.right, node.left)) spelled.add(node.left.value);
    return;
  }
  if (node.type === 'CallExpression' && node.callee.type === 'MemberExpression' && !node.callee.computed
    && node.callee.property.type === 'Identifier' && node.callee.property.name === 'has'
    && node.callee.object.type === 'Identifier' && WRAPPER_SET_NAME_SET.has(node.callee.object.name)
    && node.arguments.length === 1) {
    sets.add(node.callee.object.name);
  }
}

function isHandSpelledWrapperDisjunction(node) {
  const alternatives = [];
  collectOrAlternatives(node, alternatives);
  const spelled = new Set();
  const sets = new Set();
  let contributing = 0;
  for (const alternative of alternatives) {
    const altSpelled = new Set();
    const altSets = new Set();
    inspectWrapperAlternative(alternative, altSpelled, altSets);
    if (!altSpelled.size && !altSets.size) continue;
    contributing += 1;
    for (const type of altSpelled) spelled.add(type);
    for (const name of altSets) sets.add(name);
  }
  if (contributing < 2) return false;
  return (spelled.has('ParenthesizedExpression') && spelled.has('ChainExpression'))
    || (spelled.size > 0 && sets.size > 0);
}

// sites walking a wrapper set by hand. two shapes, and both are invisible to `delta` - they add no
// symbol: a LOOP that peels a canon set (a canon function already spells it), and a hand-written
// set - a disjunction covering both parser spellings of a transparent wrapper, or a canon set OR'd
// with a literal that extends it. a TS-only group is not one of these: the annotation-bearing
// wrappers are their own question and have no canon set. an ENUMERATION, like `dupes` - a site
// mixing a wrapper test with an identity or terminator rule is a legitimate hit to adjudicate
async function commandSets() {
  const files = await scanFiles();
  const hits = [];
  const scanned = files.filter(name => !name.endsWith(CANON_HOME));
  for (const file of scanned) {
    const source = await fs.readFile(file, 'utf8');
    const mayHavePeel = source.includes('while') && WRAPPER_SET_NAMES.some(name => source.includes(name));
    const mayHaveDisjunction = source.includes('||') && WRAPPER_TYPE_LITERALS.some(type => source.includes(type));
    if (!mayHavePeel && !mayHaveDisjunction) continue;
    const ast = parseSource(source, file);
    if (!ast) continue;
    const lines = source.split(/\r\n|[\n\r\u{2028}\u{2029}]/u);
    const seenDisjunctions = new Set();
    traverseFast(ast.program, node => {
      if (node.type === 'WhileStatement' && isWrapperPeel(node)) {
        const { line } = node.loc.start;
        hits.push({ file, line, what: 'loop re-derives a canon peel', text: lines[line - 1].trim() });
      } else if (node.type === 'LogicalExpression' && node.operator === '||' && !seenDisjunctions.has(node)) {
        function mark(current) {
          if (current.type === 'LogicalExpression' && current.operator === '||') {
            seenDisjunctions.add(current);
            mark(current.left);
            mark(current.right);
          }
        }
        mark(node);
        if (isHandSpelledWrapperDisjunction(node)) {
          const { line } = node.loc.start;
          hits.push({ file, line, what: 'wrapper set spelled by hand', text: lines[line - 1].trim() });
        }
      }
    });
  }
  if (asJSON) {
    echo(JSON.stringify({ mode: 'sets', hits }));
  } else {
    for (const { file, line, what, text } of hits) {
      echo(`${ red(what) }  ${ file }:${ cyan(line) }`);
      echo(`  ${ text.slice(0, 120) }`);
    }
    echo(green(`${ hits.length } site(s) walking a wrapper set by hand - each is a canon verdict`));
  }
}

// --- Delta ---

// named symbols of one file version through the SAME extraction that builds the index, so the
// delta and the index agree on what counts as a symbol. Keep each occurrence, including locals in different scopes.
function symbolsOf(source, file) {
  const entries = [];
  if (source !== null) indexSource({ source, file, entries });
  return Map.groupBy(entries, symbolKey);
}

async function gitSource(ref, file) {
  const result = await $({ nothrow: true, quiet: true })`git --no-optional-locks show ${ ref }:${ file }`;
  return result.exitCode === 0 ? result.stdout : null;
}

async function readWorktreeFile(file) {
  try {
    if (!(await fs.stat(file)).isFile()) return null;
    return await fs.readFile(file, 'utf8');
  } catch {
    return null;
  }
}

// Pair unstaged deletions against untracked additions via Git's own `--no-index --find-renames`
// in a temporary directory outside `.git/`, preserving exact Git similarity without repo writes.
async function pairUnstagedRenames({ deleted, addedFiles, readBefore, readAfter, paths }) {
  if (!deleted.size || !addedFiles.size) {
    for (const file of addedFiles) paths.set(file, null);
    return;
  }
  const matchedAdded = new Set();
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'core-js-canon-renames-'));
  try {
    const oldDir = path.join(tmpDir, 'old');
    const newDir = path.join(tmpDir, 'new');
    await fs.ensureDir(oldDir);
    await fs.ensureDir(newDir);
    const delByTag = new Map();
    const addByTag = new Map();
    let index = 0;
    for (const file of Array.from(deleted).sort()) {
      const before = await readBefore(file);
      if (before === null) continue;
      const tag = `d${ index++ }.js`;
      delByTag.set(tag, file);
      await fs.writeFile(path.join(oldDir, tag), before.replaceAll('\r\n', '\n'));
    }
    index = 0;
    for (const file of Array.from(addedFiles).sort()) {
      const after = await readAfter(file);
      if (after === null) continue;
      const tag = `a${ index++ }.js`;
      addByTag.set(tag, file);
      await fs.writeFile(path.join(newDir, tag), after.replaceAll('\r\n', '\n'));
    }
    if (delByTag.size && addByTag.size) {
      const result = await $({ cwd: tmpDir, nothrow: true, quiet: true })`git --no-optional-locks -c diff.renames=true -c core.autocrlf=false diff --no-index --find-renames --name-status -z old new`;
      if (result.exitCode === 0 || result.exitCode === 1) {
        const fields = result.stdout.split('\0');
        for (let i = 0; fields[i];) {
          const status = fields[i++];
          const p1 = fields[i++];
          const p2 = status.startsWith('R') || status.startsWith('C') ? fields[i++] : null;
          if (!status.startsWith('R') || !p2) continue;
          const before = delByTag.get(path.basename(p1));
          const after = addByTag.get(path.basename(p2));
          if (before && after) {
            matchedAdded.add(after);
            paths.set(after, before);
          }
        }
      }
    }
  } finally {
    try {
      await fs.remove(tmpDir);
    } catch { /* ignore temp cleanup errors */ }
  }
  for (const file of addedFiles) {
    if (!matchedAdded.has(file)) paths.set(file, null);
  }
}

// Keep Git's native `--find-renames` pairs first (tracking `claimedBefore` so recreating a
// renamed source starts from empty rather than reusing its old symbols), then pair any
// remaining unstaged `D` <-> untracked files through Git `--no-index --find-renames`.
async function collectDeltaPaths({ refA, refB, scope, readBefore, readAfter }) {
  const diffArgs = refB ? [refA, refB] : [refA];
  const diffed = await $({ nothrow: true, quiet: true })`git --no-optional-locks diff --name-status -z --find-renames ${ diffArgs } ${ scope }`;
  if (diffed.exitCode !== 0) {
    console.error(red(`git diff failed: ${ diffed.stderr.trim().split('\n', 1)[0] }`));
    return null;
  }
  const paths = new Map();
  const claimedBefore = new Set();
  const deleted = new Set();
  const fields = diffed.stdout.split('\0');
  for (let i = 0; fields[i];) {
    const status = fields[i++];
    const before = fields[i++];
    const after = status.startsWith('R') || status.startsWith('C') ? fields[i++] : before;
    if (status === 'D') {
      if (/\.m?js$/u.test(before)) deleted.add(before);
      continue;
    }
    if (!/\.m?js$/u.test(after)) continue;
    const prior = status === 'A' || status.startsWith('C') || !/\.m?js$/u.test(before) ? null : before;
    paths.set(after, prior);
    if (status.startsWith('R') && prior) claimedBefore.add(prior);
  }
  if (!refB) {
    const untracked = await $({ nothrow: true, quiet: true })`git --no-optional-locks ls-files -z --others --exclude-standard ${ scope }`;
    if (untracked.exitCode !== 0) {
      console.error(red(`git ls-files failed: ${ untracked.stderr.trim().split('\n', 1)[0] }`));
      return null;
    }
    const unmatchedAdded = new Set();
    for (const file of untracked.stdout.split('\0')) {
      if (!/\.m?js$/u.test(file)) continue;
      if (claimedBefore.has(file)) {
        paths.set(file, null);
      } else if (deleted.delete(file)) {
        paths.set(file, file);
      } else {
        unmatchedAdded.add(file);
      }
    }
    await pairUnstagedRenames({ deleted, addedFiles: unmatchedAdded, readBefore, readAfter, paths });
  }
  return paths;
}

// the mechanical enumeration half of the canon check over a diff: every ADDED named symbol is
// an obligation to adjudicate against the canon, so the exit code stays 1 while any exist
async function commandDelta(raw = 'HEAD') {
  const parts = raw.split('..');
  // git's three-dot merge-base form and longer chains are not modelled - reject them instead of
  // silently reading them as the two-dot tree compare
  if (raw.includes('...') || parts.length > 2) {
    console.error(red('usage: canon delta [<ref>|<A>..<B>] - two-dot form only'));
    process.exitCode = 1;
    return;
  }
  // empty sides follow git: `A..` and `..B` read as HEAD on the empty side
  const [rawA, rawB] = parts;
  const refA = rawA || 'HEAD';
  const refB = rawB === undefined ? undefined : rawB || 'HEAD';
  const scope = ['--', ...PACKAGES];
  const beforeCache = new Map();
  const afterCache = new Map();
  async function readBefore(file) {
    if (!beforeCache.has(file)) beforeCache.set(file, await gitSource(refA, file));
    return beforeCache.get(file);
  }
  async function readAfter(file) {
    if (!afterCache.has(file)) {
      afterCache.set(file, refB ? await gitSource(refB, file) : await readWorktreeFile(file));
    }
    return afterCache.get(file);
  }
  const paths = await collectDeltaPaths({ refA, refB, scope, readBefore, readAfter });
  if (!paths) {
    process.exitCode = 1;
    return;
  }
  const index = await loadIndex();
  const added = [];
  for (const file of Array.from(paths.keys()).sort()) {
    const prior = paths.get(file);
    const before = symbolsOf(prior ? await readBefore(prior) : null, file);
    const source = await readAfter(file);
    for (const [key, entries] of symbolsOf(source, file)) {
      const priorEntries = before.get(key) ?? [];
      if (entries.length <= priorEntries.length) continue;
      // Match surviving scopes first. A parent rename alone adds no local definition.
      const unmatched = entries.slice();
      for (const old of priorEntries) {
        const match = unmatched.findIndex(entry => entry.parent === old.parent);
        if (match !== -1) unmatched.splice(match, 1);
      }
      const [{ name }] = entries;
      // Hard duplicates share a symbol key across files. Near matches exclude that name.
      const dups = index.entries.filter(candidate => candidate.file !== file && symbolKey(candidate) === key);
      const near = scoreIndex(index.entries.filter(candidate => candidate.name !== name), name, 3)
        .map(result => result.entry);
      for (const { line } of unmatched.slice(priorEntries.length - entries.length)) added.push({ name, file, line, dups, near });
    }
  }
  if (asJSON) {
    echo(JSON.stringify({ mode: 'delta', from: refA, to: refB ?? 'worktree', added }));
  } else {
    for (const { name, file, line, dups, near } of added) {
      echo(`${ cyan(name) }  ${ file }:${ cyan(line) }`);
      for (const dup of dups) echo(red(`  dup! ${ dup.file }:${ dup.line }${ dup.parent ? ` (in ${ dup.parent })` : '' }`));
      for (const entry of near) echo(`  ~ ${ cyan(entry.name) }  ${ entry.file }:${ entry.line }${ entry.contract ? `  - ${ entry.contract.slice(0, 100) }` : '' }`);
    }
    if (added.length) echo(green(`${ added.length } added named symbol(s) - each needs a canon verdict`));
    else echo(green('no added named symbols'));
  }
  if (added.length) process.exitCode = 1;
}

// --- Entry ---

switch (command) {
  case 'find': {
    const query = rest.join(' ').trim();
    if (query) await commandFind(query);
    else {
      console.error(red('usage: canon find "<behavior words>" [--limit N] [--full] [--json]'));
      process.exitCode = 1;
    }
    break;
  }
  case 'show':
    if (rest.length) await commandShow(rest);
    else {
      console.error(red('usage: canon show <file:line> [<file:line> ...]'));
      process.exitCode = 1;
    }
    break;
  case 'dupes':
    await commandDupes();
    break;
  case 'contracts':
    await commandContracts();
    break;
  case 'delta':
    if (rest.length > 1) {
      console.error(red('usage: canon delta [<ref>|<A>..<B>] - two-dot form only'));
      process.exitCode = 1;
    } else {
      await commandDelta(rest[0]);
    }
    break;
  case 'sets':
    await commandSets();
    break;
  case 'reindex':
    await loadIndex({ force: true });
    break;
  default:
    console.error(red(
      'usage: canon find "<words>" [--full] | show <file:line> | dupes [--min N] | contracts'
      + ' | delta [<ref>|<A>..<B>] | sets | reindex  [--json]',
    ));
    process.exitCode = 1;
}
