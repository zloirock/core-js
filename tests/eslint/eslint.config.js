import globals from 'globals';
import confusingBrowserGlobals from 'confusing-browser-globals';
import parserTypeScript from '@typescript-eslint/parser';
import pluginASCII from 'eslint-plugin-ascii';
import pluginDepend from 'eslint-plugin-depend';
import pluginESX from 'eslint-plugin-es-x';
import pluginESlintComments from '@eslint-community/eslint-plugin-eslint-comments';
import pluginImport from 'eslint-plugin-import-x';
import { createNodeResolver } from 'eslint-plugin-import-x/node-resolver';
import pluginJSONC from 'eslint-plugin-jsonc';
import pluginMarkdown from '@eslint/markdown';
import pluginMath from 'eslint-plugin-math';
import pluginN from 'eslint-plugin-n';
import pluginName from 'eslint-plugin-name';
import pluginNodeDependencies from 'eslint-plugin-node-dependencies';
import * as pluginPackageJSON from 'eslint-plugin-package-json';
import pluginPlaywright from 'eslint-plugin-playwright';
import pluginPromise from 'eslint-plugin-promise';
import pluginQUnit from 'eslint-plugin-qunit';
import pluginReDoS from 'eslint-plugin-redos';
import pluginRegExp from 'eslint-plugin-regexp';
import pluginSonarJS from 'eslint-plugin-sonarjs';
import pluginStylistic from '@stylistic/eslint-plugin';
import pluginTypeScript from '@typescript-eslint/eslint-plugin';
import pluginTSDoc from 'eslint-plugin-tsdoc';
import pluginUnicorn from 'eslint-plugin-unicorn';
import pluginYML from 'eslint-plugin-yml';
import { blogPosts, ignores } from './ignores.js';

const PACKAGES_NODE_VERSIONS = '8.9.0';
const COMPAT_NODE_VERSIONS = '6.4.0';
const DEV_NODE_VERSIONS = '^22.22.2 || >=24.15.0';

const ERROR = 'error';
const OFF = 'off';
const WARN = 'warn';
const ALWAYS = 'always';
const NEVER = 'never';
const READONLY = 'readonly';

