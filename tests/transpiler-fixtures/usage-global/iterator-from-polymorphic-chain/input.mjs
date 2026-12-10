// Iterator.from on a known Array chain (`[1, 2, 3].map(f).filter(g)`) avoids async-iterator fallback;
// trailing `.toArray().at(0)` proves the Iterator helper chain returns an Array (`es.array.at` only).
Iterator.from([1, 2, 3].map(f).filter(g)).take(5).toArray().at(0);
