// A selecting factory (`Map.groupBy`) and its default arm (`Object.groupBy`) each contribute a distinct static module.
const events = [];
const choose = events.length === 0;
function select() { return { k: choose ? Map : undefined }; }
const { k: { groupBy, [(events.push('key'), 'missing')]: value } = Object } = select();
use(groupBy([3], x => x), value, events);
