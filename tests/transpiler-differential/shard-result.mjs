import { once } from 'node:events';
import { text } from 'node:stream/consumers';

// JSON strings may contain literal U+2028 and U+2029.
const MARKER = /(?:^|\n)@@SHARD@@(?<json>[^\n\r]*)@@\r?\n?$/u;

async function checkExit(child, chunk) {
  const [code, signal] = await once(child, 'exit');
  if (code !== 0) throw new Error(`chunk ${ chunk } exited abnormally (exit code ${ code }, signal ${ signal })`);
}

export async function readShardResult(child, chunk) {
  let output;
  try {
    // Successful shards must flush the whole UTF-8 record. A failed shard's worker
    // can still hold stdout open, so the exit status must settle independently.
    [output] = await Promise.all([text(child.stdout), checkExit(child, chunk)]);
  } finally {
    child.stdout.destroy();
  }
  const match = MARKER.exec(output);
  if (!match) throw new Error(`chunk ${ chunk } produced no result (exit code 0, signal null)`);
  try {
    return JSON.parse(match.groups.json);
  } catch (error) {
    throw new Error(`chunk ${ chunk } reported invalid JSON`, { cause: error });
  }
}
