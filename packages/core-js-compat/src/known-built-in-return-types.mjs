// A hint is a type name (`'Array'`) or an object describing a result type, effects, or both. Some strings
// are DIRECTIVES rather than names - they say where the type comes from instead of naming it, and
// they are written wherever a type name is: as the hint's own `type` when the directive IS the
// answer, or as its inner (`element` / `resolved`) when the answer is a container of it:
//
//   'inherit'           - the RECEIVER's own inner. `Array#filter` returns an array of whatever the
//                         receiver held, so `{ type: 'Array', element: 'inherit' }`, and `Array#at`
//                         returns that element itself: `{ type: 'inherit', nullable: true }`
//   'argument'          - arg 0 itself for identity statics such as Object.freeze. In the
//                         resolved slot of Promise.resolve, the result assimilates its thenable
//   'argument-element'  - the common settled element of the iterable in arg 0. Promise.race
//                         resolves to one such element, Promise.all resolves to an Array of them
//   'argument-return'   - the return type of the callback arg 0 holds: `Promise.try(fn)`
//   'then-return'       - the fulfillment callback when a rejection has no other handler
//   'reduce-accumulator' - the common result of the reducer and its untouched starting value
//   'mapped-element'    - the mapper result or, with no mapper, the awaited input element
//
// An argument directive answers off the CALL, so it is meaningful only in the static-method and
// instance-method tables - the lanes the resolver decodes with a call in hand. `tests/compat-tools`
// enforces that, and the resolver decodes the directives generically: a new row here starts working
// without touching the plugins. The directive names belong to the resolver, which declares
// them in its `resolve-node-type/base.js` - a new directive is a change there, not a row here.
//
// A static method's hint also says what the CALL does with the values it is handed - the escape
// analysis reads it to decide whether an object passed in can still be changed behind its back:
//
//   mutatesArgument: [i]  - the call writes into argument i: `Object.assign` -> [0], the target
//   exposesArgument: [i]  - the call hands argument i, or values read off it, to something other than
//                           that argument: stores it into another one (`Reflect.set` -> [2]), installs
//                           it as a prototype (`Object.setPrototypeOf` -> [1]), runs a callback with it
//                           as `this` (`Array.from` -> [2]), or returns an object made of its values
//                           (`Object.getOwnPropertyDescriptor` -> [0])
//   usesReceiver: true    - the standard static uses its call receiver (e.g. a subclass constructor)
//   inert: true           - the call runs no code of its arguments: it never coerces, iterates or calls
//                           them, nor reads them through an accessor (`Object.keys`, `Array.isArray`) -
//                           in the engine's implementation and in core-js's alike
//
// observesKeys: an argument index holding the observed key, or ownStrings / ownSymbols / ownKeys
// for enumeration. Statics inspect argument 0; instance methods inspect their call receiver.
// definesKey: the argument naming a property installed on the receiver.
// A static observation without a return type leaves argument mutation analysis conservative.
//
// For a static with a known return hint, omitting `mutatesArgument` or `exposesArgument` claims
// the call writes nothing or hands nothing on, so a new row is written with both in mind. A
// missing `inert` is the safe answer. Two hand-outs are derived and never written: a writing call
// puts the members of its other arguments on the one it writes (`Object.assign` copies a source's
// methods onto its target), and a call running its argument-0 callback (`argument-return`) passes
// that callback the other arguments (`Promise.try(fn, ...args)`). A value that reaches a callback
// only through the call's own work - a `JSON.stringify` replacer, the elements an `Array.from` map
// function or a `groupBy` callback receives, a rejection reason on its way to an
// `unhandledrejection` handler - is an accepted boundary of the model.

export const globalProxies = [
  'global',
  'globalThis',
  'self',
  'window',
];

// Non-writable, non-configurable data properties of the realm's global object.
export const nonWritableValueGlobals = ['undefined', 'NaN', 'Infinity'];

// built-in namespace objects
export const namespaces = [
  'Atomics',
  'Intl',
  'JSON',
  'Math',
  'Reflect',
];