const base = {
  // possible problems:
  // enforces return statements in callbacks of array's methods
  'array-callback-return': ERROR,
  // require `super()` calls in constructors
  'constructor-super': ERROR,
  // enforce 'for' loop update clause moving the counter in the right direction
  'for-direction': ERROR,
  // disallow using an async function as a `Promise` executor
  'no-async-promise-executor': ERROR,
  // disallow reassigning class members
  'no-class-assign': ERROR,
  // disallow comparing against -0
  'no-compare-neg-zero': ERROR,
  // disallow reassigning `const` variables
  'no-const-assign': ERROR,
  // disallows expressions where the operation doesn't affect the value
  'no-constant-binary-expression': ERROR,
  // disallow constant expressions in conditions
  'no-constant-condition': [ERROR, { checkLoops: false }],
  // disallow returning value from constructor
  'no-constructor-return': ERROR,
  // disallow use of debugger
  'no-debugger': ERROR,
  // disallow duplicate arguments in functions
  'no-dupe-args': ERROR,
  // disallow duplicate class members
  'no-dupe-class-members': ERROR,
  // disallow duplicate conditions in if-else-if chains
  'no-dupe-else-if': ERROR,
  // disallow duplicate keys when creating object literals
  'no-dupe-keys': ERROR,
  // disallow a duplicate case label
  'no-duplicate-case': ERROR,
  // disallow empty destructuring patterns
  'no-empty-pattern': ERROR,
  // disallow assigning to the exception in a catch block
  'no-ex-assign': ERROR,
  // disallow fallthrough of case statements
  'no-fallthrough': [ERROR, { commentPattern: 'break omitted' }],
  // disallow overwriting functions written as function declarations
  'no-func-assign': ERROR,
  // disallow assigning to imported bindings
  'no-import-assign': ERROR,
  // disallow irregular whitespace even inside strings
  'no-irregular-whitespace': [ERROR, { skipStrings: false }],
  // disallow literal numbers that lose precision
  'no-loss-of-precision': ERROR,
  // disallow `new` operators with global non-constructor functions
  'no-new-native-nonconstructor': ERROR,
  // disallow the use of object properties of the global object (Math and JSON) as functions
  'no-obj-calls': ERROR,
  // disallow use of Object.prototypes builtins directly
  'no-prototype-builtins': ERROR,
  // disallow self assignment
  'no-self-assign': ERROR,
  // disallow comparisons where both sides are exactly the same
  'no-self-compare': ERROR,
  // disallow sparse arrays
  'no-sparse-arrays': ERROR,
  // disallow template literal placeholder syntax in regular strings
  'no-template-curly-in-string': ERROR,
  // disallow `this` / `super` before calling `super()` in constructors
  'no-this-before-super': ERROR,
  // disallow `let` or `var` variables that are read but never assigned
  'no-unassigned-vars': ERROR,
  // disallow use of undeclared variables unless mentioned in a /*global */ block
  'no-undef': [ERROR, { typeof: false }],
  // avoid code that looks like two expressions but is actually one
  'no-unexpected-multiline': ERROR,
  // disallow unmodified loop conditions
  'no-unmodified-loop-condition': ERROR,
  // disallow unreachable statements after a return, throw, continue, or break statement
  'no-unreachable': ERROR,
  // disallow loops with a body that allows only one iteration
  'no-unreachable-loop': ERROR,
  // disallow control flow statements in `finally` blocks
  'no-unsafe-finally': ERROR,
  // disallow negation of the left operand of an in expression
  'no-unsafe-negation': ERROR,
  // disallow use of optional chaining in contexts where the `undefined` value is not allowed
  'no-unsafe-optional-chaining': ERROR,
  // disallow unused private class members
  'no-unused-private-class-members': ERROR,
  // disallow declaration of variables that are not used in the code
  'no-unused-vars': [ERROR, {
    vars: 'all',
    args: 'after-used',
    caughtErrors: 'none',
    ignoreRestSiblings: true,
  }],
  // disallow variable assignments when the value is not used
  'no-useless-assignment': ERROR,
  // require or disallow the Unicode Byte Order Mark
  'unicode-bom': [ERROR, NEVER],
  // disallow comparisons with the value NaN
  'use-isnan': ERROR,
  // ensure that the results of typeof are compared against a valid string
  'valid-typeof': ERROR,

  // suggestions:
  // enforce the use of variables within the scope they are defined
  'block-scoped-var': ERROR,
  // require camel case names
  camelcase: [ERROR, {
    properties: NEVER,
    ignoreDestructuring: true,
    ignoreImports: true,
    ignoreGlobals: true,
  }],
  // enforce default clauses in switch statements to be last
  'default-case-last': ERROR,
  // enforce default parameters to be last
  'default-param-last': ERROR,
  // encourages use of dot notation whenever possible
  'dot-notation': [ERROR, { allowKeywords: true }],
  // require the use of === and !==
  eqeqeq: [ERROR, 'smart'],
  // require grouped accessor pairs in object literals and classes
  'grouped-accessor-pairs': [ERROR, 'getBeforeSet'],
  // require identifiers to match a specified regular expression
  'id-match': [ERROR, '^[$A-Za-z](?:[$\\w]*[A-Za-z\\d])?$', {
    onlyDeclarations: true,
    ignoreDestructuring: true,
  }],
  // enforce a maximum depth that blocks can be nested
  'max-depth': [ERROR, { max: 5 }],
  // enforce a maximum depth that callbacks can be nested
  'max-nested-callbacks': [ERROR, { max: 4 }],
  // specify the maximum number of statement allowed in a function
  'max-statements': [ERROR, { max: 50 }],
  // require a capital letter for constructors
  'new-cap': [ERROR, { newIsCap: true, capIsNew: false }],
  // disallow window alert / confirm / prompt calls
  'no-alert': ERROR,
  // disallow use of arguments.caller or arguments.callee
  'no-caller': ERROR,
  // disallow lexical declarations in case/default clauses
  'no-case-declarations': ERROR,
  // disallow use of console
  'no-console': ERROR,
  // disallow deletion of variables
  'no-delete-var': ERROR,
  // disallow empty statements
  'no-empty': ERROR,
  // disallow empty functions, except for standalone funcs/arrows
  'no-empty-function': ERROR,
  // disallow empty static blocks
  'no-empty-static-block': ERROR,
  // disallow `null` comparisons without type-checking operators
  'no-eq-null': ERROR,
  // disallow use of eval()
  'no-eval': ERROR,
  // disallow adding to native types
  'no-extend-native': ERROR,
  // disallow unnecessary function binding
  'no-extra-bind': ERROR,
  // disallow unnecessary boolean casts
  'no-extra-boolean-cast': [ERROR, { enforceForInnerExpressions: true }],
  // disallow unnecessary labels
  'no-extra-label': ERROR,
  // disallow reassignments of native objects
  'no-global-assign': ERROR,
  // disallow use of eval()-like methods
  'no-implied-eval': ERROR,
  // disallow usage of __iterator__ property
  'no-iterator': ERROR,
  // disallow labels that share a name with a variable
  'no-label-var': ERROR,
  // disallow use of labels for anything other then loops and switches
  'no-labels': [ERROR, { allowLoop: false, allowSwitch: false }],
  // disallow unnecessary nested blocks
  'no-lone-blocks': ERROR,
  // disallow `if` as the only statement in an `else` block
  'no-lonely-if': ERROR,
  // disallow function declarations and expressions inside loop statements
  'no-loop-func': OFF,
  // disallow use of multiline strings
  'no-multi-str': ERROR,
  // disallow use of new operator when not part of the assignment or comparison
  'no-new': ERROR,
  // disallow use of new operator for Function object
  'no-new-func': ERROR,
  // disallows creating new instances of String, Number, and Boolean
  'no-new-wrappers': ERROR,
  // disallow `\8` and `\9` escape sequences in string literals
  'no-nonoctal-decimal-escape': ERROR,
  // disallow calls to the `Object` constructor without an argument
  'no-object-constructor': ERROR,
  // disallow use of (old style) octal literals
  'no-octal': ERROR,
  // disallow use of octal escape sequences in string literals, such as var foo = 'Copyright \251';
  'no-octal-escape': ERROR,
  // disallow usage of __proto__ property
  'no-proto': ERROR,
  // disallow declaring the same variable more then once
  'no-redeclare': [ERROR, { builtinGlobals: false }],
  // disallow specific global variables
  'no-restricted-globals': [ERROR, ...confusingBrowserGlobals],
  // disallow specified syntax
  'no-restricted-syntax': [ERROR, {
    selector: 'ForInStatement',
    message: '`for-in` loops are disallowed since iterate over the prototype chain',
  }],
  // disallow use of `javascript:` urls.
  'no-script-url': ERROR,
  // disallow use of comma operator
  'no-sequences': ERROR,
  // disallow declaration of variables already declared in the outer scope
  'no-shadow': ERROR,
  // disallow shadowing of names such as arguments
  'no-shadow-restricted-names': [ERROR, { reportGlobalThis: false }],
  // restrict what can be thrown as an exception
  'no-throw-literal': ERROR,
  // disallow initializing variables to `undefined`
  'no-undef-init': ERROR,
  // disallow dangling underscores in identifiers
  'no-underscore-dangle': ERROR,
  // disallow the use of boolean literals in conditional expressions and prefer `a || b` over `a ? a : b`
  'no-unneeded-ternary': [ERROR, { defaultAssignment: false }],
  // disallow usage of expressions in statement position
  'no-unused-expressions': [ERROR, {
    allowShortCircuit: true,
    allowTernary: true,
    allowTaggedTemplates: true,
    ignoreDirectives: true,
  }],
  // disallow unused labels
  'no-unused-labels': ERROR,
  // disallow unnecessary calls to `.call()` and `.apply()`
  'no-useless-call': ERROR,
  // disallow unnecessary catch clauses
  'no-useless-catch': ERROR,
  // disallow unnecessary computed property keys in object literals
  'no-useless-computed-key': ERROR,
  // disallow useless string concatenation
  'no-useless-concat': ERROR,
  // disallow unnecessary constructors
  'no-useless-constructor': ERROR,
  // disallow unnecessary escape characters
  'no-useless-escape': ERROR,
  // disallow renaming import, export, and destructured assignments to the same name
  'no-useless-rename': ERROR,
  // disallow redundant return statements
  'no-useless-return': ERROR,
  // require let or const instead of var
  'no-var': ERROR,
  // disallow void operators
  'no-void': ERROR,
  // disallow use of the with statement
  'no-with': ERROR,
  // require or disallow method and property shorthand syntax for object literals
  'object-shorthand': ERROR,
  // require using arrow functions for callbacks
  'prefer-arrow-callback': ERROR,
  // require const declarations for variables that are never reassigned after declared
  'prefer-const': [ERROR, { destructuring: 'all' }],
  // require destructuring from arrays and/or objects
  'prefer-destructuring': [ERROR, {
    VariableDeclarator: {
      array: true,
      object: true,
    },
    AssignmentExpression: {
      array: true,
      object: false,
    },
  }, {
    enforceForRenamedProperties: false,
  }],
  // prefer the exponentiation operator over `Math.pow()`
  'prefer-exponentiation-operator': ERROR,
  // disallow `parseInt()` and `Number.parseInt()` in favor of binary, octal, and hexadecimal literals
  'prefer-numeric-literals': ERROR,
  // prefer `Object.hasOwn`
  'prefer-object-has-own': ERROR,
  // disallow use of the `RegExp` constructor in favor of regular expression literals
  'prefer-regex-literals': [ERROR, { disallowRedundantWrapping: true }],
  // require rest parameters instead of `arguments`
  'prefer-rest-params': ERROR,
  // require spread operators instead of `.apply()`
  'prefer-spread': ERROR,
  // require template literals instead of string concatenation
  'prefer-template': ERROR,
  // require use of the second argument for parseInt()
  radix: ERROR,
  // disallow generator functions that do not have `yield`
  'require-yield': ERROR,
  // require strict mode directives
  strict: [ERROR, 'global'],
  // require symbol descriptions
  'symbol-description': ERROR,
  // disallow "Yoda" conditions
  yoda: [ERROR, NEVER],

  // layout & formatting:
  // require parentheses around arrow function arguments
  '@stylistic/arrow-parens': [ERROR, 'as-needed'],
  // enforce consistent spacing before and after the arrow in arrow functions
  '@stylistic/arrow-spacing': ERROR,
  // enforce spacing inside single-line blocks
  '@stylistic/block-spacing': [ERROR, ALWAYS],
  // enforce one true brace style
  '@stylistic/brace-style': [ERROR, '1tbs', { allowSingleLine: true }],
  // enforce trailing commas in multiline object literals
  '@stylistic/comma-dangle': [ERROR, 'always-multiline'],
  // enforce spacing after comma
  '@stylistic/comma-spacing': ERROR,
  // enforce one true comma style
  '@stylistic/comma-style': [ERROR, 'last'],
  // disallow padding inside computed properties
  '@stylistic/computed-property-spacing': [ERROR, NEVER],
  // enforce consistent line breaks after opening and before closing braces
  '@stylistic/curly-newline': [ERROR, { consistent: true }],
  // enforce newline before and after dot
  '@stylistic/dot-location': [ERROR, 'property'],
  // enforce one newline at the end of files
  '@stylistic/eol-last': [ERROR, ALWAYS],
  // disallow space between function identifier and application
  '@stylistic/function-call-spacing': ERROR,
  // require spacing around the `*` in `function *` expressions
  '@stylistic/generator-star-spacing': [ERROR, 'both'],
  // enforce the location of arrow function bodies
  '@stylistic/implicit-arrow-linebreak': [ERROR, 'beside'],
  // enforce consistent indentation
  '@stylistic/indent': [ERROR, 2, {
    ignoredNodes: ['ConditionalExpression'],
    SwitchCase: 1,
    VariableDeclarator: 'first',
  }],
  // enforces spacing between keys and values in object literal properties
  '@stylistic/key-spacing': [ERROR, { beforeColon: false, afterColon: true }],
  // require a space before & after certain keywords
  '@stylistic/keyword-spacing': [ERROR, { before: true, after: true }],
  // enforce consistent linebreak style
  '@stylistic/linebreak-style': [ERROR, 'unix'],
  // enforce consistent spacing and line break styles inside brackets
  '@stylistic/list-style': [ERROR, {
    empty: NEVER,
    singleLine: { spacing: NEVER },
    overrides: {
      '{}': { singleLine: { spacing: ALWAYS } },
    },
  }],
  // specify the maximum length of a line in your program
  '@stylistic/max-len': [ERROR, {
    code: 140,
    tabWidth: 2,
    ignoreRegExpLiterals: true,
    ignoreTemplateLiterals: true,
    ignoreUrls: true,
    ignorePattern: '<svg[\\s\\S]*?</svg>',
  }],
  // enforce a maximum number of statements allowed per line
  '@stylistic/max-statements-per-line': [ERROR, { max: 2 }],
  // require parentheses when invoking a constructor with no arguments
  '@stylistic/new-parens': ERROR,
  // disallow unnecessary parentheses
  '@stylistic/no-extra-parens': [ERROR, 'all', {
    nestedBinaryExpressions: false,
    nestedConditionalExpressions: false,
    ternaryOperandBinaryExpressions: false,
  }],
  // disallow unnecessary semicolons
  '@stylistic/no-extra-semi': ERROR,
  // disallow the use of leading or trailing decimal points in numeric literals
  '@stylistic/no-floating-decimal': ERROR,
  // disallow mixed spaces and tabs for indentation
  '@stylistic/no-mixed-spaces-and-tabs': ERROR,
  // disallow use of multiple spaces
  '@stylistic/no-multi-spaces': [ERROR, { ignoreEOLComments: true }],
  // allow one empty line between blocks and none at the end of a file
  '@stylistic/no-multiple-empty-lines': [ERROR, { max: 1, maxEOF: 0 }],
  // disallow tabs
  '@stylistic/no-tabs': ERROR,
  // disallow trailing whitespace at the end of lines
  '@stylistic/no-trailing-spaces': ERROR,
  // disallow whitespace before properties
  '@stylistic/no-whitespace-before-property': ERROR,
  // enforce the location of single-line statements
  '@stylistic/nonblock-statement-body-position': [ERROR, 'beside'],
  // require newlines around variable declarations with initializations
  '@stylistic/one-var-declaration-per-line': [ERROR, 'initializations'],
  // enforce padding within blocks
  '@stylistic/padded-blocks': [ERROR, NEVER],
  // disallow blank lines after 'use strict'
  '@stylistic/padding-line-between-statements': [ERROR, { blankLine: NEVER, prev: 'directive', next: '*' }],
  // require or disallow use of quotes around object literal property names
  '@stylistic/quote-props': [ERROR, 'as-needed', { keywords: false }],
  // specify whether double or single quotes should be used
  '@stylistic/quotes': [ERROR, 'single', { avoidEscape: true }],
  // enforce spacing between rest and spread operators and their expressions
  '@stylistic/rest-spread-spacing': ERROR,
  // require or disallow use of semicolons instead of ASI
  '@stylistic/semi': [ERROR, ALWAYS],
  // enforce spacing before and after semicolons
  '@stylistic/semi-spacing': ERROR,
  // enforce location of semicolons
  '@stylistic/semi-style': [ERROR, 'last'],
  // require or disallow space before blocks
  '@stylistic/space-before-blocks': ERROR,
  // require or disallow space before function opening parenthesis
  '@stylistic/space-before-function-paren': [ERROR, { anonymous: ALWAYS, named: NEVER }],
  // require or disallow spaces inside parentheses
  '@stylistic/space-in-parens': ERROR,
  // require spaces around operators
  '@stylistic/space-infix-ops': ERROR,
  // require or disallow spaces before/after unary operators
  '@stylistic/space-unary-ops': ERROR,
  // require or disallow a space immediately following the // or /* in a comment
  '@stylistic/spaced-comment': [ERROR, ALWAYS, {
    line: { exceptions: ['/'] },
    block: { exceptions: ['*'] },
  }],
  // enforce spacing around colons of switch statements
  '@stylistic/switch-colon-spacing': ERROR,
  // require or disallow spacing around embedded expressions of template strings
  '@stylistic/template-curly-spacing': [ERROR, ALWAYS],
  // disallow spacing between template tags and their literals
  '@stylistic/template-tag-spacing': [ERROR, NEVER],
  // require spacing around the `*` in `yield *` expressions
  '@stylistic/yield-star-spacing': [ERROR, 'both'],

  // ascii
  // forbid non-ascii chars in ast node names
  'ascii/valid-name': ERROR,

  // import:
  // forbid any invalid exports, i.e. re-export of the same name
  'import/export': ERROR,
  // ensure all imports appear before other statements
  'import/first': ERROR,
  // ensure named imports correspond to a named export of the imported file:
  // a transpiled test bundle reads a missing one as `undefined` without an error
  'import/named': ERROR,
  // enforce a newline after import statements
  'import/newline-after-import': ERROR,
  // forbid import of modules using absolute paths
  'import/no-absolute-path': ERROR,
  // forbid AMD imports
  'import/no-amd': ERROR,
  // forbid cycle dependencies; CommonJS-only cycles in `core-js` are checked during `npm run prepare`
  'import/no-cycle': [ERROR, { commonjs: true }],
  // disallow duplicate imports and duplicate named re-exports from the same path
  'import/no-duplicates': [ERROR, { considerReexports: true }],
  // forbid `require()` calls with expressions
  'import/no-dynamic-require': ERROR,
  // forbid empty named import blocks
  'import/no-empty-named-blocks': ERROR,
  // forbid imports with CommonJS exports
  'import/no-import-module-exports': ERROR,
  // forbid a module from importing itself
  'import/no-self-import': ERROR,
  // ensure imports point to files / modules that can be resolved
  'import/no-unresolved': [ERROR, { commonjs: true }],
  // forbid useless path segments
  'import/no-useless-path-segments': ERROR,
  // forbid Webpack loader syntax in imports
  'import/no-webpack-loader-syntax': ERROR,

  // ensure that filenames match a convention
  'name/match': [ERROR, /^[\da-z][\d\-.a-z]*[\da-z]$/],

  // node:
  // enforce the style of file extensions in `import` declarations
  'node/file-extension-in-import': ERROR,
  // require require() calls to be placed at top-level module scope
  'node/global-require': ERROR,
  // disallow deprecated APIs
  'node/no-deprecated-api': ERROR,
  // disallow the assignment to `exports`
  'node/no-exports-assign': ERROR,
  // disallow require calls to be mixed with regular variable declarations
  'node/no-mixed-requires': [ERROR, { grouping: true, allowCall: false }],
  // disallow new operators with calls to require
  'node/no-new-require': ERROR,
  // disallow string concatenation with `__dirname` and `__filename`
  'node/no-path-concat': ERROR,
  // disallow the use of `process.exit()`
  'node/no-process-exit': ERROR,
  // disallow synchronous methods
  'node/no-sync': ERROR,
  // prefer `node:` protocol
  'node/prefer-node-protocol': ERROR,
  // prefer global
  'node/prefer-global/buffer': [ERROR, ALWAYS],
  'node/prefer-global/console': [ERROR, ALWAYS],
  'node/prefer-global/crypto': [ERROR, ALWAYS],
  'node/prefer-global/process': [ERROR, ALWAYS],
  'node/prefer-global/text-decoder': [ERROR, ALWAYS],
  'node/prefer-global/text-encoder': [ERROR, ALWAYS],
  'node/prefer-global/timers': [ERROR, ALWAYS],
  'node/prefer-global/url-search-params': [ERROR, ALWAYS],
  'node/prefer-global/url': [ERROR, ALWAYS],
  // prefer `node:assert/strict` over `node:assert`
  'node/prefer-import/assert-strict': ERROR,
  // prefer promises
  'node/prefer-promises/dns': ERROR,
  'node/prefer-promises/fs': ERROR,
  // require a timeout or an AbortSignal for child processes
  'node/require-child-process-timeout': ERROR,

  // promise:
  // enforces the use of `catch()` on un-returned promises
  'promise/catch-or-return': ERROR,
  // avoid calling `cb()` inside of a `then()` or `catch()`
  'promise/no-callback-in-promise': ERROR,
  // disallow creating new promises with paths that resolve multiple times
  'promise/no-multiple-resolved': ERROR,
  // avoid nested `then()` or `catch()` statements
  'promise/no-nesting': ERROR,
  // avoid calling new on a `Promise` static method
  'promise/no-new-statics': ERROR,
  // avoid using promises inside of callbacks
  'promise/no-promise-in-callback': ERROR,
  // disallow return statements in `finally()`
  'promise/no-return-in-finally': ERROR,
  // avoid wrapping values in `Promise.resolve` or `Promise.reject` when not needed
  'promise/no-return-wrap': ERROR,
  // enforce consistent param names when creating new promises
  'promise/param-names': [ERROR, {
    resolvePattern: '^resolve',
    rejectPattern: '^reject',
  }],
  // prefer `async` / `await` to the callback pattern
  'promise/prefer-await-to-callbacks': ERROR,
  // prefer `await` to `then()` / `catch()` / `finally()` for reading `Promise` values
  'promise/prefer-await-to-then': [ERROR, { strict: true }],
  // prefer catch to `then(a, b)` / `then(null, b)` for handling errors
  'promise/prefer-catch': ERROR,
  // ensures the proper number of arguments are passed to `Promise` functions
  'promise/valid-params': ERROR,

  // unicorn
  // enforce a specific parameter name in `catch` clauses
  'unicorn/catch-error-name': [ERROR, { name: ERROR, ignore: [/^err/] }],
  // enforce consistent assertion style with `node:assert`
  'unicorn/consistent-assert': ERROR,
  // enforce consistent spelling of compound words in identifiers
  'unicorn/consistent-compound-words': ERROR,
  // prefer passing `Date` directly to the constructor when cloning
  'unicorn/consistent-date-clone': ERROR,
  // prefer consistent types when spreading a ternary in an array literal
  'unicorn/consistent-empty-array-spread': ERROR,
  // enforce consistent style for element existence checks with `indexOf()`, `lastIndexOf()`, `findIndex()`, and `findLastIndex()`
  'unicorn/consistent-existence-index-check': ERROR,
  // enforce consistent decorator position on exported classes
  'unicorn/consistent-export-decorator-position': [ERROR, 'above'],
  // enforce function syntax by role
  'unicorn/consistent-function-style': [ERROR, { namedFunctions: 'declaration' }],
  // enforce consistent JSON file reads before `JSON.parse()`
  'unicorn/consistent-json-file-read': [ERROR, 'buffer'],
  // enforce consistent optional chaining for same-base member access
  'unicorn/consistent-optional-chaining': ERROR,
  // enforce consistent style for escaping ${ in template literals
  'unicorn/consistent-template-literal-escape': ERROR,
  // enforce correct `Error` subclassing
  'unicorn/custom-error-definition': ERROR,
  // enforce passing a message value when throwing a built-in error
  'unicorn/error-message': ERROR,
  // require escape sequences to use uppercase values
  'unicorn/escape-case': [ERROR, 'uppercase'],
  // enforce or disallow explicit delay argument for `setTimeout()` and `setInterval()`
  'unicorn/explicit-timer-delay': [ERROR, 'always'],
  // enforce a case style for filenames
  'unicorn/filename-case': [ERROR, { case: 'kebabCase' }],
  // guard optional loop sources instead of allocating empty collections
  'unicorn/iteration-fallback-style': [ERROR, 'guard'],
  // require or disallow logical assignment operator shorthand
  'unicorn/logical-assignment-operators': [ERROR, ALWAYS],
  // limit the depth of nested calls
  'unicorn/max-nested-calls': [ERROR, { max: 5 }],
  // enforce specifying rules to disable in `eslint-disable` comments
  'unicorn/no-abusive-eslint-disable': ERROR,
  // disallow recursive access to `this` within getters and setters
  'unicorn/no-accessor-recursion': ERROR,
  // disallow bitwise operators where a logical operator was likely intended
  'unicorn/no-accidental-bitwise-operator': ERROR,
  // merge adjacent block comments
  'unicorn/no-adjacent-block-comments': ERROR,
  // disallow array accumulation with `Array#concat()` in loops
  'unicorn/no-array-concat-in-loop': ERROR,
  // disallow filling an array with repeated references to the same object
  'unicorn/no-array-fill-with-reference-type': ERROR,
  // disallow `.fill()` after `Array.from`
  'unicorn/no-array-from-fill': ERROR,
  // prefer `Array#toReversed()` over `Array#reverse()`
  'unicorn/no-array-reverse': ERROR,
  // disallow sorting arrays to get the minimum or maximum value
  'unicorn/no-array-sort-for-min-max': ERROR,
  // disallow async callbacks in synchronous iterator helpers
  'unicorn/no-async-iterator-callback': ERROR,
  // disallow async functions as `Promise#finally()` callbacks
  'unicorn/no-async-promise-finally': ERROR,
  // disallow using `await` in `Promise` method parameters
  'unicorn/no-await-in-promise-methods': ERROR,
  // disallow unnecessary `Blob` to `File` conversion
  'unicorn/no-blob-to-file': ERROR,
  // disallow boolean-returning sort comparators
  'unicorn/no-boolean-sort-comparator': ERROR,
  // prefer drawing canvases directly instead of converting them to images
  'unicorn/no-canvas-to-image': ERROR,
  // disallow rewriting the message of a caught error before rethrowing it
  'unicorn/no-caught-error-message-rewrite': ERROR,
  // disallow chained comparisons such as `a < b < c`
  'unicorn/no-chained-comparison': ERROR,
  // disallow accessing `Map`, `Set`, `WeakMap`, and `WeakSet` entries with bracket notation
  'unicorn/no-collection-bracket-access': ERROR,
  // disallow confusing uses of `Array#{ splice, toSpliced }()`
  'unicorn/no-confusing-array-splice': ERROR,
  // disallow confusing uses of `Array#with()`
  'unicorn/no-confusing-array-with': ERROR,
  // do not use leading/trailing space between `console.log` parameters
  'unicorn/no-console-spaces': ERROR,
  // disallow arithmetic and bitwise operations that always evaluate to 0
  'unicorn/no-constant-zero-expression': ERROR,
  // disallow two comparisons of the same operands that can be combined into one
  'unicorn/no-double-comparison': ERROR,
  // disallow duplicate adjacent branches in if chains
  'unicorn/no-duplicate-if-branches': ERROR,
  // disallow adjacent duplicate operands in logical expressions
  'unicorn/no-duplicate-logical-operands': ERROR,
  // disallow `.map()` and `.filter()` in `for...of` and `for await...of` loop headers
  'unicorn/no-duplicate-loops': ERROR,
  // disallow duplicate values in `Set` constructor array literals
  'unicorn/no-duplicate-set-values': ERROR,
  // disallow empty files
  'unicorn/no-empty-file': [ERROR, { allowComments: true }],
  // disallow assignments to built-in error properties
  'unicorn/no-error-property-assignment': ERROR,
  // disallow exports in scripts with a shebang
  'unicorn/no-exports-in-scripts': ERROR,
  // disallow immediate mutation after variable assignment
  // that cause problems with objects in ES3 syntax, but since unicorn team
  // don't wanna add an option to allow it, manually disable this rule in such problem cases
  // https://github.com/sindresorhus/eslint-plugin-unicorn/issues/2796
  'unicorn/no-immediate-mutation': ERROR,
  // disallow impossible comparisons against `.length` or `.size`
  'unicorn/no-impossible-length-comparison': ERROR,
  // disallow overriding only one half of an inherited getter and setter pair
  'unicorn/no-incomplete-accessor-override': ERROR,
  // disallow incorrect `querySelector()` and `querySelectorAll()` usage
  'unicorn/no-incorrect-query-selector': ERROR,
  // disallow incorrect template literal interpolation syntax
  'unicorn/no-incorrect-template-string-interpolation': ERROR,
  // disallow `instanceof` with built-in objects
  'unicorn/no-instanceof-builtins': [ERROR, { strategy: 'loose' }],
  // disallow invalid values for boolean HTML attributes
  'unicorn/no-invalid-boolean-attribute-value': ERROR,
  // disallow comparing a single character from a string to a multi-character string
  'unicorn/no-invalid-character-comparison': ERROR,
  // disallow empty tokens and tokens containing whitespace in `DOMTokenList` methods
  'unicorn/no-invalid-dom-token': ERROR,
  // disallow invalid options in `fetch` and `Request`
  'unicorn/no-invalid-fetch-options': ERROR,
  // disallow invalid `accept` values on file inputs
  'unicorn/no-invalid-file-input-accept': ERROR,
  // disallow invalid or ignored `Intl` options
  'unicorn/no-invalid-intl-options': ERROR,
  // disallow invalid property descriptors and unknown descriptor fields
  'unicorn/no-invalid-property-descriptor': ERROR,
  // prevent calling `EventTarget#removeEventListener()` with the result of an expression
  'unicorn/no-invalid-remove-event-listener': ERROR,
  // disallow invalid Response options and bodies for null body statuses
  'unicorn/no-invalid-response-options': ERROR,
  // disallow invalid arguments to `CSSStyleDeclaration#setProperty()`
  'unicorn/no-invalid-style-set-property': ERROR,
  // disallow invalid arithmetic on `Temporal` values
  'unicorn/no-invalid-temporal-arithmetic': ERROR,
  // disallow comparing `URL#protocol` with a string that cannot match
  'unicorn/no-invalid-url-protocol-comparison': ERROR,
  // disallow invalid implementations of well-known symbol methods
  'unicorn/no-invalid-well-known-symbol-methods': ERROR,
  // disallow accessing `event.currentTarget` after the synchronous event dispatch has finished
  'unicorn/no-late-current-target-access': ERROR,
  // disallow event-control method calls after the synchronous event dispatch has finished
  'unicorn/no-late-event-control': ERROR,
  // disallow empty lines at the beginning of a file
  'unicorn/no-leading-empty-lines': ERROR,
  // disallow `if` statements as the only statement in `if` blocks without `else`
  'unicorn/no-lonely-if': ERROR,
  // disallow mutating the collection being iterated
  'unicorn/no-loop-iterable-mutation': ERROR,
  // disallow checking one map key before accessing another
  'unicorn/no-mismatched-map-key': ERROR,
  // disallow repeating the assignment target in compound assignments like `a += a + b`
  'unicorn/no-misrefactored-assignment': ERROR,
  // disallow calling `Promise` executor resolver functions more than once on the same execution path
  'unicorn/no-multiple-promise-resolver-calls': ERROR,
  // disallow named usage of default import and export
  'unicorn/no-named-default': ERROR,
  // disallow negated array predicate calls
  'unicorn/no-negated-array-predicate': ERROR,
  // disallow negated expression in equality check
  'unicorn/no-negation-in-equality-check': ERROR,
  // enforce the use of `Buffer.from()` and `Buffer.alloc()` instead of the deprecated `new Buffer()`
  'unicorn/no-new-buffer': ERROR,
  // disallow `Object` methods with `Map` or `Set`
  'unicorn/no-object-methods-with-collections': ERROR,
  // disallow optional chaining on undeclared variables
  'unicorn/no-optional-chaining-on-undeclared-variable': ERROR,
  // disallow calling `preventDefault()` in passive event listeners
  'unicorn/no-prevent-default-in-passive-listener': ERROR,
  // disallow comparisons made redundant by an equality check in the same logical AND
  'unicorn/no-redundant-comparison': ERROR,
  // flag local functions whose callers all wrap the result the same way
  'unicorn/no-repeated-call-wrappers': ERROR,
  // disallow passing CSS selectors to DOM methods that expect names
  'unicorn/no-selector-as-dom-name': ERROR,
  // disallow passing single-element arrays to `Promise` methods
  'unicorn/no-single-promise-in-promise-methods': ERROR,
  // forbid classes that only have static members
  'unicorn/no-static-only-class': ERROR,
  // prefer comparing values directly over subtracting and comparing to 0
  'unicorn/no-subtraction-comparison': ERROR,
  // disallow `then` property
  'unicorn/no-thenable': ERROR,
  // disallow comparing `undefined` using `typeof` when it's not required
  'unicorn/no-typeof-undefined': ERROR,
  // disallow referencing methods without calling them
  'unicorn/no-uncalled-method': ERROR,
  // require class members to be declared
  'unicorn/no-undeclared-class-members': ERROR,
  // disallow using 1 as the depth argument of `Array#flat()`
  'unicorn/no-unnecessary-array-flat-depth': ERROR,
  // disallow unnecessary `Array#flatMap()` calls and single-item array wrappers
  'unicorn/no-unnecessary-array-flat-map': ERROR,
  // disallow using `.length` or `Infinity` as the `deleteCount` or `skipCount` argument of `Array#{ splice, toSpliced }()`
  'unicorn/no-unnecessary-array-splice-count': ERROR,
  // disallow awaiting non-promise values
  'unicorn/no-unnecessary-await': ERROR,
  // disallow unnecessary comparisons against boolean literals
  'unicorn/no-unnecessary-boolean-comparison': ERROR,
  // disallow passing arguments that repeat their default values
  'unicorn/no-unnecessary-default-arguments': ERROR,
  // disallow unnecessary options in `fetch()` and `new Request()`
  'unicorn/no-unnecessary-fetch-options': ERROR,
  // disallow unnecessary nested ternary expressions
  'unicorn/no-unnecessary-nested-ternary': ERROR,
  // disallow using `.length` or `Infinity` as the end argument of `{ Array, String, %TypedArray% }#slice()`
  'unicorn/no-unnecessary-slice-end': ERROR,
  // disallow `Array#splice()` when simpler alternatives exist
  'unicorn/no-unnecessary-splice': ERROR,
  // disallow `String#trim()` before `String#startsWith()` or `String#endsWith()`
  'unicorn/no-unnecessary-string-trim': ERROR,
  // disallow unreadable array destructuring
  'unicorn/no-unreadable-array-destructuring': ERROR,
  // disallow unreadable IIFEs
  'unicorn/no-unreadable-iife': ERROR,
  // disallow unreadable object destructuring
  'unicorn/no-unreadable-object-destructuring': ERROR,
  // keep the byte offset and length when converting a buffer view
  'unicorn/no-unsafe-buffer-conversion': ERROR,
  // disallow serializing values that JSON drops or changes
  'unicorn/no-unsafe-json-serialization': ERROR,
  // disallow reading `.value` from `Promise.allSettled()` results without a fulfilled status guard
  'unicorn/no-unsafe-promise-all-settled-values': ERROR,
  // disallow unsafe values as property keys
  'unicorn/no-unsafe-property-key': ERROR,
  // disallow ignoring the return value of selected built-in methods
  'unicorn/no-unused-builtin-method-return': ERROR,
  // disallow discarding lazy iterator helpers
  'unicorn/no-unused-iterator-helper': ERROR,
  // disallow unused object properties
  'unicorn/no-unused-properties': ERROR,
  // disallow passing a full URL to `URLSearchParams`
  'unicorn/no-url-in-search-params': ERROR,
  // disallow unnecessary `Boolean()` casts in array predicate callbacks
  'unicorn/no-useless-boolean-cast': ERROR,
  // disallow useless type coercions of values that are already of the target type
  'unicorn/no-useless-coercion': ERROR,
  // disallow useless values or fallbacks in `Set`, `Map`, `WeakSet`, or `WeakMap`
  'unicorn/no-useless-collection-argument': ERROR,
  // disallow useless compound assignments such as `x += 0`
  'unicorn/no-useless-compound-assignment': ERROR,
  // disallow useless concatenation of literals
  'unicorn/no-useless-concat': ERROR,
  // disallow useless `continue` statements
  'unicorn/no-useless-continue': ERROR,
  // disallow unnecessary existence checks before deletion
  'unicorn/no-useless-delete-check': ERROR,
  // disallow `else` after a statement that exits
  'unicorn/no-useless-else': ERROR,
  // disallow unnecessary `Error.captureStackTrace()`
  'unicorn/no-useless-error-capture-stack-trace': ERROR,
  // forbid useless fallback when spreading in object literals
  'unicorn/no-useless-fallback-in-spread': ERROR,
  // disallow unnecessary `.toArray()` on iterators
  'unicorn/no-useless-iterator-to-array': ERROR,
  // disallow useless array length check
  'unicorn/no-useless-length-check': ERROR,
  // disallow unnecessary operands in logical expressions involving boolean literals
  'unicorn/no-useless-logical-operand': ERROR,
  // disallow useless overrides of class methods
  'unicorn/no-useless-override': ERROR,
  // disallow returning / yielding `Promise.{ resolve, reject }` in async functions or promise callbacks
  'unicorn/no-useless-promise-resolve-reject': ERROR,
  // disallow redundant re-exports
  'unicorn/no-useless-re-export': ERROR,
  // disallow simple recursive function calls that can be replaced with a loop
  'unicorn/no-useless-recursion': ERROR,
  // disallow unnecessary `Set` construction around `Set` methods
  'unicorn/no-useless-set-construction': ERROR,
  // disallow useless spread, including conditional arrays in push and unshift
  'unicorn/no-useless-spread': [ERROR, { checkConditionalPushSpreads: true }],
  // disallow useless `case` in `switch` statements
  'unicorn/no-useless-switch-case': ERROR,
  // disallow returning or exporting resources declared with `using` or `await using`
  'unicorn/no-using-resource-escape': ERROR,
  // disallow the bitwise XOR operator where exponentiation was likely intended
  'unicorn/no-xor-as-exponentiation': ERROR,
  // enforce lowercase identifier and uppercase value for number literals
  'unicorn/number-literal-case': [ERROR, { hexadecimalValue: 'uppercase' }],
  // enforce the style of numeric separators by correctly grouping digits
  'unicorn/numeric-separators-style': [ERROR, {
    onlyIfContainsSeparator: true,
    number: { minimumDigits: 0, groupLength: 3 },
    binary: { minimumDigits: 0, groupLength: 4 },
    octal: { minimumDigits: 0, groupLength: 4 },
    hexadecimal: { minimumDigits: 0, groupLength: 2 },
  }],
  // require assignment operator shorthand where possible
  'unicorn/operator-assignment': [ERROR, ALWAYS],
  // prefer `AggregateError` when throwing collected errors
  'unicorn/prefer-aggregate-error': ERROR,
  // prefer `.find()` over the first element from `.filter()`
  'unicorn/prefer-array-find': [ERROR, { checkFromLast: true }],
  // use `.flat()` to flatten an array of arrays
  'unicorn/prefer-array-flat': ERROR,
  // use `.flatMap()` to map and then flatten an array instead of using `.map().flat()`
  'unicorn/prefer-array-flat-map': ERROR,
  // prefer `Array.fromAsync()` over for await-of array accumulation
  'unicorn/prefer-array-from-async': ERROR,
  // prefer using the `Array.from()` mapping function argument
  'unicorn/prefer-array-from-map': ERROR,
  // prefer `Array#indexOf` over `Array#findIndex`` when looking for the index of an item
  'unicorn/prefer-array-index-of': ERROR,
  // prefer iterating an array directly or with `Array#keys()` over `Array#entries()` when the index or value is unused
  'unicorn/prefer-array-iterable-methods': ERROR,
  // prefer last-oriented array methods over `Array#reverse()` or `Array#toReversed()` followed by a method
  'unicorn/prefer-array-last-methods': ERROR,
  // prefer `Array#slice()` over `Array#splice()` when reading from the returned array
  'unicorn/prefer-array-slice': ERROR,
  // prefer `.some()` over `.filter().length` check and `.find()`
  'unicorn/prefer-array-some': ERROR,
  // prefer `.at()` method for index access and `String#charAt()`
  'unicorn/prefer-at': [ERROR, { checkAllIndexAccess: false }],
  // prefer `BigInt` literals over the constructor
  'unicorn/prefer-bigint-literals': ERROR,
  // prefer `Blob#{ arrayBuffer, text }` over `FileReader#{ readAsArrayBuffer, readAsText }`
  'unicorn/prefer-blob-reading-methods': ERROR,
  // prefer block statements over IIFEs used only for scoping
  'unicorn/prefer-block-statement-over-iife': ERROR,
  // prefer directly returning boolean expressions over `if` statements
  'unicorn/prefer-boolean-return': ERROR,
  // prefer class field declarations over this assignments in constructors
  'unicorn/prefer-class-fields': ERROR,
  // prefer `Date.now()` to get the number of milliseconds since the Unix Epoch
  'unicorn/prefer-date-now': ERROR,
  // prefer default parameters over reassignment while keeping fallbacks for null and other falsy values
  'unicorn/prefer-default-parameters': [ERROR, { checkFallbackExpressions: false }],
  // prefer direct iteration over default iterator method calls
  'unicorn/prefer-direct-iteration': ERROR,
  // prefer `else if` over adjacent `if` statements with related conditions
  'unicorn/prefer-else-if': ERROR,
  // prefer `Error.isError()` when checking for errors
  'unicorn/prefer-error-is-error': ERROR,
  // prefer `EventTarget` over `EventEmitter`
  'unicorn/prefer-event-target': ERROR,
  // prefer flat `Math.min()` and `Math.max()` calls over nested calls
  'unicorn/prefer-flat-math-min-max': ERROR,
  // prefer `.getOrInsertComputed()` when the default value has side effects
  'unicorn/prefer-get-or-insert-computed': ERROR,
  // prefer `globalThis` over `window`, `self`, and `global`
  'unicorn/prefer-global-this': ERROR,
  // prefer `Object.groupBy()` or `Map.groupBy()` over reduce-based grouping
  'unicorn/prefer-group-by': ERROR,
  // prefer moving code shared by all branches of an `if` statement out of the branches
  'unicorn/prefer-hoisting-branch-code': ERROR,
  // prefer identifiers over string literals in import and export specifiers
  'unicorn/prefer-identifier-import-export-specifiers': ERROR,
  // prefer `.includes()` over `.indexOf()` and `Array#some()` when checking for existence or non-existence
  'unicorn/prefer-includes': ERROR,
  // prefer iterator helpers over temporary arrays from iterators
  'unicorn/prefer-iterator-helpers': ERROR,
  // prefer `Iterator#toArray()` over temporary arrays from iterator spreads
  'unicorn/prefer-iterator-to-array': ERROR,
  // prefer moving `.toArray()` to the end of iterator helper chains
  'unicorn/prefer-iterator-to-array-at-end': ERROR,
  // prefer `Iterator.zip()` over parallel-array indexing
  'unicorn/prefer-iterator-zip': ERROR,
  // prefer using a logical operator over a ternary
  // https://github.com/sindresorhus/eslint-plugin-unicorn/issues/3766
  'unicorn/prefer-logical-operator-over-ternary': OFF,
  // prefer `new Map()` over `Object.fromEntries()` when using the result as a map
  'unicorn/prefer-map-from-entries': ERROR,
  // prefer `Math.min()` and `Math.max()` over ternaries for simple comparisons
  'unicorn/prefer-math-min-max': ERROR,
  // prefer modern `Math` APIs over legacy patterns
  'unicorn/prefer-modern-math-apis': ERROR,
  // prefer negative index over `.length - index` when possible
  'unicorn/prefer-negative-index': ERROR,
  // prefer using the `node:` protocol when importing Node builtin modules
  'unicorn/prefer-node-protocol': ERROR,
  // prefer `Object.defineProperties()` over multiple `Object.defineProperty()` calls
  'unicorn/prefer-object-define-properties': ERROR,
  // prefer object destructuring defaults over default object literals with spread
  'unicorn/prefer-object-destructuring-defaults': ERROR,
  // prefer using `Object.fromEntries()` to transform a list of key-value pairs into an object
  'unicorn/prefer-object-from-entries': ERROR,
  // prefer the most specific `Object` iterable method
  'unicorn/prefer-object-iterable-methods': ERROR,
  // prefer omitting the `catch` binding parameter
  'unicorn/prefer-optional-catch-binding': ERROR,
  // prefer `Promise.try()` over promise-wrapping boilerplate
  'unicorn/prefer-promise-try': ERROR,
  // prefer `Promise.withResolvers()` when extracting resolver functions from `new Promise()`
  'unicorn/prefer-promise-with-resolvers': ERROR,
  // prefer `RegExp.escape()` for escaping strings to use in regular expressions
  'unicorn/prefer-regexp-escape': ERROR,
  // prefer `Set#has()` over `Array#includes()` when checking for existence or non-existence
  'unicorn/prefer-set-has': ERROR,
  // prefer `Set` methods for `Set` operations
  'unicorn/prefer-set-methods': ERROR,
  // prefer a simple comparison function for `Array#sort()`
  'unicorn/prefer-simple-sort-comparator': ERROR,
  // prefer simplified conditions
  'unicorn/prefer-simplified-conditions': ERROR,
  // prefer a single `Array#some()` or `Array#every()` with a combined predicate
  'unicorn/prefer-single-array-predicate': ERROR,
  // prefer a single object destructuring declaration per local const source
  'unicorn/prefer-single-object-destructuring': ERROR,
  // enforce combining multiple single-character replacements into a single `String#replaceAll()` with a regular expression
  'unicorn/prefer-single-replace': ERROR,
  // prefer declaring variables in the smallest possible scope
  'unicorn/prefer-smaller-scope': ERROR,
  // prefer simple conditions first in logical expressions
  // 'unicorn/prefer-simple-condition-first': ERROR,
  // prefer using `structuredClone` to create a deep clone
  'unicorn/prefer-structured-clone': ERROR,
  // prefer using `Set#size` instead of `Array#length`
  'unicorn/prefer-set-size': ERROR,
  // enforce combining multiple `Array#push`, `Element#classList.{ add, remove }()` or `importScripts` into one call
  'unicorn/prefer-single-call': ERROR,
  // prefer `String#split()` with a limit
  'unicorn/prefer-split-limit': ERROR,
  // prefer `String#matchAll()` over `RegExp#exec()` loops
  'unicorn/prefer-string-match-all': ERROR,
  // prefer `String#padStart()` and `String#padEnd()` over manual string padding
  'unicorn/prefer-string-pad-start-end': ERROR,
  // prefer `String#replaceAll()` over regex searches with the global flag
  'unicorn/prefer-string-replace-all': ERROR,
  // prefer `String#{ startsWith, endsWith }()` over `RegExp#test()`
  'unicorn/prefer-string-starts-ends-with': ERROR,
  // prefer `String#{ trimStart, trimEnd }()` over `String#{ trimLeft, trimRight }()`
  'unicorn/prefer-string-trim-start-end': ERROR,
  // prefer `switch` over multiple `else-if`
  'unicorn/prefer-switch': [ERROR, { minimumCases: 3 }],
  // prefer the unary minus operator over multiplying or dividing by `-1`
  'unicorn/prefer-unary-minus': ERROR,
  // prefer `URL.canParse()` over constructing a `URL` in a try/catch for validation
  'unicorn/prefer-url-can-parse': ERROR,
  // prefer `URL#href` over stringifying a `URL`
  'unicorn/prefer-url-href': ERROR,
  // prefer `URLSearchParams` over manually splitting query strings
  'unicorn/prefer-url-search-parameters': ERROR,
  // prefer putting the condition in the while statement
  'unicorn/prefer-while-loop-condition': ERROR,
  // enforce consistent relative `URL` style
  'unicorn/relative-url-style': [ERROR, ALWAYS],
  // enforce using the separator argument with `Array#join()`
  'unicorn/require-array-join-separator': ERROR,
  // require non-empty specifier list in import and export statements
  'unicorn/require-module-specifiers': ERROR,
  // enforce using the digits argument with `Number#toFixed()`
  'unicorn/require-number-to-fixed-digits-argument': ERROR,
  // enforce using the `targetOrigin`` argument with `window.postMessage()`
  'unicorn/require-post-message-target-origin': ERROR,
  // require boolean-returning Proxy traps to return booleans
  'unicorn/require-proxy-trap-boolean-return': ERROR,
  // require streaming mode when decoding fetch response chunks with `TextDecoder`
  'unicorn/require-text-decoder-streaming': ERROR,
  // keep block comments with one line of content on a single line
  'unicorn/single-line-block-comment-style': [ERROR, 'single-line'],
  // forbid braces for case clauses
  'unicorn/switch-case-braces': [ERROR, 'avoid'],
  // fix whitespace-insensitive template indentation
  'unicorn/template-indent': OFF, // waiting for `String.dedent`
  // enforce consistent case for text encoding identifiers
  'unicorn/text-encoding-identifier-case': ERROR,
  // require `new` when throwing an error
  'unicorn/throw-new-error': ERROR,

  // sonarjs
  // alternatives in regular expressions should be grouped when used with anchors
  'sonarjs/anchor-precedence': ERROR,
  // bitwise operators should not be used in boolean contexts
  'sonarjs/bitwise-operators': ERROR,
  // function call arguments should not start on new lines
  'sonarjs/call-argument-line': ERROR,
  // class names should comply with a naming convention
  'sonarjs/class-name': [ERROR, { format: '^[A-Z$][a-zA-Z0-9]*$' }],
  // comma and logical `OR` operators should not be used in switch cases
  'sonarjs/comma-or-logical-or-case': ERROR,
  // cyclomatic complexity of functions should not be too high
  'sonarjs/cyclomatic-complexity': [OFF, { threshold: 16 }],
  // expressions should not be too complex
  'sonarjs/expression-complexity': [OFF, { max: 3 }],
  // disallow hardcoded secrets matching known credential formats
  'sonarjs/hardcoded-secret-signatures': ERROR,
  // functions should be called consistently with or without `new`
  'sonarjs/inconsistent-function-call': ERROR,
  // `switch` statements should not contain non-case labels
  'sonarjs/no-case-label-in-switch': ERROR,
  // collection sizes and array length comparisons should make sense
  'sonarjs/no-collection-size-mischeck': ERROR,
  // two branches in a conditional structure should not have exactly the same implementation
  'sonarjs/no-duplicated-branches': ERROR,
  // collection elements should not be replaced unconditionally
  'sonarjs/no-element-overwrite': ERROR,
  // empty collections should not be accessed or iterated
  'sonarjs/no-empty-collection': ERROR,
  // function calls should not pass extra arguments
  'sonarjs/no-extra-arguments': ERROR,
  // global `this` object should not be used
  'sonarjs/no-global-this': ERROR,
  // boolean expressions should not be gratuitous
  'sonarjs/no-gratuitous-expressions': ERROR,
  // disallow hardcoded secrets in variables and properties
  'sonarjs/no-hardcoded-secrets': ERROR,
  // do not import dependencies through explicit `node_modules` paths
  'sonarjs/no-internal-api-use': ERROR,
  // function returns should not be invariant
  'sonarjs/no-invariant-returns': ERROR,
  // literals should not be used as functions
  'sonarjs/no-literal-call': ERROR,
  // boolean literals should not be redundant
  'sonarjs/no-redundant-boolean': ERROR,
  // jump statements should not be redundant
  'sonarjs/no-redundant-jump': ERROR,
  // redundant pairs of parentheses should be removed
  'sonarjs/no-redundant-parentheses': ERROR,
  // variables should be defined before being used
  'sonarjs/no-reference-error': ERROR,
  // conditionals should start on new lines
  'sonarjs/no-same-line-conditional': ERROR,
  // `switch` statements should have at least 3 `case` clauses
  'sonarjs/no-small-switch': ERROR,
  // disallow `NOSONAR` comments
  'sonarjs/no-sonar-comments': ERROR,
  // errors should not be created without being thrown
  'sonarjs/no-unthrown-error': ERROR,
  // collection and array contents should be used
  'sonarjs/no-unused-collection': ERROR,
  // the output of functions that don't return anything should not be used
  'sonarjs/no-use-of-empty-return-value': ERROR,
  // values should not be uselessly incremented
  'sonarjs/no-useless-increment': ERROR,
  // non-existent operators `=+`, `=-` and `=!` should not be used
  'sonarjs/non-existent-operator': ERROR,
  // local variables should not be declared and then immediately returned or thrown
  'sonarjs/prefer-immediate-return': ERROR,
  // object literal syntax should be used
  'sonarjs/prefer-object-literal': ERROR,
  // shorthand promises should be used
  'sonarjs/prefer-promise-shorthand': ERROR,
  // return of boolean expressions should not be wrapped into an `if-then-else` statement
  'sonarjs/prefer-single-boolean-return': ERROR,
  // a `while` loop should be used instead of a `for` loop with condition only
  'sonarjs/prefer-while': ERROR,
  // disallow hardcoded wallet recovery phrases
  'sonarjs/review-blockchain-mnemonic': ERROR,
  // regular expressions with the global flag should be used with caution
  'sonarjs/stateful-regex': ERROR,

  // math
  // enforce the conversion to absolute values to be the method you prefer
  'math/abs': [ERROR, { prefer: 'Math.abs' }],
  // disallow static calculations that go to infinity
  'math/no-static-infinity-calculations': ERROR,
  // disallow static calculations that go to `NaN`
  'math/no-static-nan-calculations': ERROR,
  // Fractional exponents can crash the rule, and it adds the right exponent twice.
  // https://github.com/ota-meshi/eslint-plugin-math/issues/220
  // https://github.com/ota-meshi/eslint-plugin-math/issues/222
  'math/prefer-exponentiation-operator': OFF,
  // enforce the use of `Math.cbrt()` instead of other cube root calculations
  'math/prefer-math-cbrt': ERROR,
  // enforce the use of `Math.E` instead of other ways
  'math/prefer-math-e': ERROR,
  // The same exponent calculation can mistake a product for a square.
  // https://github.com/ota-meshi/eslint-plugin-math/issues/222
  'math/prefer-math-hypot': OFF,
  // enforce the use of `Math.LN10` instead of other ways
  'math/prefer-math-ln10': ERROR,
  // enforce the use of `Math.LN2` instead of other ways
  'math/prefer-math-ln2': ERROR,
  // enforce the use of `Math.log10` instead of other ways
  'math/prefer-math-log10': ERROR,
  // enforce the use of `Math.LOG10E` instead of other ways
  'math/prefer-math-log10e': ERROR,
  // enforce the use of `Math.log2` instead of other ways
  'math/prefer-math-log2': ERROR,
  // enforce the use of `Math.LOG2E` instead of other ways
  'math/prefer-math-log2e': ERROR,
  // enforce the use of `Math.PI` instead of literal number
  'math/prefer-math-pi': ERROR,
  // enforce the use of `Math.sqrt()` instead of other square root calculations
  'math/prefer-math-sqrt': ERROR,
  // enforce the use of `Math.SQRT1_2` instead of other ways
  'math/prefer-math-sqrt1-2': ERROR,
  // enforce the use of `Math.SQRT2` instead of other ways
  'math/prefer-math-sqrt2': ERROR,
  // enforce the use of `Math.sumPrecise()` instead of other summation methods
  'math/prefer-math-sum-precise': ERROR,
  // enforce the use of `Math.trunc()` instead of other truncations
  'math/prefer-math-trunc': [ERROR, { reportBitwise: false }],
  // enforce the use of `Number.EPSILON` instead of other ways
  'math/prefer-number-epsilon': ERROR,
  // enforce the use of `Number.isFinite()` instead of other checking ways
  'math/prefer-number-is-finite': ERROR,
  // enforce the use of `Number.isInteger()` instead of other checking ways
  'math/prefer-number-is-integer': ERROR,
  // enforce the use of `Number.isNaN()` instead of other checking ways
  'math/prefer-number-is-nan': ERROR,
  // enforce the use of `Number.isSafeInteger()` instead of other checking ways
  'math/prefer-number-is-safe-integer': ERROR,
  // enforce the use of `Number.MAX_SAFE_INTEGER` instead of other ways
  'math/prefer-number-max-safe-integer': ERROR,
  // enforce the use of `Number.MAX_VALUE` instead of literal number
  'math/prefer-number-max-value': ERROR,
  // enforce the use of `Number.MIN_SAFE_INTEGER` instead of other ways
  'math/prefer-number-min-safe-integer': ERROR,
  // enforce the use of `Number.MIN_VALUE` instead of literal number
  'math/prefer-number-min-value': ERROR,

  // regexp
  // disallow confusing quantifiers
  'regexp/confusing-quantifier': ERROR,
  // enforce consistent escaping of control characters
  'regexp/control-character-escape': ERROR,
  // enforce single grapheme in string literal
  'regexp/grapheme-string-literal': ERROR,
  // enforce consistent usage of hexadecimal escape
  'regexp/hexadecimal-escape': [ERROR, NEVER],
  // enforce into your favorite case
  'regexp/letter-case': [ERROR, {
    caseInsensitive: 'lowercase',
    unicodeEscape: 'uppercase',
  }],
  // enforce match any character style
  'regexp/match-any': [ERROR, { allows: ['[\\S\\s]', 'dotAll'] }],
  // enforce use of escapes on negation
  'regexp/negation': ERROR,
  // disallow elements that contradict assertions
  'regexp/no-contradiction-with-assertion': ERROR,
  // disallow control characters
  'regexp/no-control-character': ERROR,
  // disallow duplicate characters in the RegExp character class
  'regexp/no-dupe-characters-character-class': ERROR,
  // disallow duplicate disjunctions
  'regexp/no-dupe-disjunctions': [ERROR, { report: 'all' }],
  // disallow alternatives without elements
  'regexp/no-empty-alternative': ERROR,
  // disallow capturing group that captures empty
  'regexp/no-empty-capturing-group': ERROR,
  // disallow character classes that match no characters
  'regexp/no-empty-character-class': ERROR,
  // disallow empty group
  'regexp/no-empty-group': ERROR,
  // disallow empty lookahead assertion or empty lookbehind assertion
  'regexp/no-empty-lookarounds-assertion': ERROR,
  // reports empty string literals in character classes
  'regexp/no-empty-string-literal': ERROR,
  // disallow escape backspace `([\b])`
  'regexp/no-escape-backspace': ERROR,
  // disallow unnecessary nested lookaround assertions
  'regexp/no-extra-lookaround-assertions': ERROR,
  // disallow invalid regular expression strings in RegExp constructors
  'regexp/no-invalid-regexp': ERROR,
  // disallow invisible raw character
  'regexp/no-invisible-character': ERROR,
  // disallow lazy quantifiers at the end of an expression
  'regexp/no-lazy-ends': ERROR,
  // disallow legacy RegExp features
  'regexp/no-legacy-features': ERROR,
  // disallow capturing groups that do not behave as one would expect
  'regexp/no-misleading-capturing-group': ERROR,
  // disallow multi-code-point characters in character classes and quantifiers
  'regexp/no-misleading-unicode-character': ERROR,
  // disallow missing `g` flag in patterns used in `String#matchAll` and `String#replaceAll`
  'regexp/no-missing-g-flag': ERROR,
  // disallow non-standard flags
  'regexp/no-non-standard-flag': ERROR,
  // disallow obscure character ranges
  'regexp/no-obscure-range': ERROR,
  // disallow octal escape sequence
  'regexp/no-octal': ERROR,
  // disallow optional assertions
  'regexp/no-optional-assertion': ERROR,
  // disallow backreferences that reference a group that might not be matched
  'regexp/no-potentially-useless-backreference': ERROR,
  // disallow standalone backslashes
  'regexp/no-standalone-backslash': ERROR,
  // disallow trivially nested assertions
  'regexp/no-trivially-nested-assertion': ERROR,
  // disallow nested quantifiers that can be rewritten as one quantifier
  'regexp/no-trivially-nested-quantifier': ERROR,
  // disallow unused capturing group
  'regexp/no-unused-capturing-group': ERROR,
  // disallow assertions that are known to always accept (or reject)
  'regexp/no-useless-assertions': ERROR,
  // disallow useless backreferences in regular expressions
  'regexp/no-useless-backreference': ERROR,
  // disallow character class with one character
  'regexp/no-useless-character-class': ERROR,
  // disallow useless `$` replacements in replacement string
  'regexp/no-useless-dollar-replacements': ERROR,
  // disallow unnecessary string escaping
  'regexp/no-useless-escape': ERROR,
  // disallow unnecessary regex flags
  'regexp/no-useless-flag': ERROR,
  //  disallow unnecessarily non-greedy quantifiers
  'regexp/no-useless-lazy': ERROR,
  // disallow unnecessary non-capturing group
  'regexp/no-useless-non-capturing-group': ERROR,
  // disallow quantifiers that can be removed
  'regexp/no-useless-quantifier': ERROR,
  // disallow unnecessary range of characters by using a hyphen
  'regexp/no-useless-range': ERROR,
  // reports any unnecessary set operands
  'regexp/no-useless-set-operand': ERROR,
  // reports the string alternatives of a single character in `\q{...}`, it can be placed outside `\q{...}`
  'regexp/no-useless-string-literal': ERROR,
  // disallow unnecessary `{n,m}`` quantifier
  'regexp/no-useless-two-nums-quantifier': ERROR,
  // disallow quantifiers with a maximum of zero
  'regexp/no-zero-quantifier': ERROR,
  // disallow the alternatives of lookarounds that end with a non-constant quantifier
  'regexp/optimal-lookaround-quantifier': ERROR,
  // require optimal quantifiers for concatenated quantifiers
  'regexp/optimal-quantifier-concatenation': ERROR,
  // enforce using character class
  'regexp/prefer-character-class': ERROR,
  // enforce using `\d`
  'regexp/prefer-d': ERROR,
  // enforces escape of replacement `$` character (`$$`)
  'regexp/prefer-escape-replacement-dollar-char': ERROR,
  // prefer lookarounds over capturing group that do not replace
  'regexp/prefer-lookaround': [ERROR, { lookbehind: true, strictTypes: true }],
  // enforce using named backreferences
  'regexp/prefer-named-backreference': ERROR,
  // enforce using named capture group in regular expression
  'regexp/prefer-named-capture-group': ERROR,
  // enforce using named replacement
  'regexp/prefer-named-replacement': ERROR,
  // enforce using `+` quantifier
  'regexp/prefer-plus-quantifier': ERROR,
  // prefer predefined assertion over equivalent lookarounds
  'regexp/prefer-predefined-assertion': ERROR,
  // enforce using quantifier
  'regexp/prefer-quantifier': ERROR,
  // enforce using `?` quantifier
  'regexp/prefer-question-quantifier': ERROR,
  // enforce using character class range
  'regexp/prefer-range': [ERROR, { target: 'alphanumeric' }],
  // enforce that `RegExp#exec` is used instead of `String#match` if no global flag is provided
  'regexp/prefer-regexp-exec': ERROR,
  //  enforce that `RegExp#test` is used instead of `String#match` and `RegExp#exec`
  'regexp/prefer-regexp-test': ERROR,
  // enforce using result array `.groups``
  'regexp/prefer-result-array-groups': ERROR,
  // enforce using `*` quantifier
  'regexp/prefer-star-quantifier': ERROR,
  // enforce use of unicode codepoint escapes
  'regexp/prefer-unicode-codepoint-escapes': ERROR,
  // enforce using `\w`
  'regexp/prefer-w': ERROR,
  // aims to optimize patterns by simplifying set operations in character classes (with v flag)
  'regexp/simplify-set-operations': ERROR,
  // sort alternatives if order doesn't matter
  'regexp/sort-alternatives': ERROR,
  // enforces elements order in character class
  'regexp/sort-character-class-elements': ERROR,
  // require regex flags to be sorted
  'regexp/sort-flags': ERROR,
  // disallow not strictly valid regular expressions
  'regexp/strict': ERROR,
  // enforce consistent usage of unicode escape or unicode codepoint escape
  'regexp/unicode-escape': ERROR,
  // enforce consistent naming of Unicode properties in regular expressions
  'regexp/unicode-property': ERROR,
  // use the `i` flag if it simplifies the pattern
  'regexp/use-ignore-case': ERROR,
  // ReDoS vulnerability check
  'redos/no-vulnerable': [ERROR, { ignoreErrors: false, timeout: 1e3 }],

  // disallow function declarations in if statement clauses without using blocks
  'es/no-function-declarations-in-if-statement-clauses-without-block': ERROR,
  // disallow initializers in for-in heads
  'es/no-initializers-in-for-in': ERROR,
  // disallow \u2028 and \u2029 in string literals
  'es/no-json-superset': ERROR,
  // disallow labelled function declarations
  'es/no-labelled-function-declarations': ERROR,
  // disallow the `RegExp.prototype.compile` method
  'es/no-regexp-prototype-compile': ERROR,

  // eslint-comments:
  // disallow duplicate `eslint-disable` comments
  'eslint-comments/no-duplicate-disable': ERROR,
  // disallow `eslint-disable` comments without rule names
  'eslint-comments/no-unlimited-disable': ERROR,
  // disallow unused `eslint-enable` comments
  'eslint-comments/no-unused-enable': ERROR,
  // require include descriptions in eslint directive-comments
  'eslint-comments/require-description': ERROR,

  // suggest better alternatives to some dependencies
  'depend/ban-dependencies': [ERROR, { allowed: [
    'mkdirp', // TODO: drop from `core-js@4`
  ] }],
};

