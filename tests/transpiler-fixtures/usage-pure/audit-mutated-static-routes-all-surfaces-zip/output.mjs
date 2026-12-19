import _Iterator from "@core-js/pure/actual/iterator";
import _Iterator$zip from "@core-js/pure/actual/iterator/zip";
// Method-aware precision: deleting Iterator.from leaves clean sibling Iterator.zip receiver-less.
delete _Iterator.from;
export const r5 = _Iterator$zip(zs);