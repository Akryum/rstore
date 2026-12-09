import type { ThemeRegistration } from 'shiki'

/**
 * Poster palette used by the code tokens. Every color keeps at least a
 * 4.5:1 contrast on the deep teal code window (`#0b3a42` light,
 * `#072a30` dark), which is used in both color modes.
 */
const palette = {
  text: '#f1e6c8',
  muted: '#c9bfa3',
  comment: '#86a9a5',
  keyword: '#ff9d7a',
  string: '#f6c85f',
  func: '#86c5c2',
  type: '#a9dccf',
  number: '#f0b44a',
  property: '#e3d8b8',
}

/**
 * Single Shiki theme for the docs code blocks. Code always sits on the deep
 * teal window, so the same token colors serve light and dark modes.
 */
export const rstoreShikiTheme: ThemeRegistration = {
  name: 'rstore-poster',
  type: 'dark',
  colors: {
    'editor.background': '#0b3a42',
    'editor.foreground': palette.text,
  },
  tokenColors: [
    {
      settings: { foreground: palette.text },
    },
    {
      scope: ['comment', 'punctuation.definition.comment'],
      settings: { foreground: palette.comment, fontStyle: 'italic' },
    },
    {
      scope: [
        'keyword',
        'storage',
        'storage.type',
        'storage.modifier',
        'keyword.operator.new',
        'keyword.operator.expression',
        'keyword.control',
        'entity.name.tag',
      ],
      settings: { foreground: palette.keyword },
    },
    {
      scope: ['keyword.operator', 'punctuation', 'meta.brace', 'meta.delimiter'],
      settings: { foreground: palette.muted },
    },
    {
      scope: ['string', 'string.template', 'punctuation.definition.string', 'markup.inline.raw'],
      settings: { foreground: palette.string },
    },
    {
      scope: [
        'entity.name.function',
        'support.function',
        'meta.function-call entity.name.function',
        'entity.other.attribute-name',
      ],
      settings: { foreground: palette.func },
    },
    {
      scope: [
        'entity.name.type',
        'support.type',
        'support.class',
        'entity.name.class',
        'entity.other.inherited-class',
        'support.type.primitive',
      ],
      settings: { foreground: palette.type },
    },
    {
      scope: ['constant.numeric', 'constant.language', 'constant.character', 'variable.other.constant.property'],
      settings: { foreground: palette.number },
    },
    {
      scope: [
        'variable.other.property',
        'variable.other.object.property',
        'meta.object-literal.key',
        'support.type.property-name',
      ],
      settings: { foreground: palette.property },
    },
    {
      scope: ['markup.heading', 'markup.bold'],
      settings: { foreground: palette.keyword, fontStyle: 'bold' },
    },
    {
      scope: ['markup.inserted'],
      settings: { foreground: palette.func },
    },
    {
      scope: ['markup.deleted'],
      settings: { foreground: palette.keyword },
    },
  ],
}
