import dedent from 'dedent';

const { basename } = path;

function importInternal(module, level) {
  return `require('${ level ? '../'.repeat(level) : './' }internals/${ module }');`;
}

function importModule(module, level) {
  return `require('${ level ? '../'.repeat(level) : './' }modules/${ module }');`;
}

function importModules({ modules, level }) {
  return modules.map(module => importModule(module, level)).join('\n');
}

function buildCoreJSTypeName(namespace, name) {
  return `CoreJS.${ namespace }${ name.charAt(0).toUpperCase() + name.slice(1) }`;
}

function buildSelfForNamespace(namespace, prefix, mutable) {
  const ns = mutable ? namespace : getSelfNamespace(namespace);
  return `${ prefix && ns === 'AsyncIterator' ? prefix : '' }${ ns }${ getCommonGenericsForNamespace(ns) }`;
}

function buildModulePath({ entry, packageName }) {
  return entry ? `${ packageName }${ entry }` : packageName.slice(0, -1);
}

function isAllowedFunctionName(name) {
  try {
    // eslint-disable-next-line no-new-func -- safe
    Function(`function ${ name }() { /* empty */ }`);
    return true;
  } catch {
    return false;
  }
}

const namespacesWithTwoGeneric = new Set(['Map', 'ReadonlyMap', 'WeakMap']);

const namespacesWithOneGeneric = new Set([
  'Array',
  'ReadonlyArray',
  'Set',
  'ReadonlySet',
  'WeakSet',
  'Promise',
  'Iterator',
  'AsyncIterator',
]);

const namespacesWithReadonlyClass = new Set(['Array', 'Set', 'Map']);

function getSelfNamespace(namespace) {
  if (namespacesWithReadonlyClass.has(namespace)) {
    return `Readonly${ namespace }`;
  }

  return namespace;
}

function getGenericsForNamespace(namespace) {
  if (namespace === 'WeakMap') {
    return '<K extends WeakKey, V>';
  }
  if (namespace === 'WeakSet') {
    return '<T extends WeakKey>';
  }
  if (namespacesWithTwoGeneric.has(namespace)) {
    return '<K, V>';
  }
  if (namespacesWithOneGeneric.has(namespace)) {
    return '<T>';
  }
  return '';
}

function getAnyGenericsForNamespace(namespace) {
  if (namespacesWithTwoGeneric.has(namespace)) {
    return '<any, any>';
  }
  if (namespacesWithOneGeneric.has(namespace)) {
    return '<any>';
  }
  return '';
}

function getCommonGenericsForNamespace(namespace) {
  if (namespacesWithTwoGeneric.has(namespace)) {
    return '<K, V>';
  }
  if (namespacesWithOneGeneric.has(namespace)) {
    return '<T>';
  }
  return '';
}

function getCustomGenerics(count) {
  const names = ['T', 'R', 'U'];
  return `<${ names.slice(0, count).join(', ') }>`;
}

export const wrapEntryInStrict = template => `'use strict';\n${ template }\n`;

// The polyfill replaces the native method or an empty prototype slot, missing or `undefined`. An
// `undefined` defined below the prototype, own or inherited, is the user's value - unless the slot
// itself holds `undefined`: a key defined on the prototype hides whether anything below shadows it
function buildMissingMethodCheck(name, prototype) {
  return `!('${ name }' in it) || ('${ name }' in ${ prototype } && ${ prototype }.${ name } === undefined)`;
}

function instanceTypes(p) {
  return dedent`
    declare module '${ buildModulePath(p) }' {
      const method: (arg: NonNullable<any>) => any;
      export = method;
    }
  `;
}

export const $justImport = p => ({
  entry: dedent`
    ${ importModules(p) }
  `,
  types: '',
});

