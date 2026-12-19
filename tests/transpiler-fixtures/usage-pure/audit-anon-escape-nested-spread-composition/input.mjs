// Spreading held into an object exposes its receiver and keeps the instance lookup generic. An intervening
// array spread only iterates held, preserving the narrow array lookup even inside an outer object spread.
export function arrayInArray() {
  const held = { items: [1], read() { return this.items.at(0); } };
  return [held.read(), [...[...held]]];
}
export function objectInObject() {
  const held = { items: [1], read() { return this.items.includes(1); } };
  return [held.read(), { ...{ ...held } }];
}
export function objectInsideArray() {
  const held = { items: [1], read() { return this.items.at(0); } };
  return [held.read(), [...{ ...held }]];
}
export function arrayInsideObject() {
  const held = { items: [1], read() { return this.items.includes(1); } };
  return [held.read(), { ...[...held] }];
}
