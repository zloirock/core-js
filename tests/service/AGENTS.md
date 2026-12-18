# tests/service

`npm run test-service` covers `@core-js/service` and `@core-js/service-container`.
To include the image build and smoke tests, run `RUN_SERVICE_DOCKER_TEST=1 npm run test-service` with Docker available.

## Target environment

Plain Node, `^22.18.0 || >=24.11.0`, started through `npm run zxi`, so the zx globals are ambient -
do not import them.

## Rules

- When an assertion checks a rule in the service's `INVARIANTS.md`, include its identifier
  in the assertion message. For other API checks, describe the expected behavior.
- Use fixed fixtures for expected bucket and threshold counts. Check module-list monotonicity
  against the installed compat data and traffic shares against the service's installed `caniuse-lite`.
- **The user-agent corpus is a committed fixture, never a fetch.** `user-agents.json` holds real
  strings taken by hand from named sources, each row carrying the source it came from: a suite that
  reached for a service at run time would fail when that service does, and a string somebody typed
  from memory produces findings that are only typos - an invented version pair looks exactly like a
  browser that lies about itself
- **A string copied from somewhere says where, and under which license.** A corpus row carries
  `source`, the file pinned to a commit or a package version, and `license`, the license file of
  that same pin; a string copied into a test file carries the same two lines above it, as the type
  definitions in `@core-js/types` do - `// <source>` and `// License: <license>`. A string written
  here, or built from another one, carries neither. A source that publishes under no license is not
  copied from, and neither is one whose license the repository cannot take - `ua-parser-js` from
  2.0 is AGPL, Matomo's `device-detector` is LGPL
- **What decides the SIZE of that corpus is path coverage, not a count.** Ten thousand strings would
  pin ten thousand answers and prove one thing per branch anyway; the rows are chosen so that every
  path through the resolver has one - the branch taken (iOS, Quest, Trident, a name, a bare Chromium
  token), whether a Chromium candidate travelled, and which tokens the string carried. Rows named
  after a browser are the classes worth reading; rows named after what the parser saw stand for a
  path that nothing else reaches. A new branch in the resolver is a new row here, and a sweep of the
  corpora is what says whether one is missing
- **Functional suites that build real bundles use a scope of two or three modules and one or two targets.**
  A realistic warm-up costs seconds and megabytes. The opt-in [load tests](load/AGENTS.md)
  use larger manifests to measure that cost.
