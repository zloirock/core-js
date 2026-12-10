// An unknown own key, spread or installed prototype prevents inherited-member narrowing.
// Every multi-family read (`at`, `includes`, `entries`) keeps its conservative generic fallback.
use(({
  [key]: other
}).toString.at);
use(({
  ...other
}).valueOf.includes);
const box = {};
Object.setPrototypeOf(box, other);
use(box.hasOwnProperty.entries);
