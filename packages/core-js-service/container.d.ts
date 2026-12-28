import type createService from "./index.js";

type Service = ReturnType<typeof createService>;

/** Resolves browser targets before passing the configuration to the planner. */
export declare function createServiceWithPlanner(
  options: Parameters<typeof createService>[0],
  preparePlan: (config: Service["config"], warn: (condition: string, message: string) => boolean) => Service["plan"] | PromiseLike<Service["plan"]>,
): Promise<Service>;

export { default } from "./index.js";
