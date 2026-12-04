// The call reads the original alias before the following reassignment. Resolve the static at the read site.
var P = Promise;
P.allSettled([]);
P = Object;
