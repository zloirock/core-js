import type createService from "./index.js";

type Service = ReturnType<typeof createService>;

export declare function createServiceWithPlanner(
  options: Parameters<typeof createService>[0],
  preparePlan: (config: Service["config"], warn: Service["warn"]) => Promise<Service["plan"]>,
): Promise<Service>;

export { default } from "./index.js";
