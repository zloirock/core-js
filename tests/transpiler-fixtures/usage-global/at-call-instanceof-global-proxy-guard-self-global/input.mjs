// `instanceof self.Array` and `instanceof global.Array` narrow multi-family `.at` and `.includes` to Array only.
function fn(x) {
  if (x instanceof self.Array) x.at(0);
  if (x instanceof global.Array) x.includes(1);
}
