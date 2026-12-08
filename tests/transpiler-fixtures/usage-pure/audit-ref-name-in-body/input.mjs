// User-owned `_ref2` referenced in a catch body forces the second destructured catch
// binding to skip `_ref2` and allocate `_ref3` instead.
const _ref2 = 'user-owned';
try {} catch ({ at }) {
  console.log(_ref2);
  at(0);
}
try {} catch ({ includes }) {
  console.log(_ref2);
  includes(0);
}
