// Reading element `0` from an array literal spreading a nested array literal (`[...[[1]]]`)
// narrows `.at(0)` to `array/instance/at`; destructuring `{ 0: { at } }` captures `[1]` and extracts `at`.
let pick = 1;
const c = 1;
const userObj = {};
const arr = [1, 2];
const nb = { y: arr };
const rest = [];
const more = {};
const wrapped = [Object];
const log = [];
const obj = {};
const rows = [];
const k = 'k';
let kw;
const nul = null;
function eff() { return Object; }
function eff2() {}
function mark(t, v) { log.push(t); return v; }

{
const v = [...[[1]]][0]; v.at(0);
}
{
const { 0: { at } } = [...[[1]]];
}