export const $prototype = p => ({
  entry: dedent`
    ${ importModules(p) }
    
    var getBuiltInPrototypeMethod = ${ importInternal('get-built-in-prototype-method', p.level) }
  
    module.exports = getBuiltInPrototypeMethod('${ p.namespace }', '${ p.name }');
  `,
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      type methodType${ getGenericsForNamespace(p.namespace) } = ${ p.prefix ?? '' }${ p.namespace }${ getCommonGenericsForNamespace(p.namespace) }['${ p.name }'];
      const method: methodType${ getAnyGenericsForNamespace(p.namespace) };
      export = method;
    }
  `,
});

export const $prototypeIterator = p => ({
  entry: dedent`
    ${ importModules(p) }
    
    var getIteratorMethod = ${ importInternal('get-iterator-method', p.level) }
  
    module.exports = getIteratorMethod(${ p.namespace }());
  `,
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      const method: typeof ${ p.prefix ?? '' }${ p.namespace }.prototype[typeof Symbol.iterator];
      export = method;
    }
  `,
});

export const $uncurried = p => ({
  entry: dedent`
    ${ importModules(p) }
  
    var entryUnbind = ${ importInternal('entry-unbind', p.level) }
  
    module.exports = entryUnbind('${ p.namespace }', '${ p.name }');
  `,
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      type method${ getGenericsForNamespace(p.namespace) } = ${ p.prefix ?? '' }${ p.namespace }${ getCommonGenericsForNamespace(p.namespace) }['${ p.name }'];
      const resultMethod: ${ getGenericsForNamespace(p.namespace) }(self: ${ buildSelfForNamespace(p.namespace, p.prefix, p.mutable) }, ...args: Parameters<method${ getCommonGenericsForNamespace(p.namespace) }>) => ReturnType<method${ getCommonGenericsForNamespace(p.namespace) }>;
      export = resultMethod;
    }
  `,
});

export const $uncurriedWithCustomType = p => ({
  entry: dedent`
    ${ importModules(p) }
  
    var entryUnbind = ${ importInternal('entry-unbind', p.level) }
  
    module.exports = entryUnbind('${ p.namespace }', '${ p.name }');
  `,
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      const resultMethod: ${ getCustomGenerics(p.genericsCount) }(self: ${ buildSelfForNamespace(p.namespace, p.prefix, p.mutable) }, ...args: Parameters<${ buildCoreJSTypeName(p.namespace, p.name) }${ getCustomGenerics(p.genericsCount) }>) => ReturnType<${ buildCoreJSTypeName(p.namespace, p.name) }${ getCustomGenerics(p.genericsCount) }>;
      export = resultMethod;
    }
  `,
});

export const $uncurriedIterator = p => ({
  entry: dedent`
    ${ importModules(p) }
  
    var uncurryThis = ${ importInternal('function-uncurry-this', p.level) }
    var getIteratorMethod = ${ importInternal('get-iterator-method', p.level) }
  
    module.exports = uncurryThis(getIteratorMethod(${ p.namespace }()));
  `,
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      type method${ getGenericsForNamespace(p.namespace) } = ${ p.namespace }${ getGenericsForNamespace(p.namespace) }[typeof Symbol.iterator];
      const resultMethod: ${ getGenericsForNamespace(p.namespace) }(self: ${ p.namespace }${ getCommonGenericsForNamespace(p.namespace) }, ...args: Parameters<method${ getCommonGenericsForNamespace(p.namespace) }>) => ReturnType<method${ getCommonGenericsForNamespace(p.namespace) }>;
      export = resultMethod;
    }
  `,
});

export const $static = p => ({
  entry: dedent`
    ${ importModules(p) }
    
    var getBuiltInStaticMethod = ${ importInternal('get-built-in-static-method', p.level) }
  
    module.exports = getBuiltInStaticMethod('${ p.namespace }', '${ p.name }');
  `,
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      const method: ${ p.prefix && p.pureEntryType || `typeof ${ p.prefix ?? '' }${ p.namespace }.${ p.name }` };
      export = method;
    }
  `,
});

