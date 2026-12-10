// Sibling plugins occasionally inject comments without `loc` before `@core-js` runs `pre(file)`.
// Running in `pre(file)` ahead of `@core-js` ensures the directive scanner actually sees it.
const injectSyntheticComment = () => ({
  pre(file) {
    file.ast.comments.push({
      type: 'CommentLine',
      value: ' core-js-disable-next-line',
    });
  },
});

export default {
  plugins: [
    injectSyntheticComment,
    ['@core-js', { method: 'usage-global', version: '4.0', targets: { ie: 11 } }],
  ],
};
