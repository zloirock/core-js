import assert from 'node:assert/strict';
import vm from 'node:vm';

// A WebView bridge installed before core-js can inspect strings before native conversion.
const calls = [];
class XMLHttpRequest {
  method;

  open(method, ...args) {
    calls.push([typeof method, ...args]);
    this.method = String(method);
  }
  setRequestHeader(name, value) { calls.push([name.toLowerCase(), value]); }
  send(body) { calls.push([this.method, body]); }
}

const context = vm.createContext({ XMLHttpRequest });
vm.runInContext(await fs.readFile(new URL('../../packages/core-js-bundle/index.js', import.meta.url), 'utf8'), context);
const { URLSearchParams } = vm.runInContext('globalThis', context);

const xhr = new XMLHttpRequest();
const body = new URLSearchParams('a=1');
xhr.open('GET', '/', true, 'user', 'pass');
xhr.send(body);
xhr.open('PUT', '/');
xhr.setRequestHeader('Content-Type', 'application/custom');
xhr.open({ toString() {
  xhr.send(body); // The previous request still has its custom header during conversion.
  return 'POST';
} }, '/');
xhr.send(body);
assert.deepEqual(calls, [
  ['string', '/', true, 'user', 'pass'],
  ['GET', 'a=1'],
  ['string', '/'],
  ['content-type', 'application/custom'],
  ['object', '/'],
  ['PUT', 'a=1'],
  ['content-type', 'application/x-www-form-urlencoded;charset=UTF-8'],
  ['POST', 'a=1'],
]);
