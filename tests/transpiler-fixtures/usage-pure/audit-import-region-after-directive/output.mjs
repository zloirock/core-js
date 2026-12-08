// `'use strict'` directive followed by user `import` followed by user code.
// `var _ref;` lands after the user import, not between the directive and import.
'use strict';

import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
import { something } from './lib.js';
var _ref;
_atMaybeArray(_ref = [something]).call(_ref, -1);