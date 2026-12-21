// Keep Iterator available inside the array passed to the partial receiver mirror.
// The constructor supplies from, and extra still reads its original value.
const { from, extra } = flag ? [Iterator][0] : Set;
use(from, extra);
