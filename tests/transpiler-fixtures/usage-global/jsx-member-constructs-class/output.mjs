import "core-js/modules/es.array.at";
import "core-js/modules/es.string.at";
// Reading a JSX member can invoke a getter that constructs the class.
// Its instance field replaces the string, so at must cover arrays too.
let source = '';
class View {
  items = source = [7, 2];
  static get Component() {
    const view = new this();
    return () => view.items[1];
  }
}
source = 'abc';
export const element = <View.Component />;
export const result = source.at(0);