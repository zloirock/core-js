// Declaration-merged interfaces combine `extends` clauses from every declaration (`Base.items` and `Mixin.meta`).
interface Base { items: number[] }
interface Mixin { meta: string[] }
interface Box extends Base {}
interface Box extends Mixin {}
declare const b: Box;
b.items.at(-1);
b.meta.includes('a');
