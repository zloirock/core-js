import type createService from "./index.js";

type Service = ReturnType<typeof createService>;

declare function createBuildPlan(config: Service["config"], warn: (condition: string, message: string) => void): Service["plan"];

export default createBuildPlan;
