// Different element values (`[Object]` vs `[userObj]`) in a `for-of` array refuse a single-receiver
// mirror and keep `freeze` native.
for (const {
  w: [{
    freeze: viaOtherValue
  }]
} of [{
  w: [Object]
}, {
  w: [userObj]
}]) viaOtherValue;