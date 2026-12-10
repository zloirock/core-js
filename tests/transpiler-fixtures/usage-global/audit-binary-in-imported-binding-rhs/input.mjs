// Static key `'from'` on an imported binding RHS injects nothing because the imported binding is
// not resolved to a known built-in constructor (unlike `'from' in Array`).
import target from './m';
'from' in target;
