const { readdir, readFile, writeFile } = fs.promises;
const { join } = path;

export function generationName(id) {
  return `${ id }.v5`;
}

export function generationFolder(root, id) {
  return join(root, generationName(id));
}

export async function cacheEntries(root) {
  return (await readdir(root)).filter(name => name !== 'order');
}

export async function readOrder(root) {
  return JSON.parse(await readFile(join(root, 'order')));
}

export async function setOrder(root, active, confirmed = []) {
  await writeFile(join(root, 'order'), JSON.stringify({ active, confirmed }));
}
