// Comment-separated member, folded key, and call-returned key each inject their own static
// (`es.array.from`, `es.array.of`, `es.array.from-async`).
export const result = Array /* receiver */ . /* connector */ from /* property */ (/* argument */ [1]);
export const folded = (() => /* inline receiver */ Array)()['o' /* folded key */ + 'f'](1);
export const keyCall = Array[(() => /* key return */ 'fromAsync')()]([1]);
