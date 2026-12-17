import config from './config/config.mjs';
import {
  isExists,
  copyBlogPosts,
  copyBabelStandalone,
  copyCommonFiles,
  getCurrentBranch,
  buildAndCopyCoreJS,
  expandVersionsConfig,
  readJSON,
} from './scripts/helpers.mjs';
import { join } from 'node:path';

const BUILD_SRC_DIR = './';

async function hasDocsLocal(srcDir) {
  const target = join(srcDir, 'docs/web/docs');
  console.log(`Checking if docs exist in "${ target }"...`);
  if (!await isExists(target)) {
    throw new Error(`Docs not found in "${ target }".`);
  }
}

try {
  console.time('Finished in');
  const targetBranch = await getCurrentBranch(BUILD_SRC_DIR);

  const version = { branch: targetBranch, label: targetBranch };
  await hasDocsLocal(BUILD_SRC_DIR);
  expandVersionsConfig(await readJSON(config.versionsFile));
  await buildAndCopyCoreJS(version, BUILD_SRC_DIR);

  await copyBabelStandalone(BUILD_SRC_DIR);
  await copyBlogPosts(BUILD_SRC_DIR);
  await copyCommonFiles(BUILD_SRC_DIR, targetBranch);
  await $`npm run build-website ${ `branch=${ targetBranch }` } local`;
  console.timeEnd('Finished in');
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
