// A for-of head over call elements pairs each element's slot value: the alias holds the slot,
// nested claims mirror the callee's literal, and a head over two elements claims both constructors.
const headed = () => ({ a: Object });
for (const { a: viaHead } of [headed()]) use(viaHead.is(5, 5));
const headedDeep = () => ({ n: Array });
for (const { n: { of: viaHeadDeep } } of [headedDeep()]) use(viaHeadDeep(6));
const built = () => ({ a: Map });
for (const { a: { groupBy: viaTwoElements } } of [(() => ({ a: Object }))(), built()]) use(viaTwoElements([1], x => x));
