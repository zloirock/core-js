// The build must finish and respect a deletion in the moved class. The local
// enum hides the global name, so pure must check the receiver against the
// realm's Array. Global installs Array.from before the deletion.
export function remove(C: any) {
  enum Array { A }
  const { parse } = JSON,
        Removal = class {
          static removed = delete C.from;
        };
  return Removal;
}
export function read(items: any) {
  remove(Array);
  return Array.from(items);
}
