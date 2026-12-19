// A pattern write reads both the container slot's initial constructor and the written constructor:
// each pair shares the queried static so both initial and written constructors contribute unique modules.
const box = { a: Object };
box.a = Map;
let M = {};
({ a: M } = box);
export const fromBox = M.groupBy([1], x => x);
const list = [Object];
list[0] = Reflect;
let R = {};
[R] = list;
export const fromList = R.getOwnPropertyDescriptor(val, 'a');
const deep = { k: { m: Object } };
deep.k.m = Reflect;
let D = {};
({ k: { m: D } } = deep);
export const fromDeep = D.preventExtensions(val);
