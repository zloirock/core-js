import "core-js/modules/es.string.at";
// Explicit include forces `es.string.at` on a target that already supports it,
// while exclude suppresses `es.array.to-reversed` that the target still lacks.
'str'.at(-1);
[].toReversed();