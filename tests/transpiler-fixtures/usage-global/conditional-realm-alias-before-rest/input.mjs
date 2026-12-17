// The selected alias can hold an absent self. Reject that value
// before evaluating the nested key, even inside an array.
const g = flag ? globalThis : self;
const [{ Promise: { [(effect(), 'all')]: all }, ...rest }] = [g];
use(all, rest);
