import _includes from "@core-js/pure/actual/instance/includes";
// Passing the assignment expression to an opaque call (`sink(sink2 = ...)`) escapes the object
// literal, so `this.items.includes(1)` widens to the generic `instance/includes` helper.
const assignedThenHandedOut = {
  items: [1, 2],
  read() {
    var _ref;
    return _includes(_ref = this.items).call(_ref, 1);
  }
};
let sink2;
sink(sink2 = assignedThenHandedOut);