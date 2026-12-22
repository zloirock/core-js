# Script placement in HTML

- **script-tag-1** - Place a blocking classic script before executable HTML scripts. Escape the generated URL. Compare parsed sources exactly. Reuse a matching first executable tag or move a later matching blocking tag with its attributes. Preserve comments, raw script text and inert templates.
- **script-tag-2** - Preserve the byte order mark and doctype. Insert after an early charset declaration. Use source offsets. Keep the fast path linear, check character references only in script sources and parse ambiguous markup.
- **script-tag-3** - Apply each enforced CSP with the directive precedence in [script-tag.js](../internals/ui/script-tag.js). Suppress insertion and warnings when scripts are blocked. A nonce must satisfy every policy listing nonces. If they disagree, insert without a nonce and warn. Warn on a new tag under a hash-only policy or `strict-dynamic` without a nonce.
