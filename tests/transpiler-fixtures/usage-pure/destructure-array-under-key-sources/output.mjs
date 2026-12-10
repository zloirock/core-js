import _Object$entries from "@core-js/pure/actual/object/entries";
import _Object$fromEntries from "@core-js/pure/actual/object/from-entries";
import _Object$hasOwn from "@core-js/pure/actual/object/has-own";
import _Object$values from "@core-js/pure/actual/object/values";
// A single array level under a key from a call-returned container (declarator, for-of head,
// parameter default) or parameter-filled slot mirrors its pure static; deeper nested arrays
// (`deep`) and containers wrapped in an outer array (`wrapped`) remain native.
const build = () => ({
  k: [Object]
});
const {
  k: [{
    entries: viaCall
  }]
} = (build(), {
  k: [{
    entries: _Object$entries
  }]
});
use(viaCall({}));
for (const {
  k: [{
    values: viaCallHead
  }]
} of [(build(), {
  k: [{
    values: _Object$values
  }]
})]) use(viaCallHead({}));
function viaCallDefault({
  k: [{
    fromEntries
  }]
} = (build(), {
  k: [{
    fromEntries: _Object$fromEntries
  }]
})) {
  return fromEntries([]);
}
use(viaCallDefault());
const wrap = value => ({
  k: [1, value]
});
const {
  k: [, {
    hasOwn: viaArgument
  }]
} = (wrap(Object), {
  k: [, {
    hasOwn: _Object$hasOwn
  }]
});
use(viaArgument({}, 'k'));
const deep = {
  k: [[Object]]
};
const {
  k: [[{
    assign: viaDeep
  }]]
} = deep;
use(viaDeep({}, {}));
const wrapped = [{
  k: [Object]
}];
const [{
  k: [{
    is: viaWrapped
  }]
}] = wrapped;
use(viaWrapped(1, 1));