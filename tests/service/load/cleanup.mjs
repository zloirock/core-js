// Preserve the original failure and attempt every cleanup, even if an earlier one fails.
export async function withCleanup(operation, ...cleanups) {
  const errors = [];
  let result;
  try {
    result = await operation();
  } catch (error) {
    errors.push(error);
  }
  for (const cleanup of cleanups) {
    try {
      await cleanup();
    } catch (error) {
      errors.push(error);
    }
  }
  if (errors.length > 1) throw new AggregateError(errors, 'Multiple failures during the load test and cleanup');
  if (errors.length) throw errors[0];
  return result;
}
