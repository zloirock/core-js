import "core-js/modules/es.string.at";
// The class can name itself in a method without running its field.
// An unrelated element does not construct View, so only string at is needed.
let source;
class View {
  items = source = [7];
  clone() {
    return new View();
  }
  render() {
    return <View />;
  }
}
source = 'abc';
export const element = <Other />;
export const result = source.at(0);