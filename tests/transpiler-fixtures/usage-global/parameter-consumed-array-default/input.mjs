// A named array parameter consumes the supplied element or its own Array default (`of` avoids ArrayPattern's `from` mask).
// Every known call needs an extraction; custom methods retain their identity.
function read([{ of } = Array]) { return of; }
function ownOf(value) { return value; }
read([Array])(1);
read([Array])(2);
read([])(3);
read([undefined])(4);
read([{ of: ownOf }])(5);
