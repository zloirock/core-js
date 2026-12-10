import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// Single-quasi template-literal access on a string enum (`Codes[`Ok`]`, `Codes[`Fail`]`) narrows
// multi-family `.at` and `.includes` strictly to String (`es.string.at`, `es.string.includes`).
enum Codes {
  Ok = 'ok',
  Fail = 'fail'
}
function probe() {
  Codes[`Ok`].at(0);
  Codes[`Fail`].includes('f');
}
probe();