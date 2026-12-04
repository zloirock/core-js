import { parentPort } from 'node:worker_threads';
import createBuildPlan from '@core-js/service/container/build-plan';

parentPort.on('message', config => {
  const warnings = [];
  let result;
  try {
    const plan = createBuildPlan(config, (condition, message) => { warnings.push([condition, message]); });
    result = { plan };
  } catch (error) {
    result = { error };
  }
  parentPort.postMessage({ ...result, warnings }, []);
});
