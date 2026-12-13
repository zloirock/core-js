// Element type of string array literal narrows `.at(0)` to string so `.includes` injects only `es.string.includes`.
['hello', 'world'].at(0).includes('h');
