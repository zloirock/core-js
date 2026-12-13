// `Iterator.range().toArray().at(0)` narrows to number, so direct chained `.includes(1)` injects no array/string polyfill.
Iterator.range(0, 10).toArray().at(0).toFixed(2);
Iterator.range(0, 10).toArray().at(0).includes(1);