const noAsyncAwait = {
  // prefer `async` / `await` to the callback pattern
  'promise/prefer-await-to-callbacks': OFF,
  // prefer `await` to `then()` / `catch()` / `finally()` for reading `Promise` values
  'promise/prefer-await-to-then': OFF,
};

const useES3Syntax = {
  ...noAsyncAwait,
  // encourages use of dot notation whenever possible
  'dot-notation': [ERROR, { allowKeywords: false }],
  // disallow function or variable declarations in nested blocks
  'no-inner-declarations': ERROR,
  // disallow specified syntax
  'no-restricted-syntax': OFF,
  // require let or const instead of var
  'no-var': OFF,
  // require or disallow method and property shorthand syntax for object literals
  'object-shorthand': OFF,
  // require using arrow functions for callbacks
  'prefer-arrow-callback': OFF,
  // require const declarations for variables that are never reassigned after declared
  'prefer-const': OFF,
  // require destructuring from arrays and/or objects
  'prefer-destructuring': OFF,
  // prefer the exponentiation operator over `Math.pow()`
  'prefer-exponentiation-operator': OFF,
  // binary and octal literals cannot be parsed as ES3
  'prefer-numeric-literals': OFF,
  // require rest parameters instead of `arguments`
  'prefer-rest-params': OFF,
  // require spread operators instead of `.apply()`
  'prefer-spread': OFF,
  // require template literals instead of string concatenation
  'prefer-template': OFF,
  // disallow trailing commas in multiline object literals
  '@stylistic/comma-dangle': [ERROR, NEVER],
  // require or disallow use of quotes around object literal property names
  '@stylistic/quote-props': [ERROR, 'as-needed', { keywords: true }],
  // legacy scripts cannot start with a hashbang
  'es/no-hashbang': ERROR,
  // enforce the use of exponentiation (`**`) operator instead of other calculations
  'math/prefer-exponentiation-operator': OFF,
  // prefer lookarounds over capturing group that do not replace
  'regexp/prefer-lookaround': [ERROR, { lookbehind: false, strictTypes: true }],
  // enforce using named capture group in regular expression
  'regexp/prefer-named-capture-group': OFF,
  // enforce consistent naming of Unicode properties in regular expressions
  'regexp/unicode-property': OFF,
  // cloning a Date directly can lose milliseconds on older engines
  'unicorn/consistent-date-clone': OFF,
  // require or disallow logical assignment operator shorthand
  'unicorn/logical-assignment-operators': OFF,
  // IE8's native splice requires an explicit delete count
  'unicorn/no-unnecessary-array-splice-count': OFF,
  // prefer block statements over IIFEs used only for scoping
  'unicorn/prefer-block-statement-over-iife': OFF,
  // prefer class field declarations over this assignments in constructors
  'unicorn/prefer-class-fields': OFF,
  // prefer default parameters over reassignment
  'unicorn/prefer-default-parameters': OFF,
  // prefer using a logical operator over a ternary
  'unicorn/prefer-logical-operator-over-ternary': OFF,
  // The autofix adds a trailing comma that ES3 cannot parse.
  'unicorn/prefer-object-define-properties': OFF,
  // Switching to `Object.entries()` can introduce destructuring in callback parameters.
  'unicorn/prefer-object-iterable-methods': OFF,
  // prefer omitting the `catch` binding parameter
  'unicorn/prefer-optional-catch-binding': OFF,
};

