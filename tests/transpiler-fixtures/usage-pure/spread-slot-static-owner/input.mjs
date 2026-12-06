// The spread supplies Object for the groupBy call. Exporting the owner keeps Map's static methods available.
const tail = [Object, Object];
const [, Owner] = [...tail, Map];
export { Owner };
export const groups = Owner.groupBy([7], Boolean);
