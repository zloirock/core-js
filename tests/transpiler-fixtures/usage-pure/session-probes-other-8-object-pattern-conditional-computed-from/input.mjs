// Nested literal containers preserve sibling effects and receiver uncertainty.
// Object rest keeps instance slots native; proven static leaves receive their pure entries.
let pick = 1;
const userObj = {};
function k() { return key; }
{
const { w: { from: f } } = { w: pick ? Array : userObj, [k()]: 1 };
}
