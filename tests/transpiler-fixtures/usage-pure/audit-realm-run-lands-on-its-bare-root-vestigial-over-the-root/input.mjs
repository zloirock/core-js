// A vestigial `?.` standing directly on the backed root `self` erases as the run lands on `_self.Number`.
let d;
export const vestigialOverTheRoot = (d = self?.window.Number)?.isInteger(1);
export { d };
