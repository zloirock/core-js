import "core-js/modules/es.object.to-string";
import "core-js/modules/es.array.from";
import "core-js/modules/es.global-this";
import "core-js/modules/es.string.iterator";
// Only Array supplies the built-in from. An unknown sibling still reads the selected object.
for (const {
  Array: {
    from
  },
  [key]: value
} = flag ? globalThis : user; ready();) use(from, value);