import createRuntime from './service.js';

export default function createContainerService(options) {
  return createRuntime(options, { loadRetained: false }).service;
}

export { createServiceWithPlanner } from './service.js';
