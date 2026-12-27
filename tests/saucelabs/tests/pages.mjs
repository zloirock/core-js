import { deepEqual, doesNotMatch, equal, match, notEqual, ok, rejects } from 'node:assert/strict';
import { createServer } from 'node:http';

const nodePath = process.execPath.replaceAll(path.sep, '/');
const script = path.resolve('scripts/pages-branches.mjs').replaceAll(path.sep, '/');
const cwd = await fs.mkdtemp(path.join(os.tmpdir(), 'core-js-pages-'));
const run = $({ cwd, quiet: true, timeout: 60_000 });

function commit(message) {
  return run`git -c user.name=Test -c user.email=test@example.com -c commit.gpgsign=false commit --allow-empty -qm ${ message }`;
}

function page(directory) {
  return path.join(cwd, 'pages', directory);
}

function artifact(directory, sha) {
  return fs.outputFile(path.join(page(directory), 'commit.txt'), `${ sha }\n`);
}

try {
  const { on, jobs } = YAML.parse(await fs.readFile('.github/workflows/pages-and-sauce.yml', 'utf8'));
  function prerequisites(job) {
    return [job, ...[jobs[job].needs || []].flat().flatMap(prerequisites)];
  }
  ok(on.includes('delete'), 'a branch deletion schedules a fresh Pages snapshot');
  ok(
    jobs['list-branches'].if.includes("github.ref_type == 'branch' && (github.event_name != 'delete' || github.event.ref_type == 'branch')"),
    'ignore tag deletions even when the workflow runs on the default branch',
  );
  const needs = prerequisites('sauce-labs');
  ok(needs.includes('build-trigger'), 'Sauce requires the triggering build');
  ok(!needs.includes('build-others'), 'Sauce does not wait for other branches');
  ok(!needs.includes('combine-pages-and-deploy'), 'Sauce can run when publication is skipped');
  ok(!needs.includes('cancel-previous-sauce'), 'the current build can test even if cancellation fails');
  const deploy = jobs['combine-pages-and-deploy'];
  const pages = deploy.steps.find(step => step.uses?.startsWith('actions/configure-pages@'));
  equal(pages.id, 'pages');
  const link = "steps.current.outputs.directory && format('{0}/{1}/compat/', steps.pages.outputs.base_url, steps.current.outputs.directory)";
  const attempts = deploy.steps.filter(step => step.uses?.startsWith('actions/deploy-pages@'));
  equal(attempts.length, 3);
  const deployed = attempts.map(step => `steps.${ step.id }.outcome == 'success'`).join(' || ');
  equal(
    deploy.environment.url,
    `\${{ (${ deployed }) && steps.pages.outputs.base_url && ${ link } || '' }}`,
    'link to the built compatibility page only after a successful deployment or retry',
  );
  deepEqual(deploy.needs, ['list-branches', 'build-trigger', 'build-others']);
  match(deploy.if, /!cancelled\(\) && needs\.list-branches\.result == 'success'/, 'a skipped group does not block publication');
  const build = jobs['build-trigger'];
  const otherBuild = jobs['build-others'];
  for (const [job, output] of [[build, 'trigger'], [otherBuild, 'others']]) {
    equal(job.if, `needs.list-branches.outputs.${ output } != ''`, 'skip empty matrices');
    equal(job.strategy.matrix.include, `\${{ fromJson(needs.list-branches.outputs.${ output }) }}`);
    ok(job['continue-on-error'], 'one failed build does not block the rest');
    equal(job.strategy['fail-fast'], false);
  }
  deepEqual(otherBuild.steps, build.steps, 'both matrices use the same build recipe');
  deepEqual(otherBuild.env, build.env);
  equal(otherBuild['runs-on'], build['runs-on']);
  const sauceJob = jobs['sauce-labs'];
  const notDeleted = "github.event_name != 'delete' && !github.event.deleted";
  ok(sauceJob.if.includes(notDeleted), 'deletions never start Sauce for the default branch');
  const group = sauceJob.concurrency;
  const cancel = jobs['cancel-previous-sauce'];
  ok(cancel.uses, 'each cancellation must hold its own request lock until the called workflow returns');
  const cancelWorkflow = YAML.parse(await fs.readFile(cancel.uses, 'utf8'));
  const stop = cancelWorkflow.jobs.cancel;
  equal(cancelWorkflow.on.workflow_call.inputs['run-id'].type, 'number');
  ok(group.includes('github.run_id'), 'a rerun can only enter its own group');
  const requestGroup = cancel.concurrency.group;
  match(cancel.with['run-id'], /^\$\{\{ matrix\.run \}\}$/);
  equal(requestGroup, `cancel-${ group.replace('github.run_id', 'matrix.run') }`, 'both sender orders take the same lock for a target');
  notEqual(requestGroup, group.replace('github.run_id', 'matrix.run'), 'the request lock is separate from the browser');
  equal(cancel.concurrency.queue, 'max', 'overlapping requests wait for the previous cancellation to finish');
  ok(!cancel.concurrency['cancel-in-progress']);
  equal(stop.concurrency.group, group.replace('github.run_id', 'inputs.run-id'));
  equal(stop.concurrency['cancel-in-progress'], true);
  match(cancel.strategy.matrix.run, /needs\.list-branches\.outputs\.previous/);
  const { steps } = jobs['list-branches'];
  const setup = steps.find(step => step.id === 'set-branches');
  match(setup.run, /yq .*'\.jobs\.build-trigger'/, 'the cache recipe covers the shared build alone');
  ok(setup.run.includes(`${ notDeleted } && '--pin'`), 'pin the event SHA except on deletion');
  const lookup = steps.find(step => step.id === 'previous');
  ok(lookup.if.includes("github.event_name == 'push'"), 'deletions cannot cancel an active push');
  doesNotMatch(lookup.run, /PREVIOUS_SHA|head_sha/, 'an intervening push can have no workflow run');
  match(lookup.if, /steps\.set-branches\.outputs\.current == 'true'/);
  const guard = sauceJob.steps.findIndex(step => step.run?.includes('--sauce'));
  const download = sauceJob.steps.findIndex(step => step.uses?.startsWith('actions/download-artifact@'));
  notEqual(guard, -1, 'the branch is checked inside its Sauce group');
  ok(download > guard, 'the download follows the branch check');
  ok(sauceJob.steps[guard].env?.GH_TOKEN, 'the branch check can verify newer push runs');
  match(lookup.env.WORKFLOW, /steps\.set-branches\.outputs\.workflow/);
  match(sauceJob.steps[guard].env.SAUCE_WORKFLOW, /needs\.list-branches\.outputs\.workflow/);
  const pushStep = sauceJob.steps[guard].env.SAUCE_PUSH_STEP;
  const workflowSteps = [...Object.values(jobs), ...Object.values(cancelWorkflow.jobs)].flatMap(job => job.steps || []);
  deepEqual(workflowSteps.filter(step => step.name === pushStep), [lookup], 'the step identifying an eligible push is unique in the workflow');
  const upload = build.steps.find(step => step.uses?.startsWith('actions/upload-artifact@'));
  equal(sauceJob.steps[download].with.name, upload.with.name.replace('matrix.id', 'needs.list-branches.outputs.sauce'));
  const logs = sauceJob.steps.find(step => step.name === 'Print Sauce Labs failure logs');
  equal(sauceJob.steps.at(-2), logs, 'prints failure logs right before closing remaining sessions');
  equal(logs.if, "failure() && steps.branch.outputs.directory != ''", 'prints the failure logs only when a tested run fails');
  for (const step of sauceJob.steps.slice(download, -2)) {
    equal(step.if, "steps.branch.outputs.directory != ''", 'a superseded run skips the download, tunnel and browsers');
  }
  const tunnel = sauceJob.steps.find(step => step.uses?.startsWith('saucelabs/sauce-connect-action@'));
  equal(tunnel.with.logHttp, 'proxy:errors', 'logs failed Sauce Connect proxy HTTP requests');
  const { run: serve } = sauceJob.steps.find(step => step.run?.includes('npm run test-saucelabs'));
  ok(serve.includes('"$JAVA_HOME/bin/jwebserver" -b 127.0.0.1'), 'serves the build on loopback');
  ok(serve.includes('--request-target "$origin/$DIRECTORY/commit.txt"'), 'checks an absolute request target before testing');
  ok(serve.includes('test "$served" = "$GITHUB_SHA"'), 'checks the commit returned for the absolute URL');
  match(logs.run, /\$RUNNER_TEMP\/sauce-http\.log/, 'prints the HTTP server log on failure');
  match(logs.run, /\$SAUCE_CONNECT_DIR_IN_HOST\/sauce-connect\.log/, 'prints the Sauce Connect log on failure');
  match(logs.run, /echo "::group::\$log"\n +cat "\$log"\n +echo\n +echo '::endgroup::'/, 'opens and closes each log group on its own line');

  const records = [
    { id: 21, run_number: 2, head_branch: 'master', status: 'in_progress' },
    { id: 31, run_number: 3, head_branch: 'master', status: 'in_progress' },
    { id: 41, run_number: 4, head_branch: 'Master', status: 'in_progress' },
    { id: 51, run_number: 5, head_branch: 'master', status: 'in_progress' },
    { id: 61, run_number: 6, head_branch: 'master', status: 'in_progress' },
  ];
  async function previous(runs, options = {}) {
    const input = runs.map(record => JSON.stringify({ event: 'push', ...record })).join('\n');
    const env = { ...process.env, GITHUB_REF_NAME: 'master', GITHUB_RUN_NUMBER: '5', ...options };
    return (await run({ env, input: Buffer.from(input) })`${ nodePath } ${ script } --previous`).stdout;
  }
  equal(
    await previous([...records, records[0], { ...records[1], id: 32, event: 'workflow_dispatch' }]),
    'ids=[21,31]\n',
    'all earlier active pushes to the exact branch are cancelled once, including across a missing push',
  );
  equal(await previous(records, { GITHUB_RUN_NUMBER: '3' }), 'ids=[21]\n', 'both later senders request cancellation of the first run');
  equal(await previous(records.slice(2)), '', 'current and newer runs are never cancelled');
  equal(await previous([records[0], { ...records[1], status: 'completed' }]), 'ids=[21]\n', 'an active run before a completed predecessor is still cancelled');
  equal(await previous([]), '', 'an empty lookup starts no cancellation jobs');

  await run`git init -q -b master`;
  await commit('initial');
  const first = (await run`git rev-parse HEAD`).stdout.trimEnd();
  for (const branch of ['topic/a', 'topic-a', 'github-pages-1', 'v1', 'v2']) await run`git branch ${ branch }`;
  await commit('master');
  const head = (await run`git rev-parse HEAD`).stdout.trimEnd();
  await run`git remote add origin .`;

  function runPages(snapshot, sha = head, branch = 'master', ...args) {
    const env = { ...process.env, GH_TOKEN: '', RUNNER_TEMP: cwd, GITHUB_REF_NAME: branch, GITHUB_SHA: sha, PAGES_SNAPSHOT: snapshot };
    return run({ env })`${ nodePath } ${ script } ${ args }`;
  }
  async function list(sha = head, branch = 'master', args = ['--pin']) {
    const { stdout } = await runPages(undefined, sha, branch, ...args);
    const { trigger, others, snapshot } = Object.fromEntries(stdout.trimEnd().split('\n').map(line => {
      const index = line.indexOf('=');
      return [line.slice(0, index), line.slice(index + 1)];
    }));
    return { trigger: trigger && JSON.parse(trigger), others: others && JSON.parse(others), snapshot, stdout };
  }

  const plan = await list();
  deepEqual(plan.trigger.map(it => it.branch), ['master']);
  deepEqual(plan.others.map(it => it.branch), ['github-pages-1', 'topic-a', 'topic/a']);
  const topic = plan.others.find(it => it.branch === 'topic/a');
  const [master] = plan.trigger;
  const fromTopic = await list(first, 'topic/a');
  deepEqual(fromTopic.trigger, [topic]);
  equal(fromTopic.snapshot, plan.snapshot, 'the full snapshot is independent of which branch triggered the build');
  function sauce(branch = 'master', sha = head) {
    return runPages(plan.snapshot, sha, branch, '--sauce');
  }
  const selected = 'directory=master\n';
  const laterPush = { id: 200, run_number: 2, event: 'push', head_branch: 'master', head_sha: head };
  const registration = { name: lookup.name, status: 'completed', conclusion: 'success' };
  let runs = [];
  let jobSteps = [];
  let unavailable = false;
  const requests = [];
  const api = createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    requests.push(url);
    if (unavailable) response.writeHead(503);
    if (url.pathname.endsWith('/runs')) {
      const start = (Number(url.searchParams.get('page')) - 1) * 100;
      response.end(JSON.stringify({ workflow_runs: runs.slice(start, start + 100) }));
    } else response.end(JSON.stringify({ jobs: [
      { name: 'Build for master', steps: [{ ...registration, name: 'Checkout repo' }] },
      { name: 'Prepare branch builds', steps: jobSteps },
    ] }));
  });
  await new Promise(resolve => api.listen(0, '127.0.0.1', resolve));
  try {
    const env = {
      ...process.env,
      GITHUB_REF_NAME: 'master',
      GITHUB_SHA: head,
      GITHUB_RUN_NUMBER: '1',
      GITHUB_EVENT_NAME: 'push',
      GITHUB_API_URL: `http://127.0.0.1:${ api.address().port }`,
      GITHUB_REPOSITORY: 'test/repo',
      GH_TOKEN: 'fixture',
      SAUCE_PUSH_STEP: pushStep,
      SAUCE_WORKFLOW: 'pages-and-sauce.yml',
    };
    function check(event = 'push') {
      return run({ env: { ...env, GITHUB_EVENT_NAME: event } })`${ nodePath } ${ script } --sauce`;
    }
    equal((await check()).stdout, selected, 'the current push runs when no later push owns its SHA');
    equal(requests[0].pathname, '/repos/test/repo/actions/workflows/pages-and-sauce.yml/runs');
    equal(requests[0].searchParams.get('event'), 'push');
    equal(requests[0].searchParams.get('branch'), 'master');
    equal(requests[0].searchParams.get('head_sha'), head);
    runs = [laterPush];
    for (const step of [registration, { ...registration, status: 'in_progress', conclusion: null }, { ...registration, conclusion: 'failure' }]) {
      jobSteps = [step];
      equal((await check()).stdout, '', 'the first A cannot resume after the later push of A registered for Sauce');
    }
    equal(requests.at(-1).pathname, '/repos/test/repo/actions/runs/200/attempts/1/jobs');
    for (const overrides of [{ event: 'workflow_dispatch' }, { head_branch: 'Master' }, { head_sha: first }, { run_number: 1 }, { run_number: undefined }]) {
      runs = [{ ...laterPush, ...overrides }];
      equal((await check()).stdout, selected);
    }
    runs = [laterPush];
    jobSteps = [{ ...registration, conclusion: 'skipped' }];
    equal((await check()).stdout, selected, 'deletion and tag runs cannot suppress the current branch');
    requests.length = 0;
    equal((await check('workflow_dispatch')).stdout, selected, 'a manual run of the current SHA stays independent');
    equal(requests.length, 0);
    runs = [{ ...laterPush, run_number: 102, status: 'completed' }];
    equal(
      await previous([records[0], { ...records[1], run_attempt: 2 }], { ...env, GITHUB_RUN_NUMBER: '103' }),
      'ids=[31]\n',
      'a run 100 numbers back can receive a cancellation, a run 101 numbers back cannot',
    );
    equal(requests.length, 0, 'selecting cancellation targets uses only the supplied active runs');
    // with HTTP 200, this registration would cancel the current push
    jobSteps = [registration];
    unavailable = true;
    const unavailableLookup = await check();
    equal(unavailableLookup.stdout, selected, 'an unavailable lookup still tests the current SHA #1');
    match(unavailableLookup.stderr, /Could not check newer Sauce Labs pushes: GitHub Actions returned HTTP 503/, 'an unavailable lookup still tests the current SHA #2');
  } finally {
    await new Promise(resolve => api.close(resolve));
  }
  match(plan.stdout, new RegExp(`^sauce=${ master.id }$`, 'm'));
  match(plan.stdout, /^current=true$/m, 'only a push at the branch head may supersede other runs');
  equal(topic.sha, first);
  notEqual(topic.directory, 'topic-a', 'a slash and a dash lead to different Pages URLs');
  equal((await sauce('topic/a', first)).stdout, `directory=${ topic.directory }\n`);
  await rejects(runPages(plan.snapshot), /No branch artifacts were built/);

  await artifact('github-pages-1', first);
  equal((await runPages(plan.snapshot)).stdout, 'publish=true\n', 'one successful branch can publish');
  equal((await sauce()).stdout, selected, 'Sauce requires the master artifact even if only another branch built');
  for (const branch of ['v1', 'v2']) {
    const excluded = await list(first, branch);
    equal(excluded.trigger, undefined);
    equal(excluded.others.length, 4);
    equal(excluded.snapshot, plan.snapshot);
    equal((await runPages(plan.snapshot, first, branch)).stdout, 'publish=true\n', `${ branch } can publish other branches`);
    equal((await sauce(branch, first)).stdout, '', `Sauce skips ${ branch }`);
  }
  equal((await runPages(plan.snapshot, first, 'missing')).stdout, '', 'an absent branch cannot publish another branch at the same SHA');
  equal((await sauce('missing', first)).stdout, '', 'a deleted branch cannot start Sauce for a sibling at the same SHA');
  await artifact('master', head);
  await artifact(topic.directory, first);
  const published = 'publish=true\ndirectory=master\n';
  equal((await runPages(plan.snapshot)).stdout, published);
  equal((await runPages(plan.snapshot, first, 'topic/a')).stdout, 'publish=true\ndirectory=topic~2Fa\n', 'link to the published directory of the triggering branch');
  equal((await runPages(plan.snapshot, first)).stdout, '', 'an old triggering commit cannot publish');
  equal((await sauce('master', first)).stdout, '', 'a superseded commit does not start Sauce');

  const earlier = await list(first);
  const [pinned] = earlier.trigger;
  equal(pinned.sha, first, 'the triggering artifact builds the event SHA even if the branch already advanced');
  doesNotMatch(earlier.stdout, /^current=/m, 'a delayed first attempt cannot cancel the current push');
  equal((await runPages(earlier.snapshot, first)).stdout, '', 'a pinned older build cannot publish over a newer head');
  await run`git update-ref refs/heads/master ${ first } ${ head }`;
  equal((await sauce('master', first)).stdout, selected, 'returning to the event SHA selects the pinned artifact');
  await artifact('master', first);
  equal((await runPages(earlier.snapshot, first)).stdout, published);
  await run`git update-ref refs/heads/master ${ head } ${ first }`;
  await artifact('master', head);

  const absent = await list(first, 'restored/topic');
  equal(absent.trigger[0].sha, first);
  doesNotMatch((await runPages(undefined, first, 'restored/topic')).stdout, /restored/, 'a deleted branch stays out of the matrix');
  doesNotMatch(absent.stdout, /^current=/m);
  equal((await sauce('restored/topic', first)).stdout, '');
  await run`git branch restored/topic ${ first }`;
  equal((await list(first, 'restored/topic')).snapshot, absent.snapshot, 'recreating the event ref preserves the planned snapshot');
  equal((await sauce('restored/topic', first)).stdout, 'directory=restored~2Ftopic\n');
  await run`git branch -D restored/topic`;

  await run`git branch -f topic/a ${ head }`;
  const next = await list();
  notEqual(next.snapshot, plan.snapshot);
  equal((await runPages(plan.snapshot)).stdout, '', 'a late master build cannot roll back another branch');
  equal((await sauce()).stdout, selected, 'a push to another branch cannot skip Sauce for master');
  await rejects(runPages(next.snapshot), /Unexpected Pages artifact/);
  await artifact(topic.directory, head);
  equal((await runPages(next.snapshot)).stdout, published);

  await run`git branch -M Master`;
  await fs.rename(page('master'), page('Master'));
  const renamed = await list(head, 'Master');
  const [upper] = renamed.trigger;
  notEqual(upper.id, master.id, 'case-distinct branches have separate artifacts even at the same commit');
  equal((await sauce('Master')).stdout, 'directory=Master\n');
  equal((await sauce()).stdout, '', 'the old name cannot select the renamed branch');

  await run`git branch -D topic/a`;
  equal((await runPages(renamed.snapshot, head, 'Master')).stdout, '', 'a deleted branch makes the snapshot stale');
  await fs.remove(page(topic.directory));
  const deletion = await list(head, 'Master', []);
  deepEqual(deletion.others.map(it => it.branch), ['github-pages-1', 'topic-a']);
  equal((await runPages(deletion.snapshot, head, 'Master')).stdout, 'publish=true\ndirectory=Master\n', 'delete publishes from the default branch');
  await run`git branch -D topic-a github-pages-1`;
  equal((await runPages(deletion.snapshot, head, 'Master')).stdout, '', 'another deletion invalidates the new snapshot');
  const single = await list(head, 'Master');
  deepEqual(single.trigger, [upper]);
  equal(single.others, undefined, 'a single eligible branch needs no second matrix');
  await run`git branch -M v1`;
  const empty = await list(head, 'v1');
  equal(empty.trigger, undefined);
  equal(empty.others, undefined);
  await run`git remote set-url origin ${ path.join(cwd, 'missing') }`;
  await rejects(runPages(renamed.snapshot), /git ls-remote/);
  await rejects(sauce('Master'), /git ls-remote/);
} finally {
  await fs.remove(cwd);
}

echo(chalk.green('Pages branch snapshots tested'));
