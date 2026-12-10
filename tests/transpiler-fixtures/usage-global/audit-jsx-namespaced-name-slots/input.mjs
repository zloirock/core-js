// Namespaced JSX names lower to strings, so neither half references a global (`Symbol`, `Promise`,
// `URL`, `AggregateError` stay uninjected), while bare `<Map />` and `<Set.Sub />` do inject.
export const nsTagNamespace = <Symbol:x y={1} />;
export const nsTagName = <ns:Promise y={2} />;
export const nsAttrNamespace = <Other URL:z={3} />;
export const nsAttrName = <Other z:AggregateError={4} />;

export const referenced = [<Map x={5} />, <Set.Sub y={6} />];
