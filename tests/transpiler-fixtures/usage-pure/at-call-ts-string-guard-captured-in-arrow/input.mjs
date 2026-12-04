// The arrow captures the guarded, unchanged string binding. Its at call uses the string helper.
declare const x: string | number[];
let fn;
if (typeof x === "string") {
  fn = () => x.at(-1);
}