const forbidNonStandardBuiltIns = {
  // disallow non-standard built-in methods
  'es/no-nonstandard-array-properties': ERROR,
  'es/no-nonstandard-array-prototype-properties': ERROR,
  'es/no-nonstandard-arraybuffer-properties': ERROR,
  'es/no-nonstandard-arraybuffer-prototype-properties': ERROR,
  'es/no-nonstandard-asyncdisposablestack-properties': ERROR,
  'es/no-nonstandard-asyncdisposablestack-prototype-properties': ERROR,
  'es/no-nonstandard-atomics-properties': ERROR,
  'es/no-nonstandard-bigint-properties': ERROR,
  'es/no-nonstandard-bigint-prototype-properties': ERROR,
  'es/no-nonstandard-boolean-properties': ERROR,
  'es/no-nonstandard-boolean-prototype-properties': ERROR,
  'es/no-nonstandard-dataview-properties': ERROR,
  'es/no-nonstandard-dataview-prototype-properties': ERROR,
  'es/no-nonstandard-date-properties': ERROR,
  'es/no-nonstandard-date-prototype-properties': ERROR,
  'es/no-nonstandard-disposablestack-properties': ERROR,
  'es/no-nonstandard-disposablestack-prototype-properties': ERROR,
  'es/no-nonstandard-error-properties': ERROR,
  'es/no-nonstandard-finalizationregistry-properties': ERROR,
  'es/no-nonstandard-finalizationregistry-prototype-properties': ERROR,
  'es/no-nonstandard-function-properties': ERROR,
  'es/no-nonstandard-intl-collator-properties': ERROR,
  'es/no-nonstandard-intl-collator-prototype-properties': ERROR,
  'es/no-nonstandard-intl-datetimeformat-properties': ERROR,
  'es/no-nonstandard-intl-datetimeformat-prototype-properties': ERROR,
  'es/no-nonstandard-intl-displaynames-properties': ERROR,
  'es/no-nonstandard-intl-displaynames-prototype-properties': ERROR,
  'es/no-nonstandard-intl-durationformat-properties': ERROR,
  'es/no-nonstandard-intl-durationformat-prototype-properties': ERROR,
  'es/no-nonstandard-intl-listformat-properties': ERROR,
  'es/no-nonstandard-intl-listformat-prototype-properties': ERROR,
  'es/no-nonstandard-intl-locale-properties': ERROR,
  'es/no-nonstandard-intl-locale-prototype-properties': ERROR,
  'es/no-nonstandard-intl-numberformat-properties': ERROR,
  'es/no-nonstandard-intl-numberformat-prototype-properties': ERROR,
  'es/no-nonstandard-intl-pluralrules-properties': ERROR,
  'es/no-nonstandard-intl-pluralrules-prototype-properties': ERROR,
  'es/no-nonstandard-intl-properties': ERROR,
  'es/no-nonstandard-intl-relativetimeformat-properties': ERROR,
  'es/no-nonstandard-intl-relativetimeformat-prototype-properties': ERROR,
  'es/no-nonstandard-intl-segmenter-properties': ERROR,
  'es/no-nonstandard-intl-segmenter-prototype-properties': ERROR,
  'es/no-nonstandard-iterator-properties': ERROR,
  'es/no-nonstandard-iterator-prototype-properties': ERROR,
  'es/no-nonstandard-json-properties': ERROR,
  'es/no-nonstandard-map-properties': ERROR,
  'es/no-nonstandard-map-prototype-properties': ERROR,
  'es/no-nonstandard-math-properties': ERROR,
  'es/no-nonstandard-number-properties': ERROR,
  'es/no-nonstandard-number-prototype-properties': ERROR,
  'es/no-nonstandard-object-properties': ERROR,
  'es/no-nonstandard-promise-properties': ERROR,
  'es/no-nonstandard-promise-prototype-properties': ERROR,
  'es/no-nonstandard-proxy-properties': ERROR,
  'es/no-nonstandard-reflect-properties': ERROR,
  'es/no-nonstandard-regexp-properties': ERROR,
  'es/no-nonstandard-regexp-prototype-properties': ERROR,
  'es/no-nonstandard-set-properties': ERROR,
  'es/no-nonstandard-set-prototype-properties': ERROR,
  'es/no-nonstandard-sharedarraybuffer-properties': ERROR,
  'es/no-nonstandard-sharedarraybuffer-prototype-properties': ERROR,
  'es/no-nonstandard-string-properties': ERROR,
  'es/no-nonstandard-string-prototype-properties': ERROR,
  'es/no-nonstandard-symbol-properties': [ERROR, { allow: [
    'sham', // non-standard flag
  ] }],
  'es/no-nonstandard-symbol-prototype-properties': ERROR,
  'es/no-nonstandard-temporal-duration-properties': ERROR,
  'es/no-nonstandard-temporal-duration-prototype-properties': ERROR,
  'es/no-nonstandard-temporal-instant-properties': ERROR,
  'es/no-nonstandard-temporal-instant-prototype-properties': ERROR,
  'es/no-nonstandard-temporal-now-properties': ERROR,
  'es/no-nonstandard-temporal-plaindate-properties': ERROR,
  'es/no-nonstandard-temporal-plaindate-prototype-properties': ERROR,
  'es/no-nonstandard-temporal-plaindatetime-properties': ERROR,
  'es/no-nonstandard-temporal-plaindatetime-prototype-properties': ERROR,
  'es/no-nonstandard-temporal-plainmonthday-properties': ERROR,
  'es/no-nonstandard-temporal-plainmonthday-prototype-properties': ERROR,
  'es/no-nonstandard-temporal-plaintime-properties': ERROR,
  'es/no-nonstandard-temporal-plaintime-prototype-properties': ERROR,
  'es/no-nonstandard-temporal-plainyearmonth-properties': ERROR,
  'es/no-nonstandard-temporal-plainyearmonth-prototype-properties': ERROR,
  'es/no-nonstandard-temporal-properties': ERROR,
  'es/no-nonstandard-temporal-zoneddatetime-properties': ERROR,
  'es/no-nonstandard-temporal-zoneddatetime-prototype-properties': ERROR,
  'es/no-nonstandard-typed-array-properties': ERROR,
  'es/no-nonstandard-typed-array-prototype-properties': ERROR,
  'es/no-nonstandard-weakmap-properties': ERROR,
  'es/no-nonstandard-weakmap-prototype-properties': ERROR,
  'es/no-nonstandard-weakref-properties': ERROR,
  'es/no-nonstandard-weakref-prototype-properties': ERROR,
  'es/no-nonstandard-weakset-properties': ERROR,
  'es/no-nonstandard-weakset-prototype-properties': ERROR,
};

