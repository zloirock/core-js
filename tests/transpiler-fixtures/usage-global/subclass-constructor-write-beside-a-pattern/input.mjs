// The inherited Array.of runs before the constructor can replace it.
// Extracting JSON.parse must leave the first call covered on the subclass.
class Bag extends Array {
  constructor(...items) {
    super(...items);
    const { parse } = JSON,
          installed = Bag.of = () => parse('31');
    this.installed = installed;
  }
}
export const result = Bag.of(6)[0];
