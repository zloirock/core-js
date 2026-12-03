// Appending a fourth argument through the parameter makes Array the receiver
// of the Reflect.set operation. The following read sees the installed method.
function appendReceiver(args) { args.push(Array); }
const args = [Map, 'from', replacement];
appendReceiver((args));
Reflect.set(...args);
export const result = Array.from([1]);
