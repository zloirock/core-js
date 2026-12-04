// Reassigning the root supplies user-defined Object.keys and Array.from. The pattern reads those replacements.
let hits = 0;
let moved = {
  Object,
  Array
};
moved = {
  Object: {
    keys: () => 'user'
  },
  Array: {
    from: () => 'user'
  }
};
let movedBind, movedFrom;
({
  Object: {
    keys: {
      [(hits++, 'bind')]: movedBind
    }
  },
  Array: {
    [(hits++, 'from')]: movedFrom
  }
} = moved);
export const rewritten = [typeof movedBind, movedFrom()];