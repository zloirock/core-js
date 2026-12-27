export default class RunButtonPlugin {
  PATH = location.pathname;
  BASE_URL = document.querySelector('base')?.getAttribute('href');
  RELATIVE_PATH = this.PATH.replace(this.BASE_URL, '');
  PLAYGROUND_URL = 'playground';

  text = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6" aria-hidden="true" focusable="false">' +
    '<path stroke-linecap="round" stroke-linejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 ' +
    '1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />' +
    '</svg>';

  'after:highlightElement'({ el, result, text }) {
    if (result.language !== 'js') return;
    if (el.parentElement.querySelector('.hljs-run-button')) return;
    const urlParams = new URLSearchParams();
    urlParams.set('code', text);
    // only the pages of versioned docs, `<version>/docs/...`, have the playground of their version
    const version = /^([^/]+)\/docs\//.exec(this.RELATIVE_PATH)?.[1];
    const runButton = document.createElement('a');
    // relative to `<base>`, like the other links of the site
    runButton.href = `${ version ? `${ version }/` : '' }${ this.PLAYGROUND_URL }#${ urlParams }`;
    runButton.innerHTML = this.text;
    runButton.setAttribute('aria-label', 'Run in the playground');
    runButton.classList.add('hljs-run-button');
    const wrapper = document.createElement('div');
    wrapper.classList.add('hljs-run');
    wrapper.appendChild(runButton);
    // next to the code, not in it: the code scrolls
    el.parentElement.appendChild(wrapper);
  }
}
