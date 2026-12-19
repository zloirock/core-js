// String parameter defaults on open callers still accept non-string arguments.
// Global injects both array and string modules; pure uses generic instance dispatch.
export function plain({ at } = 'abc') { return at; }
export function nested({ row: { includes } } = { row: 'abc' }) { return includes; }
