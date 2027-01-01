import pluginESlintComments from '@eslint-community/eslint-plugin-eslint-comments';
import pluginMarkdown from '@eslint/markdown';
import pluginStylistic from '@stylistic/eslint-plugin';
import pluginUnicorn from 'eslint-plugin-unicorn';
import { blogPosts, ignores } from './ignores.js';

const ERROR = 'error';
const OFF = 'off';

const attributes = /(?:[^"'>]|"[^"]*"|'[^']*')*/.source;
const linkName = /(?:aria-label(?:ledby)?|title)\s*=\s*["']?\s*[^\s"'>]/.source;
const unnamedLink = String.raw`<a(?=\s)(?!${ attributes }\s${ linkName })${ attributes }\shref\s*=${ attributes }>`;
const emptyAltImage = String.raw`<img(?=\s)${ attributes }\salt(?:\s*=\s*(?:""|'')|(?!\s*=))(?=[\s/>])${ attributes }>`;
// Skip complete comments while looking for a link inside an HTML block.
const blockPrefix = /^(?:[^<]|<(?!!--)|<!--(?:[^-]|-(?!->))*-->)*?/.source;

const markdownContent = {
  // require LF line breaks and a final newline
  '@stylistic/eol-last': [ERROR, 'always'],
  '@stylistic/linebreak-style': [ERROR, 'unix'],
  // require a known language so a typo cannot silently skip linting an example
  'markdown/fenced-code-language': [ERROR, { required: ['bash', 'html', 'js', 'json', 'plaintext', 'sh', 'ts'] }],
  // disallow skipped heading levels and multiple top-level headings
  'markdown/heading-increment': ERROR,
  'markdown/no-multiple-h1': ERROR,
  // check link and footnote definitions
  'markdown/no-duplicate-definitions': ERROR,
  'markdown/no-empty-definitions': ERROR,
  'markdown/no-unused-definitions': ERROR,
  // allow the same subheading under different sections
  'markdown/no-duplicate-headings': [ERROR, { checkSiblingsOnly: true }],
  // require spaces next to opening and closing heading markers
  'markdown/no-missing-atx-heading-space': [ERROR, { checkClosedHeadings: true }],
  // check image and link destinations, local anchors and link syntax
  'markdown/no-empty-images': ERROR,
  'markdown/no-empty-links': ERROR,
  'markdown/no-missing-link-fragments': [ERROR, { ignoreCase: false }],
  'markdown/no-reversed-media-syntax': ERROR,
  // require alternative text for images
  'markdown/require-alt-text': ERROR,
  // An image that supplies the link name needs non-empty alt text.
  // Linked sponsor logos span three inline HTML nodes in READMEs and one HTML block on the site.
  'no-restricted-syntax': [ERROR, {
    selector: String.raw`html[value=/^${ unnamedLink }$/i] + html[value=/^${ emptyAltImage }$/i] + html[value=/^<\/a\s*>$/i], `
      + String.raw`html[value=/${ blockPrefix }${ unnamedLink }\s*${ emptyAltImage }\s*<\/a\s*>/i]`,
    message: 'Provide alternative text for the linked image.',
  }],
  // reject extra cells that GFM drops when rendering a table
  'markdown/table-column-count': ERROR,
  // The code block processor drops rule reports on HTML directives.
  'eslint-comments/require-description': ERROR,
  'unicorn/no-abusive-eslint-disable': ERROR,
  // disallow empty documents and leading blank lines
  'unicorn/no-empty-file': ERROR,
  'unicorn/no-leading-empty-lines': ERROR,
  // disallow empty link text and `javascript:` URLs
  'unicorn/no-empty-link-text': ERROR,
  'unicorn/no-javascript-url': ERROR,
  // Old browsers must be able to run the compat tests without a modern TLS stack.
  'unicorn/prefer-https': [
    ERROR,
    { ignore: ['http://zloirock.github.io/core-js/master/compat', 'http://zloirock.github.io/core-js/master/compat/'] },
  ],
  // check links to local files
  'unicorn/no-missing-local-resource': ERROR,
  // prefer named HTML character references over numeric ones
  'unicorn/prefer-named-character-references': ERROR,
};

// The website build resolves these routes from the site root and checks the rendered links.
const siteContent = {
  'unicorn/no-missing-local-resource': [ERROR, { ignore: [
    'docs/web/**/{docs-version}/{docs,docs/**,playground}',
    'docs/web/**/@(blog|changelog|contributing|security)',
  ] }],
};

// Keep the original heading levels and URLs in historical documents.
const historicalContent = {
  'markdown/heading-increment': OFF,
  'unicorn/prefer-https': OFF,
};

// Posts also use multiple titles and mixed-case fragments.
const blogContent = {
  ...historicalContent,
  'markdown/no-multiple-h1': OFF,
  'markdown/no-missing-link-fragments': [ERROR, { ignoreCase: true }],
};

export default [
  { ignores },
  {
    files: ['**/*.md'],
    plugins: {
      '@stylistic': pluginStylistic,
      'eslint-comments': pluginESlintComments,
      markdown: pluginMarkdown,
      unicorn: pluginUnicorn,
    },
    language: 'markdown/gfm',
    rules: markdownContent,
  },
  { files: ['docs/web/**/*.md'], rules: siteContent },
  { files: ['CHANGELOG.md'], rules: historicalContent },
  { files: blogPosts, rules: blogContent },
];
