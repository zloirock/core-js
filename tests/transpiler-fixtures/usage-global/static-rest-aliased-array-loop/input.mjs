// The loop captures its element without changing the stored container (`of` avoids ArrayPattern's `from` mask).
const source = [Array];
let result;
for (const [{ of, ...rest }] of [source]) result = of(1);
export { result };
