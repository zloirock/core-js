// Both the mutating factory (`at`) and the inherited setter/getter mutation (`includes`) widen `items` to Array | String.
const log = [];
function make(change) {
  const holder = { items: [7] };
  if (change) holder.items = "abc";
  return holder;
}
const box = {
  __proto__: { get touch() { log.push("get"); this.items = "xyz"; } },
  items: [4],
  read() { return this.items.includes(4); }
};
const first = box.read();
void box.touch;
export const result = [make(false).items.at(0), make(true).items.at(0), first, box.read(), log];
