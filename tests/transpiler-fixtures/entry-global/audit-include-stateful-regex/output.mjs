// Stateful regex (`/g`) in `include` is normalized so `lastIndex` does not leak; under
// `chrome: 135`, `es.array.at` emits only because the normalized `include` pattern matches it.
import "core-js/modules/es.array.at";