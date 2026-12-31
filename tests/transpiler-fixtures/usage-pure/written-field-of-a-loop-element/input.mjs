// The loop can read either the original Map or a replacement written to its indexed field.
// Guard the static call in pure. A for-in head has no element to follow: the length belongs
// to the string key.
export function group(flag, other, items, pick) {
  for (const box of [[{ C: Map }]]) {
    if (flag) box[0].C = other;
    use(box[0].C.groupBy(items, pick));
  }
}

export function lengths(object) {
  for (var { length: size } in object) use(size.toFixed(2));
}
