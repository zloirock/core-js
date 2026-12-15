// Context queries must stop at the boundary that answers them. Count syntax-slot
// and parent reads after parsing, outside the parser's own traversal and scope setup.
import {
  bindingInvisibleFromUseRegion,
  bindingWrittenBeyondItsFrame,
  buildScopeReassignmentIndex,
  classStaticSlotMember,
  collectFileCensus,
  completeBranchWritesBefore,
  WRAPPED_WRITE_NAMES,
  isForXWriteTarget,
  isGuardedAliasingWrite,
  isTopLevelThisContext,
  noteRenderRetiredWrites,
  reassignmentDominatesUsage,
  reassignmentValueEnumeration,
  receiverSlotRead,
  readRunsBeforeWrites,
  runsWithoutOwnVarSlot,
  synthHoistedBinding,
  unwrapRuntimeExpr,
  walkAstChildren,
  walkAstNodes,
  varInitDominatesUsage,
  withCanonQuestion,
  withPresenceReadQuestion,
  withReentrantQuestion,
  withTraversalCaches,
  wrapScopeBindingLookup,
  writeNeverRuns,
} from '../../packages/core-js-polyfill-provider/helpers/ast-patterns.js';
import { createBabelAdapter } from '../../packages/core-js-babel-plugin/internals/detect-usage.js';
import { createEstreeAdapter } from '../../packages/core-js-unplugin/internals/detect-usage.js';
import { escapedCtorReferencesReducer, mutationShapesReducer } from '../../packages/core-js-polyfill-provider/detect-usage/mutations.js';
import { adapters, createChecker, findNode } from './harness.mjs';

const { check, checkDeep, checkTruthy, finish } = createChecker('ast-context-complexity');

