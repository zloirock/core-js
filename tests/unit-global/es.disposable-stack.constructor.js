import { PLAIN_CALL_THIS } from '../helpers/constants.js';

QUnit.test('DisposableStack constructor', assert => {
  assert.isFunction(DisposableStack);
  assert.arity(DisposableStack, 0);
  assert.name(DisposableStack, 'DisposableStack');
  assert.nonWritable(DisposableStack, 'prototype');
  assert.looksNative(DisposableStack);

  assert.throws(() => DisposableStack(), 'throws w/o `new`');
  assert.true(new DisposableStack() instanceof DisposableStack);

  assert.same(DisposableStack.prototype.constructor, DisposableStack);
});

QUnit.test('DisposableStack#dispose', assert => {
  assert.isFunction(DisposableStack.prototype.dispose);
  assert.arity(DisposableStack.prototype.dispose, 0);
  assert.name(DisposableStack.prototype.dispose, 'dispose');
  assert.looksNative(DisposableStack.prototype.dispose);
  assert.nonEnumerable(DisposableStack.prototype, 'dispose');
});

QUnit.test('DisposableStack#use', assert => {
  assert.isFunction(DisposableStack.prototype.use);
  assert.arity(DisposableStack.prototype.use, 1);
  assert.name(DisposableStack.prototype.use, 'use');
  assert.looksNative(DisposableStack.prototype.use);
  assert.nonEnumerable(DisposableStack.prototype, 'use');

  let result = '';
  const stack1 = new DisposableStack();
  const resource = {
    [Symbol.dispose]() {
      result += '1';
      assert.same(this, resource);
      assert.same(arguments.length, 0);
    },
  };

  assert.same(stack1.use(resource), resource);
  assert.same(stack1.dispose(), undefined);
  assert.same(result, '1');
});

QUnit.test('DisposableStack#adopt', assert => {
  assert.isFunction(DisposableStack.prototype.adopt);
  assert.arity(DisposableStack.prototype.adopt, 2);
  assert.name(DisposableStack.prototype.adopt, 'adopt');
  assert.looksNative(DisposableStack.prototype.adopt);
  assert.nonEnumerable(DisposableStack.prototype, 'adopt');

  let result = '';
  const stack = new DisposableStack();
  const resource = {};

  assert.same(stack.adopt(resource, function (arg) {
    result += '1';
    assert.same(this, PLAIN_CALL_THIS);
    assert.same(arguments.length, 1);
    assert.same(arg, resource);
  }), resource);

  assert.same(stack.dispose(), undefined);
  assert.same(result, '1');
});

QUnit.test('DisposableStack#defer', assert => {
  assert.isFunction(DisposableStack.prototype.defer);
  assert.arity(DisposableStack.prototype.defer, 1);
  assert.name(DisposableStack.prototype.defer, 'defer');
  assert.looksNative(DisposableStack.prototype.defer);
  assert.nonEnumerable(DisposableStack.prototype, 'defer');

  let result = '';
  const stack = new DisposableStack();

  assert.same(stack.defer(function () {
    result += '1';
    assert.same(this, PLAIN_CALL_THIS);
    assert.same(arguments.length, 0);
  }), undefined);

  assert.same(stack.dispose(), undefined);
  assert.same(result, '1');
});

QUnit.test('DisposableStack#move', assert => {
  assert.isFunction(DisposableStack.prototype.move);
  assert.arity(DisposableStack.prototype.move, 0);
  assert.name(DisposableStack.prototype.move, 'move');
  assert.looksNative(DisposableStack.prototype.move);
  assert.nonEnumerable(DisposableStack.prototype, 'move');

  let result = '';
  const stack = new DisposableStack();

  stack.defer(() => result += '2');
  stack.defer(() => result += '1');

  const stack2 = stack.move();

  assert.true(stack.disposed);

  stack2.dispose();

  assert.same(result, '12');
});

QUnit.test('DisposableStack#@@dispose', assert => {
  assert.same(DisposableStack.prototype[Symbol.dispose], DisposableStack.prototype.dispose);
});

