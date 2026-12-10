import "core-js/modules/es.array.at";
import "core-js/modules/es.array.find";
import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// An alias indexing its type parameter resolves the instantiated argument: `ValueOf<Config>`
// yields `string[] | string`, `Get<Config, 'hosts'>` narrows strictly to `string[]`, and
// `Values<Config>` forwards the parameter through another alias.
interface Config {
  hosts: string[];
  ports: string;
}
type ValueOf<T> = T[keyof T];
type Get<T, K extends keyof T> = T[K];
type Values<T> = ValueOf<T>;
export function first(value: ValueOf<Config>) {
  return value.at(0);
}
export function hasHost(hosts: Get<Config, 'hosts'>) {
  return hosts.includes('a');
}
interface Rows {
  a: string[];
  b: number[];
}
export function firstTruthy(value: Values<Rows>) {
  return value.find(Boolean);
}