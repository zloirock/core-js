// Object destructuring defaults (`= []`) narrow multi-family `.at` and `.includes` to Array only.
const { items = [] } = config;
items.at(0);
const { foo: bar = [] } = obj;
bar.includes(1);
