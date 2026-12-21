// Only Array supplies the built-in from. An unknown sibling still reads the selected object.
for (const { Array: { from }, [key]: value } = flag ? globalThis : user; ready(); ) use(from, value);
