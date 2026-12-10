// An alias chain exceeding MAX_DEPTH (64) hits the depth guard and degrades cleanly to generic `.at`.
function getArr(): number[] { return []; }
const a0 = getArr, a1 = a0, a2 = a1, a3 = a2, a4 = a3, a5 = a4, a6 = a5, a7 = a6, a8 = a7, a9 = a8, a10 = a9;
const a11 = a10, a12 = a11, a13 = a12, a14 = a13, a15 = a14, a16 = a15, a17 = a16, a18 = a17, a19 = a18, a20 = a19, a21 = a20;
const a22 = a21, a23 = a22, a24 = a23, a25 = a24, a26 = a25, a27 = a26, a28 = a27, a29 = a28, a30 = a29, a31 = a30, a32 = a31;
const a33 = a32, a34 = a33, a35 = a34, a36 = a35, a37 = a36, a38 = a37, a39 = a38, a40 = a39, a41 = a40, a42 = a41, a43 = a42;
const a44 = a43, a45 = a44, a46 = a45, a47 = a46, a48 = a47, a49 = a48, a50 = a49, a51 = a50, a52 = a51, a53 = a52, a54 = a53;
const a55 = a54, a56 = a55, a57 = a56, a58 = a57, a59 = a58, a60 = a59, a61 = a60, a62 = a61, a63 = a62, a64 = a63, a65 = a64;
a65().at(-1);
