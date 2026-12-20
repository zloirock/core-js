import "core-js/modules/es.string.at";
// Destructuring default `= ''` supplies the string type when the source object lacks `name`.
const {
  name = ''
} = {};
name.at(0);