// constructor type mappings
export const constructors = {
  AggregateError: 'Error',
  Array: 'Array',
  ArrayBuffer: 'ArrayBuffer',
  AsyncDisposableStack: 'AsyncDisposableStack',
  BigInt: { new: 'BigInt', call: 'bigint' },
  BigInt64Array: { new: 'TypedArray', element: 'bigint' },
  BigUint64Array: { new: 'TypedArray', element: 'bigint' },
  Boolean: { new: 'Boolean', call: 'boolean' },
  DataView: 'DataView',
  Date: { new: 'Date', call: 'string' },
  DisposableStack: 'DisposableStack',
  Document: 'Document',
  DocumentFragment: 'DocumentFragment',
  DOMException: 'DOMException',
  DOMTokenList: 'DOMTokenList',
  Element: 'Element',
  Error: 'Error',
  EvalError: 'Error',
  FinalizationRegistry: 'FinalizationRegistry',
  Float16Array: { new: 'TypedArray', element: 'number' },
  Float32Array: { new: 'TypedArray', element: 'number' },
  Float64Array: { new: 'TypedArray', element: 'number' },
  Function: 'Function',
  HTMLCollection: 'HTMLCollection',
  Int8Array: { new: 'TypedArray', element: 'number' },
  Int16Array: { new: 'TypedArray', element: 'number' },
  Int32Array: { new: 'TypedArray', element: 'number' },
  Map: 'Map',
  Node: 'Node',
  NodeList: 'NodeList',
  Number: { new: 'Number', call: 'number' },
  Object: { new: null, call: null },
  Promise: 'Promise',
  RangeError: 'Error',
  ReferenceError: 'Error',
  RegExp: 'RegExp',
  Set: 'Set',
  SharedArrayBuffer: 'SharedArrayBuffer',
  String: { new: 'String', call: 'string' },
  SuppressedError: 'Error',
  Symbol: { new: 'Symbol', call: 'symbol' },
  SyntaxError: 'Error',
  TypeError: 'Error',
  Uint8Array: { new: 'TypedArray', element: 'number' },
  Uint8ClampedArray: { new: 'TypedArray', element: 'number' },
  Uint16Array: { new: 'TypedArray', element: 'number' },
  Uint32Array: { new: 'TypedArray', element: 'number' },
  URIError: 'Error',
  URL: 'URL',
  URLSearchParams: 'URLSearchParams',
  WeakMap: 'WeakMap',
  WeakRef: 'WeakRef',
  WeakSet: 'WeakSet',
  // TS types
  ReadonlyArray: 'Array',
  ReadonlyMap: 'Map',
  ReadonlySet: 'Set',
};

// known return types for global functions
export const globalMethods = {
  atob: 'string',
  btoa: 'string',
  cancelAnimationFrame: 'undefined',
  clearImmediate: 'undefined',
  clearInterval: 'undefined',
  clearTimeout: 'undefined',
  decodeURI: 'string',
  decodeURIComponent: 'string',
  encodeURI: 'string',
  encodeURIComponent: 'string',
  escape: 'string',
  fetch: 'Promise',
  isFinite: 'boolean',
  isNaN: 'boolean',
  parseFloat: 'number',
  parseInt: 'number',
  queueMicrotask: 'undefined',
  requestAnimationFrame: 'number',
  unescape: 'string',
};
// NOTE: setTimeout / setInterval / setImmediate intentionally absent - return type is
// platform-dependent (browser: long integer per HTML spec; Node.js: Timeout / Immediate
// object instance). asymmetry with the clear* entries above is intentional - clear*
// uniformly return undefined per spec on both platforms, set* don't

// known types for global properties and well-known identifiers
export const globalProperties = {
  arguments: 'Arguments',
  document: 'Document',
  Infinity: 'number',
  NaN: 'number',
  undefined: 'undefined',
};

// known return types for built-in static property access
export const staticProperties = {
  Math: {
    E: 'number',
    LN10: 'number',
    LN2: 'number',
    LOG10E: 'number',
    LOG2E: 'number',
    PI: 'number',
    SQRT1_2: 'number',
    SQRT2: 'number',
  },
  Number: {
    EPSILON: 'number',
    MAX_SAFE_INTEGER: 'number',
    MAX_VALUE: 'number',
    MIN_SAFE_INTEGER: 'number',
    MIN_VALUE: 'number',
    NaN: 'number',
    NEGATIVE_INFINITY: 'number',
    POSITIVE_INFINITY: 'number',
  },
  Symbol: {
    asyncDispose: 'symbol',
    asyncIterator: 'symbol',
    customMatcher: 'symbol',
    dispose: 'symbol',
    hasInstance: 'symbol',
    isConcatSpreadable: 'symbol',
    iterator: 'symbol',
    match: 'symbol',
    matchAll: 'symbol',
    metadata: 'symbol',
    replace: 'symbol',
    search: 'symbol',
    species: 'symbol',
    split: 'symbol',
    toPrimitive: 'symbol',
    toStringTag: 'symbol',
    unscopables: 'symbol',
  },
};

