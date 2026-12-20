// Array-element and parameter-pattern defaults (`= []`) narrow multi-family `.at` and `.includes` to Array only.
const [, b = []] = arr;
b.at(0);
function fn({ list = [] } = {}) {
  list.includes(1);
}
fn();
