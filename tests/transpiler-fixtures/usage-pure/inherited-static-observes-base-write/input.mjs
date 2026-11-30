// The inherited getter runs with the constructor that reads it, including after a write on Error.
Object.defineProperty(Error, 'isError', {
  get() {
    return this === RangeError ? () => 7 : () => 3;
  },
});
export const result = [RangeError.isError(0), TypeError.isError(0)];
