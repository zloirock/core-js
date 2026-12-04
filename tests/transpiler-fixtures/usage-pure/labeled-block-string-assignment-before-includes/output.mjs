import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// An assignment in a labeled block replaces the local array with a string before includes.
outer: {
  let x: string | number[] = [1];
  x = "  hello  ";
  _includesMaybeString(x).call(x, "h");
}