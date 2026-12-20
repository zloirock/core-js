// `Object.keys(x).values().chunks(3)` yields `string[]` chunks: `chunk.at(0)` narrows to Array and `.includes('a')` to String.
for (const chunk of Object.keys(x).values().chunks(3)) {
  chunk.at(0).includes('a');
}
