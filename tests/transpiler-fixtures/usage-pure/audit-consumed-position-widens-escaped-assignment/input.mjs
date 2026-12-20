// Passing the assignment expression to an opaque call (`sink(sink2 = ...)`) escapes the object
// literal, so `this.items.includes(1)` widens to the generic `instance/includes` helper.
const assignedThenHandedOut = {
  items: [1, 2],
  read() {
    return this.items.includes(1);
  }
};
let sink2;
sink(sink2 = assignedThenHandedOut);
