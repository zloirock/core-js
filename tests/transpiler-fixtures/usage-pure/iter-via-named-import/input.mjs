// A named `default` import of `@core-js/pure/actual/symbol/iterator` stays as is, and `arr[iter]` rewrites to `_getIteratorMethod`.
import { default as iter } from '@core-js/pure/actual/symbol/iterator';
const arr = [];
arr[iter];
