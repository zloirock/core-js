import "core-js/modules/es.array.at";
// Both assignments must stay inside the unbraced branch.
// The computed key runs once before either binding is set.
let id, method;
if (enabled) ({
  id,
  profile: {
    at: method
  }
} = {
  id: 1,
  profile: [1],
  [(observe(), 'other')]: [7]
});
use(id, method);