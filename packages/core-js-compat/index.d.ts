import type $compat from './compat.js';
import type getEntriesListForTargetVersion from './get-entries-list-for-target-version.js';
import type getModulesListForTargetVersion from './get-modules-list-for-target-version.js';
import type { ModuleName, Target, TargetVersion } from './shared.js';

type BuiltInDefinitions = {
  globals: { [name: string]: any },
  statics: {[className: string]: {[member: string]: {
    global?: any,
    pure?: any,
    /** Entry namespace, present only when it differs from the receiving constructor. */
    namespace?: string,
  }}},
  instance: { [member: string]: any },
};

type CompatData = {
  [module: ModuleName]: {
    [target in Target]?: TargetVersion
  }
};

/** `element` / `inherit` are resolution directives (defer to the container's element type), not type names */
type ReturnTypeDirective = 'element' | 'inherit';

type ReturnTypeHint = {
  /** the value's type name (`Array`, `string`, `Promise`, ...), or a directive wrapped in object form to carry qualifiers */
  type: string,
  /** container element type, or a resolution directive */
  element?: ReturnTypeHint | ReturnTypeDirective,
  /** the settled inner type (e.g. the value a returned Promise resolves to), or a directive */
  resolved?: ReturnTypeHint | ReturnTypeDirective,
  /** zero-based indices of arguments the method mutates in place (e.g. `[0]` for `Object.assign`) */
  mutatesArgument?: readonly number[],
  /** The standard static method uses its call receiver, e.g. the constructor for Array.from. */
  usesReceiver?: true,
  /** zero-based index of the argument the method returns unchanged (e.g. `0` for `Object.freeze`) */
  returnsArgument?: number,
  /** the spec return admits `undefined` / `null` (`Array#find`, `RegExp#exec`, `Object.getOwnPropertyDescriptor`, ...) */
  nullable?: true,
  /** a type guard true for only part of its `type` (`Number.isFinite` fails `NaN`), so its false answer proves nothing */
  partial?: true,
};

/** a method / property return hint, or a bare resolution directive (`element` for `Array#at`) */
type ReturnTypeHintValue = ReturnTypeHint | ReturnTypeDirective;

// An empty method entry marks a callable whose result and qualifiers are unknown.
type MethodReturnTypeHint = ReturnTypeHintValue | { [K in keyof ReturnTypeHint]?: never };

type InstanceMethodHint = Omit<ReturnTypeHint, 'type'> & {
  /** Omitted when only the method's effects are known. */
  type?: string,
  /** Zero-based position at which the first argument's callback receives the method receiver. */
  readonly callbackReceiverArgument?: number,
  /** 'existing' only copies, moves or removes existing element values. */
  mutatesElements?: true | 'existing',
};

type ConstructorReturnHint = {
  type: string | null,
  element?: ReturnTypeHint | ReturnTypeDirective,
};

type KnownBuiltInReturnTypes = {
  globalMethods: { [method: string]: MethodReturnTypeHint },
  globalProperties: { [property: string]: ReturnTypeHintValue },
  staticMethods: { [className: string]: { [method: string]: MethodReturnTypeHint } },
  staticProperties: { [className: string]: { [property: string]: ReturnTypeHintValue } },
  instanceMethods: { [className: string]: { [method: string]: InstanceMethodHint | ReturnTypeDirective } },
  instanceProperties: { [className: string]: { [property: string]: ReturnTypeHintValue } },
  staticTypeGuards: { [className: string]: { [method: string]: ReturnTypeHintValue } },
  globalProxies: readonly string[],
  nonWritableValueGlobals: readonly string[],
  namespaces: readonly string[],
  constructors: { [name: string]: { new: ConstructorReturnHint, call: ConstructorReturnHint } },
};

declare const ExportedCompatObject: typeof $compat & {
  /** Built-in definitions - globals, static and instance properties mapped to polyfill entry paths */
  builtInDefinitions: BuiltInDefinitions,

  compat: typeof $compat,

  /** Full list compatibility data */
  data: CompatData,

  /** map of modules by `core-js` entry points */
  entries: { [entry_point: string]: readonly ModuleName[] },

  /** The subset of entries which available in the passed `core-js` version */
  getEntriesListForTargetVersion: typeof getEntriesListForTargetVersion,

  /** The subset of modules which available in the passed `core-js` version */
  getModulesListForTargetVersion: typeof getModulesListForTargetVersion,

  /** Known return types for built-in static and instance methods */
  knownBuiltInReturnTypes: KnownBuiltInReturnTypes,

  /** Full list of modules */
  modules: readonly ModuleName[]
};

export default ExportedCompatObject;

export declare const builtInDefinitions: BuiltInDefinitions;
export declare const compat: typeof $compat;
export declare const data: CompatData;
export declare const entries: { [entry_point: string]: readonly ModuleName[] };
export { getEntriesListForTargetVersion, getModulesListForTargetVersion };
export declare const knownBuiltInReturnTypes: KnownBuiltInReturnTypes;
export declare const modules: readonly ModuleName[];
