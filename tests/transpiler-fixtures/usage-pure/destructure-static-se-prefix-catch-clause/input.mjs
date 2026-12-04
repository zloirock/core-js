// The setup callback destructures flat in a catch clause. Preserve that nested lookup when extracting
// Array.from after the sequence prefix.
const { from } = (setup(() => { try { run(); } catch ({ flat }) { flat([1]); } }), Array);
from([1, 2, 3]);
