// A write through a selected container slot may reach Array or Iterator.
// Load both from methods before the write, even if another module first reads Iterator.from.
const box: { ctor: any } = { ctor: Array };
if (flag) box.ctor = Iterator;
(box.ctor as any).from = replacement;
export const result = Array.from([1]);
