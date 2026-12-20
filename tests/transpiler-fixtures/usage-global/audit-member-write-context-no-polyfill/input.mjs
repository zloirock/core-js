// Pure member writes (`=`, destructure LHS/default) inject no prototype method (`findLastIndex`,
// `includes`, `flatMap`), while read-modify-write forms (`+=`, `||=`, `++`) do inject (`flat`, `at`, `findLast`).
obj.findLastIndex = v;
({ a: obj.includes } = src);
({ x: obj.flatMap = 1 } = src);
arr.flat += 1;
arr.at ||= [];
arr.findLast++;
