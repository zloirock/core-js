// Negative: a shadowing parameter `self` holds the user's own object, so no realm landing touches it.
let h;
export function shadowed(self) {
  return (h = self.window.Number)?.isInteger(1);
}
export { h };
