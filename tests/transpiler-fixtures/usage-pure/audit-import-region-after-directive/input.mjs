// `'use strict'` directive followed by user `import` followed by user code.
// `var _ref;` lands after the user import, not between the directive and import.
'use strict';
import { something } from './lib.js';
[something].at(-1);
