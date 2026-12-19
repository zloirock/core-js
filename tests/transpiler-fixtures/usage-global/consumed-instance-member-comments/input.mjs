// Comment-separated chained `.slice().at(0)` (`es.array.at`) and folded key `['inclu' + 'des']`
// (`es.array.includes`) keep both instance-method detections independently observable.
export const result = [1] /* receiver */ . /* connector */ slice /* property */ (/* argument */ 0)
  /* outer receiver */ . /* outer connector */ at /* outer property */ (0);
export const folded = [1]['inclu' /* folded key */ + 'des'](1);
