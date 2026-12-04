import _includesMaybeString from "@core-js/pure/actual/string/instance/includes";
// An assignment in the inner block replaces the local array with a string. The following includes reads the
// new value.
{
  {
    let x: string | number[] = [1, 2];
    x = "hi";
    _includesMaybeString(x).call(x, "h");
  }
}