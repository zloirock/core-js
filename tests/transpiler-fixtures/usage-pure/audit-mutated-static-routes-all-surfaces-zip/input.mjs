// Method-aware precision: deleting Iterator.from leaves clean sibling Iterator.zip receiver-less.
delete Iterator.from;
export const r5 = Iterator.zip(zs);
