import type createService from "./index.js";

type Service = ReturnType<typeof createService>;
type BucketFailureHandler = (id: string, error: unknown) => void;

/** Resolves browser targets before passing the configuration to the planner. */
export declare function createServiceWithPlanner(
  options: Parameters<typeof createService>[0],
  preparePlan: (config: Service["config"], warn: (condition: string, message: string) => boolean) => Service["plan"] | PromiseLike<Service["plan"]>,
  onBucketFailure?: BucketFailureHandler,
): Promise<Service>;

/** The fixed script endpoint keeps previous generations on disk for rollback only. */
declare function createContainerService(options: Parameters<typeof createService>[0], onBucketFailure?: BucketFailureHandler): Service;
export default createContainerService;
