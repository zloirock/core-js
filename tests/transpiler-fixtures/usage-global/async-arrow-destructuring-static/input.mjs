// Destructuring `Promise.try` inside an async arrow adds `es.promise.try` beyond the async Promise set.
async () => { const { try: run } = Promise; await run(() => 1); }
