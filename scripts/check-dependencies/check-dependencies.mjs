import config from './config.mjs';

const packageNames = await Promise.all((await glob('packages/*/package.json')).map(async path => (await fs.readJson(path)).name));

const pkgs = await glob([
  'package.json',
  'website/package.json',
  '@(packages|scripts|tests)/*/package.json',
]);

async function checkPackage(path) {
  const pkg = await fs.readJson(path);
  const { dependencies, devDependencies } = pkg;
  const name = path === 'package.json' ? 'root' : pkg.name;
  const exceptions = config[name];

  if (exceptions === 'exclude' || (!dependencies && !devDependencies)) return;

  const allDependencies = [...Object.entries(dependencies ?? {}), ...Object.entries(devDependencies ?? {})];
  const allDependenciesNames = allDependencies.map(([key]) => key);

  function getExceptionsKind(kind) {
    if (exceptions === kind) return allDependenciesNames;
    return Object.entries(exceptions ?? []).flatMap(([key, value]) => {
      if (value !== kind) return [];
      if (!key.includes('*')) return [key];
      const re = new RegExp(`^${ key.replaceAll('*', '.+') }$`);
      return allDependenciesNames.filter(it => re.test(it));
    });
  }

  const exclude = [...packageNames, ...getExceptionsKind('exclude')];
  for (const [key, version] of allDependencies) {
    if (version.startsWith('file:')) exclude.push(key);
  }

  const minor = getExceptionsKind('minor');
  const patch = getExceptionsKind('patch');

  const { stdout } = await $({ verbose: false })`updates \
    --json \
    --file ${ path } \
    --timeout 60000 \
    --exclude ${ exclude.join(',') } \
    --minor ${ minor.join(',') } \
    --patch ${ patch.join(',') } \
  `;

  const results = JSON.parse(stdout)?.results?.npm;
  const obsolete = { ...results?.dependencies, ...results?.devDependencies };

  if (Object.keys(obsolete).length) {
    if (process.env.UDEPS) {
      // updates also checks workspaces; apply only this manifest's results.
      for (const type of ['dependencies', 'devDependencies']) {
        const updates = results?.[type];
        if (updates) for (const [key, { new: version }] of Object.entries(updates)) {
          pkg[type][key] = version;
        }
      }
      await fs.writeJson(path, pkg, { spaces: 2 });
    }

    echo(chalk.cyan(`${ name }:`));
    console.table(obsolete);
  }
}

let i = 0;

await Promise.all(Array(os.availableParallelism()).fill().map(async () => {
  while (i < pkgs.length) {
    const path = pkgs[i++];
    try {
      await checkPackage(path);
    } catch {
      echo(chalk.red(`${ chalk.cyan(path) } check error`));
    }
  }
}));

echo(chalk.green('dependencies checked'));
