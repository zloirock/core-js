// `Float32Array.from().at(0)` narrows to number, so direct chained `.includes(1)` injects no array/string polyfill.
Float32Array.from(arr).at(0).toFixed(2);
Float32Array.from(arr).at(0).includes(1);