// known return types for built-in instance property access
export const instanceProperties = {
  Array: {
    length: 'number',
  },
  ArrayBuffer: {
    byteLength: 'number',
    detached: 'boolean',
    maxByteLength: 'number',
    resizable: 'boolean',
  },
  AsyncDisposableStack: {
    disposed: 'boolean',
  },
  DataView: {
    buffer: 'ArrayBuffer',
    byteLength: 'number',
    byteOffset: 'number',
  },
  DisposableStack: {
    disposed: 'boolean',
  },
  DOMException: {
    code: 'number',
    message: 'string',
    name: 'string',
  },
  DOMTokenList: {
    length: 'number',
  },
  Document: {
    all: 'HTMLAllCollection',
    body: 'Element',
    childNodes: 'NodeList',
    children: 'HTMLCollection',
    documentElement: 'Element',
    forms: 'HTMLCollection',
    head: 'Element',
    images: 'HTMLCollection',
    links: 'HTMLCollection',
    scripts: 'HTMLCollection',
  },
  Element: {
    childNodes: 'NodeList',
    children: 'HTMLCollection',
    classList: 'DOMTokenList',
    firstElementChild: { type: 'Element', nullable: true },
    lastElementChild: { type: 'Element', nullable: true },
    nextElementSibling: { type: 'Element', nullable: true },
    previousElementSibling: { type: 'Element', nullable: true },
  },
  Node: {
    childNodes: 'NodeList',
    parentElement: { type: 'Element', nullable: true },
    parentNode: { type: 'Node', nullable: true },
  },
  Error: {
    message: 'string',
    name: 'string',
  },
  Function: {
    length: 'number',
    name: 'string',
  },
  HTMLCollection: {
    length: 'number',
  },
  Map: {
    size: 'number',
  },
  NodeList: {
    length: 'number',
  },
  RegExp: {
    dotAll: 'boolean',
    flags: 'string',
    global: 'boolean',
    hasIndices: 'boolean',
    ignoreCase: 'boolean',
    lastIndex: 'number',
    multiline: 'boolean',
    source: 'string',
    sticky: 'boolean',
    unicode: 'boolean',
    unicodeSets: 'boolean',
  },
  Set: {
    size: 'number',
  },
  SharedArrayBuffer: {
    byteLength: 'number',
    growable: 'boolean',
    maxByteLength: 'number',
  },
  String: {
    length: 'number',
  },
  Symbol: {
    description: 'string',
  },
  TypedArray: {
    buffer: 'ArrayBuffer',
    byteLength: 'number',
    byteOffset: 'number',
    length: 'number',
  },
  URL: {
    hash: 'string',
    host: 'string',
    hostname: 'string',
    href: 'string',
    origin: 'string',
    password: 'string',
    pathname: 'string',
    port: 'string',
    protocol: 'string',
    search: 'string',
    searchParams: 'URLSearchParams',
    username: 'string',
  },
  URLSearchParams: {
    size: 'number',
  },
};

