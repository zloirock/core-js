import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const context = vm.createContext();
vm.runInContext(await readFile(new URL('../../packages/core-js-bundle/index.js', import.meta.url), 'utf8'), context);
const vmGlobal = vm.runInContext('globalThis', context);
const { structuredClone } = vmGlobal;

// A vm global looks like a plain object. Reject it before reading any of its properties.
assert.equal(Object.prototype.toString.call(vmGlobal), '[object Object]');
let reads = 0;
Object.defineProperty(vmGlobal, 0, { enumerable: true, get() { reads++; } });
assert.throws(() => structuredClone(vmGlobal), { name: 'DataCloneError' });
assert.equal(reads, 0);
assert.equal(structuredClone({ a: 1 }).a, 1);
