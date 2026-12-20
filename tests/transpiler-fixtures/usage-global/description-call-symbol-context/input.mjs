// `Symbol(x).description` resolves to `string | undefined`, so chaining `.at(0)` narrows strictly
// to `es.string.at` (without `es.array.at`).
Symbol(x).description.at(0);
