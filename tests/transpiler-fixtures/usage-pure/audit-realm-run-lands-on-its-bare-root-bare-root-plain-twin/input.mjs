// Bare backed root (`self.window.Number`) collapses the plain realm run onto `_self.Number`.
let b;
export const bareRootPlainTwin = (b = self.window.Number).isInteger(1);
export { b };
