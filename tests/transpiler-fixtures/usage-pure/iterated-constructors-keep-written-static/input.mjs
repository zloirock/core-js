// Every loop alternative receives the patch, including a lowercase loop head.
for (const c of [Array, Map]) c.of = () => "patched";
export const result = Array.of(1);
