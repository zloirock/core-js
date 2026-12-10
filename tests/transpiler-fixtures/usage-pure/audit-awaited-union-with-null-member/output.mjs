import _atMaybeArray from "@core-js/pure/actual/array/instance/at";
// `Awaited<Promise<string[]> | null>` distributes `await` over each union member (`string[] | null`).
// `r!.at(0)` strips `null` after `await`, locking that `await` narrowed the union rather than bailing.
declare function probe(): Promise<string[]> | null;
const r = await probe();
_atMaybeArray(r!).call(r!, 0);
export {};