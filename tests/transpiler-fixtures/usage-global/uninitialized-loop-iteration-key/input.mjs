// A loop declaration without an initializer still receives each iterable value (`of` avoids for-of's `from` mask).
for (let key of ["of"]) use(Array[key]);
