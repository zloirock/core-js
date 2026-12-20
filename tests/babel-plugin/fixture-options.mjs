// Read the same configuration in every fixture consumer, including collection.
import { pathToFileURL } from 'node:url';

// Function-bearing options take precedence; JSON retains fs-extra's BOM support.
export async function loadBabelOptions(directory) {
  for (const file of ['options.mjs', 'options.json']) {
    const full = path.join(directory, file);
    if (!await fs.pathExists(full)) continue;
    if (file.endsWith('.json')) return fs.readJson(full);
    return (await import(pathToFileURL(path.resolve(full)).href)).default;
  }
  return null;
}
