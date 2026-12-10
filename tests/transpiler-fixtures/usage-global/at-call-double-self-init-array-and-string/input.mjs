// Self-initialized `var a = a || []` narrows `.at` to Array and `var b = b || ""` narrows `.includes` to String.
var a = a || [];
var b = b || "";
a.at(0);
b.includes("x");
