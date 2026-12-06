import { ok } from 'node:assert/strict';

// What a harness started inside a directory loads on its own:
// Antigravity cuts one rule file at FILE_LIMIT bytes,
// Codex stops adding the files between the repository root and that directory at CHAIN_LIMIT.
// Past either, the rest of the rules is not loaded
const FILE_LIMIT = 24000;
const CHAIN_LIMIT = 32768;
const GUIDE = 'agents/writing-agents-md.md';

const { cyan, green } = chalk;
const { basename, dirname, join } = path.posix;

// The files are found on the disk, so a copy of the tree made without `.git` is checked like the tree itself.
// Hidden directories belong to tools - `.git`, `.claude/agents/` - and are neither matched nor walked;
// `.github`, which holds an area, is the exception and is named
const files = await glob(['**/AGENTS.md', '**/agents/*.md', '.github/**/AGENTS.md', '.github/workflows/agents/*.md'], {
  ignore: ['**/.!(github)/**', '**/node_modules/**'],
});
const rules = files.filter(file => basename(file) === 'AGENTS.md');
const tasks = files.filter(file => basename(dirname(file)) === 'agents');
ok(rules.length, 'No AGENTS.md found');

// bytes, not text: the limits count what is on the disk
const texts = new Map(await Promise.all(rules.map(async file => [file, await fs.readFile(file)])));

for (const file of rules) {
  const size = texts.get(file).length;
  ok(size <= FILE_LIMIT, `${ file } is ${ size } bytes, one AGENTS.md holds at most ${ FILE_LIMIT }: see ${ GUIDE }`);
  let chain = 0;
  for (let directory = dirname(file); ; directory = dirname(directory)) {
    chain += texts.get(join(directory, 'AGENTS.md'))?.length ?? 0;
    if (directory === '.') break;
  }
  ok(chain <= CHAIN_LIMIT, `the AGENTS.md files from the root to ${ file } are ${ chain } bytes, a chain holds at most ${ CHAIN_LIMIT }: see ${ GUIDE }`);
}

// A file read on demand that its `AGENTS.md` does not point at, as inline code or as a link, is a file nobody reads
for (const file of tasks) {
  const owner = join(dirname(dirname(file)), 'AGENTS.md');
  const pointer = `agents/${ basename(file) }`;
  ok(texts.has(owner), `${ file } has no AGENTS.md next to its directory`);
  ok(texts.get(owner).includes(`\`${ pointer }\``) || texts.get(owner).includes(`(${ pointer })`), `${ owner } must say when to read \`${ pointer }\``);
}

// And the other way round: a pointer at a file its `agents/` directory does not hold sends the reader nowhere
for (const [file, text] of texts) {
  for (const { groups: { pointer } } of String(text).matchAll(/[(`](?<pointer>agents\/[\w\-.]+\.md)[)`]/g)) {
    ok(tasks.includes(join(dirname(file), pointer)), `${ file } points at \`${ pointer }\`, which does not exist`);
  }
}

// Neither kind of file is published: the `.npmignore` of its package lists it by its path from the package root
const listed = [...rules, ...tasks.map(file => `${ dirname(file) }/`)].filter(entry => /^packages\/[^/]+\/./.test(entry));

await Promise.all(listed.map(async entry => {
  const [, name, ...rest] = entry.split('/');
  const ignore = join('packages', name, '.npmignore');
  const line = `/${ rest.join('/') }`;
  const lines = await fs.pathExists(ignore) ? (await fs.readFile(ignore, 'utf8')).split(/\r?\n/) : [];
  ok(lines.includes(line), `${ ignore } must list ${ line }`);
}));

echo(green(`AGENTS.md: ${ cyan(rules.length) } files within the limits, ${ cyan(tasks.length) } files read on demand are pointed at`));
