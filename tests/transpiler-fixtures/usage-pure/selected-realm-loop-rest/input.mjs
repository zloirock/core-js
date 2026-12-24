// The selected constructor supplies from before the remaining getters run.
// The rest copy excludes Array without reading it again.
for (const { Array: { from }, ...rest } = user || globalThis; ready(); ) use(from, rest);
