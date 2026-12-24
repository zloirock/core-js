const { readFile, writeFile } = fs.promises;
const { join } = path;

export function generationName(id) {
  return `${ id }.v4`;
}

export function generationFolder(root, id) {
  return join(root, generationName(id));
}

export async function times(folder) {
  const { active, confirmed } = JSON.parse(await readFile(join(folder, 'state')));
  return [active, confirmed];
}

export async function setState(folder, active, confirmed = 0) {
  await writeFile(join(folder, 'state'), JSON.stringify({ active, confirmed }));
}
