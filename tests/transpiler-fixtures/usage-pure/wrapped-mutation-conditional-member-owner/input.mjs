// A write through a selected container slot may reach Array or Iterator.
// The untouched Array still needs from when the other branch receives the write.
const box: { ctor: any } = { ctor: Array };
if (flag) box.ctor = Iterator;
(box.ctor as any).from = replacement;
export const result = Array.from([1]);
