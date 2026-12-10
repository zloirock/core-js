// Abstract property, accessor and method (`TSAbstractPropertyDefinition`, `TSAbstractAccessorProperty`,
// `TSAbstractMethodDefinition` in oxc) must map to their class-member counterparts so member-type
// resolution narrows `c.items.at(0)`, `c.tags.includes(1)`, and `c.make().at(0)` to Array helpers.
abstract class Container {
  abstract items: string[];
  abstract accessor tags: number[];
  abstract make(): string[];
}
declare const c: Container;
export const r1 = c.items.at(0);
export const r2 = c.tags.includes(1);
export const r3 = c.make().at(0);