// the wrapper declares the method's own `length` in parameters and passes them on. a method whose rest
// parameter lies past that `length` (`Promise.try(fn, ...args)`) says so in its definition (`rest`), and only
// its wrapper forwards whatever else a call carries - dropping that tail would change the call, and checking
// for it would cost every other wrapper on every call
export const $staticWithContext = p => {
  const named = isAllowedFunctionName(p.name);
  const arity = globalThis?.[p.namespace]?.[p.name]?.length ?? p.arity;
  const args = Array(arity).fill().map((_, i) => `arg${ i }`).join(', ');
  return {
    entry: dedent`
      ${ importModules(p) }
      
      var getBuiltIn = ${ importInternal('get-built-in', p.level) }
      var getBuiltInStaticMethod = ${ importInternal('get-built-in-static-method', p.level) }
      var isCallable = ${ importInternal('is-callable', p.level) }
      var call = ${ importInternal('function-call', p.level) }${ p.rest ? `\n      var apply = ${ importInternal('function-apply', p.level) }` : '' }
    
      var method = getBuiltInStaticMethod('${ p.namespace }', '${ p.name }');
    
      module.exports = ${ named ? `function ${ p.name }` : `{ ${ p.name }: function ` }(${ args }) {
        var context = isCallable(this) ? this : getBuiltIn('${ p.namespace }');
        return ${ p.rest ? `arguments.length > ${ arity } ? apply(method, context, arguments) : call(method, context` : 'call(method, context' }${ arity ? `, ${ args }` : '' });
      }${ named ? '' : ` }.${ p.name }` };
    `,
    types: dedent`
      declare module '${ buildModulePath(p) }' {
        const method: typeof ${ p.prefix ?? '' }${ p.namespace }.${ p.name };
        export = method;
      }
    `,
  };
};

export const $patchableStatic = p => {
  const arity = globalThis?.[p.namespace]?.[p.name]?.length ?? p.arity;
  const args = Array(arity).fill().map((_, i) => `arg${ i }`).join(', ');
  return {
    entry: dedent`
      ${ importModules(p) }
    
      var getBuiltInStaticMethod = ${ importInternal('get-built-in-static-method', p.level) }
      var call = ${ importInternal('function-call', p.level) }
    
      module.exports = function ${ isAllowedFunctionName(p.name) ? p.name : '' }(${ args }) {
        return call(getBuiltInStaticMethod('${ p.namespace }', '${ p.name }'), this${ arity ? `, ${ args }` : '' });
      };
    `,
    types: dedent`
      declare module '${ buildModulePath(p) }' {
        const method: typeof ${ p.prefix ?? '' }${ p.namespace }.${ p.name };
        export = method;
      }
    `,
  };
};

export const staticTemplates = new Set([$static, $staticWithContext, $patchableStatic]);

export const $namespace = p => ({
  entry: dedent`
    ${ importModules(p) }
  
    var path = ${ importInternal('path', p.level) }
  
    module.exports = path.${ p.name };
  `,
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      const namespace: ${ p.prefix && p.pureType || `typeof ${ p.prefix ?? '' }${ p.typeName ?? p.name }` };
      export = namespace;
    }
  `,
});

export const $helper = p => ({
  entry: dedent`
    ${ importModules(p) }
  
    var $export = ${ importInternal(p.helper, p.level) }
  
    module.exports = $export;
  `,
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      const helper: ${ p.type ?? '(arg: NonNullable<any>) => any' };
      export = helper;
    }
  `,
});

export const $globalNamespace = p => ({
  entry: dedent`
    ${ importModules(p) }
  
    var globalThis = ${ importInternal('global-this', p.level) }

    module.exports = globalThis.${ p.name };
  `,
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      const namespace: typeof ${ p.prefix ?? '' }${ p.typeName ?? p.name };
      export = namespace;
    }
  `,
});

export const $path = p => ({
  entry: dedent`
    ${ importModules(p) }
  
    var path = ${ importInternal('path', p.level) }
  
    module.exports = path;
  `,
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      const path: ${ p.prefix ? p.pureType : 'typeof globalThis' };
      export = path;
    }
  `,
});

