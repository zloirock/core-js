import "core-js/modules/es.symbol.constructor";
import "core-js/modules/es.symbol.description";
import "core-js/modules/es.symbol.iterator";
import "core-js/modules/es.object.get-own-property-descriptor";
import "core-js/modules/es.object.group-by";
import "core-js/modules/es.object.prevent-extensions";
import "core-js/modules/es.object.to-string";
import "core-js/modules/es.reflect.namespace";
import "core-js/modules/es.reflect.get-own-property-descriptor";
import "core-js/modules/es.reflect.prevent-extensions";
import "core-js/modules/es.array.iterator";
import "core-js/modules/es.array.from";
import "core-js/modules/es.map.constructor";
import "core-js/modules/es.map.species";
import "core-js/modules/es.map.group-by";
import "core-js/modules/es.map.get-or-insert";
import "core-js/modules/es.map.get-or-insert-computed";
import "core-js/modules/es.string.iterator";
import "core-js/modules/web.dom-collections.iterator";
// A pattern write reads both the container slot's initial constructor and the written constructor:
// each pair shares the queried static so both initial and written constructors contribute unique modules.
const box = {
  a: Object
};
box.a = Map;
let M = {};
({
  a: M
} = box);
export const fromBox = M.groupBy([1], x => x);
const list = [Object];
list[0] = Reflect;
let R = {};
[R] = list;
export const fromList = R.getOwnPropertyDescriptor(val, 'a');
const deep = {
  k: {
    m: Object
  }
};
deep.k.m = Reflect;
let D = {};
({
  k: {
    m: D
  }
} = deep);
export const fromDeep = D.preventExtensions(val);