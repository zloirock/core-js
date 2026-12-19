// Assigning an object literal to a local variable without handing out the assignment result keeps
// `this.slots` unescaped, so `.includes(1)` stays narrowed to `array/instance/includes`.
const assignedThenDropped = {
  slots: [1, 2],
  read() {
    return this.slots.includes(1);
  }
};
let sink1;
sink1 = assignedThenDropped;
