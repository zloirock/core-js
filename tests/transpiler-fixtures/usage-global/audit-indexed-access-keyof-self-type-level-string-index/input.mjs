// A string index signature does not constrain symbol keys in `T[keyof T]`, so `.at`, `.includes`,
// and `.find` widen across generic families.
export function first<T extends { [key: string]: number[] }>(value: T[keyof T]) {
  return value.at(0);
}
export function has<T extends Record<string, string>, K extends keyof T>(value: T[K]) {
  return value.includes('a');
}
export class Store<T extends Record<string, number[]>> {
  find(value: T[keyof T]) {
    return value.find(x => x > 0);
  }
}
