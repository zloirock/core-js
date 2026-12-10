// Chaining `.constructor.toString().at(0)` narrows `.at` to `es.string.at` alongside `to-string`.
[1, 2].constructor.toString().at(0);
