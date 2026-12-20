// Returned method on inline `Object.freeze({ items: [1, 2], read() { return this.items.includes(1); } })` has open `this`, so `this.items.includes` uses `instance/includes` without rewriting `items`.
export function inlineWithHeldIdentityResult() {
  return Object.freeze({
    items: [1, 2],
    read() {
      return this.items.includes(1);
    }
  });
}
