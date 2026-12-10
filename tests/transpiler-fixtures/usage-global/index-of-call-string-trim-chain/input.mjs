// `' hello '.trim()` narrows to String and suppresses `es.array.index-of` on Firefox 46.
' hello '.trim().indexOf('h');
