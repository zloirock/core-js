import "core-js/modules/es.object.to-string";
import "core-js/modules/es.promise.constructor";
import "core-js/modules/es.promise.catch";
import "core-js/modules/es.promise.finally";
import "core-js/modules/es.promise.resolve";
import "core-js/modules/es.promise.try";
// Destructuring `Promise.try` inside an async arrow adds `es.promise.try` beyond the async Promise set.
async () => {
  const {
    try: run
  } = Promise;
  await run(() => 1);
};