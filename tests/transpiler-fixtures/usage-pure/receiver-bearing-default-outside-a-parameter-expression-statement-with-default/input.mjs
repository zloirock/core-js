// Dispatch on the selected receiver, including a supplied slot.
// The receiver default runs only when that slot is undefined.
const list = [];
function use() { /* empty */ }
function withDefault({ i2: { includes } = list } = {}) { return includes; }
use(withDefault());
