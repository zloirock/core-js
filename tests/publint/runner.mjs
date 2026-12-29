import { strictEqual } from 'node:assert/strict';

const pkgs = await glob('packages/*/package.json');

await Promise.all(pkgs.map(async pkg => {
  const { name } = await fs.readJson(pkg);
  strictEqual(require.resolve(`${ name }/package.json`), await fs.promises.realpath(pkg));
  return $`publint --strict --level warning ${ pkg.slice(0, -13) }`;
}));
