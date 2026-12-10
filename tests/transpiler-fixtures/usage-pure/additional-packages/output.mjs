import _getIterator from "@core-js/pure/actual/get-iterator";
// `additionalPackages` teaches the provider to recognize `my-core-js` imports as core-js well-known symbols.
import iterator from 'my-core-js/actual/symbol/iterator';
_getIterator(value);