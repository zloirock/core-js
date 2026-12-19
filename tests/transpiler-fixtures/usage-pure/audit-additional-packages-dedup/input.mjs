// Duplicate and mixed-case entries in `additionalPackages` are deduplicated case-insensitively
// while still teaching the provider to recognize `my-fork` symbol imports.
import iterator from 'my-fork/actual/symbol/iterator';
value[iterator]();
