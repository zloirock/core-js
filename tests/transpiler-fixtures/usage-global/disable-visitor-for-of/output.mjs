import "core-js/modules/es.array.at";
// `core-js-disable-next-line` suppresses the for-of iterator polyfills while the following line stays polyfilled.
// core-js-disable-next-line
for (const x of arr) {}
[1].at(0);