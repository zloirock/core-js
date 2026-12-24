// Both the parameter type and the returned argument identify a string.
// The literal also allows body inference to select string at and includes.
function pick<T>(v: Extract<T, string>): typeof v {
  return v;
}
const r = pick<string | number>('a');
r.at(0);
r.includes('x');
