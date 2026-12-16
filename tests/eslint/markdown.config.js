import pluginMarkdown from '@eslint/markdown';
import pluginUnicorn from 'eslint-plugin-unicorn';
import { ignores } from './ignores.js';

const ERROR = 'error';

const markdownContent = {
  // check link and footnote definitions
  'markdown/no-duplicate-definitions': ERROR,
  'markdown/no-empty-definitions': ERROR,
  'markdown/no-unused-definitions': ERROR,
  // allow the same subheading under different sections
  'markdown/no-duplicate-headings': [ERROR, { checkSiblingsOnly: true }],
  // require spaces next to opening and closing heading markers
  'markdown/no-missing-atx-heading-space': [ERROR, { checkClosedHeadings: true }],
  // check image destinations, local anchors and link syntax
  'markdown/no-empty-images': ERROR,
  'markdown/no-missing-link-fragments': ERROR,
  'markdown/no-reversed-media-syntax': ERROR,
  // reject extra cells that GFM drops when rendering a table
  'markdown/table-column-count': ERROR,
  // disallow empty link text and `javascript:` URLs
  'unicorn/no-empty-link-text': ERROR,
  'unicorn/no-javascript-url': ERROR,
  // disallow empty lines at the beginning of a file
  'unicorn/no-leading-empty-lines': ERROR,
  // prefer named HTML character references over numeric ones
  'unicorn/prefer-named-character-references': ERROR,
};

export default [
  { ignores },
  {
    files: ['**/*.md'],
    plugins: {
      markdown: pluginMarkdown,
      unicorn: pluginUnicorn,
    },
    language: 'markdown/gfm',
    rules: markdownContent,
  },
];
