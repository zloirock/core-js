import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// The receiver carries an inline comment before the computed at key. Usage-global preserves that comment and
// loads the method dependencies.
arr /* receiver */[effect(), "at"](0);