// `[1, 2, 3].filter(...)` narrows to Array and emits `es.array.index-of` on Firefox 46.
[1, 2, 3].filter(x => x > 0).indexOf(2);
