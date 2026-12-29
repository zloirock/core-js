import { fileURLToPath } from 'node:url';

// test262-harness reads the segments before the first one with `*` or a `.js` name as literal directories,
// so a pattern with other glob syntax there walks the directory above it, and check-selection.js keeps its files
function walkable(pattern) {
  // minimatch reads backslashes as separators on Windows
  const posix = pattern.split(path.sep).join('/');
  const magic = posix.search(/[(*?[\\{]/);
  if (magic === -1) return pattern;
  const start = posix.lastIndexOf('/', magic) + 1;
  const [segment] = posix.slice(start).split('/', 1);
  return segment.includes('*') || /\.js$/i.test(segment) ? pattern : `${ posix.slice(0, start) }**`;
}

export default function run(patterns, {
  test262Dir = 'node_modules/test262',
  prelude = '../../packages/core-js-bundle/index.js',
} = {}) {
  const preprocessor = patterns.length ? './check-selection.js' : './preprocessor.js';
  const files = patterns.length ? patterns.map(walkable) : [
    `${ test262Dir }/test/built-ins/**/*.js`,
    `${ test262Dir }/test/annexB/built-ins/escape/**/*.js`,
    `${ test262Dir }/test/annexB/built-ins/unescape/**/*.js`,
  ];
  // check-selection.js matches the selected files against the patterns as given
  return $({ env: { ...$.env, TEST262_SELECTION: JSON.stringify(patterns) } })`test262-harness \
    --error-for-failures \
    --threads=${ os.availableParallelism() } \
    --timeout=60000 \
    --host-args="--unhandled-rejections=none" \
    --preprocessor=${ fileURLToPath(new URL(preprocessor, import.meta.url)) } \
    --prelude=${ prelude } \
    --test262-dir=${ test262Dir } \
    -- ${ files } \
  `;
}
