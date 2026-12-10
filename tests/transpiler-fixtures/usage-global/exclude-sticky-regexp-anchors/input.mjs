// `exclude: [/array/y]` keeps its sticky anchor at offset 0 where no module starts with
// `array`, so option validation rejects it as an unmatched exclude pattern.
[1].at(0);
'str'.at(-1);
