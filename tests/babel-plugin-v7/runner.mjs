// thin shim: zxi installs this workspace's deps (giving us @babel/core@7 + matching
// transform plugins) and cd's here before importing this file. delegating to the shared
// runner keeps the fixture-suite logic in one place; the env vars below configure that
// runner to resolve babel + skip-list from THIS workspace. set here (rather than in
// package.json) so the cross-platform npm script doesn't rely on POSIX `VAR=value cmd`
// inline syntax which cmd.exe rejects
import { join } from 'node:path';

process.env.BABEL_REQUIRE_FROM ??= import.meta.dirname;
process.env.BABEL_SKIP ??= join(import.meta.dirname, 'skip.mjs');
process.env.BABEL_VARIANT ??= 'babel-v7';
await import('../babel-plugin/index.mjs');
