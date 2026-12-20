// Adjacent block comments after `?.` before a property name, computed bracket,
// and optional call arguments preserve every comment and still rewrite each method.
const a = arr?./* a *//* b */at(0);
const b = arr?./* a *//* b */['flatMap'](_ => [_]);
const c = arr?.includes?./* a *//* b */(1);
