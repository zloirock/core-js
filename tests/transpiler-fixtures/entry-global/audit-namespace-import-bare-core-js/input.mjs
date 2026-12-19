// `import * as ns from 'core-js'` does NOT trigger entry-global expansion: entry detection
// only matches bare side-effect imports with no specifiers, leaving namespace imports untouched.
import * as ns from 'core-js';
ns;
Array.from(arr);
