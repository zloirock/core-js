// `Awaited<Promise<string[]> | null>` distributes `await` over each union member (`string[] | null`).
// `r!.at(0)` strips `null` after `await`, locking that `await` narrowed the union rather than bailing.
declare function probe(): Promise<string[]> | null;
const r = await probe();
r!.at(0);
export {};
