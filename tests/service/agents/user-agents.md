# User-agent corpus

- **user-agents-1** - Commit real strings in `user-agents.json` with their expected targets. Keep identification independent of current module counts. Never fetch fixtures during a test.
- Record the pinned source and license in each row. For a string copied into a test file use `// <source>` and `// License: <license>` above it. Handwritten strings need neither.
- Use only sources with a license the project can take. Exclude unlicensed sources, ua-parser-js from 2.0 (AGPL) and Matomo's DeviceDetector (LGPL).
- Add a row for each new resolver path. Check what Bowser saw, where the OS version came from, how Chromium was identified and which tokens the string carried. Name rows after browser classes unless the parsed identity distinguishes a unique path.
- **user-agents-2** - Check iPhone and iPad results against iOS or baseline. Check reported OS and Chromium bounds, require a valid token for a Chromium alternative and cover fallback for untracked engines.
