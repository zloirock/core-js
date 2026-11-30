import _Map from "@core-js/pure/actual/map";
// String.raw uses the patch installed through the parameter default. Map.groupBy uses the patch
// installed on the imported Map constructor passed to install, so it needs no separate method import.
function withDefault(ctor = String) {
  ctor.raw = patched;
}
withDefault();
String.raw(src);
function install(target) {
  target.groupBy = patched;
}
install(_Map);
_Map.groupBy(src, it => it);