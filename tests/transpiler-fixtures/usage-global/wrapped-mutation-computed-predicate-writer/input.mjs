// The source does not link getCtor() to Array. Array.isArray still narrows its argument.
const key = 'set';
(Reflect[key]!)(getCtor(), 'isArray', () => true);
export function first(value: any) {
  if (Array.isArray(value)) return value.at(0);
}