export const $instanceArray = p => ({
  entry: dedent`
    var isPrototypeOf = ${ importInternal('object-is-prototype-of', p.level) }
    var arrayMethod = require('${ '../'.repeat(p.level - 1) }array/prototype/${ basename(p.entry) }');

    var ArrayPrototype = Array.prototype;
    var nativeArrayMethod = ArrayPrototype.${ p.name };

    module.exports = function (it) {
      var ownProperty = it.${ p.name };
      if (it === ArrayPrototype || (isPrototypeOf(ArrayPrototype, it) && (ownProperty === undefined
        ? ${ buildMissingMethodCheck(p.name, 'ArrayPrototype') }
        : ownProperty === nativeArrayMethod))) return arrayMethod;
      return ownProperty;
    };
  `,
  types: instanceTypes(p),
});

export const $instanceNumber = p => ({
  entry: dedent`
    var isPrototypeOf = ${ importInternal('object-is-prototype-of', p.level) }
    var numberMethod = require('${ '../'.repeat(p.level - 1) }number/prototype/${ basename(p.entry) }');

    var NumberPrototype = Number.prototype;
    var nativeNumberMethod = NumberPrototype.${ p.name };

    module.exports = function (it) {
      var ownProperty = it.${ p.name };
      if (typeof it == 'number' || it === NumberPrototype
        || (isPrototypeOf(NumberPrototype, it) && (ownProperty === undefined
          ? ${ buildMissingMethodCheck(p.name, 'NumberPrototype') }
          : ownProperty === nativeNumberMethod))) return numberMethod;
      return ownProperty;
    };
  `,
  types: instanceTypes(p),
});

export const $instanceString = p => ({
  entry: dedent`
    var isPrototypeOf = ${ importInternal('object-is-prototype-of', p.level) }
    var stringMethod = require('${ '../'.repeat(p.level - 1) }string/prototype/${ basename(p.entry) }');

    var StringPrototype = String.prototype;
    var nativeStringMethod = StringPrototype.${ p.name };

    module.exports = function (it) {
      var ownProperty = it.${ p.name };
      if (typeof it == 'string' || it === StringPrototype
        || (isPrototypeOf(StringPrototype, it) && (ownProperty === undefined
          ? ${ buildMissingMethodCheck(p.name, 'StringPrototype') }
          : ownProperty === nativeStringMethod))) return stringMethod;
      return ownProperty;
    };
  `,
  types: instanceTypes(p),
});

// A DOM collection always gets the array method - an own value on a collection instance, `undefined`
// or a function, is deliberately not consulted, unlike the dispatchers that check the prototype
function instanceDOMIterableEntry(p, arrayMethodExpr) {
  return dedent`
    ${ importInternal('dom-iterables-set-to-string-tag', p.level) }
    ${ importModules(p) }

    var classof = ${ importInternal('classof', p.level) }
    var hasOwn = ${ importInternal('has-own-property', p.level) }

    var arrayMethod = ${ arrayMethodExpr };

    var DOMIterables = {
      DOMTokenList: true,
      HTMLCollection: true,
      NodeList: true,
    };

    module.exports = function (it) {
      var ownProperty = it.${ p.name };
      if (hasOwn(DOMIterables, classof(it))) return arrayMethod;
      return ownProperty;
    };
  `;
}

export const $instanceDOMIterable = p => ({
  entry: instanceDOMIterableEntry(p, `require('${ '../'.repeat(p.level - 1) }array/prototype/${ basename(p.entry) }')`),
  types: instanceTypes(p),
});

export const $instanceDOMIterableFromNative = p => ({
  entry: instanceDOMIterableEntry(p, `Array.prototype.${ p.name }`),
  types: instanceTypes(p),
});

