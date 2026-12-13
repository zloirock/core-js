// Flow object type cast `(x: Date)` proves a non-primitive object so `Object.freeze` needs no polyfill.
Object.freeze((x: Date));
