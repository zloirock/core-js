import "core-js/modules/es.string.repeat";
import "core-js/modules/es.string.pad-start";
import "core-js/modules/es.array.at";
import "core-js/modules/es.function.name";
import "core-js/modules/es.string.at";
import "core-js/modules/es.string.includes";
// An arrow whose body is itself a function, an arrow or a class returns that value, and a member
// read off the result needs its polyfill as off any other call.
const handler = prefix => function onClick() {
  return prefix;
};
const lazy = value => () => value;
const model = title => class Model {
  static label = title;
};
const {
  name
} = handler('menu');
use(name.at(0));
use(lazy('a').name.includes('l'));
use(model('b').label.padStart(3));