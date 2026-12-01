// Null skips both keys and the argument. A live realm or user object supplies the constructor.
let steps = '';
function read(g) {
  return (g)?.[(steps += 'owner', 'RangeError')][(steps += 'key', 'isError')]((steps += 'arg', 0));
}
read(null);
read((globalThis));
read({ RangeError: { isError() { return this.value; }, value: 29 } });
