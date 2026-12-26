# Versioned releases

## Registration and retirement

- **container-releases-1** - Select exactly one manifest or releases directory. Only directory mode accepts a retention override in positive whole seconds.
- Directory status reports scan health. Check readiness per release at `/status/:release`. See the [deployment guide](../README.md#use-versioned-urls) for publishing and retiring manifests.
- **container-releases-2** - Reconcile each release independently. Directories cannot publish or retire releases. A failed directory scan preserves registrations and pauses pending warm-up. A failed metadata read preserves the affected release while others progress. Continue scanning even if logging fails.
- Keep a known registration when a listed symlink loses its target. Removing the manifest entry withdraws the registration.
- Distinguish scan failures (`releases_unavailable`) from a retryable initial read failure for one manifest (`manifest_unavailable`). Invalid contents and build failures are terminal for that registration.
- **container-releases-3** - Without a retirement marker a present manifest remains active. Expire it at the earliest valid marker timestamp plus retention. If a listed marker loses its target, withhold the release at its deadline until the marker can be reconciled.
- **container-releases-4** - Serve only the requested release at `/polyfills/:release.js`. Unknown and expired releases return 404 with `no-store`. Preserve fixed URL selection, encoding and revalidation. Changed bytes require a fresh body.

## Scheduling and planning

- **container-releases-5** - Prepare each batch's waiting baselines first. Enable delivery as each becomes ready. Between batches warm the first eligible prepared release, skipping expired or unreadable entries. Warm one release's buckets at a time.
- When a release is withdrawn, stop preparation after the current load or planning step, or cancel a queued bucket warm-up. A replacement registration must wait for the previous warm-up to settle before taking [ownership of its cache](../../core-js-service/agents/warm-up-and-storage.md#cache-ownership-and-retention).
- Defer new arrivals to the next batch. Retry failed manifest reads behind waiting baselines on a later scan, once a prepared release has had its turn or the batch finishes without one.
- **container-plan-worker-1** - Reuse one worker for planning off the HTTP thread. Match synchronous plans and warnings. Existing releases keep serving and revalidating during planning.
- **container-plan-worker-2** - Settle the active request on rejection or worker exit. Replace an exited worker for subsequent plans. Shutdown terminates the worker, settles pending work and lets accepted HTTP requests finish.
