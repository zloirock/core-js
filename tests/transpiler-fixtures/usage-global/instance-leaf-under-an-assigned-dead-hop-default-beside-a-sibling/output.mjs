import "core-js/modules/es.array.at";
// An assigned literal supplies the live nested Array receiver (`es.array.at` only);
// the dead string hop default never runs and must not inject `es.string.at`.
let at, zw;
const holder = {
  list: [1, 2]
};
({
  w: {
    y: {
      at
    }
  } = {
    y: 'ab'
  },
  zw
} = {
  w: {
    y: holder.list
  },
  zw: 1
});