const forbidCompletelyNonExistentBuiltIns = {
  ...forbidNonStandardBuiltIns,
  // disallow non-standard built-in methods
  'es/no-nonstandard-array-properties': [ERROR, { allow: [
    'isTemplateObject',
  ] }],
  'es/no-nonstandard-array-prototype-properties': [ERROR, { allow: [
    'filterReject',
    'uniqueBy',
    // TODO: drop from `core-js@4`
    'filterOut',
    'group',
    'groupBy',
    'groupByToMap',
    'groupToMap',
    'lastIndex',
    'lastItem',
  ] }],
  'es/no-nonstandard-bigint-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'range',
  ] }],
  'es/no-nonstandard-dataview-prototype-properties': [ERROR, { allow: [
    'getUint8Clamped',
    'setUint8Clamped',
  ] }],
  'es/no-nonstandard-function-properties': [ERROR, { allow: [
    'isCallable',
    'isConstructor',
  ] }],
  'es/no-nonstandard-iterator-properties': [ERROR, { allow: [
    'range',
  ] }],
  'es/no-nonstandard-iterator-prototype-properties': [ERROR, { allow: [
    'chunks',
    'includes',
    'join',
    'sliding',
    'toAsync',
    'windows',
    // TODO: drop from `core-js@4`
    'asIndexedPairs',
    'indexed',
  ] }],
  'es/no-nonstandard-map-properties': [ERROR, { allow: [
    'from',
    'of',
    // TODO: drop from `core-js@4`
    'keyBy',
  ] }],
  'es/no-nonstandard-map-prototype-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'deleteAll',
    'emplace',
    'every',
    'filter',
    'find',
    'findKey',
    'includes',
    'keyOf',
    'mapKeys',
    'mapValues',
    'merge',
    'reduce',
    'some',
    'update',
    'updateOrInsert',
    'upsert',
  ] }],
  'es/no-nonstandard-math-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'DEG_PER_RAD',
    'RAD_PER_DEG',
    'clamp',
    'degrees',
    'fscale',
    'iaddh',
    'imulh',
    'isubh',
    'radians',
    'scale',
    'seededPRNG',
    'signbit',
    'umulh',
  ] }],
  'es/no-nonstandard-number-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'fromString',
    'range',
  ] }],
  'es/no-nonstandard-number-prototype-properties': [ERROR, { allow: [
    'clamp',
  ] }],
  'es/no-nonstandard-object-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'iterateEntries',
    'iterateKeys',
    'iterateValues',
  ] }],
  'es/no-nonstandard-promise-properties': [ERROR, { allow: [
    'allKeyed',
    'allSettledKeyed',
  ] }],
  'es/no-nonstandard-reflect-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'defineMetadata',
    'deleteMetadata',
    'getMetadata',
    'getMetadataKeys',
    'getOwnMetadata',
    'getOwnMetadataKeys',
    'hasMetadata',
    'hasOwnMetadata',
    'metadata',
  ] }],
  'es/no-nonstandard-set-properties': [ERROR, { allow: [
    'from',
    'of',
  ] }],
  'es/no-nonstandard-set-prototype-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'addAll',
    'deleteAll',
    'every',
    'filter',
    'find',
    'join',
    'map',
    'reduce',
    'some',
  ] }],
  'es/no-nonstandard-string-properties': [ERROR, { allow: [
    'cooked',
    'dedent',
  ] }],
  'es/no-nonstandard-string-prototype-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'codePoints',
  ] }],
  'es/no-nonstandard-symbol-properties': [ERROR, { allow: [
    'customMatcher',
    'isRegisteredSymbol',
    'isWellKnownSymbol',
    'metadata',
    'sham', // non-standard flag
    // TODO: drop from `core-js@4`
    'isRegistered',
    'isWellKnown',
    'matcher',
    'metadataKey',
    'observable',
    'patternMatch',
    'replaceAll',
    'useSetter',
    'useSimple',
  ] }],
  'es/no-nonstandard-typed-array-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'fromAsync',
  ] }],
  'es/no-nonstandard-typed-array-prototype-properties': [ERROR, { allow: [
    'filterReject',
    'uniqueBy',
    // TODO: drop from `core-js@4`
    'filterOut',
    'groupBy',
  ] }],
  'es/no-nonstandard-weakmap-properties': [ERROR, { allow: [
    'from',
    'of',
  ] }],
  'es/no-nonstandard-weakmap-prototype-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'deleteAll',
    'emplace',
    'upsert',
  ] }],
  'es/no-nonstandard-weakset-properties': [ERROR, { allow: [
    'from',
    'of',
  ] }],
  'es/no-nonstandard-weakset-prototype-properties': [ERROR, { allow: [
    // TODO: drop from `core-js@4`
    'addAll',
    'deleteAll',
  ] }],
};

const forbidESAnnexBBuiltIns = {
  'es/no-date-prototype-getyear-setyear': ERROR,
  'es/no-date-prototype-togmtstring': ERROR,
  'es/no-escape-unescape': ERROR,
  'es/no-legacy-object-prototype-accessor-methods': ERROR,
  'es/no-string-create-html-methods': ERROR,
  'es/no-string-prototype-trimleft-trimright': ERROR,
  // prefer `String#slice` over `String#{ substr, substring }`
  'unicorn/prefer-string-slice': ERROR,
};

const baseRules = {
  ...base,
  ...forbidNonStandardBuiltIns,
  ...forbidESAnnexBBuiltIns,
  // Keep this out of base so Markdown examples inherit their package's JSON import restrictions.
  'unicorn/prefer-json-import': ERROR,
};

function reset(rules, defaults = baseRules) {
  return Object.fromEntries(Object.keys(rules).map(key => [key, defaults[key] ?? OFF]));
}

const forbidES5BuiltIns = {
  'es/no-array-isarray': ERROR,
  'es/no-array-prototype-every': ERROR,
  'es/no-array-prototype-filter': ERROR,
  'es/no-array-prototype-foreach': ERROR,
  'es/no-array-prototype-indexof': ERROR,
  'es/no-array-prototype-lastindexof': ERROR,
  'es/no-array-prototype-map': ERROR,
  'es/no-array-prototype-reduce': ERROR,
  'es/no-array-prototype-reduceright': ERROR,
  'es/no-array-prototype-some': ERROR,
  'es/no-date-now': ERROR,
  'es/no-function-prototype-bind': ERROR,
  'es/no-json': ERROR,
  'es/no-object-create': ERROR,
  'es/no-object-defineproperties': ERROR,
  'es/no-object-defineproperty': ERROR,
  'es/no-object-freeze': ERROR,
  'es/no-object-getownpropertydescriptor': ERROR,
  'es/no-object-getownpropertynames': ERROR,
  'es/no-object-getprototypeof': ERROR,
  'es/no-object-isextensible': ERROR,
  'es/no-object-isfrozen': ERROR,
  'es/no-object-issealed': ERROR,
  'es/no-object-keys': ERROR,
  'es/no-object-preventextensions': ERROR,
  'es/no-object-seal': ERROR,
  'es/no-string-prototype-trim': ERROR,
  // These rewrites introduce ES5 array methods even when only the original method is available.
  'unicorn/no-negated-array-predicate': OFF,
  'unicorn/no-unnecessary-array-flat-map': OFF,
  'unicorn/prefer-array-index-of': OFF,
  'unicorn/prefer-array-some': OFF,
  // prefer `Date.now()` to get the number of milliseconds since the Unix Epoch
  'unicorn/prefer-date-now': OFF,
};

const forbidES2015BuiltIns = {
  'es/no-array-from': ERROR,
  'es/no-array-of': ERROR,
  'es/no-array-prototype-copywithin': ERROR,
  'es/no-array-prototype-entries': ERROR,
  'es/no-array-prototype-fill': ERROR,
  'es/no-array-prototype-find': ERROR,
  'es/no-array-prototype-findindex': ERROR,
  'es/no-array-prototype-keys': ERROR,
  'es/no-array-prototype-values': ERROR,
  'es/no-map': ERROR,
  'es/no-math-acosh': ERROR,
  'es/no-math-asinh': ERROR,
  'es/no-math-atanh': ERROR,
  'es/no-math-cbrt': ERROR,
  'es/no-math-clz32': ERROR,
  'es/no-math-cosh': ERROR,
  'es/no-math-expm1': ERROR,
  'es/no-math-fround': ERROR,
  'es/no-math-hypot': ERROR,
  'es/no-math-imul': ERROR,
  'es/no-math-log10': ERROR,
  'es/no-math-log1p': ERROR,
  'es/no-math-log2': ERROR,
  'es/no-math-sign': ERROR,
  'es/no-math-sinh': ERROR,
  'es/no-math-tanh': ERROR,
  'es/no-math-trunc': ERROR,
  'es/no-number-epsilon': ERROR,
  'es/no-number-isfinite': ERROR,
  'es/no-number-isinteger': ERROR,
  'es/no-number-isnan': ERROR,
  'es/no-number-issafeinteger': ERROR,
  'es/no-number-maxsafeinteger': ERROR,
  'es/no-number-minsafeinteger': ERROR,
  'es/no-number-parsefloat': ERROR,
  'es/no-number-parseint': ERROR,
  'es/no-object-assign': ERROR,
  'es/no-object-getownpropertysymbols': ERROR,
  'es/no-object-is': ERROR,
  'es/no-object-setprototypeof': ERROR,
  'es/no-promise': ERROR,
  'es/no-proxy': ERROR,
  'es/no-reflect': ERROR,
  'es/no-regexp-prototype-flags': ERROR,
  'es/no-set': ERROR,
  'es/no-string-fromcodepoint': ERROR,
  'es/no-string-prototype-codepointat': ERROR,
  'es/no-string-prototype-endswith': ERROR,
  'es/no-string-prototype-includes': ERROR,
  'es/no-string-prototype-normalize': ERROR,
  'es/no-string-prototype-repeat': ERROR,
  'es/no-string-prototype-startswith': ERROR,
  'es/no-string-raw': ERROR,
  'es/no-symbol': ERROR,
  'es/no-typed-arrays': ERROR,
  'es/no-weak-map': ERROR,
  'es/no-weak-set': ERROR,
  // enforce the use of `Math.cbrt()` instead of other cube root calculations
  'math/prefer-math-cbrt': OFF,
  // enforce the use of `Math.hypot()` instead of other hypotenuse calculations
  'math/prefer-math-hypot': OFF,
  // enforce the use of `Math.log10` instead of other ways
  'math/prefer-math-log10': OFF,
  // enforce the use of `Math.log2` instead of other ways
  'math/prefer-math-log2': OFF,
  // enforce the use of `Math.trunc()` instead of other truncations
  'math/prefer-math-trunc': OFF,
  // enforce the use of `Number.EPSILON` instead of other ways
  'math/prefer-number-epsilon': OFF,
  // enforce the use of `Number.isFinite()` instead of other checking ways
  'math/prefer-number-is-finite': OFF,
  // enforce the use of `Number.isInteger()` instead of other checking ways
  'math/prefer-number-is-integer': OFF,
  // enforce the use of `Number.isNaN()` instead of other checking ways
  'math/prefer-number-is-nan': OFF,
  // enforce the use of `Number.isSafeInteger()` instead of other checking ways
  'math/prefer-number-is-safe-integer': OFF,
  // enforce the use of `Number.MAX_SAFE_INTEGER` instead of other ways
  'math/prefer-number-max-safe-integer': OFF,
  // enforce the use of `Number.MIN_SAFE_INTEGER` instead of other ways
  'math/prefer-number-min-safe-integer': OFF,
  // some legacy engines ignore iterable arguments to the native collection constructors
  'unicorn/no-invalid-argument-count': [ERROR, { 'new Map': 0, 'new Set': 0, 'new WeakMap': 0 }],
  // deleting to the end with a single argument to splice was standardized in ES2015
  'unicorn/no-unnecessary-array-splice-count': OFF,
  // avoid introducing `Array#find()` or `Array.from()`
  'unicorn/prefer-array-find': OFF,
  'unicorn/prefer-array-from-map': OFF,
  // prefer iterating an array directly or with `Array#keys()` over `Array#entries()` when the index or value is unused
  'unicorn/prefer-array-iterable-methods': OFF,
  // prefer `new Map()` over `Object.fromEntries()` when using the result as a map
  'unicorn/prefer-map-from-entries': OFF,
  // prefer modern `Math` APIs over legacy patterns
  'unicorn/prefer-modern-math-apis': OFF,
  // prefer `Set#has()` over `Array#includes()` when checking for existence or non-existence
  'unicorn/prefer-set-has': OFF,
  // prefer `String#{ startsWith, endsWith }()` over `RegExp#test()`
  'unicorn/prefer-string-starts-ends-with': OFF,
};

const forbidES2016BuiltIns = {
  'es/no-array-prototype-includes': ERROR,
  // prefer `.includes()` over `.indexOf()` and `Array#some()` when checking for existence or non-existence
  'unicorn/prefer-includes': OFF,
};

const forbidES2017BuiltIns = {
  'es/no-atomics': ERROR,
  'es/no-object-entries': ERROR,
  'es/no-object-getownpropertydescriptors': ERROR,
  'es/no-object-values': ERROR,
  'es/no-shared-array-buffer': ERROR,
  'es/no-string-prototype-padstart-padend': ERROR,
  // prefer the most specific `Object` iterable method
  'unicorn/prefer-object-iterable-methods': OFF,
  // prefer `String#padStart()` and `String#padEnd()` over manual string padding
  'unicorn/prefer-string-pad-start-end': OFF,
};

const forbidES2018BuiltIns = {
  'es/no-promise-prototype-finally': ERROR,
};

const forbidES2019BuiltIns = {
  'es/no-array-prototype-flat': ERROR,
  'es/no-object-fromentries': ERROR,
  'es/no-string-prototype-trimstart-trimend': ERROR,
  'es/no-symbol-prototype-description': ERROR,
  // disallow `String#trim()` before `String#startsWith()` or `String#endsWith()`
  'unicorn/no-unnecessary-string-trim': OFF,
  // avoid introducing `.flat()` or `.flatMap()`
  'unicorn/prefer-array-flat': OFF,
  'unicorn/prefer-array-flat-map': OFF,
  // prefer using `Object.fromEntries()` to transform a list of key-value pairs into an object
  'unicorn/prefer-object-from-entries': OFF,
  // prefer `String#{ trimStart, trimEnd }()` over `String#{ trimLeft, trimRight }()`
  'unicorn/prefer-string-trim-start-end': OFF,
};

// es/no-bigint does not cover DataView methods.
const restrictedDataViewProperties = [
  ERROR,
  { property: 'getBigInt64' },
  { property: 'getBigUint64' },
  { property: 'setBigInt64' },
  { property: 'setBigUint64' },
];

const forbidES2020BuiltIns = {
  'no-restricted-properties': restrictedDataViewProperties,
  'es/no-bigint': ERROR,
  'es/no-global-this': ERROR,
  'es/no-promise-all-settled': ERROR,
  'es/no-regexp-unicode-property-escapes-2020': ERROR,
  'es/no-string-prototype-matchall': ERROR,
  'es/no-symbol-matchall': ERROR,
  // prefer `BigInt` literals over the constructor
  'unicorn/prefer-bigint-literals': OFF,
  // prefer `globalThis` over `window`, `self`, and `global`
  'unicorn/prefer-global-this': OFF,
  // prefer `String#matchAll()` over `RegExp#exec()` loops
  'unicorn/prefer-string-match-all': OFF,
};

const forbidES2021BuiltIns = {
  'es/no-promise-any': ERROR,
  'es/no-regexp-unicode-property-escapes-2021': ERROR,
  'es/no-string-prototype-replaceall': ERROR,
  'es/no-weakrefs': ERROR,
  // prefer `AggregateError` when throwing collected errors
  'unicorn/prefer-aggregate-error': OFF,
  // enforce combining multiple single-character replacements into a single `String#replaceAll()` with a regular expression
  'unicorn/prefer-single-replace': OFF,
  // prefer `String#replaceAll()` over regex searches with the global flag
  'unicorn/prefer-string-replace-all': OFF,
};

const forbidES2022BuiltIns = {
  // prefer `Object.hasOwn`
  'prefer-object-has-own': OFF,
  'es/no-array-prototype-at': ERROR,
  'es/no-error-cause': ERROR,
  'es/no-object-hasown': ERROR,
  'es/no-regexp-d-flag': ERROR,
  'es/no-regexp-unicode-property-escapes-2022': ERROR,
  'es/no-string-prototype-at': ERROR,
  // prefer `.at()` method for index access and `String#charAt()`
  'unicorn/prefer-at': OFF,
};

const forbidES2023BuiltIns = {
  'es/no-array-prototype-findlast-findlastindex': ERROR,
  'es/no-array-prototype-toreversed': ERROR,
  'es/no-array-prototype-tosorted': ERROR,
  'es/no-array-prototype-tospliced': ERROR,
  'es/no-array-prototype-with': ERROR,
  'es/no-regexp-unicode-property-escapes-2023': ERROR,
  // prefer `Array#toReversed()` over `Array#reverse()`
  'unicorn/no-array-reverse': OFF,
  // prefer last-oriented array methods over `Array#reverse()` or `Array#toReversed()` followed by a method
  'unicorn/prefer-array-last-methods': OFF,
};

const forbidES2024BuiltIns = {
  'es/no-arraybuffer-prototype-transfer': ERROR,
  'es/no-atomics-waitasync': ERROR,
  'es/no-map-groupby': ERROR,
  'es/no-object-groupby': ERROR,
  'es/no-promise-withresolvers': ERROR,
  'es/no-regexp-v-flag': ERROR,
  'es/no-resizable-and-growable-arraybuffers': ERROR,
  'es/no-string-prototype-iswellformed': ERROR,
  'es/no-string-prototype-towellformed': ERROR,
  // prefer `Object.groupBy()` or `Map.groupBy()` over reduce-based grouping
  'unicorn/prefer-group-by': OFF,
  // prefer `Promise.withResolvers()` when extracting resolver functions from `new Promise()`
  'unicorn/prefer-promise-with-resolvers': OFF,
};

const forbidES2025BuiltIns = {
  'es/no-dataview-prototype-getfloat16-setfloat16': ERROR,
  'es/no-float16array': ERROR,
  'es/no-iterator': ERROR,
  'es/no-iterator-prototype-drop': ERROR,
  'es/no-iterator-prototype-every': ERROR,
  'es/no-iterator-prototype-filter': ERROR,
  'es/no-iterator-prototype-find': ERROR,
  'es/no-iterator-prototype-flatmap': ERROR,
  'es/no-iterator-prototype-foreach': ERROR,
  'es/no-iterator-prototype-map': ERROR,
  'es/no-iterator-prototype-reduce': ERROR,
  'es/no-iterator-prototype-some': ERROR,
  'es/no-iterator-prototype-take': ERROR,
  'es/no-iterator-prototype-toarray': ERROR,
  'es/no-math-f16round': ERROR,
  'es/no-promise-try': ERROR,
  'es/no-regexp-escape': ERROR,
  'es/no-set-prototype-difference': ERROR,
  'es/no-set-prototype-intersection': ERROR,
  'es/no-set-prototype-isdisjointfrom': ERROR,
  'es/no-set-prototype-issubsetof': ERROR,
  'es/no-set-prototype-issupersetof': ERROR,
  'es/no-set-prototype-symmetricdifference': ERROR,
  'es/no-set-prototype-union': ERROR,
  // Removing or moving `.toArray()` can require methods on the iterator itself.
  'unicorn/no-useless-iterator-to-array': OFF,
  'unicorn/prefer-iterator-helpers': OFF,
  'unicorn/prefer-iterator-to-array': OFF,
  'unicorn/prefer-iterator-to-array-at-end': OFF,
  // prefer `Promise.try()` over promise-wrapping boilerplate
  'unicorn/prefer-promise-try': OFF,
  // prefer `RegExp.escape()` for escaping strings to use in regular expressions
  'unicorn/prefer-regexp-escape': OFF,
  // prefer `Set` methods for `Set` operations
  'unicorn/prefer-set-methods': OFF,
};

