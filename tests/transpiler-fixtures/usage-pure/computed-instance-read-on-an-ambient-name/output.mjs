import _at from "@core-js/pure/actual/instance/at";
// Capitalization alone does not establish a non-null receiver.
// A nullish value throws before evaluating the key.
const method = null == Config ? Config[""] : (key(), _at(Config));
use(method);