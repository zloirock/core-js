// Guarded answers reuse the memberships and remaining alias depth they actually needed.
import {
  guardedCanonAnswer,
  withinAliasWalkBudget,
  MAX_KEY_DEPTH,
  canonAnswerTable,
  cycleGuardHas,
  cycleGuardCuts,
  cutDeepWalk,
  refuseReentry,
  writeNeverRuns,
  withCanonQuestion,
  withReentrantQuestion,
  withPresenceReadQuestion,
  presenceReadScope,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { adapters, createChecker } from './harness.mjs';

const { check, finish, throwsWith } = createChecker('canon-guard-answers');
const node = {};
const kind = {};
let calls = 0;

// A nested test has its own tables, and a narrower lookup cannot borrow either.
withCanonQuestion(() => withPresenceReadQuestion((...args) => {
  check('presence callback argument count', args.length, 0);
  const scope = presenceReadScope();
  const answers = canonAnswerTable(kind, [], scope);
  check('presence keeps answers', answers instanceof Map, true);
  withPresenceReadQuestion(() => {
    check('nested test cannot read outer scope', canonAnswerTable(kind, [], scope), null);
    check('nested test has another table', canonAnswerTable(kind, [], presenceReadScope()) !== answers, true);
  });
  for (const reason of ['lookup', 'root', 'census']) withReentrantQuestion(() => {
    check(`${ reason } refuses an outer presence scope`, canonAnswerTable(kind, [], scope), null);
    check(`${ reason } admits a private key scope`, !!presenceReadScope(), reason === 'census');
  }, reason);
  check('outer scope restored', canonAnswerTable(kind, [], scope), answers);
}));

withCanonQuestion(() => {
  const answers = canonAnswerTable(kind, []);
  throwsWith('nested presence failure', () => withReentrantQuestion(() => withPresenceReadQuestion(() => {
    check('presence cannot reopen a lookup', presenceReadScope(), null);
    throw new Error('interrupted lookup');
  }), 'lookup'), 'interrupted lookup');
  check('failure restores read depth', canonAnswerTable(kind, []), answers);
  withPresenceReadQuestion(() => check('failure releases lookup guard', !!presenceReadScope(), true));
});

// A receiver walk has its own tables. Only an empty global answer can be reused with less
// depth left, and only under the same tested guard. An ordinary question has no walk depth.
withCanonQuestion(() => {
  const scope = new Map();
  let runs = 0;
  for (const [depth, blocked, expected] of [
    [null, true, 1],
    [3, true, 2],
    [5, true, 2],
    [2, true, 3],
    [3, false, 4],
    [5, false, 5],
    [5, false, 5],
  ]) {
    const seen = new Set(blocked ? ['blocked'] : []);
    const answer = guardedCanonAnswer(kind, [], node, seen, () => {
      runs++;
      return cycleGuardHas(seen, 'blocked') ? null : false;
    }, scope, depth);
    check(`receiver at ${ depth } with blocker ${ blocked }`, answer, blocked ? null : false);
    check(`receiver proof at ${ depth } with blocker ${ blocked }`, runs, expected);
  }
  for (let turn = 0; turn < 2; turn++) guardedCanonAnswer(kind, ['lookup'], node, new Set(), () => {
    runs++;
    refuseReentry();
    return null;
  }, scope, 3);
  check('a refused lookup is not a receiver proof', runs, 7);
});

// A known argument blocks a nested pairing only within the walk. Replaying the
// answer reports the same cut, and never erases a different lookup's refusal.
for (const foreign of [false, true]) withCanonQuestion(() => {
  const scope = new Map();
  const active = new Set();
  const argument = {};
  const before = cycleGuardCuts();
  let runs = 0;
  for (let turn = 0; turn < 2; turn++) guardedCanonAnswer(kind, [], node, new Set(), () => {
    runs++;
    if (foreign) refuseReentry();
    active.add(argument);
    withReentrantQuestion(() => refuseReentry(active, argument), 'lookup');
    active.delete(argument);
    return null;
  }, scope, 0, true);
  check(`local cut, foreign refusal ${ foreign }`, runs, foreign ? 2 : 1);
  check(`both cuts visible, foreign refusal ${ foreign }`, cycleGuardCuts() - before, 2);
});

// A fresh walk counts every encounter. Each replay contributes just the distinct
// blockers, even through a parent, and carries the separate depth cut with it.
withCanonQuestion(() => {
  const scope = {};
  const seen = new Set(['a', 'b']);
  function inner() {
    return guardedCanonAnswer(kind, ['inner'], node, seen, () => {
      for (const value of ['a', 'a', 'b']) cycleGuardHas(seen, value);
      return cutDeepWalk();
    }, scope, 1, true);
  }
  const start = cycleGuardCuts();
  inner();
  check('fresh walk counts duplicate cuts', cycleGuardCuts() - start, 3);
  inner();
  check('direct hit counts two blockers', cycleGuardCuts() - start, 5);
  for (const total of [7, 9]) {
    guardedCanonAnswer(kind, [], node, seen, inner, scope, 0, true);
    check(`nested hit counts two blockers at ${ total }`, cycleGuardCuts() - start, total);
  }
  check('depth cut reaches parent on hit', canonAnswerTable(kind, [], scope).get(node)[0].cut, true);
});

// A settles B while B still depends on A. Replaying a cut must expire B's answer,
// even if only the depth limit was hit. Otherwise the second read can reuse it.
for (const parser of adapters) for (const cut of ['cycle', 'depth', 'none']) withCanonQuestion(() => {
  const program = parser.parseAndScope('let a, b; if (a) a = 1; if (b) b = 1; use(a.x);');
  const [first, second] = parser.collectPaths(program, 'AssignmentExpression').map(path => path.node);
  const host = parser.pickPath(program, 'IfStatement').node;
  const usagePath = parser.pickPath(program, 'MemberExpression');
  const seen = new Set([node]);
  const scope = {};
  let reads = 0;
  let runs = 0;
  function answer() {
    return guardedCanonAnswer(kind, [], node, seen, () => {
      runs++;
      if (cut === 'cycle') cycleGuardHas(seen, node);
      return cut === 'depth' ? cutDeepWalk() : null;
    }, scope, 1, true);
  }
  const adapter = {
    decidedSelection() { return null; },
    settledSelection(test) {
      if (test !== host) reads++;
      writeNeverRuns({ write: test === host ? second : first, usagePath, adapter });
      if (test !== host) answer();
      return adapter.decidedSelection();
    },
  };
  answer();
  for (const write of [first, second]) writeNeverRuns({ write, usagePath, adapter });
  check(`${ parser.name }/${ cut }/cached callback runs`, runs, 1);
  check(`${ parser.name }/${ cut }/dependent guard settles`, reads, cut === 'none' ? 1 : 2);
});

// An ordinary question must retry even when its own guard holds the argument.
withCanonQuestion(() => {
  const active = new Set([node]);
  for (const result of [null, 42]) check(`ordinary answer ${ result }`, guardedCanonAnswer(kind, [], node, active, () => {
    if (result === null) withReentrantQuestion(() => refuseReentry(active, node), 'lookup');
    return result;
  }), result);
});

// A guard settled inside a receiver walk must not outlive a lookup it depended on.
for (const parser of adapters) withCanonQuestion(() => {
  const program = parser.parseAndScope('let out; if (flag) out = Math; use(out.fround(1.25));');
  const write = parser.pickPath(program, 'AssignmentExpression').node;
  const usagePath = parser.pickPath(program, 'MemberExpression');
  const active = new Set([write]);
  const adapter = {
    decidedSelection() { return active.size ? null : { skip: 'consequent' }; },
    settledSelection() {
      if (active.size) refuseReentry(active, write);
      return adapter.decidedSelection();
    },
  };
  for (const expected of [false, true]) {
    const dead = guardedCanonAnswer(kind, [], write, new Set(), () => withReentrantQuestion(() => {
      return writeNeverRuns({ write, usagePath, adapter });
    }, 'lookup'), new Map(), 0, true);
    check(`${ parser.name }/write after refusal, dead ${ expected }`, dead, expected);
    active.clear();
  }
});

// A receiver walk reporting its peak depth can reuse an uncut answer wherever enough
// depth remains, propagates hits to enclosing scopes, and in monotonic mode reuses
// answers across extra outside blockers and non-cut reads while keeping actual cuts.
withCanonQuestion(() => {
  const scope = {};
  let runs = 0;
  function askDepth(depth, delta, result) {
    return guardedCanonAnswer(kind, ['peak', delta], node, new Set(), () => {
      runs++;
      scope.peak = Math.max(scope.peak ?? -Infinity, depth + delta);
      return result;
    }, scope, depth);
  }
  check('prime uncut walk at depth 3', askDepth(3, 7, 'Map'), 'Map');
  check('reuse uncut walk at depth 5', askDepth(5, 7, 'Map'), 'Map');
  check('reuse uncut walk right at ceiling 64', askDepth(MAX_KEY_DEPTH - 7, 7, 'Map'), 'Map');
  check('uncut walk ran once while within ceiling', runs, 1);
  check('exceeding ceiling 64 re-evaluates', askDepth(MAX_KEY_DEPTH - 6, 7, 'cut'), 'cut');
  check('exceeding ceiling ran again', runs, 2);

  let cutRuns = 0;
  function askCut(depth, result) {
    return guardedCanonAnswer(kind, ['cut', result], node, new Set(), () => {
      cutRuns++;
      scope.peak = MAX_KEY_DEPTH + 1;
      return result;
    }, scope, depth);
  }
  check('prime cut non-null answer', askCut(3, false), false);
  check('cut non-null answer does not reuse deeper', askCut(5, false), false);
  check('cut non-null answer does not reuse shallower', askCut(2, false), false);
  check('cut non-null ran for each depth', cutRuns, 3);

  let outerRuns = 0;
  let innerRuns = 0;
  const innerNode = {};
  function askNestedCut(depth) {
    return guardedCanonAnswer(kind, ['nested-cut'], node, new Set(), () => {
      outerRuns++;
      scope.peak = Math.max(scope.peak ?? -Infinity, depth);
      guardedCanonAnswer(kind, ['nested-inner'], innerNode, new Set(), () => {
        innerRuns++;
        scope.peak = MAX_KEY_DEPTH + 1;
        return null;
      }, scope, depth + 1);
      return 'Object';
    }, scope, depth);
  }
  check('prime nested cut null inner at depth 3', askNestedCut(3), 'Object');
  check('deeper outer reuses inner cut null but runs outer', askNestedCut(4), 'Object');
  check('inner cut null reused at deeper depth', innerRuns, 1);
  check('shallower outer cannot reuse cut-tainted outer', askNestedCut(2), 'Object');
  check('nested cut propagated to outer', outerRuns, 3);
  check('inner re-evaluated when shallower than cut', innerRuns, 2);

  let monoRuns = 0;
  const monoNode = {};
  function askMono(names, monotonic) {
    const seen = new Set(names);
    return guardedCanonAnswer(kind, ['mono'], monoNode, seen, () => {
      monoRuns++;
      const cut = cycleGuardHas(seen, 'a');
      cycleGuardHas(new Set(), 'b');
      cycleGuardHas(seen, 'c');
      return cut ? 'cut' : 'full';
    }, scope, 1, monotonic);
  }
  check('prime monotonic entry', askMono(['a', 'b'], true), 'cut');
  check('monotonic reuses with extra outside blocker and dropped non-cut', askMono(['a', 'c'], true), 'cut');
  check('monotonic reuse skipped callback', monoRuns, 1);
  check('exact mode rejects extra outside blocker', askMono(['a', 'c'], false), 'cut');
  check('exact mode ran callback', monoRuns, 2);
  check('monotonic rejects missing actual cut', askMono(['b', 'c'], true), 'full');
  check('missing cut ran callback', monoRuns, 3);
});

// A different guard may test the same value inside a question. Even an inner proof
// replaying the cut cannot let the outer question reuse its earlier result.
for (const nested of [false, true]) withCanonQuestion(() => {
  const active = new Set(['shared']);
  for (const expected of [null, 42]) {
    const answer = guardedCanonAnswer(kind, [], node, new Set(), () => {
      cycleGuardHas(new Set(), 'shared');
      const blocked = nested
        ? guardedCanonAnswer(kind, ['nested'], node, active, () => cycleGuardHas(active, 'shared'))
        : cycleGuardHas(active, 'shared');
      return blocked ? null : 42;
    });
    check(`foreign blocker, nested ${ nested }, active ${ !!active.size }`, answer, expected);
    active.clear();
  }
});

// Splitting a context prefix must preserve every previously returned answer table.
// Context parts use Map equality, including NaN and the two spellings of zero.
for (const reverse of [false, true]) withCanonQuestion(() => {
  const first = {};
  const second = {};
  const symbol = Symbol('context');
  const contexts = [
    [],
    [first],
    [first, 1],
    [first, 1, 2],
    [first, 1, 2, 3],
    [first, 1, 4],
    [first, second],
    [second, first],
    [null],
    [undefined],
    [false],
    [''],
    [NaN],
    [NaN, first, NaN],
    [0],
    [0, first, -0],
    [symbol],
    [Symbol('context')],
  ];
  if (reverse) contexts.reverse();
  const tables = contexts.map((context, index) => {
    const table = canonAnswerTable(kind, context);
    table.set(first, index);
    return table;
  });
  check(`${ reverse }/distinct contexts have distinct tables`, new Set(tables).size, contexts.length);
  for (let index = contexts.length - 1; index >= 0; index--) {
    const table = canonAnswerTable(kind, [...contexts[index]]);
    check(`${ reverse }/${ index }/table survives prefix splitting`, table, tables[index]);
    check(`${ reverse }/${ index }/answer survives prefix splitting`, table.get(first), index);
  }
  check(`${ reverse }/negative zero matches zero`, canonAnswerTable(kind, [-0]), canonAnswerTable(kind, [0]));
  check(`${ reverse }/suffix negative zero matches zero`, canonAnswerTable(kind, [0, first, 0]), canonAnswerTable(kind, [-0, first, -0]));
  check(`${ reverse }/other question kind`, canonAnswerTable({}, [first]) !== canonAnswerTable(kind, [first]), true);
  const context = [first, 'copied', second];
  const table = canonAnswerTable(kind, context);
  check(`${ reverse }/iterable context shares the array's table`, canonAnswerTable(kind, new Set(context)), table);
  context[1] = 'changed';
  check(`${ reverse }/caller may mutate its context array`, canonAnswerTable(kind, [first, 'copied', second]), table);
  check(`${ reverse }/changed context is separate`, canonAnswerTable(kind, context) !== table, true);
});

function ask(names, depth = 0) {
  const seen = new Set(names);
  return guardedCanonAnswer(kind, [depth], node, seen, () => {
    calls++;
    return cycleGuardHas(new Set(seen), 'blocked') ? null : depth;
  });
}

withCanonQuestion(() => {
  check('first guard', ask(['a', 'b']), 0);
  check('cold question ran', calls, 1);
  check('new irrelevant members', ask(['c', 'd']), 0);
  check('unread members reuse the proof', calls, 1);
  check('union of proved irrelevant members', ask(['a', 'c']), 0);
  check('union proof reused', calls, 1);
  check('same-size unknown blocker', ask(['a', 'blocked']), null);
  check('blocked question ran', calls, 2);
  check('blocked variant checks new members', ask(['c', 'blocked']), null);
  check('unread name beside blocker reuses proof', calls, 2);
  const cuts = cycleGuardCuts();
  check('proved blocked variant', ask(['a', 'blocked']), null);
  check('proved blocked variant reused', calls, 2);
  check('reuse reports the cut', cycleGuardCuts() > cuts, true);
  check('cut did not poison proof', ask(['b', 'd']), 0);
  check('old proof survived', calls, 2);
  check('smaller guard with the same reads', ask(['a']), 0);
  check('smaller guard reused', calls, 2);
  check('depth remains an input', ask(['a', 'b'], 1), 1);
  check('different depth ran', calls, 3);
  withReentrantQuestion(() => {
    check('reentrant answer', ask(['a', 'b']), 0);
    check('reentrant question ran', calls, 4);
  }, 'lookup');
  check('outer answer remains', ask(['a', 'b']), 0);
  check('outer proof survived reentry', calls, 4);
});
check('new synchronous question', ask(['a', 'b']), 0);
check('new question has no prior answer', calls, 5);
throwsWith('failed question throws', () => guardedCanonAnswer(kind, [], node, new Set(), () => {
  throw new Error('sentinel');
}), 'sentinel');
check('question restored after throw', ask(['a', 'b']), 0);
check('failure did not retain state', calls, 6);

withCanonQuestion(() => {
  const blocked = {};
  function variant(names) {
    const seen = new Set(names);
    return guardedCanonAnswer(kind, [], blocked, seen, () => cycleGuardHas(new Set(seen), 'blocked') ? null : 42);
  }
  check('first blocker context', variant(['blocked', 'a']), null);
  check('second blocker context', variant(['blocked', 'b']), null);
  check('known members without blocker restore the answer', variant(['a', 'b']), 42);
});

withCanonQuestion(() => {
  let innerCalls = 0;
  let outerCalls = 0;
  const inner = {};
  const outer = {};
  function nested(names) {
    return guardedCanonAnswer(kind, ['outer'], outer, new Set(names), () => {
      outerCalls++;
      return guardedCanonAnswer(kind, ['inner'], inner, new Set(['blocked']), () => {
        innerCalls++;
        return cycleGuardHas(new Set(['blocked']), 'blocked') ? null : 'answer';
      });
    });
  }
  check('nested blocked answer', nested(['unrelated']), null);
  check('nested answer repeated', nested(['unrelated']), null);
  check('inner blocked proof reused', innerCalls, 1);
  check('foreign cut prevents outer reuse', outerCalls, 2);
  check('outer guard accounts for nested blocker', nested(['blocked']), null);
  check('accounted blocker repeated', nested(['blocked']), null);
  check('outer blocked proof reused', outerCalls, 3);
  check('omitting outer blocker cannot use its proof', nested(['unrelated']), null);
  check('outer without blocker ran again', outerCalls, 4);
});

withCanonQuestion(() => {
  let localCalls = 0;
  const local = {};
  function localCycle() {
    return guardedCanonAnswer(kind, [], local, new Set(['incoming']), () => {
      localCalls++;
      const visited = new Set(['incoming', 'local']);
      return cycleGuardHas(visited, 'local') ? null : 'answer';
    });
  }
  check('new local cycle', localCycle(), null);
  check('new local cycle repeated', localCycle(), null);
  check('local cycle does not become an incoming proof', localCalls, 2);
  check('unusable cycle proofs do not occupy the table', canonAnswerTable(kind, []).has(local), false);
});

withCanonQuestion(() => {
  let outerCalls = 0;
  const outer = {};
  const inner = {};
  function caughtCut() {
    return guardedCanonAnswer(kind, [], outer, new Set(['incoming']), () => {
      outerCalls++;
      throwsWith('nested failed question', () => guardedCanonAnswer(kind, [], inner, new Set(['local']), () => {
        cycleGuardHas(new Set(['local']), 'local');
        throw new Error('nested sentinel');
      }), 'nested sentinel');
      return 42;
    });
  }
  check('caught failure keeps enclosing result', caughtCut(), 42);
  check('caught failure repeated', caughtCut(), 42);
  check('throw preserves cut in enclosing question', outerCalls, 2);
});

withCanonQuestion(() => {
  let lookupCalls = 0;
  const narrowed = {};
  function lookup() {
    return guardedCanonAnswer(kind, [], narrowed, new Set(), () => {
      lookupCalls++;
      refuseReentry();
      return null;
    });
  }
  check('refused lookup result', lookup(), null);
  check('refused lookup result repeated', lookup(), null);
  check('refused lookup does not become a stable answer', lookupCalls, 2);
  check('narrowed proof is not retained', canonAnswerTable(kind, []).has(narrowed), false);
});
withCanonQuestion(() => {
  const inner = {};
  const outer = {};
  let innerCalls = 0;
  let outerCalls = 0;
  function read(seen) {
    return guardedCanonAnswer(kind, [], inner, seen, () => {
      innerCalls++;
      return withinAliasWalkBudget(() => cycleGuardHas(seen, 'blocked') ? null : 42);
    });
  }
  function askOuter(seen) {
    return guardedCanonAnswer(kind, [], outer, seen, () => {
      outerCalls++;
      return read(seen);
    });
  }
  function atDepth(depth, readValue) {
    return depth ? withinAliasWalkBudget(() => atDepth(depth - 1, readValue)) : readValue();
  }
  const empty = new Set();
  check('prime inner proof', read(empty), 42);
  check('outer reuses inner near ceiling', atDepth(MAX_KEY_DEPTH - 1, () => askOuter(empty)), 42);
  check('room for the last step', innerCalls, 1);
  check('cached inner miss reaches outer', askOuter(new Set(['blocked'])), null);
  check('new blocker evaluates inner', innerCalls, 2);
  check('cached inner depth reaches outer', atDepth(MAX_KEY_DEPTH, () => askOuter(empty)), null);
  check('exact cutoff can repeat', atDepth(MAX_KEY_DEPTH, () => askOuter(empty)), null);
  check('cutoff ran once', innerCalls, 3);
  check('shallower outer proof survives cutoff', askOuter(empty), 42);
  check('outer evaluated once per variant', outerCalls, 3);
});
finish();
