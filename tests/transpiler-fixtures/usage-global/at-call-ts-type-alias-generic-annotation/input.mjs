// Generic type alias `MyArray<string>` narrows both outer `.at(-1)` (`es.array.at`) and inner `.includes('a')` (`es.string.includes`).
type MyArray<T> = Array<T>;
declare const x: MyArray<string>;
x.at(-1).includes('a');