const forbidES2026BuiltIns = {
  'es/no-array-fromasync': ERROR,
  'es/no-asyncdisposablestack': ERROR,
  'es/no-date-prototype-totemporalinstant': ERROR,
  'es/no-error-iserror': ERROR,
  'es/no-iterator-concat': ERROR,
  'es/no-json-israwjson': ERROR,
  'es/no-json-parse-reviver-context-parameter': ERROR,
  'es/no-json-rawjson': ERROR,
  'es/no-map-prototype-getorinsert': ERROR,
  'es/no-map-prototype-getorinsertcomputed': ERROR,
  'es/no-math-sumprecise': ERROR,
  'es/no-suppressederror': ERROR,
  'es/no-symbol-asyncdispose': ERROR,
  'es/no-symbol-dispose': ERROR,
  'es/no-temporal': ERROR,
  'es/no-uint8array-frombase64': ERROR,
  'es/no-uint8array-fromhex': ERROR,
  'es/no-uint8array-prototype-setfrombase64': ERROR,
  'es/no-uint8array-prototype-setfromhex': ERROR,
  'es/no-uint8array-prototype-tobase64': ERROR,
  'es/no-uint8array-prototype-tohex': ERROR,
  'es/no-weakmap-prototype-getorinsert': ERROR,
  'es/no-weakmap-prototype-getorinsertcomputed': ERROR,
  // enforce the use of `Math.sumPrecise` instead of other summation methods
  'math/prefer-math-sum-precise': OFF,
  // prefer `Array.fromAsync()` over for await-of array accumulation
  'unicorn/prefer-array-from-async': OFF,
  // prefer `Error.isError()` when checking for errors
  'unicorn/prefer-error-is-error': OFF,
  // prefer `.getOrInsertComputed()` when the default value has side effects
  'unicorn/prefer-get-or-insert-computed': OFF,
};

const forbidES2027BuiltIns = {
  'es/no-atomics-pause': ERROR,
  'es/no-disposablestack': ERROR,
  'es/no-iterator-prototype-chunks': ERROR,
  'es/no-iterator-prototype-includes': ERROR,
  'es/no-iterator-prototype-join': ERROR,
  'es/no-iterator-prototype-windows': ERROR,
  'es/no-iterator-zip': ERROR,
  'es/no-iterator-zipkeyed': ERROR,
  // prefer `Iterator.zip()` over parallel-array indexing
  'unicorn/prefer-iterator-zip': OFF,
};

const forbidES2016IntlBuiltIns = {
  'es/no-intl-getcanonicallocales': ERROR,
};

const forbidES2017IntlBuiltIns = {
  'es/no-intl-datetimeformat-prototype-formattoparts': ERROR,
};

const forbidES2018IntlBuiltIns = {
  'es/no-intl-numberformat-prototype-formattoparts': ERROR,
  'es/no-intl-pluralrules': ERROR,
};

const forbidES2020IntlBuiltIns = {
  'es/no-intl-locale': ERROR,
  'es/no-intl-relativetimeformat': ERROR,
};

const forbidES2021IntlBuiltIns = {
  'es/no-intl-datetimeformat-prototype-formatrange': ERROR,
  'es/no-intl-displaynames': ERROR,
  'es/no-intl-listformat': ERROR,
};

const forbidES2022IntlBuiltIns = {
  'es/no-intl-segmenter': ERROR,
  'es/no-intl-supportedvaluesof': ERROR,
};

const forbidES2023IntlBuiltIns = {
  'es/no-intl-numberformat-prototype-formatrange': ERROR,
  'es/no-intl-numberformat-prototype-formatrangetoparts': ERROR,
  'es/no-intl-pluralrules-prototype-selectrange': ERROR,
};

const forbidES2025IntlBuiltIns = {
  'es/no-intl-durationformat': ERROR,
};

const forbidES2026IntlBuiltIns = {
  'es/no-intl-locale-prototype-firstdayofweek': ERROR,
  'es/no-intl-locale-prototype-getcalendars': ERROR,
  'es/no-intl-locale-prototype-getcollations': ERROR,
  'es/no-intl-locale-prototype-gethourcycles': ERROR,
  'es/no-intl-locale-prototype-getnumberingsystems': ERROR,
  'es/no-intl-locale-prototype-gettextinfo': ERROR,
  'es/no-intl-locale-prototype-gettimezones': ERROR,
  'es/no-intl-locale-prototype-getweekinfo': ERROR,
};

const forbidIntlBuiltIns = {
  ...forbidES2016IntlBuiltIns,
  ...forbidES2017IntlBuiltIns,
  ...forbidES2018IntlBuiltIns,
  ...forbidES2020IntlBuiltIns,
  ...forbidES2021IntlBuiltIns,
  ...forbidES2022IntlBuiltIns,
  ...forbidES2023IntlBuiltIns,
  ...forbidES2025IntlBuiltIns,
  ...forbidES2026IntlBuiltIns,
};

const forbidJSONImports = {
  'es/no-import-attributes': ERROR,
  'es/no-dynamic-import-options': ERROR,
  'es/no-json-modules': ERROR,
  // prefer JSON imports over reading and parsing JSON files
  'unicorn/prefer-json-import': OFF,
};

const forbidSomeES2025Syntax = {
  'es/no-regexp-duplicate-named-capturing-groups': ERROR,
  'es/no-regexp-modifiers': ERROR,
  'es/no-trailing-dynamic-import-commas': ERROR,
  ...forbidJSONImports,
};

const forbidModernBuiltIns = {
  ...forbidESAnnexBBuiltIns,
  ...forbidES5BuiltIns,
  ...forbidES2015BuiltIns,
  ...forbidES2016BuiltIns,
  ...forbidES2017BuiltIns,
  ...forbidES2018BuiltIns,
  ...forbidES2019BuiltIns,
  ...forbidES2020BuiltIns,
  ...forbidES2021BuiltIns,
  ...forbidES2022BuiltIns,
  ...forbidES2023BuiltIns,
  ...forbidES2024BuiltIns,
  ...forbidES2025BuiltIns,
  ...forbidES2026BuiltIns,
  ...forbidES2027BuiltIns,
  ...forbidIntlBuiltIns,
  // es/no-typed-arrays does not cover ArrayBuffer.isView.
  'no-restricted-properties': [...restrictedDataViewProperties, { object: 'ArrayBuffer', property: 'isView' }],
  // Older browsers need FileReader to read blobs.
  'unicorn/prefer-blob-reading-methods': OFF,
  // prefer using `structuredClone` to create a deep clone
  'unicorn/prefer-structured-clone': OFF,
  // Legacy hosts may lack a global URLSearchParams.
  'unicorn/prefer-url-search-parameters': OFF,
};

const legacyNodeBuiltIns = {
  // these constructors predate their Node globals
  'node/prefer-global/text-decoder': OFF,
  'node/prefer-global/text-encoder': OFF,
  'node/prefer-global/url-search-params': OFF,
  'node/prefer-global/url': OFF,
  // older Node versions require bare built-in module names
  'node/prefer-import/assert-strict': OFF,
  'node/prefer-node-protocol': OFF,
  'unicorn/prefer-node-protocol': OFF,
  // the promise APIs for dns and fs are unavailable
  'node/prefer-promises/dns': OFF,
  'node/prefer-promises/fs': OFF,
  // EventEmitter predates the global EventTarget
  'unicorn/prefer-event-target': OFF,
  // Older Node versions lack URL.canParse and the global URLSearchParams.
  'unicorn/prefer-url-can-parse': OFF,
  'unicorn/prefer-url-search-parameters': OFF,
};

const restrictedWebGlobals = [
  ...base['no-restricted-globals'],
  'atob',
  'btoa',
  'clearImmediate',
  'DOMException',
  'queueMicrotask',
  'setImmediate',
  'structuredClone',
  'URL',
  'URLSearchParams',
];

const polyfills = {
  ...legacyNodeBuiltIns,
  // disallow direct references to polyfillable web globals
  'no-restricted-globals': [...restrictedWebGlobals, 'setInterval', 'setTimeout'],
  // disallow raw non-ASCII characters in literals: a classic script without `charset` is decoded in the encoding of the page
  'no-restricted-syntax': [ERROR, {
    selector: 'Literal[raw=/[^\\x00-\\x7F]/]',
    message: 'Write non-ASCII characters as escape sequences',
  }],
  // enforces the use of `catch()` on un-returned promises
  'promise/catch-or-return': OFF,
  // avoid nested `then()` or `catch()` statements
  'promise/no-nesting': OFF,
  // prefer catch to `then(a, b)` / `then(null, b)` for handling errors
  'promise/prefer-catch': OFF,
  // prefer `RegExp#test()` over `String#match()` and `RegExp#exec()`
  // use `RegExp#exec()` since it does not have implicit calls under the hood
  'regexp/prefer-regexp-test': OFF,
  // shorthand promises should be used
  'sonarjs/prefer-promise-shorthand': OFF,
  // enforce function syntax by role
  'unicorn/consistent-function-style': [ERROR, { namedFunctions: 'function-expression' }],
  // Some native collection constructors ignore or reject iterable arguments.
  'unicorn/no-immediate-mutation': [ERROR, { checkCollections: false }],
  // disallow `instanceof` with built-in objects
  'unicorn/no-instanceof-builtins': OFF,
  // disallow referencing methods without calling them
  'unicorn/no-uncalled-method': OFF,
};

const transpiled = {
  ...noAsyncAwait,
  ...forbidSomeES2025Syntax,
  // allow RegExp modifiers handled by Babel
  'es/no-regexp-modifiers': OFF,
  // disallow RegExp literal flags that Babel leaves unchanged
  // es-x also rejects constructors used by polyfill tests and has no option to check only literals
  // unsupported literals prevent legacy engines from parsing the entire file
  'no-restricted-syntax': [ERROR, {
    selector: 'Literal[regex.flags=/[dsvy]/]',
    message: 'Use RegExp constructors for the d, s, v and y flags',
  }],
  // allow the constructor form required for these flags
  'prefer-regex-literals': OFF,
  // disallow accessor properties
  'es/no-accessor-properties': ERROR,
  // disallow async functions
  'es/no-async-functions': ERROR,
  // disallow async iteration
  'es/no-async-iteration': ERROR,
  // disallow top-level `await`
  'es/no-top-level-await': ERROR,
  // prefer lookarounds over capturing group that do not replace
  'regexp/prefer-lookaround': [ERROR, { lookbehind: false, strictTypes: true }],
  // enforce using named capture group in regular expression
  'regexp/prefer-named-capture-group': OFF,
  // enforce consistent naming of Unicode properties in regular expressions
  'regexp/unicode-property': OFF,
  // cloning a Date directly can lose milliseconds on older engines
  'unicorn/consistent-date-clone': OFF,
  // Babel does not provide Blob.prototype.text or Blob.prototype.arrayBuffer.
  'unicorn/prefer-blob-reading-methods': OFF,
};

const transpiledAndPolyfilled = {
  ...transpiled,
  // Babel's wrapper for duplicate named groups requires global WeakMap and Symbol.replace
  'es/no-regexp-duplicate-named-capturing-groups': OFF,
  // unpolyfillable es2015 builtins
  'es/no-proxy': ERROR,
  'es/no-string-prototype-normalize': ERROR,
  // unpolyfillable es2017 builtins
  'es/no-atomics': ERROR,
  'es/no-shared-array-buffer': ERROR,
  // unpolyfillable es2020 builtins
  'es/no-bigint': ERROR,
  'no-restricted-properties': restrictedDataViewProperties,
  // unpolyfillable es2021 builtins
  'es/no-weakrefs': ERROR,
  // unpolyfillable es2025 builtins
  'es/no-float16array': ERROR,
  // unpolyfillable es2027 builtins
  'es/no-date-prototype-totemporalinstant': ERROR,
  'es/no-temporal': ERROR,
  // core-js does not polyfill Intl.
  ...forbidIntlBuiltIns,
  // prefer `BigInt` literals over the constructor
  'unicorn/prefer-bigint-literals': OFF,
  ...forbidCompletelyNonExistentBuiltIns,
};

const production = {
  // disallow parameters that receive the same value at every call site
  'unicorn/no-unnecessary-parameters': ERROR,
};

const tooling = {
  // keep imports of tooling modules free of global mutations
  'unicorn/no-top-level-side-effects': ERROR,
};

const nodePackages = {
  ...legacyNodeBuiltIns,
  // disallow logical assignment operator shorthand
  'unicorn/logical-assignment-operators': [ERROR, NEVER],
  // disallow unsupported ECMAScript syntax on the specified version
  'node/no-unsupported-features/es-syntax': [ERROR, { version: PACKAGES_NODE_VERSIONS }],
  // disallow unsupported ECMAScript built-ins on the specified version
  'node/no-unsupported-features/node-builtins': [ERROR, { version: PACKAGES_NODE_VERSIONS, allowExperimental: false }],
  // prefer lookarounds over capturing group that do not replace
  'regexp/prefer-lookaround': [ERROR, { lookbehind: false, strictTypes: true }],
  // enforce using named capture group in regular expression
  'regexp/prefer-named-capture-group': OFF,
  // enforce consistent naming of Unicode properties in regular expressions
  'regexp/unicode-property': OFF,
  // Node 6.4 and 8.9 support `.find()` but not `.findLast()`.
  'unicorn/prefer-array-find': [ERROR, { checkFromLast: false }],
  // prefer class field declarations over this assignments in constructors
  'unicorn/prefer-class-fields': OFF,
  // prefer using a logical operator over a ternary
  'unicorn/prefer-logical-operator-over-ternary': OFF,
  // prefer omitting the `catch` binding parameter
  'unicorn/prefer-optional-catch-binding': OFF,
  // prefer using `structuredClone` to create a deep clone
  'unicorn/prefer-structured-clone': OFF,
  'es/no-atomics': ERROR,
  'es/no-shared-array-buffer': ERROR,
  // disallow top-level `await`
  'es/no-top-level-await': ERROR,
  ...forbidES2018BuiltIns,
  ...forbidES2019BuiltIns,
  ...forbidES2020BuiltIns,
  ...forbidES2021BuiltIns,
  ...forbidES2022BuiltIns,
  ...forbidES2023BuiltIns,
  ...forbidES2024BuiltIns,
  ...forbidES2025BuiltIns,
  ...forbidES2026BuiltIns,
  ...forbidES2027BuiltIns,
  ...forbidES2018IntlBuiltIns,
  ...forbidES2020IntlBuiltIns,
  ...forbidES2021IntlBuiltIns,
  ...forbidES2022IntlBuiltIns,
  ...forbidES2023IntlBuiltIns,
  ...forbidES2025IntlBuiltIns,
  ...forbidES2026IntlBuiltIns,
  ...forbidSomeES2025Syntax,
  // disallow explicit resource management syntax
  'es/no-using-declarations': ERROR,
  // prefer printable ASCII and short escapes over numeric escape sequences
  'unicorn/prefer-literal-ascii': ERROR,
  'unicorn/prefer-short-escape-sequences': ERROR,
};

const nodeDev = {
  // prefer `process.getBuiltinModule()` for loading built-in modules
  'node/prefer-process-get-builtin-module': [ERROR, { version: DEV_NODE_VERSIONS }],
  // disallow unsupported ECMAScript syntax on the specified version
  'node/no-unsupported-features/es-syntax': [ERROR, { version: DEV_NODE_VERSIONS }],
  // disallow unsupported ECMAScript built-ins on the specified version
  'node/no-unsupported-features/node-builtins': [ERROR, { version: DEV_NODE_VERSIONS, ignores: ['fetch'], allowExperimental: false }],
  ...forbidES2025BuiltIns,
  'es/no-iterator': OFF,
  'es/no-iterator-prototype-drop': OFF,
  'es/no-iterator-prototype-every': OFF,
  'es/no-iterator-prototype-filter': OFF,
  'es/no-iterator-prototype-find': OFF,
  'es/no-iterator-prototype-flatmap': OFF,
  'es/no-iterator-prototype-foreach': OFF,
  'es/no-iterator-prototype-map': OFF,
  'es/no-iterator-prototype-reduce': OFF,
  'es/no-iterator-prototype-some': OFF,
  'es/no-iterator-prototype-take': OFF,
  'es/no-iterator-prototype-toarray': OFF,
  'es/no-set-prototype-difference': OFF,
  'es/no-set-prototype-intersection': OFF,
  'es/no-set-prototype-isdisjointfrom': OFF,
  'es/no-set-prototype-issubsetof': OFF,
  'es/no-set-prototype-issupersetof': OFF,
  'es/no-set-prototype-symmetricdifference': OFF,
  'es/no-set-prototype-union': OFF,
  // Node 22 supports iterator helpers.
  'unicorn/no-useless-iterator-to-array': ERROR,
  'unicorn/prefer-iterator-helpers': ERROR,
  'unicorn/prefer-iterator-to-array': ERROR,
  'unicorn/prefer-iterator-to-array-at-end': ERROR,
  // prefer `Set` methods for `Set` operations
  'unicorn/prefer-set-methods': ERROR,
  // Keep `Array.fromAsync` disabled because V8 closes the iterator when `next` throws.
  // https://issues.chromium.org/issues/511947515
  ...forbidES2026BuiltIns,
  // Node 22 supports raw JSON, reviver context and disposal symbols.
  'es/no-json-israwjson': OFF,
  'es/no-json-parse-reviver-context-parameter': OFF,
  'es/no-json-rawjson': OFF,
  'es/no-symbol-asyncdispose': OFF,
  'es/no-symbol-dispose': OFF,
  ...forbidES2027BuiltIns,
  ...forbidES2025IntlBuiltIns,
  ...forbidES2026IntlBuiltIns,
  ...forbidSomeES2025Syntax,
  // disallow explicit resource management syntax
  'es/no-using-declarations': ERROR,
  // allow JSON imports with attributes and trailing commas in `import()`
  'es/no-import-attributes': OFF,
  'es/no-dynamic-import-options': OFF,
  'es/no-trailing-dynamic-import-commas': OFF,
  'es/no-json-modules': OFF,
  // prefer JSON imports over reading and parsing JSON files
  'unicorn/prefer-json-import': ERROR,
  // prefer printable ASCII and short escapes over numeric escape sequences
  'unicorn/prefer-literal-ascii': ERROR,
  'unicorn/prefer-short-escape-sequences': ERROR,
};

const nodeScripts = {
  ...nodeDev,
  // ReDoS vulnerability check
  'redos/no-vulnerable': OFF,
};

const zxScripts = {
  // disallow importing built-ins or zx exports already supplied as ambient zx globals
  'no-restricted-imports': [ERROR, {
    paths: [
      { name: 'node:fs', message: 'Use the ambient `fs` global from `zx` instead.' },
      { name: 'node:fs/promises', message: 'Use the ambient `fs` global (or `fs.promises` for native `realpath`) from `zx` instead.' },
      { name: 'node:os', message: 'Use the ambient `os` global from `zx` instead.' },
      { name: 'node:path', message: 'Use the ambient `path` global from `zx` instead.' },
      { name: 'zx', message: 'Use the ambient `zx` globals directly instead of importing from `zx`.' },
    ],
  }],
};

const nodeLegacy = {
  ...legacyNodeBuiltIns,
  // check syntax and built-ins against the Node version running the compat probes
  'node/no-unsupported-features/es-syntax': ERROR,
  'node/no-unsupported-features/es-builtins': ERROR,
  'node/no-unsupported-features/node-builtins': [ERROR, { allowExperimental: false }],
};