// An instance method can describe its effects alone when its result type is unknown.
// callbackReceiverArgument is where argument 0's callback receives this method's receiver.
// mutatesElements: 'existing' only copies, moves or removes existing element values.
export const instanceMethods = {
  Array: {
    at: { type: 'inherit', nullable: true },
    concat: 'Array',
    copyWithin: { type: 'Array', element: 'inherit', mutatesElements: 'existing' },
    entries: { type: 'Iterator', element: 'Array' },
    every: { type: 'boolean', callbackReceiverArgument: 2 },
    fill: { type: 'Array', mutatesElements: true },
    filter: { type: 'Array', element: 'inherit', callbackReceiverArgument: 2 },
    find: { type: 'inherit', nullable: true, callbackReceiverArgument: 2 },
    findIndex: { type: 'number', callbackReceiverArgument: 2 },
    findLast: { type: 'inherit', nullable: true, callbackReceiverArgument: 2 },
    findLastIndex: { type: 'number', callbackReceiverArgument: 2 },
    flat: 'Array',
    flatMap: { type: 'Array', callbackReceiverArgument: 2 },
    forEach: { type: 'undefined', callbackReceiverArgument: 2 },
    includes: 'boolean',
    indexOf: 'number',
    join: 'string',
    keys: { type: 'Iterator', element: 'number' },
    lastIndexOf: 'number',
    map: { type: 'Array', callbackReceiverArgument: 2 },
    pop: { type: 'inherit', nullable: true, mutatesElements: 'existing' },
    push: { type: 'number', mutatesElements: true },
    reduce: { callbackReceiverArgument: 3 },
    reduceRight: { callbackReceiverArgument: 3 },
    reverse: { type: 'Array', element: 'inherit', mutatesElements: 'existing' },
    shift: { type: 'inherit', nullable: true, mutatesElements: 'existing' },
    slice: { type: 'Array', element: 'inherit' },
    some: { type: 'boolean', callbackReceiverArgument: 2 },
    sort: { type: 'Array', element: 'inherit', mutatesElements: 'existing' },
    splice: { type: 'Array', element: 'inherit', mutatesElements: true },
    toLocaleString: 'string',
    toReversed: { type: 'Array', element: 'inherit' },
    toSorted: { type: 'Array', element: 'inherit' },
    toSpliced: 'Array',
    toString: 'string',
    unshift: { type: 'number', mutatesElements: true },
    values: { type: 'Iterator', element: 'inherit' },
    with: 'Array',
  },
  ArrayBuffer: {
    slice: 'ArrayBuffer',
    transfer: 'ArrayBuffer',
    transferToFixedLength: 'ArrayBuffer',
  },
  AsyncDisposableStack: {
    defer: 'undefined',
    disposeAsync: { type: 'Promise', resolved: 'undefined' },
    move: 'AsyncDisposableStack',
  },
  AsyncIterator: {
    drop: { type: 'AsyncIterator', element: 'inherit' },
    every: { type: 'Promise', resolved: 'boolean' },
    filter: { type: 'AsyncIterator', element: 'inherit' },
    find: { type: 'Promise', resolved: { type: 'inherit', nullable: true } },
    flatMap: 'AsyncIterator',
    forEach: { type: 'Promise', resolved: 'undefined' },
    map: 'AsyncIterator',
    reduce: { type: 'Promise', resolved: 'reduce-accumulator' },
    some: { type: 'Promise', resolved: 'boolean' },
    take: { type: 'AsyncIterator', element: 'inherit' },
    toArray: { type: 'Promise', resolved: { type: 'Array', element: 'inherit' } },
  },
  Boolean: {
    toString: 'string',
    valueOf: 'boolean',
  },
  DataView: {
    getBigInt64: 'bigint',
    getBigUint64: 'bigint',
    getFloat16: 'number',
    getFloat32: 'number',
    getFloat64: 'number',
    getInt16: 'number',
    getInt32: 'number',
    getInt8: 'number',
    getUint16: 'number',
    getUint32: 'number',
    getUint8: 'number',
    getUint8Clamped: 'number',
    setBigInt64: 'undefined',
    setBigUint64: 'undefined',
    setFloat16: 'undefined',
    setFloat32: 'undefined',
    setFloat64: 'undefined',
    setInt16: 'undefined',
    setInt32: 'undefined',
    setInt8: 'undefined',
    setUint16: 'undefined',
    setUint32: 'undefined',
    setUint8: 'undefined',
    setUint8Clamped: 'undefined',
  },
  Date: {
    getDate: 'number',
    getDay: 'number',
    getFullYear: 'number',
    getHours: 'number',
    getMilliseconds: 'number',
    getMinutes: 'number',
    getMonth: 'number',
    getSeconds: 'number',
    getTime: 'number',
    getTimezoneOffset: 'number',
    getUTCDate: 'number',
    getUTCDay: 'number',
    getUTCFullYear: 'number',
    getUTCHours: 'number',
    getUTCMilliseconds: 'number',
    getUTCMinutes: 'number',
    getUTCMonth: 'number',
    getUTCSeconds: 'number',
    setDate: 'number',
    setFullYear: 'number',
    setHours: 'number',
    setMilliseconds: 'number',
    setMinutes: 'number',
    setMonth: 'number',
    setSeconds: 'number',
    setTime: 'number',
    setUTCDate: 'number',
    setUTCFullYear: 'number',
    setUTCHours: 'number',
    setUTCMilliseconds: 'number',
    setUTCMinutes: 'number',
    setUTCMonth: 'number',
    setUTCSeconds: 'number',
    toDateString: 'string',
    toISOString: 'string',
    toJSON: 'string',
    toLocaleDateString: 'string',
    toLocaleString: 'string',
    toLocaleTimeString: 'string',
    toTimeString: 'string',
    toString: 'string',
    toUTCString: 'string',
    valueOf: 'number',
  },
  DisposableStack: {
    defer: 'undefined',
    dispose: 'undefined',
    move: 'DisposableStack',
  },
  DOMException: {
    toString: 'string',
  },
  DOMTokenList: {
    entries: { type: 'Iterator', element: 'Array' },
    forEach: { type: 'undefined', callbackReceiverArgument: 2 },
    keys: { type: 'Iterator', element: 'number' },
    values: { type: 'Iterator', element: 'inherit' },
  },
  Document: {
    createElement: 'Element',
    getElementById: 'Element',
    getElementsByClassName: 'HTMLCollection',
    getElementsByName: 'NodeList',
    getElementsByTagName: 'HTMLCollection',
    getElementsByTagNameNS: 'HTMLCollection',
    querySelector: 'Element',
    querySelectorAll: 'NodeList',
  },
  DocumentFragment: {
    querySelector: 'Element',
    querySelectorAll: 'NodeList',
  },
  Element: {
    closest: 'Element',
    getElementsByClassName: 'HTMLCollection',
    getElementsByTagName: 'HTMLCollection',
    getElementsByTagNameNS: 'HTMLCollection',
    querySelector: 'Element',
    querySelectorAll: 'NodeList',
  },
  Error: {
    toString: 'string',
  },
  Function: {
    bind: 'Function',
    toString: 'string',
  },
  Iterator: {
    chunks: { type: 'Iterator', element: { type: 'Array', element: 'inherit' } },
    drop: { type: 'Iterator', element: 'inherit' },
    every: 'boolean',
    filter: { type: 'Iterator', element: 'inherit' },
    find: { type: 'inherit', nullable: true },
    flatMap: 'Iterator',
    forEach: 'undefined',
    includes: 'boolean',
    join: 'string',
    map: 'Iterator',
    some: 'boolean',
    take: { type: 'Iterator', element: 'inherit' },
    toArray: { type: 'Array', element: 'inherit' },
    toAsync: { type: 'AsyncIterator', element: 'inherit' },
    windows: { type: 'Iterator', element: { type: 'Array', element: 'inherit' } },
  },
  Map: {
    clear: 'undefined',
    delete: 'boolean',
    entries: { type: 'Iterator', element: 'Array' },
    forEach: { type: 'undefined', callbackReceiverArgument: 2 },
    has: 'boolean',
    keys: 'Iterator',
    set: 'Map',
    values: 'Iterator',
  },
  NodeList: {
    entries: { type: 'Iterator', element: 'Array' },
    forEach: { type: 'undefined', callbackReceiverArgument: 2 },
    keys: { type: 'Iterator', element: 'number' },
    values: { type: 'Iterator', element: 'inherit' },
  },
  Number: {
    clamp: 'number',
    toExponential: 'string',
    toFixed: 'string',
    toLocaleString: 'string',
    toPrecision: 'string',
    toString: 'string',
    valueOf: 'number',
  },
  Object: {
    __defineGetter__: { definesKey: 0 },
    __defineSetter__: { definesKey: 0 },
    hasOwnProperty: { observesKeys: 0 },
  },
  Promise: {
    // `catch` settles to the RECEIVER's value on the fulfilled path and to the handler's return
    // on the rejected one - two resolutions, and a hint carries one, so it stays undeclared
    catch: 'Promise',
    finally: { type: 'Promise', resolved: 'inherit' },
    // eslint-disable-next-line unicorn/no-thenable -- false positive
    then: { type: 'Promise', resolved: 'then-return' },
  },
  RegExp: {
    exec: { type: 'Array', element: 'string', nullable: true },
    test: 'boolean',
    toString: 'string',
  },
  Set: {
    add: { type: 'Set', element: 'inherit' },
    clear: 'undefined',
    delete: 'boolean',
    difference: { type: 'Set', element: 'inherit' },
    entries: { type: 'Iterator', element: { type: 'Array', element: 'inherit' } },
    forEach: { type: 'undefined', callbackReceiverArgument: 2 },
    has: 'boolean',
    intersection: { type: 'Set', element: 'inherit' },
    isDisjointFrom: 'boolean',
    isSubsetOf: 'boolean',
    isSupersetOf: 'boolean',
    keys: { type: 'Iterator', element: 'inherit' },
    symmetricDifference: 'Set',
    union: 'Set',
    values: { type: 'Iterator', element: 'inherit' },
  },
  SharedArrayBuffer: {
    slice: 'SharedArrayBuffer',
  },
  String: {
    anchor: 'string',
    at: { type: 'string', nullable: true },
    big: 'string',
    blink: 'string',
    bold: 'string',
    charAt: 'string',
    charCodeAt: 'number',
    codePointAt: 'number',
    concat: 'string',
    endsWith: 'boolean',
    fixed: 'string',
    fontcolor: 'string',
    fontsize: 'string',
    includes: 'boolean',
    indexOf: 'number',
    isWellFormed: 'boolean',
    italics: 'string',
    lastIndexOf: 'number',
    link: 'string',
    localeCompare: 'number',
    match: { type: 'Array', element: 'string', nullable: true },
    matchAll: { type: 'Iterator', element: { type: 'Array', element: 'string' } },
    normalize: 'string',
    padEnd: 'string',
    padStart: 'string',
    repeat: 'string',
    replace: 'string',
    replaceAll: 'string',
    search: 'number',
    slice: 'string',
    small: 'string',
    split: { type: 'Array', element: 'string' },
    startsWith: 'boolean',
    strike: 'string',
    sub: 'string',
    substring: 'string',
    sup: 'string',
    toLocaleLowerCase: 'string',
    toLocaleUpperCase: 'string',
    toLowerCase: 'string',
    toString: 'string',
    toUpperCase: 'string',
    toWellFormed: 'string',
    trim: 'string',
    trimEnd: 'string',
    trimLeft: 'string',
    trimRight: 'string',
    trimStart: 'string',
    valueOf: 'string',
  },
  Symbol: {
    toString: 'string',
    valueOf: 'symbol',
  },
  TypedArray: {
    at: { type: 'inherit', nullable: true },
    copyWithin: { type: 'TypedArray', element: 'inherit', mutatesElements: 'existing' },
    // only `number` - acceptable assumption
    entries: { type: 'Iterator', element: { type: 'Array', element: 'number' } },
    every: { type: 'boolean', callbackReceiverArgument: 2 },
    fill: { type: 'TypedArray', element: 'inherit', mutatesElements: true },
    filter: { type: 'TypedArray', element: 'inherit', callbackReceiverArgument: 2 },
    find: { type: 'inherit', nullable: true, callbackReceiverArgument: 2 },
    findIndex: { type: 'number', callbackReceiverArgument: 2 },
    findLast: { type: 'inherit', nullable: true, callbackReceiverArgument: 2 },
    findLastIndex: { type: 'number', callbackReceiverArgument: 2 },
    forEach: { type: 'undefined', callbackReceiverArgument: 2 },
    includes: 'boolean',
    indexOf: 'number',
    join: 'string',
    keys: { type: 'Iterator', element: 'number' },
    lastIndexOf: 'number',
    map: { type: 'TypedArray', element: 'inherit', callbackReceiverArgument: 2 },
    reduce: { callbackReceiverArgument: 3 },
    reduceRight: { callbackReceiverArgument: 3 },
    reverse: { type: 'TypedArray', element: 'inherit', mutatesElements: 'existing' },
    set: { type: 'undefined', mutatesElements: true },
    slice: { type: 'TypedArray', element: 'inherit' },
    some: { type: 'boolean', callbackReceiverArgument: 2 },
    sort: { type: 'TypedArray', element: 'inherit', mutatesElements: 'existing' },
    subarray: { type: 'TypedArray', element: 'inherit' },
    toBase64: 'string',
    toHex: 'string',
    toLocaleString: 'string',
    toReversed: { type: 'TypedArray', element: 'inherit' },
    toSorted: { type: 'TypedArray', element: 'inherit' },
    toString: 'string',
    values: { type: 'Iterator', element: 'inherit' },
    with: { type: 'TypedArray', element: 'inherit' },
  },
  URL: {
    toJSON: 'string',
    toString: 'string',
  },
  URLSearchParams: {
    append: 'undefined',
    delete: 'undefined',
    entries: { type: 'Iterator', element: { type: 'Array', element: 'string' } },
    forEach: { type: 'undefined', callbackReceiverArgument: 2 },
    get: 'string',
    getAll: { type: 'Array', element: 'string' },
    has: 'boolean',
    keys: { type: 'Iterator', element: 'string' },
    set: 'undefined',
    sort: 'undefined',
    toString: 'string',
    values: { type: 'Iterator', element: 'string' },
  },
  WeakMap: {
    delete: 'boolean',
    has: 'boolean',
    set: 'WeakMap',
  },
  WeakSet: {
    add: 'WeakSet',
    delete: 'boolean',
    has: 'boolean',
  },
};

