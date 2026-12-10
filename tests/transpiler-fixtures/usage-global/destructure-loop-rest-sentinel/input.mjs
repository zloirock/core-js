// Static rest exclusions in both loop slots read distinct statics so neither slot masks the other.
let from, of, rest, index = 0;
for (({ from, ...rest } = Array); index < 2; index++, ({ of, ...rest } = Array)) {
  use(from([index]), of(index), rest);
}
