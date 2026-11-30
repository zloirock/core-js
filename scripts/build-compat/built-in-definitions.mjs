import {
  globals,
  statics,
  instance,
} from '../../packages/core-js-compat/src/built-in-definitions.mjs';
import { features } from '../build-entries-and-types/entries-definitions.mjs';
import { staticTemplates } from '../build-entries-and-types/templates.mjs';

const entries = new Set(Object.keys(await fs.readJson('packages/core-js-compat/entries.json')));

const TYPE_HINTS = new Set([
  'common',
  'rest',
  'array',
  'asynciterator',
  'bigint',
  'boolean',
  'date',
  'domcollection',
  'domexception',
  'error',
  'function',
  'iterator',
  'number',
  'object',
  'promise',
  'regexp',
  'string',
  'symbol',
  'url',
  'urlsearchparams',
]);

const VALID_FILTERS = new Set([
  'min-args',
  'arg-is-string',
  'arg-is-object',
]);

function dict() {
  return Object.create(null);
}

function validateFilters(filters) {
  if (!Array.isArray(filters)) throw new Error('filters must be an array');
  for (const filter of filters) {
    if (!Array.isArray(filter) || filter.length < 2) throw new Error(`invalid filter: ${ JSON.stringify(filter) }`);
    const [name, ...args] = filter;
    if (!VALID_FILTERS.has(name)) throw new Error(`unknown filter: ${ name }`);
    for (const arg of args) if (typeof arg != 'number') throw new Error(`filter '${ name }' argument must be a number, got ${ typeof arg }`);
  }
  return filters;
}

function unfoldDependencies(data) {
  if (!data) return;
  const dependencies = typeof data == 'string' ? [data] : data;
  for (const entry of dependencies) if (!entries.has(`full/${ entry }`)) {
    throw new Error(`incorrect dependency: ${ entry }`);
  }
  return dependencies;
}

const VALID_HINT_KEYS = new Set(['dependencies', 'filters', 'guard']);

function unfoldHint(data) {
  if (!data) return;
  const result = dict();
  const { dependencies, filters, guard } = data;
  if (dependencies || filters || guard) {
    for (const key of Object.keys(data)) {
      if (!VALID_HINT_KEYS.has(key)) throw new Error(`unknown hint key: '${ key }'`);
    }
    if (dependencies) result.dependencies = unfoldDependencies(dependencies);
    if (filters) result.filters = validateFilters(filters);
    if (guard) {
      if (!entries.has(`full/${ guard }`)) throw new Error(`incorrect guard: ${ guard }`);
      result.guard = guard;
    }
  } else result.dependencies = unfoldDependencies(data);
  return result;
}

function unfoldMode(data, kind, modeName, entryName) {
  if (!data) return;
  if (kind !== 'instance') return unfoldHint(data);
  const result = dict();
  if (typeof data === 'object' && !Array.isArray(data) && Object.keys(data).some(key => TYPE_HINTS.has(key))) {
    if (!Object.hasOwn(data, 'common') && !Object.hasOwn(data, 'rest')) {
      const nonCommonHintKeys = Object.keys(data).filter(key => TYPE_HINTS.has(key));
      if (nonCommonHintKeys.length > 1) {
        if (modeName === 'pure' || modeName === 'shared') {
          throw new Error(`${ entryName }: pure instance properties with multiple type hints require 'common'`);
        }
        for (const key of nonCommonHintKeys) {
          const value = data[key];
          if (value && typeof value === 'object' && !Array.isArray(value) && value.filters) {
            throw new Error(`${ entryName }: instance properties with type hints with filters require 'common'`);
          }
        }
      }
    }
    for (const [key, value] of Object.entries(data)) {
      if (!TYPE_HINTS.has(key)) throw new Error(`${ entryName }: unknown type hint '${ key }'`);
      if (value) result[key] = unfoldHint(value);
    }
  } else result.common = unfoldHint(data);
  // validate pure instance properties: all dependencies must use /instance/ paths
  if (modeName === 'pure' || modeName === 'shared') {
    for (const [key, hint] of Object.entries(result)) {
      if (!hint?.dependencies?.length) continue;
      if (TYPE_HINTS.has(key)) for (const dep of hint.dependencies) {
        if (!dep.startsWith('instance/') && !dep.includes('/instance/')) {
          throw new Error(`${ entryName }: pure instance '${ key }' dependency must use /instance/ path, got '${ dep }'`);
        }
      }
    }
  }
  return result;
}

function unfoldEntry(data, kind, entryName) {
  if (!data) return;
  const result = dict();
  const { global, pure } = data;
  if (global || pure) {
    result.global = unfoldMode(global, kind, 'global', entryName);
    result.pure = unfoldMode(pure, kind, 'pure', entryName);
  } else {
    result.global = result.pure = unfoldMode(data, kind, 'shared', entryName);
  }
  return result;
}

function unfoldKind(data, kind, receiver) {
  const result = dict();
  for (const [key, value] of Object.entries(data)) {
    if (!value) continue;
    const definition = unfoldEntry(value, kind, key);
    if (receiver) {
      const entry = features[(definition.pure ?? definition.global).dependencies?.[0]];
      if (entry?.name === key && entry.namespace !== receiver && staticTemplates.has(entry.template)) {
        definition.namespace = entry.namespace;
      }
    }
    result[key] = definition;
  }
  return result;
}

const $globals = unfoldKind(globals, 'global');

const $statics = Object.fromEntries(Object.entries(statics).map(([key, value]) => [key, unfoldKind(value, 'static', key)]));

const $instance = unfoldKind(instance, 'instance');

await fs.writeJson('packages/core-js-compat/built-in-definitions.json', {
  globals: $globals,
  statics: $statics,
  instance: $instance,
}, { spaces: '  ' });

echo(chalk.green('built-in-definitions rebuilt'));
