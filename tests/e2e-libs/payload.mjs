import { isAbsolute, relative } from 'node:path';
import { ROOT, toPosix } from './paths.mjs';

const MIN_CORE_JS_BYTES = 10_000;

function isWorkspaceCoreJsModule(id) {
  if (typeof id !== 'string' || id.startsWith('\0') || !isAbsolute(id)) return false;
  const local = toPosix(relative(ROOT, id));
  const normalized = process.platform === 'win32' ? local.toLowerCase() : local;
  return !normalized.includes('/node_modules/')
    && (normalized.startsWith('packages/core-js/') || normalized.startsWith('packages/core-js-pure/'));
}

// Specifier text survives tree-shaking and legacy copies can carry their own payload.
// Count only rendered workspace polyfills.
export function assertWorkspacePayload({ chunk }, label) {
  const bytes = Object.entries(chunk.modules)
    .filter(([id]) => isWorkspaceCoreJsModule(id))
    .reduce((n, [, module]) => n + module.renderedLength, 0);
  if (bytes < MIN_CORE_JS_BYTES) throw new Error(`${ label }: only ${ bytes }b of workspace core-js reached the bundle`);
}
