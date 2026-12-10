// Chain-assigned nested ternary `foo = cond1 ? (cond2 ? Array : Iterator) : Set` collects all
// three constructors: `foo` escapes to the realm so `Iterator` and `Set` load their full families
// alongside `es.array.from`.
const { from } = foo = cond1 ? (cond2 ? Array : Iterator) : Set;
from([1, 2]);
