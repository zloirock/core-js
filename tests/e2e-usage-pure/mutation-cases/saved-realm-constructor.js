import { restoreProperty } from '../../helpers/restore-property.cjs';

// eslint-disable-next-line unicorn/prefer-global-this -- retain the realm fallback used by the installer
const root = globalThis || window;
let saved;

export function install(value) {
  saved = root.Promise;
  root.Promise = value;
}

export function uninstall() {
  root.Promise = saved;
}

function read() { return root.Promise; }

QUnit.test('exported installers restore the saved constructor, including an explicit undefined', assert => {
  const descriptor = Object.getOwnPropertyDescriptor(root, 'Promise');
  function Shim() { /* empty */ }
  try {
    const first = read();
    assert.same(typeof first, 'function');
    install(Shim);
    assert.same(read(), Shim);
    uninstall();
    assert.same(read(), first);
    install(undefined);
    assert.same(read(), undefined);
    install(Shim);
    uninstall();
    assert.same(read(), undefined);
  } finally {
    restoreProperty(root, 'Promise', descriptor);
  }
});
