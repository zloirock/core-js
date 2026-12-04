// The outer const K supplies the at key even though the namespace declares its own K.
const K = 'at';
namespace N {
  const K = 'x';
}
export const r = [1, 2, 3][K](0);