export const $instanceArrayString = p => ({
  entry: dedent`
    var isPrototypeOf = ${ importInternal('object-is-prototype-of', p.level) }
    var arrayMethod = require('${ '../'.repeat(p.level - 1) }array/prototype/${ basename(p.entry) }');
    var stringMethod = require('${ '../'.repeat(p.level - 1) }string/prototype/${ basename(p.entry) }');

    var ArrayPrototype = Array.prototype;
    var StringPrototype = String.prototype;
    var nativeArrayMethod = ArrayPrototype.${ p.name };
    var nativeStringMethod = StringPrototype.${ p.name };

    module.exports = function (it) {
      var ownProperty = it.${ p.name };
      if (it === ArrayPrototype || (isPrototypeOf(ArrayPrototype, it) && (ownProperty === undefined
        ? ${ buildMissingMethodCheck(p.name, 'ArrayPrototype') }
        : ownProperty === nativeArrayMethod))) return arrayMethod;
      if (typeof it == 'string' || it === StringPrototype
        || (isPrototypeOf(StringPrototype, it) && (ownProperty === undefined
          ? ${ buildMissingMethodCheck(p.name, 'StringPrototype') }
          : ownProperty === nativeStringMethod))) return stringMethod;
      return ownProperty;
    };
  `,
  types: instanceTypes(p),
});

// The DOM gate trusts `classof`: a primitive whose prototype forges a collection's @@toStringTag
// passes it and throws on the `in` check - left unguarded on purpose
export const $instanceArrayDOMIterable = p => ({
  entry: dedent`
    ${ importInternal('dom-iterables-set-to-string-tag', p.level) }
    ${ importModules(p) }

    var classof = ${ importInternal('classof', p.level) }
    var hasOwn = ${ importInternal('has-own-property', p.level) }
    var isPrototypeOf = ${ importInternal('object-is-prototype-of', p.level) }
    var arrayMethod = require('${ '../'.repeat(p.level - 1) }array/prototype/${ basename(p.entry) }');

    var ArrayPrototype = Array.prototype;
    var nativeArrayMethod = ArrayPrototype.${ p.name };

    var DOMIterables = {
      DOMTokenList: true,
      NodeList: true,
    };

    module.exports = function (it) {
      var ownProperty = it.${ p.name };
      if (it === ArrayPrototype || ((isPrototypeOf(ArrayPrototype, it)
        || hasOwn(DOMIterables, classof(it))) && (ownProperty === undefined
          ? ${ buildMissingMethodCheck(p.name, 'ArrayPrototype') }
          : ownProperty === nativeArrayMethod))) return arrayMethod;
      return ownProperty;
    };
  `,
  types: instanceTypes(p),
});

export const $instanceRegExpFlags = p => ({
  entry: dedent`
    ${ importModules(p) }

    var isPrototypeOf = ${ importInternal('object-is-prototype-of', p.level) }
    var hasOwn = ${ importInternal('has-own-property', p.level) }
    var flags = require('${ '../'.repeat(p.level - 1) }regexp/flags');

    var RegExpPrototype = RegExp.prototype;

    module.exports = function (it) {
      return (it === RegExpPrototype || (isPrototypeOf(RegExpPrototype, it) && !hasOwn(it, 'flags'))) ? flags(it) : it.flags;
    };
  `,
  types: instanceTypes(p),
});

export const $instanceFunctionName = p => ({
  entry: dedent`
    ${ importModules(p) }

    var isCallable = ${ importInternal('is-callable', p.level) }
    var hasOwn = ${ importInternal('has-own-property', p.level) }
    var getName = require('${ '../'.repeat(p.level - 1) }function/name');

    module.exports = function (it) {
      return (isCallable(it) && !hasOwn(it, 'name')) ? getName(it) : it.name;
    };
  `,
  types: instanceTypes(p),
});

export const $proposal = p => ({
  entry: dedent`
    // proposal stage: ${ p.stage }
    // ${ p.link }
    ${ importModules(p) }
  `,
  types: '',
});

export const $typeDummy = p => ({
  entry: '',
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      const method: any;
      export = method;
    }
  `,
});

export const $functionWithCustomType = p => ({
  entry: '',
  types: dedent`
    declare module '${ buildModulePath(p) }' {
      const resultFunction: typeof ${ buildCoreJSTypeName('', p.name) };
      export = resultFunction;
    }
  `,
});
