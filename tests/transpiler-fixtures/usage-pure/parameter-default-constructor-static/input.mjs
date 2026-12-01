// The omitted argument uses Array.from; a supplied object keeps its own method and receiver.
function read(C = Array) {
  return C.from([8])[0];
}
read();
read(undefined);
read({ from() { return [this.value]; }, value: 29 });
