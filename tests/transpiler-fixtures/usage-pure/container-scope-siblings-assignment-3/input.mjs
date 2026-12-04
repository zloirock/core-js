// Both blocks share the var binding. Its first read sees Object before the later reassignment and member
// write.
const out = [];
{
  var shared = { w: Object };
  const { getOwnPropertyNames: viaVarWrittenElsewhere } = shared.w;
  out.push(viaVarWrittenElsewhere);
}
{
  var shared = { w: Array };
  shared.w = Map;
}
export { out };
