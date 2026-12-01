// The direct call constructs Lists. The borrowed call looks up from on its own receiver.
class Lists extends Array {
  static make() { return this.from([4]); }
}
const other = { from() { return this === other && 83; } };
export const result = [Lists.make() instanceof Lists, Lists.make.call(other)];
