import createRuntime from './service.js';

export default function createContainerService(options, onBucketFailure) {
  return createRuntime(options, { loadRetained: false, onBucketFailure }).service;
}

export { createServiceWithPlanner } from './service.js';