const errorBrandCheck = { type: 'boolean', inert: true };

function typedArrayStatics(element) {
  return {
    from: { type: 'TypedArray', element, exposesArgument: [2], usesReceiver: true },
    of: { type: 'TypedArray', element, usesReceiver: true },
  };
}

const numericTypedArrayStatics = typedArrayStatics('number');
const bigintTypedArrayStatics = typedArrayStatics('bigint');

// known return types for built-in static methods
export const staticMethods = {
  AggregateError: {
    isError: errorBrandCheck,
  },
  Array: {
    from: { type: 'Array', exposesArgument: [2], usesReceiver: true },
    fromAsync: { type: 'Promise', resolved: { type: 'Array', element: 'mapped-element' }, exposesArgument: [2], usesReceiver: true },
    isArray: { type: 'boolean', inert: true },
    of: { type: 'Array', usesReceiver: true },
  },
  ArrayBuffer: {
    isView: { type: 'boolean', inert: true },
  },
  AsyncIterator: {
    from: 'AsyncIterator',
  },
  Atomics: {
    add: 'number',
    and: 'number',
    compareExchange: 'number',
    exchange: 'number',
    isLockFree: 'boolean',
    load: 'number',
    notify: 'number',
    or: 'number',
    store: 'number',
    sub: 'number',
    wait: 'string',
    waitAsync: 'Object',
    xor: 'number',
  },
  BigInt: {
    asIntN: 'bigint',
    asUintN: 'bigint',
  },
  BigInt64Array: bigintTypedArrayStatics,
  BigUint64Array: bigintTypedArrayStatics,
  Date: {
    now: 'number',
    parse: 'number',
    UTC: 'number',
  },
  Error: {
    isError: errorBrandCheck,
  },
  EvalError: {
    isError: errorBrandCheck,
  },
  Float16Array: numericTypedArrayStatics,
  Float32Array: numericTypedArrayStatics,
  Float64Array: numericTypedArrayStatics,
  Int16Array: numericTypedArrayStatics,
  Int32Array: numericTypedArrayStatics,
  Int8Array: numericTypedArrayStatics,
  Iterator: {
    concat: 'Iterator',
    from: 'Iterator',
    // only `number` - acceptable assumption
    range: { type: 'Iterator', element: 'number' },
    zip: { type: 'Iterator', element: 'Array' },
    zipKeyed: { type: 'Iterator', element: 'Object' },
  },
  JSON: {
    isRawJSON: { type: 'boolean', inert: true },
    rawJSON: 'Object',
    // only `string` - acceptable assumption
    stringify: 'string',
  },
  Map: {
    groupBy: 'Map',
  },
  Math: {
    abs: 'number',
    acos: 'number',
    acosh: 'number',
    asin: 'number',
    asinh: 'number',
    atan: 'number',
    atan2: 'number',
    atanh: 'number',
    cbrt: 'number',
    ceil: 'number',
    clz32: 'number',
    cos: 'number',
    cosh: 'number',
    exp: 'number',
    expm1: 'number',
    f16round: 'number',
    floor: 'number',
    fround: 'number',
    hypot: 'number',
    imul: 'number',
    log: 'number',
    log10: 'number',
    log1p: 'number',
    log2: 'number',
    max: 'number',
    min: 'number',
    pow: 'number',
    random: 'number',
    round: 'number',
    sign: 'number',
    sin: 'number',
    sinh: 'number',
    sqrt: 'number',
    sumPrecise: 'number',
    tan: 'number',
    tanh: 'number',
    trunc: 'number',
  },
  Number: {
    isFinite: { type: 'boolean', inert: true },
    isInteger: { type: 'boolean', inert: true },
    isNaN: { type: 'boolean', inert: true },
    isSafeInteger: { type: 'boolean', inert: true },
    parseFloat: 'number',
    parseInt: 'number',
  },
  Object: {
    assign: { type: 'argument', mutatesArgument: [0] },
    // create: intentionally NOT listed. it returns a NEW object whose [[Prototype]] is arg 0, so the
    // result's instance-method surface is indeterminate - an array-proto result inherits array methods
    // (`Object.create([1]).includes` is live), a plain-object proto does not. a static `Object` hint
    // would wrongly assert "no such methods" and bail those reads to native (ie:11 break); typing it
    // as the arg would lie to `Array.isArray` guards. an absent hint yields an indeterminate return,
    // routing the result to the receiver-dispatching generic helper - correct and guard-clean
    defineProperties: { type: 'argument', mutatesArgument: [0] },
    defineProperty: { type: 'argument', mutatesArgument: [0] },
    entries: { type: 'Array', element: 'Array' },
    freeze: { type: 'argument', inert: true },
    fromEntries: { type: 'Object', exposesArgument: [0] },
    getOwnPropertyDescriptor: { type: 'Object', nullable: true, exposesArgument: [0], observesKeys: 1 },
    getOwnPropertyDescriptors: { type: 'Object', exposesArgument: [0], observesKeys: 'ownKeys' },
    getOwnPropertyNames: { type: 'Array', element: 'string', inert: true, observesKeys: 'ownStrings' },
    getOwnPropertySymbols: { type: 'Array', element: 'symbol', inert: true, observesKeys: 'ownSymbols' },
    getPrototypeOf: { type: 'Object', nullable: true, inert: true },
    groupBy: { type: 'Object', exposesArgument: [0] },
    hasOwn: { type: 'boolean', observesKeys: 1 },
    is: { type: 'boolean', inert: true },
    isExtensible: { type: 'boolean', inert: true },
    isFrozen: { type: 'boolean', inert: true },
    isSealed: { type: 'boolean', inert: true },
    keys: { type: 'Array', element: 'string', inert: true },
    keysLength: { type: 'number', inert: true },
    preventExtensions: { type: 'argument', inert: true },
    seal: { type: 'argument', inert: true },
    setPrototypeOf: { type: 'argument', exposesArgument: [1], inert: true },
    values: 'Array',
  },
  Promise: {
    all: { type: 'Promise', resolved: { type: 'Array', element: 'argument-element' }, usesReceiver: true },
    allKeyed: { type: 'Promise', resolved: 'Object', usesReceiver: true },
    // the settled wrappers are `{ status, value }` records, not the awaited elements, so the
    // element stays undeclared - `argument-element` here would name the input's type for a
    // value that never appears
    allSettled: { type: 'Promise', resolved: 'Array', usesReceiver: true },
    allSettledKeyed: { type: 'Promise', resolved: 'Object', usesReceiver: true },
    any: { type: 'Promise', resolved: 'argument-element', usesReceiver: true },
    race: { type: 'Promise', resolved: 'argument-element', usesReceiver: true },
    // a rejection value is not a resolution: nothing about the argument describes what this
    // settles to
    reject: { type: 'Promise', usesReceiver: true },
    resolve: { type: 'Promise', resolved: 'argument', usesReceiver: true },
    try: { type: 'Promise', resolved: 'argument-return', usesReceiver: true },
    withResolvers: { type: 'Object', usesReceiver: true },
  },
  RangeError: {
    isError: errorBrandCheck,
  },
  ReferenceError: {
    isError: errorBrandCheck,
  },
  Reflect: {
    defineProperty: { type: 'boolean', mutatesArgument: [0] },
    deleteProperty: { type: 'boolean', mutatesArgument: [0] },
    // A data property can return a member of the target; a getter can return its receiver.
    get: { observesKeys: 1, exposesArgument: [0, 2] },
    // only `Object` - acceptable assumption
    getOwnPropertyDescriptor: { type: 'Object', nullable: true, exposesArgument: [0], observesKeys: 1 },
    getPrototypeOf: { type: 'Object', nullable: true, inert: true },
    has: { type: 'boolean', observesKeys: 1 },
    isExtensible: { type: 'boolean', inert: true },
    ownKeys: { type: 'Array', element: ['string', 'symbol'], inert: true, observesKeys: 'ownKeys' },
    preventExtensions: { type: 'boolean', inert: true },
    // 3-arg form mutates target (index 0); 4-arg `Reflect.set(t, k, v, receiver)` routes
    // the write through `target.[[Set]]` and lands on receiver (index 3). flag both - sound
    // over-bail for 3-arg of position-3 (no such arg) and for 4-arg of position-0 (target
    // searched but not written when receiver provided)
    set: { type: 'boolean', mutatesArgument: [0, 3], exposesArgument: [2] },
    setPrototypeOf: { type: 'boolean', exposesArgument: [1], inert: true },
  },
  RegExp: {
    escape: 'string',
  },
  String: {
    cooked: 'string',
    dedent: 'string',
    fromCharCode: 'string',
    fromCodePoint: 'string',
    raw: 'string',
  },
  SuppressedError: {
    isError: errorBrandCheck,
  },
  Symbol: {
    for: 'symbol',
    isRegisteredSymbol: { type: 'boolean', inert: true },
    isWellKnownSymbol: { type: 'boolean', inert: true },
    // not `inert`: core-js's implementation coerces a non-symbol argument into its error message
    keyFor: 'string',
  },
  SyntaxError: {
    isError: errorBrandCheck,
  },
  TypeError: {
    isError: errorBrandCheck,
  },
  URIError: {
    isError: errorBrandCheck,
  },
  URL: {
    canParse: 'boolean',
    // only `URL` - acceptable assumption
    parse: 'URL',
  },
  Uint16Array: numericTypedArrayStatics,
  Uint32Array: numericTypedArrayStatics,
  Uint8Array: {
    ...numericTypedArrayStatics,
    fromBase64: { type: 'TypedArray', element: 'number' },
    fromHex: { type: 'TypedArray', element: 'number' },
  },
  Uint8ClampedArray: numericTypedArrayStatics,
};

// known static type guard methods: a true answer proves the argument is of `type`, a false one that it
// is not - unless the guard is `partial`, true for only part of its type, whose false answer proves nothing
export const staticTypeGuards = {
  AggregateError: {
    isError: 'Error',
  },
  Array: {
    isArray: 'Array',
  },
  Error: {
    isError: 'Error',
  },
  EvalError: {
    isError: 'Error',
  },
  // `NaN` fails `isFinite`, `1.5` fails `isInteger`: a number may come out false from each of them
  Number: {
    isFinite: { type: 'number', partial: true },
    isInteger: { type: 'number', partial: true },
    isNaN: { type: 'number', partial: true },
    isSafeInteger: { type: 'number', partial: true },
  },
  RangeError: {
    isError: 'Error',
  },
  ReferenceError: {
    isError: 'Error',
  },
  SuppressedError: {
    isError: 'Error',
  },
  SyntaxError: {
    isError: 'Error',
  },
  TypeError: {
    isError: 'Error',
  },
  URIError: {
    isError: 'Error',
  },
};