const tests = {
  // split composite assertions and reject assertions that always pass
  'sonarjs/composite-assertions': ERROR,
  'sonarjs/no-trivial-assertions': ERROR,
  // keep debug commands and fixed waits out of UI tests
  'sonarjs/no-debug-commands-in-ui-tests': ERROR,
  'sonarjs/no-fixed-wait-in-tests': ERROR,

  // relax for testing:
  // enforces return statements in callbacks of array's methods
  'array-callback-return': OFF,
  // specify the maximum number of statement allowed in a function
  'max-statements': OFF,
  // disallow function declarations and expressions inside loop statements
  'no-loop-func': OFF,
  // disallow use of new operator when not part of the assignment or comparison
  'no-new': OFF,
  // disallow use of new operator for Function object
  'no-new-func': OFF,
  // disallows creating new instances of String, Number, and Boolean
  'no-new-wrappers': OFF,
  // disallow specified syntax
  'no-restricted-syntax': OFF,
  // restrict what can be thrown as an exception
  'no-throw-literal': OFF,
  // disallow usage of expressions in statement position
  'no-unused-expressions': OFF,
  // disallow dangling underscores in identifiers
  'no-underscore-dangle': [ERROR, { allow: [
    '__defineGetter__',
    '__defineSetter__',
    '__lookupGetter__',
    '__lookupSetter__',
  ] }],
  // disallow unnecessary calls to `.call()` and `.apply()`
  'no-useless-call': OFF,
  // specify the maximum length of a line in your program
  '@stylistic/max-len': [ERROR, { ...base['@stylistic/max-len'][1], code: 180 }],
  // enforces the use of `catch()` on un-returned promises
  'promise/catch-or-return': OFF,
  // prefer catch to `then(a, b)` / `then(null, b)` for handling errors
  'promise/prefer-catch': OFF,
  // shorthand promises should be used
  'sonarjs/prefer-promise-shorthand': OFF,
  // enforce passing a message value when throwing a built-in error
  'unicorn/error-message': OFF,
  // repeated references are intentional in expected values
  'unicorn/no-array-fill-with-reference-type': OFF,
  // prefer `Array#toReversed()` over `Array#reverse()`
  'unicorn/no-array-reverse': OFF,
  // disallow immediate mutation after variable assignment
  'unicorn/no-immediate-mutation': OFF,
  // disallow `instanceof` with built-in objects
  'unicorn/no-instanceof-builtins': OFF,
  // disallow referencing methods without calling them
  'unicorn/no-uncalled-method': OFF,
  // conversion and cloning tests inspect whole backing buffers
  'unicorn/no-unsafe-buffer-conversion': OFF,
  // disallow ignoring the return value of selected built-in methods
  'unicorn/no-unused-builtin-method-return': OFF,
  // disallow discarding lazy iterator helpers
  'unicorn/no-unused-iterator-helper': OFF,
  // prefer `.at()` method for index access and `String#charAt()`
  'unicorn/prefer-at': OFF,
  // prefer `Error.isError()` when checking for errors
  'unicorn/prefer-error-is-error': OFF,
  // prefer `.includes()` over `.indexOf()` and `Array#some()` when checking for existence or non-existence
  'unicorn/prefer-includes': OFF,
  // prefer `URL.canParse()` over constructing a `URL` in a try/catch for validation
  'unicorn/prefer-url-can-parse': OFF,
  // ReDoS vulnerability check
  'redos/no-vulnerable': OFF,
};

const globalTests = {
  ...transpiledAndPolyfilled,
  // Test bundles target Node and load `import()` chunks with `require`, which browsers lack.
  'es/no-dynamic-import': ERROR,
  // Babel needs a separate transform for `export * as`.
  'es/no-export-ns-from': ERROR,
  // es/no-top-level-await misses `await using`, which leaves async syntax in the test bundle.
  'no-restricted-syntax': [...transpiledAndPolyfilled['no-restricted-syntax'], {
    selector: 'VariableDeclaration[kind="await using"]:not(:function *)',
    message: 'Top-level `await using` is not transpiled',
  }],
  // Babel's iterableIsArray assumes arrays in spread and for-of, even after lint fixes.
  'unicorn/no-useless-iterator-to-array': OFF,
  'unicorn/prefer-iterator-zip': OFF,
  'unicorn/prefer-map-from-entries': OFF,
  'unicorn/prefer-set-has': OFF,
  'unicorn/prefer-string-match-all': OFF,
  // Keep the method under test, including how it handles holes.
  'unicorn/prefer-array-find': OFF,
  'unicorn/prefer-array-flat': OFF,
  'unicorn/prefer-array-index-of': OFF,
  'unicorn/prefer-array-some': OFF,
};

const pureTests = {
  ...transpiled,
  ...forbidModernBuiltIns,
  // Test bundles load `import()` chunks with `require`, which browsers lack, and rely on global Promise.
  'es/no-dynamic-import': ERROR,
  // Babel needs a separate transform for `export * as`.
  'es/no-export-ns-from': ERROR,
  // Babel's helper for `using` relies on global Symbol.dispose and SuppressedError.
  'es/no-using-declarations': ERROR,
  // Tests use the host timers for timeouts and scheduling.
  'no-restricted-globals': restrictedWebGlobals,
  // Babel compiles `export *` to Object.keys(...).forEach(...).
  'no-restricted-syntax': [...transpiled['no-restricted-syntax'], {
    selector: 'ExportAllDeclaration[exported=null]',
    message: 'Use named re-exports instead of `export *`',
  }],
  // Pure tests cannot rely on Object.defineProperties.
  'unicorn/prefer-object-define-properties': OFF,
};

const qunit = {
  // ensure the correct number of assert arguments is used
  'qunit/assert-args': ERROR,
  // enforce comparison assertions have arguments in the right order
  'qunit/literal-compare-order': ERROR,
  // forbid the use of `assert.equal`
  'qunit/no-assert-equal': ERROR,
  // require use of boolean assertions
  'qunit/no-assert-equal-boolean': ERROR,
  // disallow binary logical expressions in assert arguments
  'qunit/no-assert-logical-expression': ERROR,
  // forbid async calls in loops
  'qunit/no-async-in-loops': ERROR,
  // disallow async module callbacks
  'qunit/no-async-module-callbacks': ERROR,
  // forbid the use of `asyncTest`
  'qunit/no-async-test': ERROR,
  // forbid commented tests
  'qunit/no-commented-tests': ERROR,
  // forbid comparing relational expression to boolean in assertions
  'qunit/no-compare-relation-boolean': ERROR,
  // prevent early return in a qunit test
  'qunit/no-early-return': ERROR,
  // forbid the use of global qunit assertions
  'qunit/no-global-assertions': ERROR,
  // forbid the use of global `expect`
  'qunit/no-global-expect': ERROR,
  // forbid the use of global `module` / `test` / `asyncTest`
  'qunit/no-global-module-test': ERROR,
  // forbid use of global `stop` / `start`
  'qunit/no-global-stop-start': ERROR,
  // disallow the use of hooks from ancestor modules
  'qunit/no-hooks-from-ancestor-modules': ERROR,
  // forbid identical test and module names
  'qunit/no-identical-names': ERROR,
  // forbid use of `QUnit.init`
  'qunit/no-init': ERROR,
  // forbid use of `QUnit.jsDump`
  'qunit/no-jsdump': ERROR,
  // disallow the use of `assert.equal` / `assert.ok` / `assert.notEqual` / `assert.notOk``
  'qunit/no-loose-assertions': ERROR,
  // use the opposite boolean assertion instead of negating the value
  'qunit/no-negated-ok': ERROR,
  // forbid `QUnit.test()` calls inside callback of another `QUnit.test`
  'qunit/no-nested-tests': ERROR,
  // forbid equality comparisons in `assert.{ ok, notOk }`
  'qunit/no-ok-equality': ERROR,
  // disallow `QUnit.only`
  'qunit/no-only': ERROR,
  // forbid the use of `QUnit.push`
  'qunit/no-qunit-push': ERROR,
  // forbid `QUnit.start` within tests or test hooks
  'qunit/no-qunit-start-in-tests': ERROR,
  // forbid the use of `QUnit.stop`
  'qunit/no-qunit-stop': ERROR,
  // forbid overwriting of QUnit logging callbacks
  'qunit/no-reassign-log-callbacks': ERROR,
  // forbid use of `QUnit.reset`
  'qunit/no-reset': ERROR,
  // forbid setup / teardown module hooks
  'qunit/no-setup-teardown': ERROR,
  // forbid expect argument in `QUnit.test`
  'qunit/no-test-expect-argument': ERROR,
  // forbid assert.throws() with block, string, and message
  'qunit/no-throws-string': ERROR,
  // enforce use of objects as expected value in `assert.propEqual`
  'qunit/require-object-in-propequal': ERROR,
  // require that all async calls should be resolved in tests
  'qunit/resolve-async': ERROR,
};

const playwright = {
  // enforce Playwright APIs to be awaited
  'playwright/missing-playwright-await': ERROR,
  // disallow multiple `test.slow()` calls in the same test
  'playwright/no-duplicate-slow': ERROR,
  // disallow usage of `page.$eval()` and `page.$$eval()`
  'playwright/no-eval': ERROR,
  // disallow using `page.pause()`
  'playwright/no-page-pause': ERROR,
  // prevent unsafe variable references in `page.evaluate()`
  'playwright/no-unsafe-references': ERROR,
  // disallow unnecessary awaits for Playwright methods
  'playwright/no-useless-await': ERROR,
  // require a timeout option for `toPass()`
  'playwright/require-to-pass-timeout': ERROR,
};

const ts = {
  // Reuse JavaScript formatting rules for declarations and type tests.
  ...reset(baseRules, {}),
  ...Object.fromEntries(Object.entries(base).filter(([name]) => name.startsWith('@stylistic/'))),
  '@stylistic/max-len': OFF,
  'unicode-bom': base['unicode-bom'],
  camelcase: base.camelcase,
  'no-multi-str': base['no-multi-str'],
  'unicorn/no-leading-empty-lines': base['unicorn/no-leading-empty-lines'],
  'unicorn/number-literal-case': base['unicorn/number-literal-case'],
  'unicorn/numeric-separators-style': base['unicorn/numeric-separators-style'],
  'unicorn/single-line-block-comment-style': base['unicorn/single-line-block-comment-style'],
  // validate documentation comments against the TSDoc specification
  'tsdoc/syntax': ERROR,
  // require consistent spacing in type annotations, generics and named tuples
  '@stylistic/type-annotation-spacing': ERROR,
  '@stylistic/type-generic-spacing': ERROR,
  '@stylistic/type-named-tuple-spacing': ERROR,
  // require consecutive overload signatures
  '@typescript-eslint/adjacent-overload-signatures': ERROR,
  // disallow redundant non-null assertions
  '@typescript-eslint/no-extra-non-null-assertion': ERROR,
  // use a top-level `import type` when all specifiers are types
  '@typescript-eslint/no-import-type-side-effects': ERROR,
  // disallow explicit types inferred from primitive initializers
  '@typescript-eslint/no-inferrable-types': ERROR,
  // disallow unnecessary constraints on generic types
  '@typescript-eslint/no-unnecessary-type-constraint': ERROR,
  // disallow unsafe declaration merging
  '@typescript-eslint/no-unsafe-declaration-merging': ERROR,
  // disallow empty exports that do not affect module status
  '@typescript-eslint/no-useless-empty-export': ERROR,
  // prefer function types over interfaces with a single call signature
  '@typescript-eslint/prefer-function-type': ERROR,
  // prefer `namespace` over `module` for namespaces
  '@typescript-eslint/prefer-namespace-keyword': ERROR,
};

const typeDefinitionsTests = {
  // Prefer interfaces only in tests. Public type aliases must retain their implicit index signatures.
  '@typescript-eslint/consistent-type-definitions': [ERROR, 'interface'],
};

const yaml = {
  // keep one document per file and reject explicit null mapping values, even with an anchor or tag
  'no-restricted-syntax': [
    ERROR,
    {
      selector: [
        ':matches(YAMLPair, YAMLPair > YAMLWithMeta.value[tag=null]) > YAMLScalar.value[value=type(object)]',
        'YAMLPair > YAMLWithMeta.value[tag.tag="tag:yaml.org,2002:null"][value!=null]',
      ].join(', '),
      message: 'Explicit null mapping values are not allowed.',
    },
    {
      selector: 'YAMLDocument + YAMLDocument',
      message: 'Only one YAML document per file is allowed.',
    },
  ],
  // share encoding, line endings and comma spacing with JavaScript
  'unicode-bom': base['unicode-bom'],
  '@stylistic/comma-spacing': base['@stylistic/comma-spacing'],
  '@stylistic/eol-last': base['@stylistic/eol-last'],
  '@stylistic/linebreak-style': base['@stylistic/linebreak-style'],
  // prefer HTTPS for public URLs
  'unicorn/prefer-https': ERROR,
  // require string keys and non-empty documents, mapping values and sequence entries
  'yml/require-string-key': ERROR,
  'yml/no-empty-document': ERROR,
  'yml/no-empty-mapping-value': ERROR,
  'yml/no-empty-sequence-entry': ERROR,
  // check indentation and whitespace
  'yml/indent': [ERROR, 2],
  'yml/key-spacing': [ERROR, { beforeColon: false, afterColon: true }],
  'yml/no-irregular-whitespace': [ERROR, { skipQuotedScalars: false }],
  'yml/no-multiple-empty-lines': [ERROR, { max: 1, maxBOF: 0, maxEOF: 0 }],
  'yml/no-tab-indent': ERROR,
  'yml/no-trailing-spaces': ERROR,
  // prefer single quotes and require a space after the comment marker
  'yml/quotes': [ERROR, { prefer: 'single', avoidEscape: true }],
  'yml/spaced-comment': [ERROR, ALWAYS],
  // disallow unnecessary line breaks after ':' and '-'
  'yml/block-mapping-colon-indicator-newline': ERROR,
  'yml/block-sequence-hyphen-indicator-newline': ERROR,
  // enforce consistent line breaks and spacing inside flow collections
  'yml/flow-mapping-curly-newline': ERROR,
  'yml/flow-mapping-curly-spacing': [ERROR, ALWAYS, { emptyObjects: NEVER }],
  'yml/flow-sequence-bracket-newline': ERROR,
  'yml/flow-sequence-bracket-spacing': [ERROR, NEVER],
};

const json = {
  // share file naming and whitespace conventions with JavaScript
  'name/match': base['name/match'],
  'unicorn/filename-case': base['unicorn/filename-case'],
  'unicorn/no-leading-empty-lines': base['unicorn/no-leading-empty-lines'],
  'unicode-bom': base['unicode-bom'],
  '@stylistic/comma-spacing': base['@stylistic/comma-spacing'],
  '@stylistic/eol-last': base['@stylistic/eol-last'],
  '@stylistic/linebreak-style': base['@stylistic/linebreak-style'],
  '@stylistic/list-style': base['@stylistic/list-style'],
  '@stylistic/no-multi-spaces': base['@stylistic/no-multi-spaces'],
  '@stylistic/no-multiple-empty-lines': base['@stylistic/no-multiple-empty-lines'],
  '@stylistic/no-tabs': base['@stylistic/no-tabs'],
  '@stylistic/no-trailing-spaces': base['@stylistic/no-trailing-spaces'],
  // enforce spacing inside array brackets
  'jsonc/array-bracket-spacing': [ERROR, NEVER],
  // enforce one true comma style
  'jsonc/comma-style': [ERROR, 'last'],
  // enforce consistent indentation
  'jsonc/indent': [ERROR, 2],
  // enforces spacing between keys and values in object literal properties
  'jsonc/key-spacing': [ERROR, { beforeColon: false, afterColon: true }],
  // disallow duplicate keys when creating object literals
  'jsonc/no-dupe-keys': ERROR,
  // disallow irregular whitespace even inside strings
  'jsonc/no-irregular-whitespace': [ERROR, { skipStrings: false }],
  // disallow use of octal escape sequences in string literals, such as var foo = 'Copyright \251';
  'jsonc/no-octal-escape': ERROR,
  // disallow unnecessary string escaping
  'jsonc/no-useless-escape': ERROR,
  // enforce spaces inside braces
  'jsonc/object-curly-spacing': [ERROR, ALWAYS],
};

const packageJSON = {
  // enforce that names for bin properties are in kebab case
  'package-json/bin-name-casing': ERROR,
  // use the canonical spellings `license` and `bundleDependencies`
  'package-json/consistent-property-aliases': ERROR,
  // enforce consistent format for the exports field (implicit or explicit subpaths)
  'package-json/exports-subpaths-style': [ERROR, { prefer: 'explicit' }],
  // reports on unnecessary empty arrays and objects
  'package-json/no-empty-fields': ERROR,
  // requires that dependencies do not use local file paths, which will likely result in errors when installing from a registry
  'package-json/no-local-dependencies': ERROR,
  // prevents adding unnecessary / redundant files
  'package-json/no-redundant-files': ERROR,
  // warns when `publishConfig.access` is used in unscoped packages
  'package-json/no-redundant-publishConfig': ERROR,
  // disallows unnecessary properties in private packages
  'package-json/restrict-private-properties': ERROR,
  // enforce that names for `scripts` are in kebab case (optionally separated by colons)
  'package-json/scripts-name-casing': ERROR,
  // sort dependency names within each group
  'package-json/sort-collections': [
    ERROR,
    ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies', 'peerDependenciesMeta'],
  ],
  // enforce that package dependencies are unique
  'package-json/unique-dependencies': ERROR,
  // enforce that the author field is a valid npm author specification
  'package-json/valid-author': ERROR,
  // enforce that the `bundleDependencies` (or `bundledDependencies`) property is valid
  'package-json/valid-bundleDependencies': ERROR,
  // enforce that the `bin` property is valid
  'package-json/valid-bin': ERROR,
  // enforce that the `browser` property is valid
  'package-json/valid-browser': ERROR,
  // enforce that the `bugs` property is valid
  'package-json/valid-bugs': ERROR,
  // enforce that the `config` property is valid
  'package-json/valid-config': ERROR,
  // enforce that the `contributors` property is valid
  'package-json/valid-contributors': ERROR,
  // enforce that the `cpu` property is valid
  'package-json/valid-cpu': ERROR,
  // enforce that the `dependencies` property is valid
  'package-json/valid-dependencies': ERROR,
  // enforce that the `description` property is valid
  'package-json/valid-description': ERROR,
  // enforce that the `devDependencies` property is valid
  'package-json/valid-devDependencies': ERROR,
  // enforce that the `devEngines` property is valid
  'package-json/valid-devEngines': ERROR,
  // enforce that the `directories` property is valid
  'package-json/valid-directories': ERROR,
  // enforce that the `engines` property is valid
  'package-json/valid-engines': ERROR,
  // enforce that the `exports` property is valid
  'package-json/valid-exports': ERROR,
  // enforce that the `files` property is valid
  'package-json/valid-files': ERROR,
  // enforce that the `funding` property is valid
  'package-json/valid-funding': ERROR,
  // enforce that the `gypfile` property is valid
  'package-json/valid-gypfile': ERROR,
  // enforce that the `homepage` property is valid
  'package-json/valid-homepage': ERROR,
  // enforce that the `keywords` property is valid
  'package-json/valid-keywords': ERROR,
  // enforce that the `libc` property is valid
  'package-json/valid-libc': ERROR,
  // enforce that the `license` property is valid
  'package-json/valid-license': ERROR,
  // enforce that the `main` property is valid
  'package-json/valid-main': ERROR,
  // enforce that the `man` property is valid
  'package-json/valid-man': ERROR,
  // enforce that the `module` property is valid
  'package-json/valid-module': ERROR,
  // enforce that the `optionalDependencies` property is valid
  'package-json/valid-optionalDependencies': ERROR,
  // enforce that the `os` property is valid
  'package-json/valid-os': ERROR,
  // enforce that the `packageManager` property is valid
  'package-json/valid-packageManager': ERROR,
  // enforce that the `peerDependencies` property is valid
  'package-json/valid-peerDependencies': ERROR,
  // enforce that the `peerDependenciesMeta` property is valid
  'package-json/valid-peerDependenciesMeta': ERROR,
  // require each entry in `peerDependenciesMeta` to name a declared peer dependency
  'package-json/valid-peerDependenciesMeta-relationship': ERROR,
  // enforce that the `private` property is valid
  'package-json/valid-private': ERROR,
  // enforce that the `publishConfig` property is valid
  'package-json/valid-publishConfig': ERROR,
  // enforce that the `repository` property is valid
  'package-json/valid-repository': ERROR,
  // enforce that if repository directory is specified, it matches the path to the package.json file
  'package-json/valid-repository-directory': ERROR,
  // enforce that the `scripts` property is valid.
  'package-json/valid-scripts': ERROR,
  // enforce that the `sideEffects` property is valid.
  'package-json/valid-sideEffects': ERROR,
  // enforce that the `type` property is valid
  'package-json/valid-type': ERROR,
  // enforce that package versions are valid semver specifiers
  'package-json/valid-version': ERROR,
  // enforce that the `workspaces` property is valid
  'package-json/valid-workspaces': ERROR,
};

