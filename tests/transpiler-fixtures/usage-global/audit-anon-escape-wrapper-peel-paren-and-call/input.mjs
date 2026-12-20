// Parenthesized slot read `(parenStep.a).b` and cast-wrapped method call `(castCall.grab as any)()`
// both expose their anonymous object slots and widen `.includes` and `.at` respectively.
function take(sink) {
  const parenStep = { a: { b: { tags: 'xy', scan() { return this.tags.includes('x'); } } } };
  sink((parenStep.a).b);
  const castCall = { w: { nums: [1], pick() { return this.nums.at(1); } }, grab() { return this.w; } };
  sink((castCall.grab as any)());
}
take(x => x);
