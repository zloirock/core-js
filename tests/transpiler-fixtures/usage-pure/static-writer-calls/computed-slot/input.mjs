// A constant computed key carries Object into the box. Only the taken branch installs the custom static.
export function read(flag) {
  const key = 'O';
  const box = {};
  box[key] = Object;
  if (flag) box[key].groupBy = () => 81;
  return Object.groupBy('a', String);
}
