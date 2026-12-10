// Destructure with a default value inside an arrow function body hoists its temporary ref binding
// to the arrow's local scope rather than module scope.
const f = () => { const { includes = fallback } = getArr(); return includes; };
