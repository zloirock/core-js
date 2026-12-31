export default class RunButtonPlugin {
  constructor(versionPrefix) {
    this.playgroundUrl = `${ versionPrefix }playground`;
  }

  text = '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6" aria-hidden="true" focusable="false">' +
    '<path stroke-linecap="round" stroke-linejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 ' +
    '1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />' +
    '</svg>';

  'after:highlightElement'({ el, result, text }) {
    if (result.language !== 'js') return;
    // the button covers only the end of the first line
    el.innerHTML = result.value.replace(/\n|$/, '<span class="hljs-run-space"></span>$&');
    if (el.parentElement.querySelector('.hljs-run-button')) return;
    const urlParams = new URLSearchParams();
    urlParams.set('code', text);
    const runButton = document.createElement('a');
    // relative to `<base>`, like the other links of the site
    runButton.href = `${ this.playgroundUrl }#${ urlParams }`;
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
