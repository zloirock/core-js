// The field read passes Object to the local writer, so the subsequent call sees its custom result.
function put(x) {
  x.groupBy = () => 81;
}
const box = {
  C: Object
};
put(box.C);
export const result = Object.groupBy('a', String);