# Script delivery

## Bundle and fixed URLs

- **serve-1** - Ready bundle URLs vary by `Accept-Encoding` and use `public, max-age=31536000, immutable, no-transform`. Include the bundle ID, encoding and stored representation digest in the ETag.
- For both URLs, match `If-None-Match` against the selected representation. A match returns 304 for GET or HEAD and 412 for other methods. HEAD sends the corresponding GET headers without the body.
- **serve-2** - Negotiate among the stored encodings for a ready ID and the configured encodings otherwise. Return 406 if none qualifies. Redirect a cold bucket to the baseline with 302. Send `private, no-store` on redirects and errors. A 304 keeps the selected representation's cache policy. Unknown IDs and a missing baseline ID return 404. Never build on demand.
- **serve-3** - Include the generation in the fixed URL validator as well. Changing the selected bundle or encoding must invalidate a stale validator.
- **serve-4** - The fixed URL varies by `User-Agent` and `Accept-Encoding` and uses `private, no-cache, no-transform`. While the selected bundle warms, serve the baseline at the same URL. If both are unavailable, return 503.
- **serve-5** - Normalize the root-relative route once and preserve percent escapes. Use a relative location in baseline redirects to keep the mount path.

## Headers

- Read names case-insensitively. The last spelling wins. Preserve field values and the caller's headers. Merge `Vary` fields case-insensitively and preserve `*`.
- Respect encoding weights and wildcards. Rank implicit identity last. With no field, prefer gzip, then identity, then Brotli. An empty field accepts only identity. Keep the tie order in [config.js](../config.js).
- Apply `HEADER_LIMIT` before parsing a user agent, encoding list or validator. Count the separators between repeated list fields. Ignore oversized values in full to avoid changing a weight, browser version or validator by truncation.
- On overflow use the baseline for identification, prefer available identity for encoding and send the full ready response for validation. An oversized encoding field supplies no iOS version signal.
