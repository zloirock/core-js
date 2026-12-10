import _getIterator from "@core-js/pure/actual/get-iterator";
// Duplicate and mixed-case entries in `additionalPackages` are deduplicated case-insensitively
// while still teaching the provider to recognize `my-fork` symbol imports.
import iterator from 'my-fork/actual/symbol/iterator';
_getIterator(value);