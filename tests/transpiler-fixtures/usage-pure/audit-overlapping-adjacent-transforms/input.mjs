// Two immediately adjacent static-call statements separated only by `;` (`Promise.resolve(1);Promise.all([]);`):
// both rewrites apply cleanly without corrupting the statement boundary between them.
Promise.resolve(1);Promise.all([]);