for (const parser of adapters) {
  // Scalar positions and names cannot contain children. Keep those fields out of
  // array dispatch while visiting the same syntax through either raw walker.
  for (const recursive of [false, true]) {
    const program = parser.parseAndScope('const value = Map.groupBy(items, key); value;');
    const names = [];
    const { isArray } = Array;
    let scalarChecks = 0;
    let control;
    function visit(node) {
      if (node.type === 'Identifier') names.push(node.name);
      if (!recursive) walkAstChildren(node, visit);
    }
    Array.isArray = value => {
      if (value === null || typeof value !== 'object') scalarChecks++;
      return isArray(value);
    };
    try {
      Array.isArray('counter control');
      control = scalarChecks;
      scalarChecks = 0;
      if (recursive) walkAstNodes({ root: program.node, visit });
      else visit(program.node);
    } finally {
      Array.isArray = isArray;
    }
    const label = `${ parser.name }/scalar fields/${ recursive }`;
    check(`${ label }/counter control`, control, 1);
    check(`${ label }/array dispatch`, scalarChecks, 0);
    checkDeep(`${ label }/syntax visits`, names, ['value', 'Map', 'groupBy', 'items', 'key', 'value']);
  }

  // A deferred read needs the final value of a static field. Classify the sibling block once,
  // including receiver references inside a nested class, even when many reads ask about it.
  for (const [label, body, opaque] of [
    ['plain', 'side();', false],
    ['nested this', 'class N { static { (() => this)(); } }', true],
    ['eval after nested block', 'class N { static {} } eval;', true],
    ['super', 'super.m();', true],
  ]) {
    const program = parser.parseAndScope(`class C { static slot = Math; static { hook(); ${ body } }
      static { f = () => C.slot.sumPrecise(0); } }`);
    const [cls] = program.node.body;
    const readNode = parser.pickPath(program, 'MemberExpression', at => at.node.property.name === 'sumPrecise').node;
    const want = opaque ? undefined : cls.body.body[0];
    const name = `${ parser.name }/deferred static field/${ label }`;
    let visits = 0;
    Object.defineProperty(cls.body.body[1].body[0], 'blockProbe', {
      enumerable: true,
      get() { visits++; return null; },
    });
    check(`${ name }/standalone`, classStaticSlotMember(cls, 'slot', { readNode }), want);
    checkTruthy(`${ name }/standalone visited block`, visits > 0);
    collectFileCensus(program.node, []);
    visits = 0;
    for (let i = 0; i < 16; i++) check(`${ name }/read ${ i }`, classStaticSlotMember(cls, 'slot', { readNode }), want);
    check(`${ name }/block rescans`, visits, 0);
  }

  // A declaration or a complete branch is never a logical-assignment target.
  // Guard queries must not index writes in unrelated nested function bodies.
  for (const size of [32, 128]) for (const [shape, source, hostType, guarded] of [
    ['plain', 'var C = Map;', null, false],
    ['guarded', 'if (flag) { var C = Map; }', null, true],
    ['if', 'if (flag) { var C = Map; } else { var C = Set; }', 'IfStatement'],
    ['switch', 'switch (flag) { case 0: var C = Map; break; default: var C = Set; }', 'SwitchStatement'],
    ['try', 'try { var C = Map; } catch (error) { var C = Set; }', 'TryStatement'],
  ]) {
    const program = parser.parseAndScope(`function f(flag) {
      ${ source } use(C); function nested() { ${ 'sink(0);'.repeat(size) } }
    }`);
    const owner = parser.pickPath(program, 'FunctionDeclaration', path => path.node.id.name === 'f').node;
    const nested = parser.pickPath(program, 'FunctionDeclaration', path => path.node.id.name === 'nested').node;
    const writes = parser.collectPaths(program, 'VariableDeclarator').map(path => path.node);
    const read = parser.pickPath(program, 'CallExpression', path => path.node.callee.name === 'use').node;
    const host = hostType && parser.pickPath(program, hostType).node;
    const label = `${ parser.name }/guard indexing/${ shape }/${ size }`;
    let visits = 0;
    for (const node of nested.body.body) Object.defineProperty(node, 'guardWalkProbe', {
      configurable: true,
      enumerable: true,
      get() { visits++; return null; },
    });
    try {
      walkAstNodes({ root: nested.body, visit() { return true; } });
      check(`${ label }/counter control`, visits, size);
      visits = 0;
      if (host) check(`${ label }/complete branch`, completeBranchWritesBefore({
        ownerNode: owner,
        name: 'C',
        writeNodes: writes,
        readNode: read,
      }), host);
      else check(`${ label }/declaration guard`, isGuardedAliasingWrite({
        node: writes[0],
        kind: 'var',
        ownerNode: owner,
      }), guarded);
      check(`${ label }/no unrelated body walk`, visits, 0);
    } finally {
      for (const node of nested.body.body) delete node.guardWalkProbe;
    }
  }

  // Each parameter gets its type from a different early exit in the same statement list.
  // Rebuilding the index for every use rereads the preceding guards even if their types are cached.
  for (const size of [16, 64]) {
    const names = Array.from({ length: size }, (unused, i) => `v${ i }`);
    const types = names.map((unused, i) => i % 2 ? 'string' : 'number');
    const body = names.map((name, i) => `if (typeof ${ name } !== '${ types[i] }') return; ${ name };`);
    const program = parser.parseAndScope(`function probe(${ names.join(', ') }) { ${ body.join('\n') } }`);
    const uses = parser.collectPaths(program, 'ExpressionStatement');
    const fn = parser.pickPath(program, 'FunctionDeclaration');
    const resolver = parser.makeResolver();
    let reads = 0;
    for (const { node } of parser.collectPaths(program, 'IfStatement')) {
      const { test } = node;
      Object.defineProperty(node, 'test', {
        get() { reads++; return test; },
      });
    }
    const label = `${ parser.name }/preceding guard index/${ size }`;
    // Count actual parameter slots examined, including native array searches.
    const last = fn.get('params').at(-1);
    let paramReads = 0;
    fn.node.params = new Proxy(fn.node.params, {
      get(params, key) {
        if (typeof key === 'string' && /^\d+$/.test(key)) paramReads++;
        return params[key];
      },
    });
    check(`${ label }/live parameter`, runsWithoutOwnVarSlot(last), true);
    check(`${ label }/indexed parameter read`, paramReads, 1);
    for (const key of [undefined, 0]) {
      check(`${ label }/missing or stale parameter key ${ key }`, runsWithoutOwnVarSlot({ parentPath: fn, node: last.node, key }), true);
    }
    paramReads = 0;
    checkDeep(`${ label }/types`, uses.map(use => resolver.resolveNodeType(use.get('expression'))?.type), types);
    checkTruthy(`${ label }/linear guard reads (${ reads })`, reads >= size && reads <= 4 * size);
    check(`${ label }/parameter slots read from the body`, paramReads, 0);
    const lookup = wrapScopeBindingLookup((scope, name) => scope.getBinding(name));
    checkTruthy(`${ label }/missing name`, uses.every(path => !lookup({ scope: path.scope, name: 'missing', path })));
    check(`${ label }/parameter slots searched for a constructor property`, paramReads, 0);
  }

  // One constructor can contain both ordinary parameters and TS parameter properties. Each
  // guarded use also looks up an unrelated name; neither lookup should rescan its parameters.
  for (const size of [16, 64]) {
    const names = Array.from({ length: size }, (_, i) => `v${ i }`);
    const properties = names.map(name => `public ${ name }: string`);
    const source = `class C { constructor(ordinary, ${ properties.join(', ') }) { ${ names.join('; ') }; } }`;
    const program = parser.parseAndScope(source);
    const uses = parser.collectPaths(program, 'ExpressionStatement');
    const ctor = parser.pickPath(program, 'TSParameterProperty').parentPath;
    const lookup = wrapScopeBindingLookup((scope, name) => scope.getBinding(name));
    function read(path, name) {
      return lookup({ scope: path.scope, name, path });
    }
    const label = `${ parser.name }/constructor parameter index/${ size }`;
    let reads = 0;
    ctor.node.params = new Proxy(ctor.node.params, {
      get(params, key) {
        if (typeof key === 'string' && /^\d+$/.test(key)) reads++;
        return params[key];
      },
    });
    withTraversalCaches(false, () => {
      checkTruthy(`${ label }/absent names`, uses.every(path => !read(path, 'missing')));
      checkTruthy(`${ label }/linear misses (${ reads })`, reads <= size + 1);
      check(`${ label }/first property`, read(uses[0], names[0])?.kind, 'param');
      reads = 0;
      checkTruthy(`${ label }/distinct property bindings`, uses.every((path, i) => read(path, names[i])?.kind === 'param'));
      checkTruthy(`${ label }/linear reads after first path list (${ reads })`, reads <= 6 * size);
    }, { stableParameterProperties: true });
    // A sibling can replace one slot in place between walks, even when the array length is unchanged.
    const property = parser.pickPath(parser.parseAndScope('class D { constructor(public missing: string) {} }'), 'TSParameterProperty');
    ctor.node.params[size] = property.node;
    withTraversalCaches(true, () => {
      check(`${ label }/sibling's new name`, read(uses[0], 'missing')?.kind, 'param');
      check(`${ label }/sibling's removed name`, !!read(uses[0], names.at(-1)), false);
    });
  }

  // A deferred read keeps later writes without indexing its body for a loop. An explicit
  // assignment also spells its value without locating the frame of a sibling function.
  for (const size of [16, 64]) for (const everyWrite of [false, true]) {
    const program = parser.parseAndScope(`function outer() {
      let value = "initial";
      function read() { ${ 'sink(0);'.repeat(size) } use(value); }
      function write() { value = "next"; }
    }`);
    const owner = parser.pickPath(program, 'FunctionDeclaration', path => path.node.id.name === 'outer');
    const read = parser.pickPath(program, 'FunctionDeclaration', path => path.node.id.name === 'read');
    const declaration = parser.pickPath(program, 'VariableDeclarator');
    const assignment = parser.pickPath(program, 'AssignmentExpression').node;
    const usagePath = parser.pickPath(program, 'CallExpression', path => path.node.callee.name === 'use');
    const binding = {
      node: declaration.node,
      declarationPath: declaration,
      scope: { block: owner.node },
      constantViolations: [assignment],
    };
    const padding = read.node.body.body.slice(0, size);
    let visits = 0;
    for (const node of padding) Object.defineProperty(node, 'writeWalkProbe', {
      configurable: true,
      enumerable: true,
      get() { visits++; return null; },
    });
    const label = `${ parser.name }/write context/${ size }/${ everyWrite }`;
    try {
      walkAstNodes({ root: read.node, visit() { return true; } });
      check(`${ label }/counter control`, visits, size);
      visits = 0;
      const result = reassignmentValueEnumeration({ binding, usagePath, name: 'value', countDeadWrites: true, everyWrite });
      checkDeep(`${ label }/values`, result.nodes.map(node => node.value), ['next']);
      check(`${ label }/complete`, result.complete, true);
      check(`${ label }/no unrelated body walk`, visits, 0);
    } finally {
      for (const node of padding) delete node.writeWalkProbe;
    }
  }

  // Both trackers' write identities retain the short-circuit guard. The target's
  // parent already identifies the operator without indexing unrelated function bodies.
  for (const operator of ['=', '&&=', '||=', '??=']) for (const target of ['C', 'box.C', '(box[key] as any)']) {
    const program = parser.parseAndScope(`function f(C, box, key) {
      ${ target } ${ operator } Set; use(${ target });
      function sibling() { sink(); }
    }`);
    const assignment = parser.pickPath(program, 'AssignmentExpression').node;
    const usagePath = parser.pickPath(program, 'CallExpression', path => path.node.callee.name === 'use');
    const sibling = parser.pickPath(program, 'ExpressionStatement', path => path.node.expression.callee?.name === 'sink').node;
    const label = `${ parser.name }/write guard/${ target }/${ operator }`;
    let visits = 0;
    Object.defineProperty(sibling, 'guardWalkProbe', {
      enumerable: true,
      get() {
        visits++;
        return null;
      },
    });
    walkAstChildren(sibling, () => { /* exercise the counter */ });
    check(`${ label }/counter control`, visits, 1);
    visits = 0;
    for (const write of [assignment, unwrapRuntimeExpr(assignment.left)]) check(
      `${ label }/${ write.type }`,
      reassignmentDominatesUsage({ reassignmentNodes: [write], usagePath }),
      operator === '=',
    );
    check(`${ label }/unrelated body visits`, visits, 0);
  }

  // Width in ordinary expressions must not build empty write/shadow lists per node.
  // Count empty array iteration only in the synchronous scan, after parsing and setup.
  for (const size of [64, 256]) {
    const program = parser.parseAndScope(`function f() { var value = 0; value = ${ '1 + '.repeat(size) }0; return value; }`);
    const owner = parser.pickPath(program, 'FunctionDeclaration').node;
    const declaration = parser.pickPath(program, 'VariableDeclarator').node;
    const assignment = parser.pickPath(program, 'AssignmentExpression').node;
    const original = Array.prototype[Symbol.iterator];
    let empty = 0;
    let index;
    try {
      // eslint-disable-next-line no-extend-native -- Count only this synchronous scan; restore in finally.
      Array.prototype[Symbol.iterator] = function () {
        if (!this.length) empty++;
        return original.call(this);
      };
      Array.from([]);
      check(`${ parser.name }/write scan/${ size }/counter control`, empty, 1);
      empty = 0;
      index = buildScopeReassignmentIndex(owner);
    } finally {
      // eslint-disable-next-line no-extend-native -- Restore the exact original iterator.
      Array.prototype[Symbol.iterator] = original;
    }
    check(`${ parser.name }/write scan/${ size }/names`, index.size, 1);
    check(`${ parser.name }/write scan/${ size }/writes`, index.get('value')?.length, 2);
    check(`${ parser.name }/write scan/${ size }/initializer`, index.get('value')?.[0], declaration);
    check(`${ parser.name }/write scan/${ size }/assignment`, index.get('value')?.[1], assignment);
    checkTruthy(`${ parser.name }/write scan/${ size }/bounded empty lists`, empty < 64, `${ empty } empty lists`);
  }

  // Different writes under one label share its structural break answer, even when
  // a presence question cannot retain value answers. Count walks, not elapsed time.
  for (const size of [16, 64]) {
    for (const breaks of [false, true]) {
      for (const scope of ['traversal', 'question', 'presence', 'lookup']) {
        const names = Array.from({ length: size }, (unused, i) => `value${ i }`);
        const program = parser.parseAndScope(`function f(flag) {
          outer: { ${ breaks ? 'if (flag) break outer;' : '' }
            ${ names.map(name => `var ${ name } = Map; ${ name } = Set;`).join(' ') }
          } return [${ names.join(', ') }];
        }`);
        const label = parser.pickPath(program, 'LabeledStatement').node;
        const declarations = parser.collectPaths(program, 'VariableDeclarator');
        const writes = parser.collectPaths(program, 'AssignmentExpression');
        const adapter = { decidedSelection: () => null };
        const usagePath = parser.pickPath(program, 'ReturnStatement');
        let walks = 0;
        Object.defineProperty(label.body, 'labelWalkProbe', {
          configurable: true,
          enumerable: true,
          get() { walks++; return null; },
        });
        const name = `${ parser.name }/label breaks/${ size }/${ breaks }/${ scope }`;
        try {
          walkAstNodes({ root: label.body, visit() { return true; } });
          check(`${ name }/counter control`, walks, 1);
          walks = 0;
          function query() {
            for (const declaration of declarations) check(
              `${ name }/${ declaration.node.id.name }`,
              varInitDominatesUsage({ declaratorNode: declaration.node, usagePath }),
              !breaks,
            );
            check(`${ name }/writes remain reachable`, writes.some(write => writeNeverRuns({ write, usagePath, adapter })), false);
          }
          // eslint-disable-next-line max-depth -- Preserve the parser, size, break and scope axes.
          if (scope === 'traversal') withTraversalCaches(true, query);
          else withCanonQuestion(() => scope === 'presence' ? withPresenceReadQuestion(query)
            : scope === 'lookup' ? withReentrantQuestion(query, 'lookup') : query());
          checkTruthy(`${ name }/bounded body walks`, walks > 0 && walks <= 4, `${ walks } body walks`);
        } finally {
          delete label.body.labelWalkProbe;
        }
      }
    }
  }

  // A rewriting traversal may change the body between two queries in the same visit.
  {
    const program = parser.parseAndScope(`function f(flag) {
      outer: { if (flag) break outer; var a = Map, b = Map; } return [a, b];
    }`);
    const branch = parser.pickPath(program, 'IfStatement').node;
    const declarations = parser.collectPaths(program, 'VariableDeclarator');
    const usagePath = parser.pickPath(program, 'ReturnStatement');
    withTraversalCaches(false, () => {
      check(`${ parser.name }/mutable label/has break`, varInitDominatesUsage({ declaratorNode: declarations[0].node, usagePath }), false);
      branch.consequent = { type: 'EmptyStatement' };
      check(
        `${ parser.name }/mutable label/removed break`,
        varInitDominatesUsage({ declaratorNode: declarations[1].node, usagePath }),
        true,
      );
    });
  }

  // The same AST can be queried after a sibling pass changes a break. Read-only
  // answers must leave with their scope, including exceptional and mutable exits.
  for (const scope of ['traversal', 'question', 'mutable', 'unscoped']) {
    const program = parser.parseAndScope(`function f(flag) {
      outer: { if (flag) break outer; var a = Map, b = Map, c = Map, d = Map; }
      return [a, b, c, d];
    }`);
    const branch = parser.pickPath(program, 'IfStatement').node;
    const jump = branch.consequent;
    const declarations = parser.collectPaths(program, 'VariableDeclarator');
    const usagePath = parser.pickPath(program, 'ReturnStatement');
    function run(visit) {
      return scope === 'question' ? withCanonQuestion(visit)
        : scope === 'unscoped' ? visit() : withTraversalCaches(scope === 'traversal', visit);
    }
    function query(index) {
      return varInitDominatesUsage({ declaratorNode: declarations[index].node, usagePath });
    }
    const name = `${ parser.name }/label scope/${ scope }`;
    const failure = new Error('label query failed');
    let caught;
    try {
      run(() => {
        check(`${ name }/before edit`, query(0), false);
        throw failure;
      });
    } catch (error) { caught = error; }
    check(`${ name }/error propagated`, caught, failure);
    branch.consequent = { type: 'EmptyStatement' };
    run(() => {
      check(`${ name }/after edit`, query(1), true);
      check(`${ name }/second read`, query(2), true);
    });
    branch.consequent = jump;
    run(() => check(`${ name }/restored break`, query(3), false));
  }

  // Equal label spellings in separate blocks do not share a structural answer.
  {
    const program = parser.parseAndScope(`function f(flag) {
      same: { if (flag) break same; var a = Map; }
      same: { var b = Map; }
      return [a, b];
    }`);
    const declarations = parser.collectPaths(program, 'VariableDeclarator');
    const usagePath = parser.pickPath(program, 'ReturnStatement');
    withCanonQuestion(() => {
      declarations.forEach((declaration, index) => check(
        `${ parser.name }/equal label names/${ index }`,
        varInitDominatesUsage({ declaratorNode: declaration.node, usagePath }),
        index === 1,
      ));
    });
  }

  // Redeclared initializers ask both the guard collector and the owner-level write
  // channel about the same label. An unlabeled loop break does not end that label.
  for (const [shape, before, complete] of [
    ['plain', '', true],
    ['own break', 'if (flag) break outer;', false],
    ['loop break', 'for (;;) { break; }', true],
  ]) {
    const program = parser.parseAndScope(`function f(flag) {
      var C = Map; outer: { ${ before } var C = Set; } return C.prototype;
    }`);
    const usagePath = parser.pickPath(program, 'MemberExpression');
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const binding = adapter.getBinding({ scope: usagePath.scope, path: usagePath, name: 'C' });
    withCanonQuestion(() => {
      const result = reassignmentValueEnumeration({ binding, usagePath, everyWrite: true });
      check(`${ parser.name }/labeled redeclaration/${ shape }/complete`, result.complete, complete);
      checkDeep(`${ parser.name }/labeled redeclaration/${ shape }/values`, result.nodes.map(node => node.name), complete ? ['Set'] : []);
    });
  }

  // Raw child scheduling must retain receiver and exception boundaries independently.
  // An arrow keeps its receiver but opens a deferred exception region.
  {
    const program = parser.parseAndScope(`
      this.outer;
      function f(value = this.parameter) {
        try { this.direct; const later = () => this.deferred; }
        catch (error) { this.caught; }
        finally { this.finalized; }
      }
    `);
    const owner = parser.pickPath(program, 'FunctionDeclaration').node;
    const handler = parser.pickPath(program, 'CatchClause').node;
    const seen = new Map();
    collectFileCensus(program.node, [{
      visit(node, frame) {
        if (node.type === 'MemberExpression') seen.set(node.property.name, frame);
      },
      result() { return {}; },
    }]);
    check(`${ parser.name }/census frames/all slots`, seen.size, 6);
    for (const name of ['outer', 'parameter', 'direct', 'deferred', 'caught', 'finalized']) {
      const frame = seen.get(name);
      check(`${ parser.name }/census frames/${ name }/receiver`, frame.thisOwner, name === 'outer' ? null : owner);
      check(`${ parser.name }/census frames/${ name }/top this`, frame.atThisTopLevel, name === 'outer');
      check(`${ parser.name }/census frames/${ name }/scope`, frame.scopes.includes(owner), name !== 'outer');
      check(`${ parser.name }/census frames/${ name }/handler`, frame.throwHandler, name === 'direct' ? handler : null);
    }
  }

  // A top-level variable cannot be hidden by a definition-time region, even at a nested use.
  {
    const program = parser.parseAndScope('let rows; function read(value = rows) {}');
    const [declaration, fn] = program.get('body');
    const use = fn.get('params')[0].get('right');
    let climbs = 0;
    const observed = new Proxy(use, {
      get(target, key) {
        if (key === 'parentPath') climbs++;
        return target[key];
      },
    });
    check(`${ parser.name }/program binding/visible`, bindingInvisibleFromUseRegion(declaration.get('declarations')[0], observed), false);
    check(`${ parser.name }/program binding/use ancestry`, climbs, 0);
  }

  // Each assignment reaches its observers in registration order. A filtered observer
  // should do no work for the identifiers and literals between assignments.
  {
    const program = parser.parseAndScope('let x; x = 1; x = 2;');
    const visits = [];
    const assignments = {
      types: ['AssignmentExpression'],
      visit(node) { visits.push(node.type); },
      result() { return {}; },
    };
    collectFileCensus(program.node, [
      assignments,
      {
        visit(node) { if (node.type === 'AssignmentExpression') visits.push('all'); },
        result() { return {}; },
      },
      assignments,
    ]);
    checkDeep(`${ parser.name }/census/filtered visits`, visits, [
      'AssignmentExpression',
      'all',
      'AssignmentExpression',
      'AssignmentExpression',
      'all',
      'AssignmentExpression',
    ]);
  }

  // Locating reads inside or outside static initializers must not rescan preceding methods.
  for (const size of [8, 64]) {
    const methods = Array.from({ length: size }, (unused, i) => `m${ i }() {}`).join('\n');
    const uses = 'consume(box.value);'.repeat(size);
    const program = parser.parseAndScope(`export class Holder {
      ${ methods }
      static { const box = {}; ${ uses } }
      inspect(box) { ${ uses } }
      static last = (() => { const box = {}; ${ uses } })();
    }`);
    const members = program.node.body[0].declaration.body.body;
    let reads = 0;
    for (const member of members.slice(0, size)) {
      const { start } = member;
      Object.defineProperty(member, 'start', {
        get() { reads++; return start; },
      });
    }
    collectFileCensus(program.node, [mutationShapesReducer(), escapedCtorReferencesReducer()]);
    checkTruthy(`${ parser.name }/class method positions/${ size }`, reads <= 2 * size, `${ reads } reads`);
  }

  // A census visits every leaf without asking it for a scope or annotation context
  // that no child can inherit. Empty child lists have the same bound as absent ones.
  for (const size of [32, 128]) {
    const program = parser.parseAndScope('var rows = []; rows.length;'.repeat(size));
    const leaves = new Map();
    walkAstNodes({ root: program.node, visit(node) {
      let children = false;
      walkAstChildren(node, () => { children = true; });
      if (!children) leaves.set(node, Object.getOwnPropertyDescriptor(node, 'type'));
    } });
    const visited = new Set();
    let reads = 0;
    for (const [node, descriptor] of leaves) Object.defineProperty(node, 'type', {
      configurable: descriptor.configurable,
      enumerable: descriptor.enumerable,
      get() { if (visited.has(node)) reads++; return descriptor.value; },
    });
    try {
      for (const node of leaves.keys()) {
        visited.add(node);
        Reflect.get(node, 'type');
      }
      check(`${ parser.name }/census leaves/${ size }/counter control`, reads, leaves.size);
      visited.clear();
      reads = 0;
      collectFileCensus(program.node, [{
        visit(node) { if (leaves.has(node)) visited.add(node); },
        result() { return {}; },
      }]);
      check(`${ parser.name }/census leaves/${ size }/all leaves visited`, visited.size, leaves.size);
      checkTruthy(`${ parser.name }/census leaves/${ size }/bounded context reads`, reads <= leaves.size, `${ reads } reads for ${ leaves.size } leaves`);
    } finally {
      for (const [node, descriptor] of leaves) Object.defineProperty(node, 'type', descriptor);
    }
  }

  // Re-emitting each write in a wide scope must not rebuild every sibling path per binding.
  // Carry the source write under a fresh statement, preserving its source span and ancestry.
  for (const size of [32, 128]) {
    for (const deferred of [false, true]) {
      const names = Array.from({ length: size }, (unused, i) => `rows${ i }`);
      const source = names.map(name => `${ deferred ? `const holder${ name } = { get value() { ` : '' }
        ${ name } = [2]; ${ deferred ? '} };' : '' } ${ name }.at(0);`).join('\n');
      const program = parser.parseAndScope(`let ${ names.join(', ') }; ${ source }`);
      const writes = parser.collectPaths(program, 'AssignmentExpression');
      const reads = parser.collectPaths(program, 'MemberExpression', p => p.node.property.name === 'at');
      const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
      const bindings = reads.map((read, i) => adapter.getBinding({ scope: read.scope, name: names[i], path: read }));
      const descriptor = Object.getOwnPropertyDescriptor(program, 'get');
      const originalGet = program.get;
      let materialized = 0;
      program.get = function (key, ...args) {
        const result = originalGet.call(this, key, ...args);
        if (key === 'body') materialized += result.length;
        return result;
      };
      const label = `${ parser.name }/${ deferred ? 'getter' : 'same' } frame/${ size }`;
      try {
        program.get('body');
        checkTruthy(`${ label }/path counter control`, materialized >= size, `${ materialized } paths`);
        materialized = 0;
        writes.forEach((write, i) => {
          let statement = write;
          while (statement.parentPath?.node !== program.node) statement = statement.parentPath;
          statement.replaceWith({ ...statement.node });
          check(`${ label }/writer ${ i }`, bindingWrittenBeyondItsFrame(bindings[i]), deferred);
        });
        checkTruthy(`${ label }/bounded sibling paths`, materialized <= 4 * program.node.body.length, `${ materialized } paths`);
      } finally {
        if (descriptor) Object.defineProperty(program, 'get', descriptor);
        else delete program.get;
      }
    }
  }

  // A receiver's write-frame proof must find its writes without traversing unrelated bodies.
  // Scope and the canonical write census are prepared before counting this placement query.
  for (const size of [32, 128]) {
    const padding = Array.from({ length: size }, (unused, i) => `function padding${ i }() { return [${ i }]; }`).join('\n');
    for (const [name, source, deferred, cloned] of [
      ['same frame', 'rows = [2];', false],
      ['getter frame', 'const holder = { get at() { rows = [2]; } };', true],
      ['cloned getter frame', 'const holder = { get at() { rows = [2]; } };', true, true],
    ]) {
      const program = parser.parseAndScope(`let rows = [1]; ${ padding } ${ source } rows.at(0);`);
      const path = parser.pickPath(program, 'MemberExpression', p => p.node.property.name === 'at');
      const bodies = parser.collectPaths(program, 'FunctionDeclaration', p => p.node.id.name.startsWith('padding'));
      const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
      const binding = adapter.getBinding({ scope: path.scope, name: 'rows', path });
      if (cloned) {
        check(`${ parser.name }/${ name }/${ size }/original writer frame`, bindingWrittenBeyondItsFrame(binding), deferred);
        const write = parser.pickPath(program, 'AssignmentExpression');
        write.replaceWith({ ...write.node, left: { ...write.node.left }, right: { ...write.node.right } });
      }
      const descriptors = bodies.map(body => Object.getOwnPropertyDescriptor(body.node, 'body'));
      let reads = 0;
      bodies.forEach((body, index) => Object.defineProperty(body.node, 'body', {
        configurable: descriptors[index].configurable,
        enumerable: descriptors[index].enumerable,
        get() { reads++; return descriptors[index].value; },
      }));
      try {
        walkAstNodes({ root: program.node, visit() { return true; } });
        checkTruthy(`${ parser.name }/${ name }/${ size }/body counter control`, reads >= size, `${ reads } body reads`);
        reads = 0;
        check(`${ parser.name }/${ name }/${ size }/writer frame`, bindingWrittenBeyondItsFrame(binding), deferred);
        check(`${ parser.name }/${ name }/${ size }/no unrelated body scans`, reads, 0);
      } finally {
        bodies.forEach((body, index) => Object.defineProperty(body.node, 'body', descriptors[index]));
      }
    }
  }

  // Several binding views can retain the same source write after its callback is copied.
  // One read-only question must not rebuild the whole file for every view of that write.
  for (const size of [8, 32]) for (const context of ['question', 'traversal', 'plain', 'presence', 'reentrant']) {
    const program = parser.parseAndScope('function run(rows) { rows = [...rows]; return rows.at(0); }');
    const owner = parser.pickPath(program, 'FunctionDeclaration');
    const use = parser.pickPath(program, 'MemberExpression');
    const original = parser.pickPath(program, 'AssignmentExpression').node;
    const native = use.scope.getBinding('rows');
    const binding = { ...native, constantViolations: [original], constant: false };
    buildScopeReassignmentIndex(owner.node);
    owner.replaceWith({ ...owner.node, body: { ...owner.node.body, body: [...owner.node.body.body] } });
    const write = parser.pickPath(program, 'AssignmentExpression');
    noteRenderRetiredWrites(write.node);
    write.replaceWith({ ...write.node, left: { ...write.node.left } });
    const path = parser.pickPath(program, 'MemberExpression');
    let root = path;
    while (root.parentPath) root = root.parentPath;
    const label = `${ parser.name }/copied write/${ context }/${ size }`;
    const { traverse } = root;
    let traversals = 0;
    root.traverse = function (...args) {
      traversals++;
      return traverse.apply(this, args);
    };
    function lookup() {
      // Trackers may return distinct views with the same declaration and source records.
      return wrapScopeBindingLookup(() => ({ ...binding }), () => false)({ scope: path.scope, name: 'rows', path });
    }
    function visit() {
      for (let i = 0; i < size; i++) {
        const writes = lookup().constantViolations;
        check(`${ label }/one live write/${ i }`, writes.length, 1);
        check(`${ label }/copied write/${ i }`, (writes[0].node ?? writes[0]) === original, false);
      }
    }
    try {
      root.traverse({});
      check(`${ label }/traversal counter control`, traversals, 1);
      traversals = 0;
      if (context === 'plain') visit();
      else if (context === 'traversal') withTraversalCaches(true, visit);
      else withCanonQuestion(() => context === 'presence' ? withPresenceReadQuestion(visit)
        : context === 'reentrant' ? withReentrantQuestion(visit, 'lookup') : visit());
      const reusable = context === 'question' || context === 'traversal';
      check(`${ label }/bounded live index builds`, traversals, reusable ? 1 : size);
      // A later question must observe a restored source write, then its replacement again.
      parser.pickPath(program, 'AssignmentExpression').replaceWith(original);
      check(`${ label }/restored write`, withCanonQuestion(() => lookup()).constantViolations.some(item => (item.node ?? item) === original), true);
      parser.pickPath(program, 'AssignmentExpression').replaceWith({ ...original, left: { ...original.left } });
      check(`${ label }/replacement after restore`, withCanonQuestion(() => lookup()).constantViolations.some(item => (item.node ?? item) === original), false);
    } finally {
      root.traverse = traverse;
    }
  }

  // The tracker already knows this var and its write. Only a missing binding needs
  // the write index again to construct a replacement.
  {
    const program = parser.parseAndScope(`var rows = []; rows = [1]; ${ 'rows.at(0);'.repeat(32) }`);
    const paths = parser.collectPaths(program, 'MemberExpression');
    const write = parser.pickPath(program, 'AssignmentExpression').node;
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({ method: 'usage-pure' });
    const lookup = wrapScopeBindingLookup((scope, name) => scope.getBinding(name));
    function query(path) { return { scope: path.scope, name: 'rows', path }; }
    const binding = lookup(query(paths[0]));
    adapter.getBinding(query(paths[0]));
    const label = `${ parser.name }/native var with writes`;
    // Babel records the assignment, ESTree its target. Both represent this single write.
    const writes = binding.constantViolations.map(path => path.node === write.left ? path.parentPath.node : path.node);
    checkDeep(`${ label }/write retained`, writes, [write]);
    const incomplete = { kind: 'var', path: binding.path, scope: binding.scope, constant: true, constantViolations: [] };
    const repaired = wrapScopeBindingLookup(() => incomplete)(query(paths[0]));
    checkDeep(`${ label }/missing native write recovered`, repaired.constantViolations.map(v => v.node), [write]);
    const original = Map.prototype.get;
    let lookups = 0;
    try {
      // eslint-disable-next-line no-extend-native -- Count only this parsed owner's write list.
      Map.prototype.get = function (key) {
        const result = original.call(this, key);
        if (key === 'rows' && Array.isArray(result) && result.includes(write)) lookups++;
        return result;
      };
      checkDeep(`${ label }/recovered writes`, synthHoistedBinding(paths[0], 'rows').constantViolations, [write]);
      checkTruthy(`${ label }/recovery consults index`, lookups > 0);
      lookups = 0;
      checkTruthy(`${ label }/native identity`, paths.every(path => lookup(query(path)) === binding));
      check(`${ label }/redundant write lookups`, lookups, 0);
      lookups = 0;
      checkTruthy(`${ label }/adapter declaration`, paths.every(path => adapter.getBinding(query(path)).node === binding.path.node));
      checkTruthy(`${ label }/adapter write lookups`, lookups <= paths.length, `${ lookups } lookups`);
    } finally {
      // eslint-disable-next-line no-extend-native -- Restore the original method.
      Map.prototype.get = original;
    }
  }

  // An outer binding cannot be shadowed by a function with no matching parameter property.
  // Its declaration ancestry must not be walked at every node above every reference.
  for (const size of [32, 128]) {
    const program = parser.parseAndScope(`const rows = [1]; function read() { ${ 'rows.at(0);'.repeat(size) } }`);
    const paths = parser.collectPaths(program, 'MemberExpression', p => p.node.property.name === 'at');
    const lookup = wrapScopeBindingLookup((scope, name) => scope.getBinding(name));
    const native = paths[0].scope.getBinding('rows');
    const declaration = native.path;
    const descriptor = Object.getOwnPropertyDescriptor(declaration, 'parentPath');
    const { parentPath } = declaration;
    let reads = 0;
    Object.defineProperty(declaration, 'parentPath', {
      configurable: true,
      get() { reads++; return parentPath; },
    });
    try {
      for (const path of paths) check(
        `${ parser.name }/outer binding/${ size }/declaration`,
        lookup({ scope: path.scope, name: 'rows', path })?.path?.node,
        declaration.node,
      );
      checkTruthy(`${ parser.name }/outer binding/${ size }/bounded declaration ancestry`, reads > 0 && reads <= 2 * (size + 1), `${ reads } parent reads`);
    } finally {
      if (descriptor) Object.defineProperty(declaration, 'parentPath', descriptor);
      else delete declaration.parentPath;
    }
  }

  // Binding lookups share the enclosing-owner search instead of climbing every block
  // again for a possible constructor parameter. Count the full lookup, not one helper.
  for (const depth of [16, 64]) {
    const program = parser.parseAndScope(`const rows = []; function read() {
      ${ '{'.repeat(depth) } rows.at(0); ${ '}'.repeat(depth) }
    }`);
    const use = parser.pickPath(program, 'MemberExpression');
    const native = use.scope.getBinding('rows');
    const lookup = wrapScopeBindingLookup((scope, name) => scope.getBinding(name));
    const properties = [];
    let reads = 0;
    for (let path = use; path; path = path.parentPath) if (path.node.type === 'BlockStatement') {
      const descriptor = Object.getOwnPropertyDescriptor(path, 'parentPath');
      const { parentPath } = path;
      properties.push([path, descriptor]);
      Object.defineProperty(path, 'parentPath', {
        configurable: true,
        get() { reads++; return parentPath; },
      });
    }
    const label = `${ parser.name }/nested binding lookup/${ depth }`;
    try {
      withTraversalCaches(true, () => {
        check(`${ label }/initial declaration`, lookup({ scope: use.scope, name: 'rows', path: use })?.path?.node, native.path.node);
        checkTruthy(`${ label }/counter control`, reads > depth);
        reads = 0;
        for (let i = 0; i < 16; i++) check(
          `${ label }/repeated declaration/${ i }`,
          lookup({ scope: use.scope, name: 'rows', path: use })?.path?.node,
          native.path.node,
        );
        checkTruthy(`${ label }/bounded repeated ancestry`, reads <= 3 * 16 * (depth + 1), `${ reads } parent reads`);
      });
    } finally {
      for (const [path, descriptor] of properties) {
        if (descriptor) Object.defineProperty(path, 'parentPath', descriptor);
        else delete path.parentPath;
      }
    }
  }

  // Repeated calls of one wide reader must inspect its parameter shape once, not per call.
  for (const size of [32, 128]) {
    const params = ['o', ...Array.from({ length: size }, (unused, i) => `p${ i }`)];
    const calls = 'void pick(box);\n'.repeat(size);
    const program = parser.parseAndScope(`function pick(${ params.join(', ') }) { return o.rows; }
      const box = { rows: [8, 9] }; ${ calls } const result = box.rows;`);
    const fn = parser.pickPath(program, 'FunctionDeclaration', p => p.node.id.name === 'pick').node;
    const result = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'result').get('init');
    const box = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'box');
    const census = collectFileCensus(program.node, [mutationShapesReducer(), escapedCtorReferencesReducer()]);
    const adapter = (parser.name === 'babel' ? createBabelAdapter : createEstreeAdapter)({
      method: 'usage-pure',
      getWrittenContainerSlots: () => census.writtenContainerSlots,
      getContainerSlotIndex: () => census.containerSlotIndex,
    });
    const descriptors = fn.params.map(param => Object.getOwnPropertyDescriptor(param, 'type'));
    let reads = 0;
    fn.params.forEach((param, index) => Object.defineProperty(param, 'type', {
      configurable: true,
      enumerable: descriptors[index].enumerable,
      get() { reads++; return descriptors[index].value; },
    }));
    try {
      const resolver = parser.makeResolver();
      check(`${ parser.name }/local reader/${ size }/field type`, resolver.resolveNodeType(result)?.constructor, 'Array');
      checkTruthy(`${ parser.name }/local reader/${ size }/bounded parameter scans`, reads > 0 && reads <= 40 * (size + 1), `${ reads } parameter reads`);
      reads = 0;
      check(
        `${ parser.name }/local reader/${ size }/own slot remains unwritten`,
        adapter.isWrittenContainerSlot('box', ['rows'], box.node, result, result.node),
        false,
      );
      checkTruthy(`${ parser.name }/local reader/${ size }/bounded escape scans`, reads > 0 && reads <= 40 * (size + 1), `${ reads } parameter reads`);
    } finally {
      fn.params.forEach((param, index) => Object.defineProperty(param, 'type', descriptors[index]));
    }
  }

  for (const depth of [16, 64]) {
    for (const [name, source] of [
      ['function body', 'function local() { this.x; }'],
      ['field value', 'class C { x = this.x; }'],
      ['static block', 'class C { static { this.x; } }'],
    ]) {
      const program = parser.parseAndScope(`${ 'function outer() {'.repeat(depth) }${ source }${ '}'.repeat(depth) }`);
      const path = parser.pickPath(program, 'ThisExpression');
      const ancestors = [];
      for (let current = path; current; current = current.parentPath) ancestors.push(current);
      let reads = 0;
      const descriptors = ancestors.map(current => Object.getOwnPropertyDescriptor(current, 'parentPath'));
      for (const current of ancestors) {
        const { parentPath } = current;
        Object.defineProperty(current, 'parentPath', {
          configurable: true,
          get() { reads++; return parentPath; },
        });
      }
      try {
        check(`${ parser.name }/${ name }/${ depth }/own receiver`, isTopLevelThisContext(path), false);
        checkTruthy(`${ parser.name }/${ name }/${ depth }/bounded ancestry`, reads > 0 && reads <= 12, `${ reads } parent reads`);
      } finally {
        ancestors.forEach((current, index) => {
          if (descriptors[index]) Object.defineProperty(current, 'parentPath', descriptors[index]);
          else delete current.parentPath;
        });
      }
    }
  }

  // Mark only wrapped targets. A plain loop or sibling in a pattern must not
  // trigger a scope scan for every unrelated parameter with the same name.
  {
    const program = parser.parseAndScope('let x, y, z, w; for (x in {}) {} for (y of []) {} [z, (w as any)] = [1, 2];');
    collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
    checkDeep(`${ parser.name }/wrapped targets only`, [...WRAPPED_WRITE_NAMES.get(program.node)], ['w']);
  }

  // An ordinary expression cannot introduce a this owner, regardless of its width.
  // Its absent decorator slot must not be queried once per structural child.
  for (const size of [32, 128]) {
    const source = Array.from({ length: size }, (_, i) => `const x${ i } = this.x + source.value;`).join('\n');
    const program = parser.parseAndScope(source);
    let reads = 0;
    walkAstNodes({ root: program.node, visit(node) {
      Object.defineProperty(node, 'decorators', { configurable: true, enumerable: false, get() { reads++; } });
    } });
    let receivers = 0;
    collectFileCensus(program.node, [{
      visit(node, frame) {
        if (node.type !== 'ThisExpression') return;
        check(`${ parser.name }/${ size }/census receiver ${ receivers++ }`, frame.thisOwner, null);
      },
      result() { return {}; },
    }]);
    check(`${ parser.name }/${ size }/all receivers visited`, receivers, size);
    check(`${ parser.name }/${ size }/no irrelevant slot reads`, reads, 0);
  }

  // A computed member has a property operand, not a definition-time key slot.
  // Keep the ordinary census visits and the enclosing parameter-region walk.
  for (const [name, source, expected] of [
    ['read', 'const holder = {}; holder[key];', 1],
    ['write', 'const holder = {}; holder[key] = Map;', 1],
    ['write before iteration', 'const holder = {}; holder[key] = Map; for (const x of []) { void x; }', 1],
    ['delete before iteration', 'const holder = {}; delete holder[key]; for (const x of []) { void x; }', 1],
    ['parameter', 'function expose(arg = holder[key]) { return arg; }', 3],
  ]) {
    const program = parser.parseAndScope(source);
    const member = parser.pickPath(program, 'MemberExpression').node;
    let reads = 0;
    Object.defineProperty(member, 'censusProbe', {
      configurable: true,
      enumerable: true,
      get() { reads++; return null; },
    });
    try {
      walkAstChildren(member, () => false);
      check(`${ parser.name }/computed census/${ name }/counter control`, reads, 1);
      reads = 0;
      collectFileCensus(program.node, [escapedCtorReferencesReducer(), mutationShapesReducer()]);
      check(`${ parser.name }/computed census/${ name }/visits`, reads, expected);
    } finally {
      delete member.censusProbe;
    }
  }

  // Before a member matches a loop head there is no receiver-identity question.
  // Crossing a function must not trigger a full definition-time context census.
  for (const [name, source] of [
    ['no loop', 'function f() { this.at(0); }'],
    ['different slot', 'for (this.other of items) { function f() { this.at(0); } }'],
    ['declaration head', 'for (const item of items) { function f() { this.at(0); } }'],
  ]) {
    const program = parser.parseAndScope(source);
    const path = parser.pickPath(program, 'MemberExpression', p => p.node.property.name === 'at');
    let reads = 0;
    walkAstNodes({ root: program.node, visit(node) {
      Object.defineProperty(node, 'decorators', { configurable: true, enumerable: false, get() { reads++; } });
    } });
    check(`${ parser.name }/${ name }/not a loop write`, isForXWriteTarget(path), false);
    check(`${ parser.name }/${ name }/no irrelevant slot reads`, reads, 0);
  }

  // Descendant data paths and getter descriptors are shared by written refs in one closure.
  // Count property-slot reads after parsing; scans per reference or distinct data key are quadratic.
  // The extra-property writes are valid runtime JS, even though TS rejects the array's unknown key.
  for (const size of [32, 128]) {
    const fields = Array.from({ length: size }, (unused, i) => `p${ i }: 0`).join(', ');
    const writes = Array.from({ length: size }, () => 'box.wrap.inner.value.extra = 0;').join('\n');
    const branches = Array.from({ length: size }, (unused, i) => `p${ i }: { get value() { return [3, 4]; } }`).join(', ');
    const computedBranches = Array.from({ length: size }, (unused, i) => `["p${ i }"]: { get value() { return [3, 4]; } }`).join(', ');
    const branchWrites = Array.from({ length: size }, (unused, i) => `box.inner.p${ i }.value.extra = 0;`).join('\n');
    const reverseWrites = Array.from({ length: size }, (unused, i) => `box.inner.p${ size - i - 1 }.value.extra = 0;`).join('\n');
    for (const [shape, source, statements, resultSource] of [
      ['getter', `const inner = { get value() { return [3, 4]; }, ${ fields } }; const box = { wrap: { inner } };`, writes, 'box.wrap.inner.value'],
      ['carrier', `const inner = { get value() { return [3, 4]; } }; const box = { wrap: { inner, ${ fields } } };`, writes, 'box.wrap.inner.value'],
      ['distinct keys', `const inner = { ${ branches }, marker: 0 }; const box = { inner };`, branchWrites, 'box.inner.p0.value'],
      ['computed keys', `const inner = { rows: [3, 4], ${ computedBranches } }; const box = { inner };`, branchWrites, 'inner.rows'],
      ['reverse keys', `const inner = { ${ branches }, marker: 0 }; const box = { inner };`, reverseWrites, 'box.inner.p0.value'],
    ]) {
      const program = parser.parseAndScope(`${ source } ${ statements } const result = ${ resultSource };`);
      const literal = parser.pickPath(program, 'ObjectExpression', p => p.node.properties.length === size + 1).node;
      const descriptors = literal.properties.map(prop => ['kind', 'key'].map(key => Object.getOwnPropertyDescriptor(prop, key)));
      let reads = 0;
      literal.properties.forEach((prop, index) => {
        for (const [slot, key] of ['kind', 'key'].entries()) {
          const value = prop[key];
          Object.defineProperty(prop, key, {
            configurable: true,
            enumerable: descriptors[index][slot]?.enumerable ?? false,
            get() { reads++; return value; },
          });
        }
      });
      try {
        const result = parser.pickPath(program, 'VariableDeclarator', p => p.node.id?.name === 'result');
        reads = 0;
        check(`${ parser.name }/${ shape }/${ size }/getter result`, parser.makeResolver().resolveNodeType(result.get('init'))?.constructor, 'Array');
        checkTruthy(`${ parser.name }/${ shape }/${ size }/bounded scans`, reads > 0 && reads <= 64 * (size + 1), `${ reads } property-slot reads`);
      } finally {
        literal.properties.forEach((prop, index) => {
          for (const [slot, key] of ['kind', 'key'].entries()) {
            if (descriptors[index][slot]) Object.defineProperty(prop, key, descriptors[index][slot]);
            else delete prop[key];
          }
        });
      }
    }
  }

  // A value or write asked about from another function's read is held by no owner on the read's chain:
  // an owner's index leaves its nested scopes out, and placing a node inside one rebuilds no index.
  // A node attached to the frame after its index is built is still located, positioned or not
  {
    const program = parser.parseAndScope(`function a() { return null; }
if (typeof Symbol == 'undefined') x = 1;
function b() { x.at(0); }
const table = { [k]() { return 1; } };
x.at(0);`);
    const [inB, top] = parser.collectPaths(program, 'Identifier', p => p.node.name === 'x' && p.parent.type.endsWith('MemberExpression'));
    const [returned] = findNode(program.node, node => node.type === 'FunctionDeclaration' && node.id.name === 'a').body.body;
    const write = findNode(program.node, node => node.type === 'AssignmentExpression');
    const { argument } = returned;
    // the build decides every selection here, and a consequent never runs
    const adapter = {
      decidedSelection() {
        return null;
      },
      settledSelection() {
        return { fold: 'alternate', skip: 'consequent' };
      },
    };
    // every walk of the program's index reads this property once
    let walks = 0;
    Object.defineProperty(program.node, 'indexWalkProbe', {
      configurable: true,
      enumerable: true,
      get() {
        walks++;
        return null;
      },
    });
    check(`${ parser.name }/nested value/held by no owner of the read`, writeNeverRuns({ write: argument, usagePath: inB, adapter }), false);
    check(`${ parser.name }/nested value/the program indexed once`, walks, 1);
    delete program.node.indexWalkProbe;
    check(`${ parser.name }/own frame/dead arm`, writeNeverRuns({ write, usagePath: top, adapter }), true);
    const attached = { type: 'AssignmentExpression', operator: '=', left: { type: 'Identifier', name: 'x' }, right: { type: 'Identifier', name: 'y' } };
    const copied = { ...attached, start: write.start, end: write.end };
    for (const expression of [attached, copied]) {
      const test = { type: 'Identifier', name: 'c' };
      program.node.body.push({ type: 'IfStatement', test, consequent: { type: 'ExpressionStatement', expression }, alternate: null });
    }
    check(`${ parser.name }/attached unpositioned/located`, writeNeverRuns({ write: attached, usagePath: top, adapter }), true);
    check(`${ parser.name }/attached with a copied span/located`, writeNeverRuns({ write: copied, usagePath: top, adapter }), true);
    // ... and so is one attached into a computed method key, a slot of the frame babel spells inside the method
    const keyHost = findNode(program.node, node => node.computed === true && !!node.key);
    const { key } = keyHost;
    const inKey = { ...attached, start: key.start, end: key.end };
    keyHost.key = { type: 'ConditionalExpression', test: { type: 'Identifier', name: 'c' }, consequent: inKey, alternate: key };
    check(`${ parser.name }/attached into a method key/located`, writeNeverRuns({ write: inKey, usagePath: top, adapter }), true);
    // ... while a read the analysis synthesizes off a receiver (`receiverSlotRead`) stands in no tree: it borrows the
    // receiver's span, so it is located nowhere, and no ask walks the program again to miss it
    walks = 0;
    Object.defineProperty(program.node, 'indexWalkProbe', {
      configurable: true,
      enumerable: true,
      get() {
        walks++;
        return null;
      },
    });
    const synthesized = [write.left, write.right, argument].map(receiver => receiverSlotRead(receiver, 'k'));
    checkDeep(
      `${ parser.name }/synthesized reads/held by no owner`,
      synthesized.map(read => writeNeverRuns({ write: read, usagePath: top, adapter })),
      [false, false, false],
    );
    check(`${ parser.name }/synthesized reads/no walk of the program`, walks, 0);
    // A rewritten receiver belongs to this frame through its live path. Finding it must
    // not walk every unrelated statement again when a transform attaches the next one.
    readRunsBeforeWrites({ readNode: top.node, anchorPath: top, writes: [write] });
    walks = 0;
    const member = top.parentPath;
    member.node.object = { ...member.node.object };
    const read = member.get('object');
    check(`${ parser.name }/rewritten receiver/earlier write still precedes read`, readRunsBeforeWrites({ readNode: read.node, anchorPath: read, writes: [write] }), false);
    check(`${ parser.name }/rewritten receiver/no walk of the program`, walks, 0);
    delete program.node.indexWalkProbe;
  }
}

finish();
