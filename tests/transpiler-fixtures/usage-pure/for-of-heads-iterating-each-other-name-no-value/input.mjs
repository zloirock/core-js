// Two `var` heads iterating each other: neither names a concrete value, the walk terminates
// instead of looping, and the `|| Array` selections emit runtime identity guards with live reads.
for (var A of [B]) {
  for (var B of [A]) {
    use((A || Array).from(x), (B || Array).from(x));
  }
}
