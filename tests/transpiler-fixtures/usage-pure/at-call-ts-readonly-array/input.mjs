// A readonly array type still selects the array at helper.
declare const x: Readonly<string[]>;
x.at(0);
