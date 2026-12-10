// Bare backed root (`self.window.Number`) folds onto `_self.Number` and erases the dead `?.`.
let a;
export const bareRootReadThrough = (a = self.window.Number)?.isInteger(1);
export { a };
