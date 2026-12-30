/* eslint-disable no-console -- needed for logging */
import childProcess from 'node:child_process';
import { constants } from 'node:fs';
import { access, copyFile, cp, mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { promisify } from 'node:util';

const exec = promisify(childProcess.exec);
// a branch name goes to a command as an argument, never through a shell: git allows `$`, `;`, `(`, quotes and alike in it
const execFile = promisify(childProcess.execFile);
const utf8 = new TextDecoder();

const BABEL_PATH = 'website/node_modules/@babel/standalone/babel.min.js';
const BUNDLE_NAME = 'core-js-bundle.js';
const ESMODULES_BUNDLE_NAME = 'core-js-bundle-esmodules.js';
const BUNDLE_NAMES = [BUNDLE_NAME, ESMODULES_BUNDLE_NAME];
// `Build bundles` of a push takes a minute or two
const BUNDLES_TIMEOUT = 5 * 60e3;
const BUNDLES_POLL = 5e3;

export async function isExists(target) {
  try {
    await access(target, constants.F_OK);
    return true;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return false;
  }
}

// Even a full ref passed to checkout can resolve to a branch or tag of that name when the ref is missing.
async function resolveVersion({ branch, tag }, execDir) {
  const ref = branch ? `refs/remotes/origin/${ branch }` : `refs/tags/${ tag }`;
  const { stdout } = await execFile('git', ['show-ref', '--verify', '--hash', ref], { cwd: execDir, timeout: 60_000 });
  return stdout.trim();
}

export async function hasDocs(version, execDir) {
  const target = version.branch ? `origin/${ version.branch }` : version.tag;
  console.log(`Checking if docs exist in "${ target }"...`);
  try {
    const hash = await resolveVersion(version, execDir);
    const { stdout } = await execFile('git', ['ls-tree', '-r', '--name-only', hash, 'docs/web/docs/'], { cwd: execDir, timeout: 60_000 });
    if (stdout) return;
  } catch (error) {
    if (error.killed) throw error;
  }
  throw new Error(`Docs not found in "${ target }".`);
}

export async function installDependencies(execDir, reinstall = false) {
  console.log('Installing dependencies...');
  console.time('Installed dependencies');
  const nodeModulesPath = join(execDir, 'node_modules');
  if (reinstall || !await isExists(nodeModulesPath)) {
    await exec('npm ci', { cwd: execDir, timeout: 30 * 60_000 });
  }
  console.timeEnd('Installed dependencies');
}

export async function copyBabelStandalone(srcDir) {
  console.log('Copying Babel standalone...');
  await installDependencies(`${ srcDir }website`);
  console.time('Copied Babel standalone');
  const babelPath = join(srcDir, BABEL_PATH);
  const destPath = join(srcDir, 'website/src/public/babel.min.js');
  await cp(babelPath, destPath);
  console.timeEnd('Copied Babel standalone');
}

// `docs/web/blog/` holds copied posts from `docs/` plus `.gitkeep` and generated `index.md`, so stale copies are removed
export async function copyBlogPosts(srcDir) {
  console.log('Copying blog posts...');
  console.time('Copied blog posts');
  const fromDir = join(srcDir, 'docs/');
  const toDir = join(srcDir, 'docs/web/blog/');
  const sourceEntries = await readdir(fromDir, { withFileTypes: true });
  await mkdir(toDir, { recursive: true });
  const targetEntries = await readdir(toDir, { withFileTypes: true });
  const postNames = new Set(sourceEntries
    .filter(entry => entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'AGENTS.md')
    .map(({ name }) => name));
  if (postNames.has('index.md')) throw new Error('docs/index.md conflicts with the generated blog index');
  // remove stale copies before writing so case-only renames do not unlink the new file on case-insensitive filesystems
  await Promise.all(targetEntries
    .filter(entry => entry.isFile() && entry.name.endsWith('.md') && entry.name !== 'index.md' && !postNames.has(entry.name))
    .map(entry => rm(join(toDir, entry.name), { force: true })));
  await Promise.all([...postNames].map(name => cp(join(fromDir, name), join(toDir, name))));
  console.timeEnd('Copied blog posts');
}

export async function copyCommonFiles(srcDir, branch) {
  console.log('Copying common files...');
  console.time('Copied common files');
  const toDir = join(srcDir, 'docs/web/');
  await Promise.all([
    ['CHANGELOG.md', 'changelog.md'],
    ['CONTRIBUTING.md', 'contributing.md'],
    ['SECURITY.md', 'security.md'],
  ].map(async ([from, to]) => {
    const content = utf8.decode(await readFile(join(srcDir, from)));
    // these files link other repository files by relative paths, the site build resolves them on GitHub
    const meta = `---\nrepoPath: ${ JSON.stringify(from) }\nrepoBranch: ${ JSON.stringify(branch) }\n---\n`;
    await writeFile(join(toDir, to), meta + content);
  }));
  console.timeEnd('Copied common files');
}

// the site serves no source maps, so a bundle loses its reference to one
async function copyBundle(from, to) {
  await mkdir(dirname(to), { recursive: true });
  await writeFile(to, (await readFile(from, 'utf8')).replace(/\n\/\/# sourceMappingURL=\S+\s*$/, '\n'));
}

async function hasBundleFile(filePath) {
  try {
    const stats = await stat(filePath);
    return stats.isFile() && stats.size > 0;
  } catch {
    return false;
  }
}

async function hasCachedBundles(dir) {
  const results = await Promise.all(BUNDLE_NAMES.map(name => hasBundleFile(join(dir, name))));
  return results.every(Boolean);
}

// writes both files sequentially through temps after both builds succeed, so an interrupted run never leaves a half-written bundle
async function cacheBundles(fromDir, toDir) {
  await mkdir(toDir, { recursive: true });
  try {
    for (const name of BUNDLE_NAMES) {
      await copyFile(join(fromDir, name), join(toDir, `${ name }.tmp`));
    }
    for (const name of BUNDLE_NAMES) {
      await rename(join(toDir, `${ name }.tmp`), join(toDir, name));
    }
  } catch (error) {
    await Promise.allSettled(BUNDLE_NAMES.map(name => rm(join(toDir, `${ name }.tmp`), { force: true })));
    throw error;
  }
}

export async function buildAndCopyCoreJS(version, srcDir, cacheDir = null, checkout = false) {
  async function bundlePackage(esModules) {
    await exec(`npm run bundle-package${ esModules ? ' esmodules' : '' }`, { cwd: srcDir, timeout: 15 * 60_000 });
    const bundleName = esModules ? ESMODULES_BUNDLE_NAME : BUNDLE_NAME;
    const srcPath = join(srcDir, 'packages/core-js-bundle/minified.js');
    const destPath = join(destBundleDir, bundleName);
    await copyBundle(srcPath, destPath);
  }

  // a branch moves with each push, so its cache waits for the commit being built: `Build bundles` of the same push
  // uploads it after the bundles, usually later than this build gets here. In a cache that was there, no commit means
  // a branch not rebased yet or an upload with the bundles in place, so the cache is taken; after the timeout too, as
  // the server has no room to build the bundles itself
  async function isCached() {
    // `Build bundles` uploads only branches with such names, for others there is nothing to wait for
    if (!version.branch || !/^[\w\-./]+$/.test(version.branch)) return hasCachedBundles(targetBundlePath);
    const commit = await resolveVersion(version, srcDir);
    const hadCache = await hasCachedBundles(targetBundlePath);
    for (let waited = 0; waited < BUNDLES_TIMEOUT; waited += BUNDLES_POLL) {
      let cachedCommit = null;
      try {
        cachedCommit = (await readFile(join(targetBundlePath, 'commit'), 'utf8')).trim();
      } catch { /* a missing or unreadable marker must not fail the site build */ }
      if ((cachedCommit === commit || (cachedCommit === null && hadCache)) && await hasCachedBundles(targetBundlePath)) return true;
      if (!waited) console.log(`Waiting for core-js bundles of ${ commit }...`);
      await setTimeout(BUNDLES_POLL);
    }
    console.log(`Core JS bundles of ${ commit } did not come in time`);
    return hasCachedBundles(targetBundlePath);
  }

  const target = version.branch ?? version.tag;
  console.log(`Building and copying core-js for ${ target }`);
  const targetBundlePath = join(cacheDir ?? '', getBranchPreviewName(target));
  const destBundleDir = join(srcDir, 'website/src/public/bundles/', target);

  if (cacheDir !== null && await isCached()) {
    console.time('Core JS bundles copied');
    await Promise.all(BUNDLE_NAMES.map(name => copyBundle(
      join(targetBundlePath, name),
      join(destBundleDir, name),
    )));
    console.timeEnd('Core JS bundles copied');
    return;
  }

  console.time('Core JS bundles built');
  if (checkout) {
    await checkoutVersion(version, srcDir);
  }
  // `node_modules` is ignored by git, so after a checkout it still holds the dependencies of the previous version
  await installDependencies(srcDir, checkout);

  // the package keeps the last build, and local tests of `core-js-bundle` need the standard one
  await bundlePackage(true);
  await bundlePackage(false);

  // the bundles of a branch are cached only by the `Build bundles` job, together with their commit
  if (cacheDir !== null && !version.branch) {
    await cacheBundles(destBundleDir, targetBundlePath);
  }

  console.timeEnd('Core JS bundles built');
}

export async function checkoutVersion(version, execDir) {
  const hash = await resolveVersion(version, execDir);
  await execFile('git', ['checkout', '--detach', hash], { cwd: execDir, timeout: 10 * 60_000 });
}

export async function buildWeb(branch, execDir) {
  console.log('Building web...');
  console.time('Built web');
  const args = ['run', 'build-website'];
  if (branch) args.push(`branch=${ branch }`);
  const stdout = await execFile('npm', args, { cwd: execDir, timeout: 15 * 60_000 });
  console.timeEnd('Built web');
  return stdout;
}

export async function getCurrentBranch(execDir) {
  console.log('Getting current branch...');
  console.time('Got current branch');
  const { stdout } = await exec('git rev-parse --abbrev-ref HEAD', { cwd: execDir, timeout: 60_000 });
  console.timeEnd('Got current branch');
  return stdout.trim();
}

// a branch has one entry in `branches/` and in `bundles/`: `/` becomes `~`, which git does not allow in branch names,
// so different branches never share an entry
export function getBranchPreviewName(branch) {
  return branch.replaceAll('/', '~');
}

// the default version by its path: the directory of its pages and the prefix of their URLs, not its label
export async function getDefaultVersion(versionFile) {
  const [version] = expandVersionsConfig(await readJSON(versionFile));
  return version.path;
}

export async function readJSON(filePath) {
  const buffer = await readFile(filePath);
  return JSON.parse(utf8.decode(buffer));
}

export function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

export function expandVersionsConfig(config) {
  if (!Array.isArray(config)) throw new Error('Expected an array in versions.json');
  // The unversioned docs alias and the blog already occupy these directories.
  const paths = new Set(['docs', 'blog']);
  let defaultIndex = null;
  const $config = config.map((version, index) => {
    const at = `versions.json[${ index }]`;
    if (!isNonEmptyString(version?.label)) throw new Error(`Expected a non-empty string at ${ at }.label`);
    const { label, branch, path = label, tag, default: $default } = version;
    if ((branch === undefined) === (tag === undefined) || !isNonEmptyString(branch ?? tag)) {
      throw new Error(`Expected exactly one non-empty branch or tag at ${ at }`);
    }
    // The path is used verbatim as both a directory name and a single URL segment.
    if (!isNonEmptyString(path) || path !== path.trim() || path === '.' || path === '..' || /[\p{Cc}"#$%&/:<>?\\]/u.test(path)) {
      throw new Error(`Invalid version path at ${ at }.path: ${ JSON.stringify(path) }`);
    }
    if (paths.has(path)) throw new Error(`Duplicate or reserved path at ${ at }.path: ${ path }`);
    paths.add(path);
    if ($default !== undefined && typeof $default !== 'boolean') throw new Error(`Expected a boolean at ${ at }.default`);
    if ($default) {
      if (defaultIndex !== null) throw new Error('Duplicate default');
      defaultIndex = index;
    }
    return {
      branch,
      default: false,
      label,
      path,
      tag,
    };
  });

  if (defaultIndex === null) throw new Error('Missed default');

  return [{ ...$config[defaultIndex], default: true }, ...$config];
}
