import { execFile } from 'node:child_process';
import { hash } from 'node:crypto';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createInterface } from 'node:readline';
import { promisify } from 'node:util';

const { GITHUB_REF_NAME, GITHUB_SHA, PAGES_SNAPSHOT, RUNNER_TEMP } = process.env;

async function * actionItems(resource, key, params, signal) {
  const { GITHUB_API_URL, GITHUB_REPOSITORY, GH_TOKEN } = process.env;
  const url = new URL(`${ GITHUB_API_URL }/repos/${ GITHUB_REPOSITORY }/actions/${ resource }`);
  url.search = new URLSearchParams({ ...params, per_page: '100' });
  for (let page = 1; ; page++) {
    url.searchParams.set('page', page);
    const response = await fetch(url, { headers: { authorization: `Bearer ${ GH_TOKEN }` }, signal });
    if (!response.ok) throw new Error(`GitHub Actions returned HTTP ${ response.status }`);
    const items = (await response.json())[key];
    yield * items;
    if (items.length < 100) return;
  }
}

async function hasNewerPush() {
  const { GITHUB_EVENT_NAME, GITHUB_RUN_NUMBER, GH_TOKEN, SAUCE_PUSH_STEP, SAUCE_WORKFLOW } = process.env;
  if (GITHUB_EVENT_NAME !== 'push' || !GH_TOKEN || !SAUCE_PUSH_STEP) return false;
  try {
    const query = { event: 'push', branch: GITHUB_REF_NAME, head_sha: GITHUB_SHA };
    const signal = AbortSignal.timeout(15000);
    for await (const run of actionItems(`workflows/${ SAUCE_WORKFLOW }/runs`, 'workflow_runs', query, signal)) {
      if (!(run.run_number > Number(GITHUB_RUN_NUMBER)) || run.event !== 'push'
        || run.head_branch !== GITHUB_REF_NAME || run.head_sha !== GITHUB_SHA) continue;
      // A deletion can be reported at the default branch's SHA. Only an eligible push executes this step on its first attempt.
      for await (const job of actionItems(`runs/${ run.id }/attempts/1/jobs`, 'jobs', {}, signal)) {
        if (job.steps?.some(step => step.name === SAUCE_PUSH_STEP
          && (step.status === 'in_progress' || step.conclusion === 'success' || step.conclusion === 'failure'))) return true;
      }
    }
  } catch (error) {
    console.warn(`::warning::Could not check newer Sauce Labs pushes: ${ error.message }`);
  }
  return false;
}

async function checkArtifacts(branches, trigger) {
  const pages = join(RUNNER_TEMP, 'pages');
  await mkdir(pages, { recursive: true });
  const directories = await readdir(pages);
  if (!directories.length) throw new Error('No branch artifacts were built');

  for (const directory of directories) {
    const expected = branches.get(directory);
    if (!expected || (await readFile(join(pages, directory, 'commit.txt'), 'utf8')).trimEnd() !== expected.sha) {
      throw new Error(`Unexpected Pages artifact for ${ directory }`);
    }
  }

  console.log('publish=true');
  // A partial deployment can omit the triggering branch.
  if (trigger && directories.includes(trigger.directory)) console.log(`directory=${ trigger.directory }`);
}

async function writeOutputs() {
  if (process.argv.includes('--previous')) {
    const number = Number(process.env.GITHUB_RUN_NUMBER);
    const previous = new Set();
    for await (const line of createInterface({ input: process.stdin })) {
      const run = JSON.parse(line);
      // Only the next 100 workflow runs can request cancellation of a given run, so its queue cannot overflow.
      if (run.event === 'push' && run.head_branch === GITHUB_REF_NAME && run.status !== 'completed'
        && run.run_number >= number - 100 && run.run_number < number) {
        previous.add(run.id);
      }
    }
    if (previous.size) console.log(`ids=${ JSON.stringify([...previous]) }`);
    return;
  }
  const { stdout: refs } = await promisify(execFile)('git', ['ls-remote', '--heads', 'origin'], { timeout: 10 * 60_000 });
  const heads = new Map();
  for (const line of refs.split('\n')) {
    if (!line) continue;
    const [sha, branch] = line.split('\trefs/heads/', 2);
    heads.set(branch, sha);
  }
  const current = Boolean(GITHUB_SHA) && heads.get(GITHUB_REF_NAME) === GITHUB_SHA;
  // A push can move or remove its branch before this run starts building.
  if (process.argv.includes('--pin') && GITHUB_REF_NAME && GITHUB_SHA) heads.set(GITHUB_REF_NAME, GITHUB_SHA);
  heads.delete('v1');
  heads.delete('v2');
  const branches = new Map();
  let trigger;
  for (const branch of heads.keys().toArray().sort()) {
    // Git forbids ~ in refs, so escaped bytes stay distinct and the directory is URL-safe.
    const escaped = encodeURIComponent(branch).replaceAll('%', '~');
    // Artifact names use a fixed-length ID for each case-sensitive ref.
    const id = hash('sha256', branch);
    const directory = escaped.length <= 255 ? escaped : `~long-${ id }`;
    const entry = { branch, sha: heads.get(branch), directory, id };
    if (branch === GITHUB_REF_NAME) trigger = entry;
    branches.set(directory, entry);
  }

  if (process.argv.includes('--sauce')) {
    if (!current || !trigger) console.warn(`Skipping Sauce Labs: no eligible branch ${ GITHUB_REF_NAME } at ${ GITHUB_SHA }`);
    else if (await hasNewerPush()) console.warn(`Skipping Sauce Labs: a newer push owns ${ GITHUB_REF_NAME } at ${ GITHUB_SHA }`);
    else console.log(`directory=${ trigger.directory }`);
    return;
  }

  const matrix = branches.values().toArray();
  const snapshot = hash('sha256', JSON.stringify(matrix));
  if (PAGES_SNAPSHOT === undefined) {
    // Sauce needs only the triggering build. Pages still checks the snapshot of all branches.
    const others = matrix.filter(entry => entry !== trigger);
    console.log(`snapshot=${ snapshot }`);
    if (others.length) console.log(`others=${ JSON.stringify(others) }`);
    if (trigger) {
      console.log(`trigger=${ JSON.stringify([trigger]) }`);
      console.log(`sauce=${ trigger.id }`);
      if (current) console.log('current=true');
    }
  } else if (!current || snapshot !== PAGES_SNAPSHOT) {
    console.warn('Skipping stale Pages deployment: branch heads changed');
  } else {
    await checkArtifacts(branches, trigger);
  }
}

try {
  await writeOutputs();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
