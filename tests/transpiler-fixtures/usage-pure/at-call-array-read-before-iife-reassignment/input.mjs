// The at call reads the array before an IIFE assigns a string to its binding.
let x = [];
x.at(-1);
(() => { x = "hello"; })();
