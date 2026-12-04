// The IIFE destructures flatMap and the ordinary other property from one supplied array.
export const viaMixedProps = (({ flatMap, other }) => [flatMap, other])([1, 2]);
