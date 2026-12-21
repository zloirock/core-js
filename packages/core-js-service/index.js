import createRuntime from './service.js';

export default function createService(options) {
  return createRuntime(options).service;
}
