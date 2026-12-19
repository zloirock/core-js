// Later spread `...other` shadows `count: 42` and widens `obj.count`, so `obj.count.at(0)` injects both `es.array.at` and `es.string.at`.
const other = { count: 'hello' };
const obj = { count: 42, ...other };
obj.count.at(0);
