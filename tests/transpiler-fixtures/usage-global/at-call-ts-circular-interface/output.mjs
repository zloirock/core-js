import "core-js/modules/es.array.includes";
import "core-js/modules/es.string.at";
// Circular interface resolves both `name: string` (`es.string.at`) and `children: TreeNode[]` (`es.array.includes`).
interface TreeNode {
  children: TreeNode[];
  name: string;
}
function f(n: TreeNode) {
  n.name.at(0);
  n.children.includes(n);
}