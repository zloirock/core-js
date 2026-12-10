// Chain of TSAsExpression and TSSatisfiesExpression around a typed binding:
// the expression-annotation lookup peels both wrappers in sequence.
declare const x: unknown;
((x as { items: string[] }) satisfies { items: string[] }).items.at(0);
