// Each computed method name resolves where it was assigned. The block supplies at for written, and the outer
// binding supplies flat for outer.
const writeSide = 'copyWithin';
let written;
{
  const writeSide = 'at';
  written = writeSide;
}
export const viaWritten = list => list[written]();
const readSide = 'flat';
let outer;
outer = readSide;
let viaOuter;
{
  const readSide = 'findLast';
  viaOuter = list => list[outer]();
}
export { viaOuter };
