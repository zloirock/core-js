// Updating a non-polyfilled property on `Map` (`Map.counter++`) still references the `Map`
// constructor and injects its constructor family without over-injecting unrelated statics.
Map.counter++;
