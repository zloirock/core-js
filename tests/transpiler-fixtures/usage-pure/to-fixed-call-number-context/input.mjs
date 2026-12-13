// `Number(x)` narrows to number, so `.toFixed(2)` rewrites to `number/instance/to-fixed` while `.at(0)` stays untouched without generic instance rewrite.
Number(x).toFixed(2);
Number(x).at(0);
