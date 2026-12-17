import { doesNotThrow, ok } from 'node:assert/strict';

const workflows = await glob('.github/workflows/*.{yml,yaml}', { dot: true });
ok(workflows.length, 'No GitHub Actions workflows found');

for (const file of workflows) {
  const workflow = YAML.parseDocument(await fs.readFile(file, 'utf8'));
  ok(!workflow.errors.length, `${ file }: ${ workflow.errors.join('\n') }`);
  // Aliases are resolved only when converting the document to JavaScript.
  doesNotThrow(() => workflow.toJS(), file);
  ok(workflow.has('permissions'), `${ file } must declare top-level permissions`);
}
