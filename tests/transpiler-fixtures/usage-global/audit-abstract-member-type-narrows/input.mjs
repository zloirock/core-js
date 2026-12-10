// Indexed access into abstract class members narrows both `Repo` (`Set`/`Map` iterators without
// array/DOM keys/entries) and `Rows` (`number[]` `.at` and `string` `.includes`).
abstract class Repo {
  abstract cache: Set<number>;
  abstract load(): Map<string, number>;
}
function use(x: Repo['cache'], f: Repo['load']) {
  x.keys().toArray();
  f().entries().find(Boolean);
}

abstract class Rows {
  abstract cache: number[];
  abstract load(): string;
}
function read(x: Rows['cache'], f: Rows['load']) {
  x.at(0);
  f().includes('k');
}