const packagesPackageJSON = {
  // enforce either object or shorthand declaration for repository
  'package-json/repository-shorthand': [ERROR, { form: 'object' }],
  // ensures that proper attribution is included, requiring that either `author` or `contributors` is defined,
  // and that if `contributors` is present, it should include at least one contributor
  'package-json/require-attribution': ERROR,
  // requires the `author` property to be present
  'package-json/require-author': ERROR,
  // requires the `bugs`` property to be present
  'package-json/require-bugs': ERROR,
  // requires the `description` property to be present
  'package-json/require-description': ERROR,
  // requires the `engines` property to be present
  'package-json/require-engines': ERROR,
  // requires the `exports` property to be present
  // TODO: core-js@4
  // 'package-json/require-exports': ERROR,
  // requires the `funding` property to be present
  'package-json/require-funding': ERROR,
  // requires the `homepage` property to be present
  'package-json/require-homepage': ERROR,
  // requires the `license` property to be present
  'package-json/require-license': ERROR,
  // requires the `name` property to be present
  'package-json/require-name': ERROR,
  // requires the `repository` property to be present
  'package-json/require-repository': ERROR,
  // requires the `sideEffects` property to be present
  'package-json/require-sideEffects': ERROR,
  // requires the `type` property to be present
  'package-json/require-type': ERROR,
  // requires the `version` property to be present
  'package-json/require-version': ERROR,
  // disallow npm dist-tags such as `latest` and `next` in package dependencies
  'package-json/restrict-dist-tags': [ERROR, { allowed: [] }],
  // enforce that package names are valid npm package names
  'package-json/valid-name': ERROR,
};

const nodeDependencies = {
  // check declared dependencies against the same restrictions as imports
  'depend/ban-dependencies': base['depend/ban-dependencies'],
  // enforce the versions of the engines of the dependencies to be compatible
  'node-dependencies/compat-engines': [ERROR, { devDependencies: true }],
  // disallow having dependencies on deprecate packages
  'node-dependencies/no-deprecated': ERROR,
  // enforce versions that is valid as a semantic version
  'node-dependencies/valid-semver': ERROR,
};

const markdownJSON = {
  // apply the same checks to ESLint directives as in JavaScript examples
  'eslint-comments/no-duplicate-disable': base['eslint-comments/no-duplicate-disable'],
  'eslint-comments/no-unlimited-disable': base['eslint-comments/no-unlimited-disable'],
  'eslint-comments/no-unused-enable': base['eslint-comments/no-unused-enable'],
  'eslint-comments/require-description': base['eslint-comments/require-description'],
  // keep JSON examples free of trailing commas and comments
  'jsonc/comma-dangle': [ERROR, NEVER],
  'jsonc/no-comments': ERROR,
};

const markdown = {
  ...base,
  ...reset(forbidModernBuiltIns),
  ...forbidCompletelyNonExistentBuiltIns,
  // allow use of console
  'no-console': OFF,
  // disallow use of new operator when not part of the assignment or comparison
  'no-new': OFF,
  // disallow specified syntax
  'no-restricted-syntax': OFF,
  // disallow use of undeclared variables unless mentioned in a /*global */ block
  'no-undef': OFF,
  // disallow usage of expressions in statement position
  'no-unused-expressions': OFF,
  // disallow declaration of variables that are not used in the code
  'no-unused-vars': OFF,
  // require let or const instead of var
  'no-var': OFF,
  // require const declarations for variables that are never reassigned after declared
  'prefer-const': OFF,
  // disallow use of the `RegExp` constructor in favor of regular expression literals
  'prefer-regex-literals': OFF,
  // disallow top-level `await`
  'es/no-top-level-await': OFF,
  // ensure all imports appear before other statements
  'import/first': OFF,
  // enforce a newline after import statements
  'import/newline-after-import': OFF,
  // ensure imports point to files / modules that can be resolved
  'import/no-unresolved': OFF,
  // allow modern syntax in code examples
  'node/no-unsupported-features/es-syntax': OFF,
  // enforces the use of `catch()` on un-returned promises
  'promise/catch-or-return': OFF,
  // enforce that `RegExp#exec` is used instead of `String#match` if no global flag is provided
  'regexp/prefer-regexp-exec': OFF,
  // variables should be defined before being used
  'sonarjs/no-reference-error': OFF,
  // disallow duplicate values in `Set` constructor array literals
  'unicorn/no-duplicate-set-values': OFF,
  // Package examples can use modern collection constructors.
  'unicorn/no-immediate-mutation': [ERROR, { checkCollections: true }],
  // disallow ignoring the return value of selected built-in methods
  'unicorn/no-unused-builtin-method-return': OFF,
  // disallow discarding lazy iterator helpers
  'unicorn/no-unused-iterator-helper': OFF,
  // specify the maximum length of a line in your program
  '@stylistic/max-len': [ERROR, { ...base['@stylistic/max-len'][1], code: 200 }],
};

const globalsESNext = {
  AsyncIterator: READONLY,
  compositeKey: READONLY,
  compositeSymbol: READONLY,
};

// ES modules do not get Node's CommonJS wrapper parameters.
const globalsNoCommonJS = {
  __dirname: OFF,
  __filename: OFF,
  exports: OFF,
  module: OFF,
  require: OFF,
};

const globalsZX = {
  $: READONLY,
  __dirname: READONLY,
  __filename: READONLY,
  argv: READONLY,
  cd: READONLY,
  chalk: READONLY,
  dotenv: READONLY,
  echo: READONLY,
  expBackoff: READONLY,
  fetch: READONLY,
  fs: READONLY,
  glob: READONLY,
  kill: READONLY,
  log: READONLY,
  minimist: READONLY,
  nothrow: READONLY,
  os: READONLY,
  path: READONLY,
  ProcessOutput: READONLY,
  ProcessPromise: READONLY,
  ps: READONLY,
  question: READONLY,
  quiet: READONLY,
  quote: READONLY,
  require: READONLY,
  retry: READONLY,
  sleep: READONLY,
  spinner: READONLY,
  stdin: READONLY,
  tmpdir: READONLY,
  tmpfile: READONLY,
  updateArgv: READONLY,
  which: READONLY,
  within: READONLY,
  YAML: READONLY,
};

// Markdown needs the JavaScript config to run its code block processor.
const jsFile = '*.{cjs,js,mjs,md}';
const typeDefinitionsTestsFiles = 'tests/type-definitions/**/*.ts';
const tsFiles = ['packages/core-js-@(builder|compat)/**/*.d.ts', typeDefinitionsTestsFiles];
const nodePackageFiles = `packages/core-js-@(builder|compat)/**/${ jsFile }`;
const markdownJSFiles = '**/*.md/*.js';
const namedFile = '*.{cjs,js,mjs,json,md}';

// These packages declare "type": "module". The website's browser sources have their own profile.
const jsInModulePackages = [
  'tests/@(eslint|type-definitions)/**/*.js',
  'website/*.js',
  'website/!(src)/**/*.js',
];
const esModuleFiles = ['**/*.mjs', ...jsInModulePackages];

const scriptFiles = [
  `packages/core-js-compat/src/**/${ jsFile }`,
  'tests/**/*.mjs',
  'website/*.mjs',
  'website/config/config.mjs',
];

const nodeDevIgnores = [
  '**/*.md/**',
  // These scripts run in the engines being tested.
  'tests/@(compat|unit-bun|unit-deno)/*.js',
  'tests/compat/@(cloudflare|deno)-runner.mjs',
  'tests/unit-karma/qunit-errors.js',
  'tests/@(helpers|unit-@(browser|global|pure)|wpt-url-resources)/**',
  'website/src/**',
];

export default [
  // Check blog posts and translations for Markdown only.
  { ignores: [...ignores, ...blogPosts] },
  {
    files: [`**/${ jsFile }`, ...tsFiles],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'script',
      // unnecessary global builtins disabled by related rules
      globals: {
        ...globals.builtin,
        ...globals.browser,
        ...globals.node,
        ...globals.worker,
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: WARN,
    },
    plugins: {
      '@stylistic': pluginStylistic,
      ascii: pluginASCII,
      depend: pluginDepend,
      es: pluginESX,
      'eslint-comments': pluginESlintComments,
      import: pluginImport,
      markdown: pluginMarkdown,
      math: pluginMath,
      name: pluginName,
      node: pluginN,
      playwright: pluginPlaywright,
      promise: pluginPromise,
      qunit: pluginQUnit,
      redos: pluginReDoS,
      regexp: pluginRegExp,
      sonarjs: pluginSonarJS,
      unicorn: pluginUnicorn,
    },
    rules: baseRules,
    settings: {
      'es-x': { allowTestedProperty: true },
      'import-x/resolver-next': [createNodeResolver()],
    },
  },
  {
    files: esModuleFiles,
    languageOptions: {
      sourceType: 'module',
    },
  },
  {
    files: esModuleFiles,
    ignores: ['**/*.md/**'],
    languageOptions: {
      globals: globalsNoCommonJS,
    },
  },
  {
    files: [
      `packages/core-js?(-pure)/**/${ jsFile }`,
      'tests/compat/*.js',
      'tests/unit-browser/*.js',
      'tests/unit-karma/qunit-errors.js',
    ],
    ignores: ['**/*.md/**'],
    languageOptions: {
      ecmaVersion: 3,
    },
    rules: useES3Syntax,
  },
  {
    files: [
      `packages/core-js?(-pure)/**/${ jsFile }`,
      'tests/compat/*-runner.js',
      'tests/unit-browser/*.js',
      'tests/unit-karma/qunit-errors.js',
    ],
    ignores: [markdownJSFiles],
    rules: forbidModernBuiltIns,
  },
  {
    files: [
      `packages/core-js?(-pure)/**/${ jsFile }`,
    ],
    ignores: [markdownJSFiles],
    rules: polyfills,
  },
  {
    files: [
      '**/postinstall.js',
    ],
    rules: {
      ...reset(forbidES5BuiltIns),
      // NodeJS 0.8 only provides os.tmpDir.
      'node/no-deprecated-api': [ERROR, { ignoreModuleItems: ['os.tmpDir'] }],
      // The install script uses function declarations like other Node scripts.
      'unicorn/consistent-function-style': base['unicorn/consistent-function-style'],
    },
  },
  {
    files: [
      `packages/core-js?(-pure)/**/instance/**/${ jsFile }`,
    ],
    rules: {
      // Instance entries read the very methods they expose, including Annex B methods.
      ...Object.fromEntries(Object.keys(forbidModernBuiltIns)
        .filter(key => key.startsWith('es/') && key.includes('-prototype-'))
        .map(key => [key, OFF])),
      ...forbidCompletelyNonExistentBuiltIns,
    },
  },
  {
    // Reset JavaScript rules before applying the test rules to TypeScript tests.
    files: tsFiles,
    languageOptions: {
      parser: parserTypeScript,
    },
    plugins: {
      '@typescript-eslint': pluginTypeScript,
      tsdoc: pluginTSDoc,
    },
    rules: ts,
  },
  {
    files: [
      `tests/**/${ jsFile }`,
      typeDefinitionsTestsFiles,
    ],
    ignores: [markdownJSFiles],
    rules: tests,
  },
  {
    files: [typeDefinitionsTestsFiles],
    rules: typeDefinitionsTests,
  },
  {
    files: [
      `tests/unit-global/**/${ jsFile }`,
    ],
    ignores: [markdownJSFiles],
    languageOptions: {
      sourceType: 'module',
    },
    rules: globalTests,
  },
  {
    files: [
      `tests/@(helpers|unit-pure|wpt-url-resources)/**/${ jsFile }`,
    ],
    ignores: ['**/*.md/**'],
    languageOptions: {
      sourceType: 'module',
    },
    rules: pureTests,
  },
  {
    files: ['tests/compat/tests.js', `tests/unit-global/**/${ jsFile }`],
    // These tests exercise Annex B built-ins directly.
    rules: reset(forbidESAnnexBBuiltIns, {}),
  },
  {
    files: [
      'tests/compat/tests.js',
    ],
    rules: {
      // Probes may test modern built-ins, but autofixes must not introduce dependencies on them.
      ...Object.fromEntries(Object.entries(forbidModernBuiltIns).filter(([, value]) => value === OFF)),
      ...forbidCompletelyNonExistentBuiltIns,
      // disallow usage of expressions in statement position
      'no-unused-expressions': base['no-unused-expressions'],
    },
  },
  {
    files: [
      `tests/@(helpers|unit-@(global|pure))/**/${ jsFile }`,
    ],
    ignores: [markdownJSFiles],
    languageOptions: {
      globals: globals.qunit,
    },
    rules: qunit,
  },
  {
    files: [
      `scripts/usage/**/${ jsFile }`,
    ],
    ignores: [markdownJSFiles],
    rules: playwright,
  },
  {
    files: ['tests/compat/node-runner.js'],
    settings: { node: { version: '>=0.11.4' } },
    rules: nodeLegacy,
  },
  {
    files: ['@(packages|scripts|website)/**/*.{cjs,js,mjs}'],
    ignores: ['**/*.md/**'],
    rules: production,
  },
  {
    files: [nodePackageFiles, `@(scripts|website)/**/${ jsFile }`],
    ignores: ['**/*.md/**', 'website/src/**'],
    rules: tooling,
  },
  {
    files: [nodePackageFiles],
    ignores: [markdownJSFiles, 'packages/core-js-compat/src/**'],
    rules: nodePackages,
  },
  {
    files: [`packages/core-js-compat/**/${ jsFile }`],
    ignores: [markdownJSFiles, 'packages/core-js-compat/src/**'],
    rules: {
      ...noAsyncAwait,
      ...forbidES2017BuiltIns,
      ...forbidES2017IntlBuiltIns,
      // Node 6.4 has no exponentiation operator
      'prefer-exponentiation-operator': OFF,
      'math/prefer-exponentiation-operator': OFF,
      // Node 6.4 rejects trailing commas in function parameters and calls
      '@stylistic/comma-dangle': [ERROR, {
        arrays: 'always-multiline',
        objects: 'always-multiline',
        imports: 'always-multiline',
        exports: 'always-multiline',
        functions: NEVER,
      }],
      'node/no-unsupported-features/es-syntax': [ERROR, { version: COMPAT_NODE_VERSIONS }],
      'node/no-unsupported-features/node-builtins': [ERROR, { version: COMPAT_NODE_VERSIONS, allowExperimental: false }],
    },
  },
  {
    files: ['{packages/core-js-compat/src,scripts,tests,website}/**/*.mjs', ...jsInModulePackages],
    ignores: nodeDevIgnores,
    rules: {
      // only ES modules support top-level await
      'unicorn/prefer-top-level-await': ERROR,
    },
  },
  {
    files: [`packages/core-js-compat/src/**/${ jsFile }`],
    ignores: nodeDevIgnores,
    rules: nodeDev,
  },
  {
    files: [
      '*.js',
      `scripts/**/${ jsFile }`,
      '@(tests|website)/**/*.{cjs,js,mjs}',
    ],
    ignores: nodeDevIgnores,
    rules: nodeScripts,
  },
  {
    files: [
      'tests/compat/tests.js',
      `tests/unit-global/**/${ jsFile }`,
    ],
    ignores: [markdownJSFiles],
    languageOptions: {
      globals: globalsESNext,
    },
  },
  {
    files: [
      `@(scripts|tests)/*/**/${ jsFile }`,
      `website/**/${ jsFile }`,
    ],
    ignores: [markdownJSFiles],
    rules: {
      // Skip lazily installed dependencies and bundles built after linting. Check own packages and Node built-ins.
      'import/no-unresolved': [ERROR, { commonjs: true, ignore: ['^(?!core-js|node:)[^.]', '/bundles/'] }],
    },
  },
  {
    files: [
      ...scriptFiles,
      'scripts/**/*.mjs',
    ],
    ignores: [
      '**/*.md/**',
      // These scripts run without the zx bootstrap.
      'scripts/@(check-v8-fast-mode|pages-branches|prepare-monorepo).mjs',
      'tests/compat/@(cloudflare|deno)-runner.mjs',
      'tests/saucelabs/@(close-sessions|webdriver).mjs',
      'website/vite.config.mjs',
    ],
    languageOptions: {
      globals: globalsZX,
    },
    rules: zxScripts,
  },
  {
    // The abort test also loads these with `node --import zx/globals`, without the zx CLI.
    files: ['tests/saucelabs/helpers.mjs', 'tests/saucelabs/tests/abort.mjs'],
    languageOptions: {
      globals: globalsNoCommonJS,
    },
  },
  {
    files: [
      ...scriptFiles,
      `scripts/**/${ jsFile }`,
    ],
    rules: {
      // allow use of console
      'no-console': OFF,
      // import used for tasks
      'import/first': OFF,
    },
  },
  {
    files: ['**/*.{yaml,yml}'],
    language: 'yml/yaml',
    plugins: {
      '@stylistic': pluginStylistic,
      unicorn: pluginUnicorn,
      yml: pluginYML,
    },
    rules: yaml,
  },
  {
    files: ['**/*.json'],
    language: 'jsonc/json',
    plugins: {
      '@stylistic': pluginStylistic,
      jsonc: pluginJSONC,
      name: pluginName,
      unicorn: pluginUnicorn,
    },
    rules: json,
  },
  {
    files: ['**/package.json'],
    plugins: {
      depend: pluginDepend,
      'node-dependencies': pluginNodeDependencies,
      'package-json': pluginPackageJSON,
    },
    rules: {
      ...packageJSON,
      ...nodeDependencies,
    },
  },
  {
    files: ['packages/*/package.json'],
    rules: packagesPackageJSON,
  },
  {
    files: [
      `packages/core-js?(-pure)/modules/**/${ namedFile }`,
    ],
    rules: {
      // ensure that filenames match a convention
      'name/match': [ERROR, /^(?:es|esnext|web)(?:\.[a-z][\d\-a-z]*[\da-z])+$/],
    },
  },
  {
    files: [
      `tests/@(unit-@(global|pure))/**/${ namedFile }`,
    ],
    rules: {
      // ensure that filenames match a convention
      'name/match': [ERROR, /^(?:es|esnext|helpers|web)(?:\.[a-z][\d\-a-z]*[\da-z])+$/],
    },
  },
  {
    files: ['**/*.md'],
    processor: 'markdown/markdown',
  },
  {
    // Examples in published Node packages keep their JSON import restrictions.
    files: [`packages/core-js-@(builder|compat)/${ markdownJSFiles }`],
    ignores: ['packages/core-js-compat/src/**'],
    rules: forbidJSONImports,
  },
  {
    files: [markdownJSFiles],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: markdown,
  },
  {
    files: ['**/*.md/*.json'],
    // The Markdown processor prepends ESLint directives as JS comments.
    language: 'jsonc/jsonc',
    plugins: {
      'eslint-comments': pluginESlintComments,
    },
    rules: markdownJSON,
  },
  {
    files: [`**/*.md/${ namedFile }`],
    rules: {
      // enforce a case style for filenames
      'unicorn/filename-case': OFF,
      // ensure that filenames match a convention
      'name/match': OFF,
    },
  },
  {
    files: [
      `website/src/js/**/${ jsFile }`,
    ],
    ignores: [markdownJSFiles],
    languageOptions: {
      sourceType: 'module',
      // The v4 playground bundle omits compositeKey and compositeSymbol.
      globals: { AsyncIterator: READONLY },
    },
    rules: {
      ...transpiledAndPolyfilled,
      // keep the base restrictions alongside the RegExp literal restrictions
      'no-restricted-syntax': [
        ...base['no-restricted-syntax'],
        ...transpiledAndPolyfilled['no-restricted-syntax'].slice(1),
      ],
      'no-restricted-globals': OFF,
      // DOM collections such as `element.children` have no `.at()`.
      'unicorn/prefer-at': OFF,
      'unicorn/prefer-global-this': OFF,
      // IE11 and Firefox 15 take only one argument to classList.add and classList.remove
      'unicorn/prefer-single-call': OFF,
      '@stylistic/quotes': [ERROR, 'single', { allowTemplateLiterals: ALWAYS }],
    },
  },
];
