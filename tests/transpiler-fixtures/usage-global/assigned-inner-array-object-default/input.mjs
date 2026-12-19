// A present element supplies the receiver through the inner default.
// The assignment keeps both iterator steps and reads at from the selected element.
let at;
([[{ at } = {}]] = [[[7]]]);
use(at);
