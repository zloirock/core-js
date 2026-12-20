// The empty key belongs to a literal wrapper. The nested static read
// stays native in pure mode, as it does under an ordinary property name.
const box = {
  '': Array
};
export const {
  '': {
    from
  }
} = box;