QUnit.test('DisposableStack#@@toStringTag', assert => {
  assert.same(DisposableStack.prototype[Symbol.toStringTag], 'DisposableStack', '@@toStringTag');
  assert.nonEnumerable(DisposableStack.prototype, Symbol.toStringTag);
  assert.nonWritable(DisposableStack.prototype, Symbol.toStringTag);
});

QUnit.test('DisposableStack', assert => {
  let result1 = '';
  const stack1 = new DisposableStack();

  stack1.use({ [Symbol.dispose]: () => result1 += '6' });
  stack1.adopt({}, () => result1 += '5');
  stack1.defer(() => result1 += '4');
  stack1.use({ [Symbol.dispose]: () => result1 += '3' });
  stack1.adopt({}, () => result1 += '2');
  stack1.defer(() => result1 += '1');

  assert.false(stack1.disposed);
  assert.same(stack1.dispose(), undefined);
  assert.same(result1, '123456');
  assert.true(stack1.disposed);
  assert.same(stack1.dispose(), undefined);

  let result2 = '';
  const stack2 = new DisposableStack();
  let error2;

  stack2.use({ [Symbol.dispose]: () => result2 += '6' });
  stack2.adopt({}, () => { throw new Error(5); });
  stack2.defer(() => result2 += '4');
  stack2.use({ [Symbol.dispose]: () => result2 += '3' });
  stack2.adopt({}, () => result2 += '2');
  stack2.defer(() => result2 += '1');

  try {
    stack2.dispose();
  } catch (error2$) {
    error2 = error2$;
  }

  assert.same(result2, '12346');
  assert.true(error2 instanceof Error);
  assert.same(error2.message, '5');

  let result3 = '';
  const stack3 = new DisposableStack();
  let error3;

  stack3.use({ [Symbol.dispose]: () => result3 += '6' });
  stack3.adopt({}, () => { throw new Error(5); });
  stack3.defer(() => result3 += '4');
  stack3.use({ [Symbol.dispose]: () => { throw new Error(3); } });
  stack3.adopt({}, () => result3 += '2');
  stack3.defer(() => result3 += '1');

  try {
    stack3.dispose();
  } catch (error3$) {
    error3 = error3$;
  }

  assert.same(result3, '1246');
  assert.true(error3 instanceof SuppressedError);
  assert.same(error3.error.message, '5');
  assert.same(error3.suppressed.message, '3');

  let result4 = '';
  const stack4 = new DisposableStack();
  let error4;

  stack4.defer(() => { throw new Error('C'); });
  stack4.defer(() => { throw new Error('B'); });
  stack4.defer(() => { throw new Error('A'); });
  stack4.defer(() => result4 += '1');

  try {
    stack4.dispose();
  } catch (error4$) {
    error4 = error4$;
  }

  assert.same(result4, '1');
  assert.true(error4 instanceof SuppressedError, 'outermost is SuppressedError');
  assert.same(error4.error.message, 'C', 'outermost error');
  assert.true(error4.suppressed instanceof SuppressedError, 'nested SuppressedError');
  assert.same(error4.suppressed.error.message, 'B', 'nested error');
  assert.same(error4.suppressed.suppressed.message, 'A', 'innermost error');

  const stack5 = new DisposableStack();
  assert.same(stack5.use(null), null, 'use(null) returns null');
  assert.same(stack5.use(undefined), undefined, 'use(undefined) returns undefined');
  assert.same(stack5.dispose(), undefined, 'dispose after use(null/undefined) works');

  const stack6 = new DisposableStack();
  assert.throws(() => stack6.use({}), TypeError, 'use({}) throws TypeError');

  const stack7 = new DisposableStack();
  stack7.dispose();
  assert.throws(() => stack7.use({ [Symbol.dispose]() { /* empty */ } }), ReferenceError, 'use on disposed');
  assert.throws(() => stack7.adopt({}, () => { /* empty */ }), ReferenceError, 'adopt on disposed');
  assert.throws(() => stack7.defer(() => { /* empty */ }), ReferenceError, 'defer on disposed');
  assert.throws(() => stack7.move(), ReferenceError, 'move on disposed');
});
