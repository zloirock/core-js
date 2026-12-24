import "core-js/modules/es.string.includes";
// The alias argument is the function's constrained T.
// Reading the already substituted member needs only string includes.
type Props<T> = {
  value: T;
};
export function read<T extends string>(props: Props<T>) {
  return props.value.includes('x');
}