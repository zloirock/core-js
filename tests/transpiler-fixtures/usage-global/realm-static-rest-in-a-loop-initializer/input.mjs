// The exclusion and the static binding share the loop initializer.
// Keep the binding visible in the loop after destructuring is lowered.
for (const { Array: { from }, ...rest } = globalThis; keepGoing();) use(from, rest);
