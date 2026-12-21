# HTML and Express

## Script placement

- **script-tag-1** - Place a blocking classic script before executable HTML scripts. Escape the generated URL. Compare parsed sources exactly. Reuse a matching first executable tag or move a later matching blocking tag with its attributes. Preserve comments, raw script text and inert templates.
- **script-tag-2** - Preserve the byte order mark and doctype. Insert after an early charset declaration. Use source offsets. Keep the fast path linear, check character references only in script sources and parse ambiguous markup.
- **script-tag-3** - Apply each enforced CSP with the directive precedence in [script-tag.js](../internals/ui/script-tag.js). Suppress insertion and warnings when scripts are blocked. A nonce must satisfy every policy listing nonces. If they disagree, insert without a nonce and warn. Warn on a new tag under a hash-only policy or `strict-dynamic` without a nonce.

## Response interception

- **adapter-1** - Register after compression middleware. Intercept declared HTML only. Preserve encoded, partial and UTF-16 bodies and declared validator trailers. Warn if compression prevents insertion or an HTML-looking body lacks the HTML media type.
- **adapter-2** - Leave conditions and ranges to the page handler. Bypass HEAD and preserve 304 and partial response headers. Respect bodyless statuses even after buffering.
- Invalidate stale length, validators, digests and range metadata before committing changed or retyped HTML. Correct a mismatched length on buffered HTML. Follow [the response header rules](../internals/ui/adapter/express/html-response-headers.js).
- **adapter-3** - Decide on insertion synchronously at `HTML_PREFIX` bytes or end of input. Preserve byte order across writes and forward the tail unchanged. Flush original bytes when the response changes type or headers have already been sent.
- **adapter-4** - On baseline or tag failure warn and pass through the original page. Pass script handler failures to `next(error)`.
- **adapter-5** - Normalize the root-relative route once and preserve percent escapes. Capture the mount prefix before `next()` for both tags and baseline redirects. Handle script routes for every method.
- **adapter-6** - Both modes serve ID URLs. Only fixed mode handles the fixed script path and leaves the page's `Vary` unchanged. In bundle mode vary by user agent and encoding even on tag reuse.
- **adapter-7** - Copy buffered bytes before acknowledging writes asynchronously. Pass the last callback through when flushing, and propagate backpressure from any write. After the prefix, forward writes and end callbacks directly.
- **adapter-8** - Downstream middleware must see each application call once, including after interception ends. Use original handlers for internal writes and preserve request headers.
