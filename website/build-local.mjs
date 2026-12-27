import config from './config/config.mjs';
import {
  copyBlogPosts,
  copyBabelStandalone,
  copyCommonFiles,
  getCurrentBranch,
  buildAndCopyCoreJS,
  expandVersionsConfig,
} from './scripts/helpers.mjs';

const BUILD_SRC_DIR = './';

async function hasDocsLocal(srcDir) {
  const target = path.join(srcDir, 'docs/web/docs');
  console.log(`Checking if docs exist in "${ target }"...`);
  if (!await fs.pathExists(target)) {
    throw new Error(`Docs not found in "${ target }".`);
  }
}

try {
  const targetBranch = await getCurrentBranch(BUILD_SRC_DIR);

  const version = { branch: targetBranch, label: targetBranch };
  await hasDocsLocal(BUILD_SRC_DIR);
  expandVersionsConfig(await fs.readJson(config.versionsFile));
  // A case-insensitive file system can retain the casing of a previous branch in the bundle paths.
  await fs.remove(path.join(config.srcDir, 'public/bundles'));
  await buildAndCopyCoreJS(version, BUILD_SRC_DIR);

  await copyBabelStandalone(BUILD_SRC_DIR);
  await copyBlogPosts(BUILD_SRC_DIR);
  await copyCommonFiles(BUILD_SRC_DIR, targetBranch);
  await $`npm run build-website ${ `branch=${ targetBranch }` } local`;
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
