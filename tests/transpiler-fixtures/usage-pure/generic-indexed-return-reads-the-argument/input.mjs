// A generic indexed return reads the argument: `T[keyof T]` over `{ hosts: string[]; ports: string }`
// yields `string[] | string` (generic `_at`), while `get(config, 'hosts')` reads that single member
// (`_includesMaybeArray`) and a uniform fresh literal narrows `valueOf` to `_atMaybeArray`.
interface Config {
  hosts: string[];
  ports: string;
}
declare function valueOf<T>(source: T): T[keyof T];
declare function get<T, K extends keyof T>(source: T, key: K): T[K];
declare const config: Config;
valueOf(config).at(0);
get(config, 'hosts').includes('a');
valueOf({ hosts: ['a'], ports: ['b'] }).at(0);
