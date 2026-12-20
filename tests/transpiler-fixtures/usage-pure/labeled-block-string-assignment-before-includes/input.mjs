// An assignment in a labeled block replaces the local array with a string before includes.
outer: {
  let x: string | number[] = [1];
  x = "  hello  ";
  x.includes("h");
}
