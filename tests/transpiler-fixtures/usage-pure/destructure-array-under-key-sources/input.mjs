// A single array level under a key from a call-returned container (declarator, for-of head,
// parameter default) or parameter-filled slot mirrors its pure static; deeper nested arrays
// (`deep`) and containers wrapped in an outer array (`wrapped`) remain native.
const build = () => ({ k: [Object] });
const { k: [{ entries: viaCall }] } = build();
use(viaCall({}));
for (const { k: [{ values: viaCallHead }] } of [build()]) use(viaCallHead({}));
function viaCallDefault({ k: [{ fromEntries }] } = build()) { return fromEntries([]); }
use(viaCallDefault());
const wrap = value => ({ k: [1, value] });
const { k: [, { hasOwn: viaArgument }] } = wrap(Object);
use(viaArgument({}, 'k'));
const deep = { k: [[Object]] };
const { k: [[{ assign: viaDeep }]] } = deep;
use(viaDeep({}, {}));
const wrapped = [{ k: [Object] }];
const [{ k: [{ is: viaWrapped }] }] = wrapped;
use(viaWrapped(1, 1));
