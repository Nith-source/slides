/**
 * Slide templates: pure data, no logic.
 *
 * Units are inches on a 13.333 x 7.5 slide. Boxes are [x, y, w, h].
 * Layouts are drawn for an Arabic (RTL) deck; the engine mirrors them for English decks.
 *
 * Decoration: [shape, x, y, w, h, colourName, opacity = 1]
 *   shape: 'rect' | 'round' | 'ellipse' | 'ring' (circle outline) | 'frame' (rectangle outline) | 'diamond' | 'hex' | 'star'
 *          | 'slantR' 'slantL' (leaning bar) | 'triTL' 'triTR' 'triBL' 'triBR' (triangle filling that corner of its box)
 *   colourName: a key of the template's `colors`.
 *
 * Content variant:
 *   bg  slide background colour name      d   decorations
 *   t   title box                         tc  title colour name
 *   b   body box                          img image position when the slide has one: 'end' | 'start' | 'top'
 *   f   footer box    n  slide number box    l  logo box   (all three optional, see DEFAULT_SLOTS)
 *   fc  footer and number colour name (optional, default 'muted')
 *   bc  body colour name (optional, default 'text')      ta  'center' to centre the title
 *   cards  draws 2 to 6 bullet points as cards when they fit (optional):
 *          as 'rows' | 'cols' | 'grid', fill, line (outline), bar (coloured edge), tape, round, chip (shape), chipColor, chipText
 *
 * To add a template: copy one object below, change `id`, `name`, colours and boxes. Nothing else to edit.
 */

export const DEFAULT_SLOTS = {
  f: [3.2, 6.95, 9.4, 0.35],
  n: [0.5, 6.95, 0.9, 0.35],
  l: [0.5, 0.3, 0.85, 0.85],
};

// Thin lines for the blueprint grid.
const grid = (color, opacity) => [
  ...Array.from({ length: 12 }, (_, i) => ['rect', (i + 1) * 1.026, 0, 0.01, 7.5, color, opacity]),
  ...Array.from({ length: 6 }, (_, i) => ['rect', 0, (i + 1) * 1.07, 13.333, 0.01, color, opacity]),
];

// Squares, circles and triangles in turn, like coloured tiles.
const mosaic = (x, size, cols, rows) => Array.from({ length: cols * rows }, (_, i) => {
  const at = [x + (i % cols) * size, Math.floor(i / cols) * size, size, size];
  const [back, shape, front] = [['primary', 'ellipse', 'accent'], ['accent', 'triBL', 'secondary'], ['secondary', 'triTR', 'primary'], ['soft', 'ellipse', 'primary'], ['primary', 'triBR', 'secondary']][i % 5];
  return [['rect', ...at, back], [shape, ...at, front]];
}).flat();

// A row of eight-pointed stars across the slide.
const stars = (y, size, color) => Array.from({ length: 13 }, (_, i) => ['star', 0.25 + i * 1.034, y, size, size, color]);

// Binder holes down the edge.
const rings = (x, color = 'bg') => Array.from({ length: 8 }, (_, i) => ['ellipse', x, 0.4 + i * 0.92, 0.28, 0.28, color]);

// A medical cross, from three rectangles that do not overlap (so it can be transparent).
const cross = (x, y, size, color, opacity = 1) => {
  const a = size / 3;
  return [['rect', x + a, y, a, size, color, opacity], ['rect', x, y + a, a, a, color, opacity], ['rect', x + 2 * a, y + a, a, a, color, opacity]];
};

// A processor with pins on its four sides.
const chip = (x, y, size, body, pin) => [
  ...Array.from({ length: 5 }, (_, i) => {
    const at = size * (0.14 + i * 0.16);
    const [thick, long] = [size * 0.08, size * 0.16];
    return [['rect', x + at, y - long, thick, long, pin], ['rect', x + at, y + size, thick, long, pin], ['rect', x - long, y + at, long, thick, pin], ['rect', x + size, y + at, long, thick, pin]];
  }).flat(),
  ['rect', x, y, size, size, body], ['frame', x + size * 0.16, y + size * 0.16, size * 0.68, size * 0.68, pin],
];

// A copper line that ends in a solder point. A negative length puts the point on the left.
const trace = (x, y, length, color) => [['rect', Math.min(x, x + length), y, Math.abs(length), 0.05, color], ['ellipse', x + length - 0.1, y - 0.075, 0.2, 0.2, color]];

// Chart columns standing on the line y.
const columns = (x, y, width, heights, colors, opacity = 1) =>
  heights.map((h, i) => ['rect', x + i * width * 1.35, y - h, width, h, colors[i % colors.length], opacity]);

// Small stars in a night sky, inside the box.
const sky = (x, y, w, h, count, color) => Array.from({ length: count }, (_, i) => {
  const size = 0.04 + (i % 3) * 0.025;
  return ['ellipse', x + ((i * 0.618) % 1) * w, y + ((i * 0.381 + 0.1) % 1) * h, size, size, color, 0.8];
});

// A setting sun with stripes in the colour of the sky.
const sun = (x, y, size, color, back) => [['ellipse', x, y, size, size, color], ...[0, 1, 2, 3].map((i) => ['rect', x - 0.05, y + size * (0.5 + i * 0.13), size + 0.1, size * (0.02 + i * 0.013), back])];

// A chain of diamonds, across or down.
const chain = (x, y, size, count, colors, down) =>
  Array.from({ length: count }, (_, i) => ['diamond', x + (down ? 0 : i * size), y + (down ? i * size : 0), size, size, colors[i % colors.length]]);

export const TEMPLATES = [
  {
    id: 'navy',
    name: 'كحلي كلاسيكي',
    fonts: { head: 'Arial', body: 'Arial' },
    colors: {
      primary: '14284B', secondary: '2F5D9B', accent: 'C9A227', bg: 'FFFFFF', tint: 'EEF2F8',
      text: '1E2733', muted: '56647A', onPrimary: 'FFFFFF', soft: 'C6D3E8',
    },
    cover: {
      bg: 'primary',
      d: [
        ['ellipse', -2.2, 4.3, 5.4, 5.4, 'secondary', 0.35],
        ['ellipse', -1.2, 5.3, 3.4, 3.4, 'secondary', 0.45],
        ['rect', 12.98, 0, 0.353, 7.5, 'accent'],
        ['rect', 9.4, 4.5, 3.0, 0.06, 'accent'],
      ],
      align: 'start', tc: 'onPrimary', c: 'soft', strong: 'onPrimary',
      inst: [4.2, 0.45, 8.2, 1.2], logo: [0.8, 0.45, 1.4, 1.4],
      title: [1.2, 1.95, 11.2, 1.65], sub: [1.2, 3.65, 11.2, 0.65],
      names: [5.6, 4.8, 6.8, 2.2], sup: [0.9, 4.8, 4.3, 1.1], year: [0.9, 6.5, 4.3, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'onPrimary', img: 'end',
        d: [['rect', 0, 0, 13.333, 1.35, 'primary'], ['rect', 13.08, 1.35, 0.253, 6.15, 'accent']],
        t: [1.6, 0.15, 11.1, 1.05], b: [0.7, 1.75, 12.0, 4.95],
      },
      B: {
        bg: 'bg', tc: 'primary', img: 'start',
        d: [['ellipse', -1.2, 5.6, 3.1, 3.1, 'secondary', 0.16], ['rect', 10.1, 1.42, 2.5, 0.07, 'accent']],
        t: [1.6, 0.3, 11.0, 1.05], b: [1.4, 1.8, 11.2, 4.9],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [['rect', 9.4, 0, 3.933, 7.5, 'primary'], ['rect', 9.28, 0, 0.12, 7.5, 'accent'], ['frame', 0.55, 0.55, 8.25, 6.2, 'soft']],
        t: [9.75, 1.5, 3.2, 4.5], b: [0.9, 0.8, 7.55, 5.7], l: [10.9, 0.4, 0.95, 0.95], f: [1.7, 6.95, 7.1, 0.35],
      },
      D: {
        bg: 'tint', tc: 'primary', img: 'end',
        cards: { as: 'rows', fill: 'bg', chip: 'ellipse', chipColor: 'primary', chipText: 'onPrimary' },
        d: [['rect', 0.8, 1.45, 11.75, 0.05, 'accent'], ['rect', 12.65, 6.82, 0.683, 0.68, 'primary'], ['rect', 11.97, 6.82, 0.68, 0.68, 'accent']],
        t: [1.6, 0.3, 10.95, 1.05], b: [0.8, 1.75, 11.75, 4.85], f: [3.0, 6.95, 8.7, 0.35],
      },
    },
    toc: {
      bg: 'bg', tc: 'onPrimary', chip: 'ellipse', chipColor: 'primary', chipText: 'onPrimary',
      d: [['rect', 0, 0, 13.333, 1.35, 'primary'], ['rect', 0, 1.35, 13.333, 0.08, 'accent']],
      t: [1.6, 0.15, 11.1, 1.05], b: [0.9, 1.85, 11.6, 4.8],
    },
    thanks: {
      bg: 'primary', tc: 'onPrimary', qc: 'soft',
      d: [['ellipse', 10.4, -2.4, 5.4, 5.4, 'secondary', 0.35], ['ellipse', -2.2, 4.5, 5.4, 5.4, 'secondary', 0.35], ['rect', 5.17, 4.3, 3.0, 0.07, 'accent']],
      t: [1.4, 2.1, 10.5, 2.0], q: [1.4, 4.6, 10.5, 0.9],
    },
  },

  {
    id: 'blueprint',
    name: 'مخطط هندسي',
    fonts: { head: 'Tahoma', body: 'Tahoma' },
    colors: {
      primary: '0B3C5D', secondary: '328CC1', accent: 'F2A33A', bg: 'FFFFFF', tint: 'EDF5FA',
      text: '12263A', muted: '4A6375', onPrimary: 'FFFFFF', soft: 'BCDCEE',
    },
    cover: {
      bg: 'primary',
      d: [
        ...grid('secondary', 0.3),
        ['rect', 0.45, 0.45, 1.2, 0.06, 'accent'], ['rect', 0.45, 0.45, 0.06, 1.2, 'accent'],
        ['rect', 11.683, 6.99, 1.2, 0.06, 'accent'], ['rect', 12.823, 5.85, 0.06, 1.2, 'accent'],
        ['rect', 1.1, 2.15, 11.133, 2.25, 'primary'], ['frame', 1.1, 2.15, 11.133, 2.25, 'secondary'],
      ],
      align: 'center', tc: 'onPrimary', c: 'soft', strong: 'onPrimary',
      inst: [3.0, 0.5, 7.333, 1.35], logo: [10.9, 0.5, 1.35, 1.35],
      title: [1.4, 2.25, 10.533, 1.4], sub: [1.4, 3.68, 10.533, 0.6],
      names: [5.6, 4.75, 6.6, 2.2], sup: [1.1, 4.75, 4.2, 1.1], year: [1.1, 6.45, 4.2, 0.45],
    },
    variants: {
      A: {
        bg: 'tint', tc: 'primary', img: 'end',
        d: [
          ...grid('secondary', 0.16),
          ['rect', 0.6, 1.65, 12.133, 5.1, 'bg'], ['frame', 0.6, 1.65, 12.133, 5.1, 'secondary'],
          ['rect', 0.5, 1.55, 0.8, 0.08, 'accent'], ['rect', 0.5, 1.55, 0.08, 0.8, 'accent'], ['rect', 12.333, 0.45, 0.4, 0.85, 'accent'],
        ],
        t: [1.6, 0.35, 10.5, 1.05], b: [0.95, 1.9, 11.4, 4.65],
      },
      B: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'soft', img: 'start',
        d: [...grid('secondary', 0.3), ['ring', -1.0, 5.3, 3.2, 3.2, 'secondary'], ['ring', -0.6, 5.7, 2.4, 2.4, 'accent'], ['rect', 9.2, 1.42, 3.4, 0.06, 'accent']],
        t: [1.6, 0.3, 11.0, 1.05], b: [1.4, 1.8, 11.2, 4.9], n: [2.4, 6.95, 0.9, 0.35], f: [4.2, 6.95, 8.4, 0.35],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [
          ['rect', 9.4, 0, 3.933, 7.5, 'primary'], ['ring', 11.6, 5.8, 2.8, 2.8, 'secondary'],
          ['frame', 0.55, 0.55, 8.35, 6.2, 'secondary'],
          ['rect', 0.5, 0.5, 0.7, 0.08, 'accent'], ['rect', 0.5, 0.5, 0.08, 0.7, 'accent'],
        ],
        t: [9.75, 1.5, 3.2, 4.2], b: [0.8, 0.75, 7.85, 5.85], l: [10.9, 0.4, 0.95, 0.95], f: [1.7, 6.95, 7.2, 0.35],
      },
      D: {
        bg: 'bg', tc: 'primary', img: 'end',
        cards: { as: 'grid', fill: 'tint', line: 'secondary', chip: 'rect', chipColor: 'primary', chipText: 'onPrimary' },
        d: [['rect', 0.8, 1.45, 11.75, 0.05, 'secondary'], ['rect', 12.45, 7.2, 0.88, 0.3, 'accent'], ['rect', 13.033, 6.62, 0.3, 0.88, 'accent']],
        t: [1.6, 0.3, 10.95, 1.05], b: [0.8, 1.8, 11.75, 4.8], f: [3.0, 6.9, 9.2, 0.3],
      },
    },
    toc: {
      bg: 'tint', tc: 'primary', chip: 'rect', chipColor: 'primary', chipText: 'onPrimary',
      d: [...grid('secondary', 0.16), ['rect', 12.88, 0.35, 0.07, 1.0, 'accent'], ['rect', 0.8, 1.45, 12.15, 0.05, 'secondary']],
      t: [1.6, 0.3, 11.05, 1.05], b: [0.9, 1.85, 11.75, 4.8],
    },
    thanks: {
      bg: 'primary', tc: 'onPrimary', qc: 'soft',
      d: [
        ...grid('secondary', 0.3),
        ['rect', 2.2, 1.9, 8.933, 3.7, 'primary'], ['frame', 2.2, 1.9, 8.933, 3.7, 'secondary'],
        ['rect', 2.15, 1.85, 1.0, 0.08, 'accent'], ['rect', 2.15, 1.85, 0.08, 1.0, 'accent'],
        ['rect', 10.183, 5.57, 1.0, 0.08, 'accent'], ['rect', 11.103, 4.65, 0.08, 1.0, 'accent'],
      ],
      t: [2.5, 2.2, 8.333, 1.9], q: [2.5, 4.3, 8.333, 0.9],
    },
  },

  {
    id: 'minimal',
    name: 'أبيض بسيط',
    fonts: { head: 'Arial', body: 'Arial' },
    colors: {
      primary: '1F2328', secondary: '9AA1AA', accent: 'D9482B', bg: 'FFFFFF', tint: 'F4F4F2',
      text: '25292E', muted: '666C75', onPrimary: 'FFFFFF', soft: 'D5D8DC',
    },
    cover: {
      bg: 'bg',
      d: [['rect', 6.167, 4.5, 1.0, 0.07, 'accent'], ['rect', 0.8, 1.95, 11.733, 0.015, 'soft'], ['rect', 0.8, 7.0, 11.733, 0.015, 'soft']],
      align: 'center', tc: 'primary', c: 'muted', strong: 'primary',
      inst: [2.6, 0.45, 8.133, 1.3], logo: [0.8, 0.45, 1.3, 1.3],
      title: [1.2, 2.15, 10.933, 1.6], sub: [1.2, 3.78, 10.933, 0.6],
      names: [5.6, 4.85, 6.8, 2.0], sup: [0.9, 4.85, 4.3, 1.1], year: [0.9, 6.4, 4.3, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', img: 'end',
        d: [['rect', 9.15, 0.8, 0.015, 5.9, 'soft'], ['rect', 11.5, 0.8, 1.2, 0.09, 'accent']],
        t: [9.5, 1.1, 3.2, 3.4], b: [0.9, 0.8, 7.9, 5.9], l: [11.75, 5.7, 0.95, 0.95], f: [1.7, 6.95, 7.1, 0.35],
      },
      B: {
        bg: 'bg', tc: 'primary', ta: 'center', img: 'start',
        cards: { as: 'cols', fill: 'tint', bar: 'primary', chipText: 'accent' },
        d: [['rect', 6.267, 1.5, 0.8, 0.07, 'accent']],
        t: [1.6, 0.4, 10.133, 1.05], b: [0.8, 1.95, 11.733, 4.7],
      },
      C: {
        bg: 'tint', tc: 'primary', img: 'top',
        d: [['rect', 0.9, 5.55, 11.5, 0.015, 'primary'], ['rect', 12.55, 5.75, 0.09, 0.85, 'accent']],
        t: [1.9, 5.65, 10.5, 1.05], b: [0.9, 0.7, 11.5, 4.65], l: [0.9, 5.75, 0.85, 0.85],
      },
      D: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'soft', img: 'end',
        d: [['rect', 11.4, 1.42, 1.2, 0.07, 'accent']],
        t: [1.6, 0.3, 11.0, 1.05], b: [1.2, 1.8, 11.4, 4.9],
      },
    },
    toc: {
      bg: 'bg', tc: 'primary', chip: 'ellipse', chipColor: 'tint', chipText: 'accent',
      d: [['rect', 11.4, 1.42, 1.2, 0.07, 'accent']],
      t: [1.6, 0.3, 11.0, 1.05], b: [0.9, 1.85, 11.7, 4.8],
    },
    thanks: {
      bg: 'bg', tc: 'primary', qc: 'muted',
      d: [['rect', 6.167, 4.35, 1.0, 0.07, 'accent'], ['frame', 0.6, 0.6, 12.133, 6.3, 'soft']],
      t: [1.4, 2.1, 10.5, 2.0], q: [1.4, 4.7, 10.5, 0.9],
    },
  },

  {
    id: 'teal',
    name: 'فيروزي حديث',
    fonts: { head: 'Tahoma', body: 'Tahoma' },
    colors: {
      primary: '0F5F5A', secondary: '2BA8A0', accent: 'F5A524', bg: 'FFFFFF', tint: 'E9F7F5',
      text: '17302E', muted: '4C6B68', onPrimary: 'FFFFFF', soft: 'BFE5E1',
    },
    cover: {
      bg: 'bg',
      d: [
        ['rect', 0, 0, 4.9, 7.5, 'primary'], ['ellipse', 3.2, -1.3, 3.4, 3.4, 'secondary'],
        ['ellipse', 4.3, 1.4, 0.9, 0.9, 'accent'], ['ellipse', -1.5, 5.2, 3.8, 3.8, 'secondary', 0.5],
        ['round', 9.6, 4.35, 2.9, 0.1, 'accent'],
      ],
      align: 'start', tc: 'primary', c: 'muted', strong: 'text', supC: 'soft', supStrong: 'onPrimary',
      inst: [6.9, 0.45, 5.6, 1.25], logo: [0.8, 0.6, 1.5, 1.5],
      title: [5.5, 1.9, 7.0, 2.2], sub: [5.5, 4.55, 7.0, 0.65],
      names: [5.5, 5.25, 7.0, 1.95], sup: [0.6, 3.2, 3.8, 1.5], year: [0.6, 4.85, 3.8, 0.45],
    },
    variants: {
      A: {
        bg: 'tint', tc: 'onPrimary', img: 'end',
        d: [['round', 6.0, 0.35, 6.833, 1.05, 'primary'], ['ellipse', 5.35, 0.65, 0.45, 0.45, 'accent'], ['ellipse', 4.85, 0.74, 0.28, 0.28, 'secondary'], ['round', 0.5, 1.7, 12.333, 5.1, 'bg']],
        t: [6.25, 0.35, 6.3, 1.05], b: [0.9, 1.95, 11.55, 4.6],
      },
      B: {
        bg: 'bg', tc: 'primary', img: 'start',
        cards: { as: 'grid', fill: 'tint', round: true, chip: 'ellipse', chipColor: 'secondary', chipText: 'text' },
        d: [['ellipse', -1.0, -1.1, 2.6, 2.6, 'soft'], ['ellipse', 1.75, 0.35, 0.4, 0.4, 'accent'], ['round', 10.4, 1.42, 2.2, 0.1, 'secondary']],
        t: [2.4, 0.3, 10.2, 1.05], b: [0.8, 1.85, 11.8, 4.8],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [['round', 9.2, 0.45, 3.7, 6.6, 'primary'], ['ellipse', 12.2, 6.2, 1.0, 1.0, 'accent'], ['frame', 0.55, 0.45, 8.3, 6.3, 'soft']],
        t: [9.5, 1.6, 3.1, 4.4], b: [0.9, 0.75, 7.6, 5.7], l: [10.6, 0.7, 0.9, 0.9], f: [1.7, 6.95, 7.1, 0.35],
      },
      D: {
        bg: 'bg', tc: 'onPrimary', img: 'end',
        d: [['ellipse', 7.6, -3.6, 8.6, 6.2, 'primary'], ['ellipse', 7.0, 0.5, 0.75, 0.75, 'accent'], ['ellipse', 6.2, 0.35, 0.4, 0.4, 'secondary'], ['ellipse', -1.6, 6.3, 3.0, 3.0, 'tint']],
        t: [9.2, 0.2, 3.8, 1.6], b: [0.8, 2.8, 11.75, 3.95],
      },
    },
    toc: {
      bg: 'tint', tc: 'primary', chip: 'round', chipColor: 'secondary', chipText: 'text',
      d: [['ellipse', -1.2, -1.2, 2.9, 2.9, 'soft'], ['round', 10.4, 1.42, 2.2, 0.1, 'accent']],
      t: [1.9, 0.3, 10.7, 1.05], b: [0.9, 1.9, 11.7, 4.75],
    },
    thanks: {
      bg: 'primary', tc: 'onPrimary', qc: 'soft',
      d: [['ellipse', -1.8, -1.8, 5.0, 5.0, 'secondary', 0.45], ['ellipse', 10.6, 4.4, 4.6, 4.6, 'secondary', 0.45], ['ellipse', 10.3, 4.6, 0.8, 0.8, 'accent'], ['round', 5.417, 4.3, 2.5, 0.1, 'accent']],
      t: [1.6, 2.1, 10.133, 2.0], q: [2.6, 4.6, 7.5, 0.9],
    },
  },

  {
    id: 'dark',
    name: 'داكن أنيق',
    fonts: { head: 'Times New Roman', body: 'Arial' },
    colors: {
      primary: '1D252E', secondary: '3A4653', accent: 'C8A96A', bg: '0F1418', tint: '161D24',
      text: 'F1ECE3', muted: 'A9B0B8', onPrimary: 'F8F4EC', soft: '4B5866',
    },
    cover: {
      bg: 'bg',
      d: [
        ['frame', 0.4, 0.4, 12.533, 6.7, 'accent'], ['rect', 0, 2.1, 13.333, 2.3, 'primary'],
        ['rect', 0, 2.1, 13.333, 0.03, 'accent'], ['rect', 0, 4.37, 13.333, 0.03, 'accent'],
      ],
      align: 'center', tc: 'accent', c: 'muted', strong: 'text',
      inst: [2.8, 0.65, 7.733, 1.3], logo: [0.8, 0.65, 1.25, 1.25],
      title: [1.1, 2.2, 11.133, 1.45], sub: [1.1, 3.68, 11.133, 0.6],
      names: [5.7, 4.75, 6.6, 2.1], sup: [1.0, 4.75, 4.3, 1.1], year: [1.0, 6.35, 4.3, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'accent', ta: 'center', img: 'end',
        d: [
          ['frame', 0.35, 0.35, 12.633, 6.8, 'accent'], ['diamond', 6.517, 1.5, 0.3, 0.3, 'accent'],
          ['rect', 4.1, 1.64, 2.2, 0.02, 'accent'], ['rect', 7.033, 1.64, 2.2, 0.02, 'accent'],
        ],
        t: [1.7, 0.5, 9.933, 0.95], b: [1.1, 2.0, 11.133, 4.6], n: [0.6, 6.7, 0.9, 0.35], f: [3.0, 6.7, 9.3, 0.35], l: [0.65, 0.55, 0.85, 0.85],
      },
      B: {
        bg: 'bg', tc: 'accent', img: 'start',
        cards: { as: 'rows', fill: 'primary', bar: 'accent', chip: 'diamond', chipColor: 'accent', chipText: 'bg' },
        d: [['rect', 12.7, 0.45, 0.05, 0.8, 'accent'], ['rect', 12.82, 0.45, 0.05, 0.8, 'accent']],
        t: [1.6, 0.3, 10.9, 1.05], b: [0.8, 1.7, 11.75, 4.95],
      },
      C: {
        bg: 'tint', tc: 'accent', ta: 'center', img: 'top',
        d: [
          ['rect', 2.9, 0, 7.533, 1.3, 'primary'], ['rect', 2.9, 1.28, 7.533, 0.03, 'accent'],
          ['diamond', 2.72, 1.115, 0.36, 0.36, 'accent'], ['diamond', 10.253, 1.115, 0.36, 0.36, 'accent'],
        ],
        t: [3.2, 0.1, 6.933, 1.1], b: [0.9, 1.8, 11.533, 4.9],
      },
      D: {
        bg: 'bg', tc: 'accent', img: 'end',
        d: [
          ['triBL', 0, 4.7, 2.8, 2.8, 'primary'], ['triTR', 10.9, 0, 2.433, 2.433, 'primary'],
          ['rect', 12.9, 0, 0.03, 7.5, 'accent'], ['rect', 13.02, 0, 0.03, 7.5, 'accent'],
        ],
        t: [1.6, 0.3, 11.0, 1.05], b: [1.5, 1.7, 11.1, 5.0],
      },
    },
    toc: {
      bg: 'bg', tc: 'accent', chip: 'ellipse', chipColor: 'accent', chipText: 'bg',
      d: [['rect', 0, 0, 13.333, 1.35, 'primary'], ['rect', 0, 1.35, 13.333, 0.03, 'accent']],
      t: [1.6, 0.15, 11.1, 1.05], b: [0.9, 1.85, 11.6, 4.8],
    },
    thanks: {
      bg: 'bg', tc: 'accent', qc: 'text',
      d: [['frame', 0.4, 0.4, 12.533, 6.7, 'accent'], ['rect', 0, 2.0, 13.333, 2.3, 'primary'], ['rect', 0, 2.0, 13.333, 0.03, 'accent'], ['rect', 0, 4.27, 13.333, 0.03, 'accent']],
      t: [1.4, 2.15, 10.5, 2.0], q: [1.4, 4.7, 10.5, 0.9],
    },
  },

  {
    id: 'warm',
    name: 'أكاديمي دافئ',
    fonts: { head: 'Times New Roman', body: 'Arial' },
    colors: {
      primary: '7A2E1D', secondary: 'B5651D', accent: 'D9A441', bg: 'FFFCF6', tint: 'F8EEDD',
      text: '3B2A20', muted: '755C4B', onPrimary: 'FFF9EE', soft: 'E6D2B5',
    },
    cover: {
      bg: 'tint',
      d: [
        ['rect', 0, 0, 13.333, 0.28, 'primary'], ['rect', 0, 0.28, 13.333, 0.08, 'accent'],
        ['rect', 0, 7.22, 13.333, 0.28, 'primary'], ['rect', 0, 7.14, 13.333, 0.08, 'accent'],
        ['rect', 12.35, 2.2, 0.1, 2.2, 'primary'],
      ],
      align: 'start', tc: 'primary', c: 'muted', strong: 'text',
      inst: [4.4, 0.65, 8.05, 1.3], logo: [0.9, 0.65, 1.35, 1.35],
      title: [1.0, 2.15, 11.1, 1.6], sub: [1.0, 3.78, 11.1, 0.62],
      names: [5.6, 4.8, 6.85, 2.15], sup: [0.9, 4.8, 4.3, 1.1], year: [0.9, 6.45, 4.3, 0.45],
    },
    variants: {
      A: {
        bg: 'tint', tc: 'primary', ta: 'center', img: 'end',
        d: [
          ['rect', 0, 0, 13.333, 0.2, 'primary'], ['rect', 0, 0.2, 13.333, 0.06, 'accent'],
          ['rect', 0, 7.3, 13.333, 0.2, 'primary'], ['rect', 0, 7.24, 13.333, 0.06, 'accent'],
          ['rect', 3.667, 1.55, 6.0, 0.02, 'primary'], ['rect', 4.667, 1.63, 4.0, 0.02, 'accent'],
        ],
        t: [1.7, 0.42, 9.933, 1.05], b: [1.0, 1.95, 11.333, 4.7], n: [0.5, 6.8, 0.9, 0.35], f: [3.2, 6.8, 9.4, 0.35], l: [0.6, 0.5, 0.85, 0.85],
      },
      B: {
        bg: 'bg', tc: 'primary', img: 'start',
        d: [
          ['rect', 12.1, 0, 0.8, 1.75, 'primary'], ['triTL', 12.1, 1.74, 0.4, 0.45, 'primary'], ['triTR', 12.5, 1.74, 0.4, 0.45, 'primary'],
          ['rect', 12.25, 0, 0.05, 1.75, 'accent'], ['rect', 0.9, 1.45, 10.95, 0.02, 'accent'],
        ],
        t: [1.6, 0.3, 10.2, 1.05], b: [0.9, 1.75, 10.95, 4.95],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', fc: 'soft', img: 'top',
        d: [['rect', 0, 5.7, 13.333, 1.8, 'primary'], ['rect', 0, 5.6, 13.333, 0.07, 'accent']],
        t: [1.7, 5.8, 10.9, 1.05], b: [0.9, 0.6, 11.533, 4.8], l: [0.5, 5.95, 0.85, 0.85],
      },
      D: {
        bg: 'tint', tc: 'primary', img: 'end',
        cards: { as: 'cols', fill: 'bg', line: 'soft', bar: 'primary', chip: 'ellipse', chipColor: 'primary', chipText: 'onPrimary' },
        d: [['rect', 0.8, 1.45, 11.75, 0.05, 'secondary']],
        t: [1.6, 0.3, 10.95, 1.05], b: [0.8, 1.85, 11.75, 4.8], f: [3.0, 6.95, 9.55, 0.35],
      },
    },
    toc: {
      bg: 'tint', tc: 'primary', chip: 'rect', chipColor: 'primary', chipText: 'onPrimary',
      d: [['rect', 0, 0, 13.333, 0.18, 'primary'], ['rect', 0.8, 1.48, 11.75, 0.05, 'accent']],
      t: [1.6, 0.38, 10.95, 1.0], b: [0.8, 1.9, 11.75, 4.75],
    },
    thanks: {
      bg: 'primary', tc: 'onPrimary', qc: 'soft',
      d: [['frame', 0.45, 0.45, 12.433, 6.6, 'accent'], ['frame', 0.6, 0.6, 12.133, 6.3, 'accent'], ['rect', 5.17, 4.3, 3.0, 0.06, 'accent']],
      t: [1.4, 2.1, 10.5, 2.0], q: [1.4, 4.6, 10.5, 0.9],
    },
  },

  {
    id: 'shapes',
    name: 'أشكال ملوّنة',
    fonts: { head: 'Tahoma', body: 'Tahoma' },
    colors: {
      primary: '3B1F7A', secondary: 'FF6F61', accent: 'FFC83D', bg: 'FFFFFF', tint: 'F5F1FC',
      text: '231942', muted: '5E5577', onPrimary: 'FFFFFF', soft: 'D8CCF3',
    },
    cover: {
      bg: 'bg',
      d: mosaic(0, 1.875, 2, 4),
      align: 'start', tc: 'primary', c: 'muted', strong: 'text',
      inst: [5.8, 0.45, 6.8, 1.25], logo: [4.2, 0.45, 1.3, 1.3],
      title: [4.3, 1.95, 8.3, 1.8], sub: [4.3, 3.8, 8.3, 0.65],
      names: [7.4, 4.75, 5.2, 2.3], sup: [4.2, 4.75, 3.0, 1.2], year: [4.2, 6.5, 3.0, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', img: 'end',
        d: mosaic(12.396, 0.9375, 1, 8),
        t: [1.6, 0.3, 10.5, 1.05], b: [0.7, 1.7, 11.4, 5.0], f: [3.2, 6.95, 8.9, 0.35],
      },
      B: {
        bg: 'primary', tc: 'accent', bc: 'onPrimary', fc: 'soft', img: 'start',
        d: [['ellipse', -1.3, 5.7, 3.0, 3.0, 'secondary'], ['triTR', 11.833, 0, 1.5, 1.5, 'accent'], ['rect', 1.75, 6.75, 0.75, 0.75, 'accent']],
        t: [1.6, 0.3, 10.2, 1.05], b: [1.5, 1.8, 11.0, 4.75], n: [2.7, 6.95, 0.9, 0.35], f: [4.2, 6.95, 8.3, 0.35],
      },
      C: {
        bg: 'bg', tc: 'primary', img: 'top',
        d: [['rect', 9.4, 0, 3.933, 7.5, 'accent'], ['triBR', 11.083, 5.25, 2.25, 2.25, 'primary'], ['ellipse', 9.0, 0.4, 0.8, 0.8, 'secondary']],
        t: [9.75, 1.5, 3.2, 3.6], b: [0.8, 0.8, 8.0, 5.9], l: [11.9, 0.4, 0.95, 0.95], f: [1.7, 6.95, 7.2, 0.35],
      },
      D: {
        bg: 'tint', tc: 'primary', img: 'end',
        cards: { as: 'cols', fill: 'bg', bar: 'secondary', chip: 'rect', chipColor: 'accent', chipText: 'primary' },
        d: [['ellipse', 12.2, 0.45, 0.75, 0.75, 'secondary'], ['triBL', 0, 6.0, 1.5, 1.5, 'accent']],
        t: [1.6, 0.3, 10.3, 1.05], b: [0.8, 1.7, 11.75, 4.9], n: [1.7, 6.95, 0.9, 0.35],
      },
    },
    toc: {
      bg: 'bg', tc: 'primary', chip: 'rect', chipColor: 'accent', chipText: 'primary',
      d: mosaic(0, 1.25, 1, 6),
      t: [2.8, 0.3, 9.8, 1.05], b: [1.8, 1.75, 10.8, 4.95], n: [1.5, 6.95, 0.9, 0.35], l: [1.6, 0.4, 0.85, 0.85],
    },
    thanks: {
      bg: 'accent', tc: 'primary', qc: 'text',
      d: [...mosaic(0, 1.25, 1, 6), ...mosaic(12.083, 1.25, 1, 6)],
      t: [1.8, 2.1, 9.733, 2.0], q: [1.8, 4.5, 9.733, 0.9],
    },
  },

  {
    id: 'slant',
    name: 'مائل جريء',
    fonts: { head: 'Arial', body: 'Arial' },
    colors: {
      primary: '16181D', secondary: '5B616E', accent: 'D7263D', bg: 'FFFFFF', tint: 'F0F1F4',
      text: '1B1D22', muted: '5A606B', onPrimary: 'FFFFFF', soft: 'C9CDD5',
    },
    cover: {
      bg: 'primary',
      d: [['triBL', 0, 1.2, 6.9, 6.3, 'secondary', 0.6], ['triBL', 0, 1.9, 6.1, 5.6, 'accent'], ['slantR', 9.3, 4.5, 0.8, 0.16, 'accent'], ['slantR', 10.2, 4.5, 2.3, 0.16, 'accent']],
      align: 'start', tc: 'onPrimary', c: 'soft', strong: 'onPrimary', supC: 'onPrimary',
      inst: [4.2, 0.45, 8.3, 1.2], logo: [0.8, 0.35, 1.3, 1.3],
      title: [3.2, 1.9, 9.3, 1.65], sub: [4.2, 3.65, 8.3, 0.65],
      names: [6.9, 4.9, 5.6, 2.1], sup: [0.4, 5.3, 3.5, 1.1], year: [0.4, 6.6, 3.5, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'onPrimary', img: 'end',
        d: [['triTR', 3.7, 0, 1.35, 1.35, 'accent'], ['rect', 5.04, 0, 8.293, 1.35, 'primary'], ['triTR', 4.1, 0, 1.35, 1.35, 'primary']],
        t: [5.6, 0.15, 7.1, 1.05], b: [0.7, 1.75, 11.95, 4.95],
      },
      B: {
        bg: 'bg', tc: 'primary', img: 'start',
        cards: { as: 'rows', fill: 'tint', chip: 'slantR', chipColor: 'accent', chipText: 'onPrimary' },
        d: [['triTR', 11.933, 0, 1.4, 1.4, 'accent'], ['triTR', 12.433, 0, 0.9, 0.9, 'primary'], ['rect', 1.6, 1.42, 10.2, 0.04, 'primary']],
        t: [1.6, 0.3, 10.2, 1.05], b: [0.8, 1.75, 11.75, 4.9],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [['triBR', 8.5, 0, 1.5, 7.5, 'primary'], ['rect', 9.99, 0, 3.343, 7.5, 'accent'], ['triBR', 8.9, 0, 1.1, 7.5, 'accent']],
        t: [9.95, 1.6, 3.1, 4.2], b: [0.7, 0.8, 7.8, 5.8], l: [11.2, 0.4, 0.95, 0.95], f: [1.7, 6.95, 6.7, 0.35],
      },
      D: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'soft', img: 'end',
        d: [['slantR', 12.3, 0.45, 0.5, 0.8, 'accent'], ['slantR', 11.9, 0.45, 0.5, 0.8, 'secondary'], ['triBL', 0, 5.5, 2.0, 2.0, 'accent']],
        t: [1.6, 0.3, 10.1, 1.05], b: [1.4, 1.75, 11.2, 4.9], n: [2.2, 6.95, 0.9, 0.35], f: [3.8, 6.95, 8.8, 0.35],
      },
    },
    toc: {
      bg: 'tint', tc: 'onPrimary', chip: 'slantR', chipColor: 'accent', chipText: 'onPrimary',
      d: [['rect', 5.04, 0, 8.293, 1.35, 'primary'], ['triTR', 3.7, 0, 1.35, 1.35, 'primary']],
      t: [5.3, 0.15, 7.4, 1.05], b: [0.9, 1.85, 11.6, 4.8],
    },
    thanks: {
      bg: 'primary', tc: 'onPrimary', qc: 'soft',
      d: [['triBL', 0, 2.5, 5.0, 5.0, 'accent'], ['triTR', 8.333, 0, 5.0, 5.0, 'accent'], ['triBL', 0, 4.3, 3.2, 3.2, 'secondary', 0.6], ['triTR', 10.133, 0, 3.2, 3.2, 'secondary', 0.6]],
      t: [3.0, 2.3, 7.333, 1.8], q: [3.6, 4.4, 6.133, 0.9],
    },
  },

  {
    id: 'cells',
    name: 'خلايا تقنية',
    fonts: { head: 'Tahoma', body: 'Tahoma' },
    colors: {
      primary: '14294F', secondary: '1F4480', accent: '2ED3EA', bg: '0A1226', tint: '101B36',
      text: 'E8F1FF', muted: '9DB2D3', onPrimary: 'F2F8FF', soft: '2F5A99',
    },
    cover: {
      bg: 'bg',
      d: [
        ['hex', 0.4, 2.0, 2.2, 1.9, 'primary'], ['hex', 2.15, 3.0, 2.2, 1.9, 'secondary'], ['hex', 0.4, 4.0, 2.2, 1.9, 'accent'],
        ['hex', -1.35, 3.0, 2.2, 1.9, 'secondary'], ['hex', -1.35, 5.0, 2.2, 1.9, 'primary'], ['hex', 2.15, 1.0, 2.2, 1.9, 'primary', 0.6], ['hex', 2.15, 5.0, 2.2, 1.9, 'primary'],
        ['hex', 0.4, 6.0, 2.2, 1.9, 'soft'],
        ['rect', 10.2, 4.45, 2.3, 0.05, 'accent'],
      ],
      align: 'start', tc: 'onPrimary', c: 'muted', strong: 'text',
      inst: [4.8, 0.45, 7.7, 1.25], logo: [0.6, 0.4, 1.3, 1.3],
      title: [4.7, 1.95, 7.8, 1.65], sub: [4.7, 3.65, 7.8, 0.65],
      names: [7.6, 4.75, 4.9, 2.3], sup: [4.6, 4.75, 2.9, 1.2], year: [4.6, 6.5, 2.9, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'accent', img: 'end',
        d: [['hex', 12.0, 0.4, 1.0, 0.87, 'accent'], ['hex', 12.8, 0.86, 1.0, 0.87, 'secondary'], ['rect', 1.6, 1.42, 10.2, 0.03, 'soft'], ['hex', -0.6, 6.0, 1.5, 1.3, 'primary'], ['hex', 0.6, 6.7, 1.5, 1.3, 'secondary']],
        t: [1.6, 0.3, 10.2, 1.05], b: [1.0, 1.75, 11.5, 4.95], n: [2.2, 6.95, 0.9, 0.35], f: [3.8, 6.95, 8.7, 0.35],
      },
      B: {
        bg: 'tint', tc: 'onPrimary', img: 'start',
        cards: { as: 'grid', fill: 'primary', line: 'soft', chip: 'hex', chipColor: 'accent', chipText: 'bg' },
        d: [['rect', 0, 0, 13.333, 0.12, 'accent']],
        t: [1.6, 0.35, 10.95, 1.05], b: [0.8, 1.7, 11.75, 4.95],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [['hex', 8.75, 1.5, 4.9, 4.3, 'secondary'], ['hex', 11.6, 5.4, 1.5, 1.3, 'accent'], ['hex', 8.9, 0.4, 1.2, 1.04, 'primary']],
        t: [9.75, 2.0, 2.9, 3.3], b: [0.7, 0.8, 7.8, 5.9], l: [11.9, 0.4, 0.9, 0.9], f: [1.7, 6.95, 6.8, 0.35],
      },
      D: {
        bg: 'bg', tc: 'accent', ta: 'center', img: 'end',
        cards: { as: 'cols', fill: 'tint', line: 'soft', bar: 'accent', chip: 'hex', chipColor: 'secondary', chipText: 'onPrimary' },
        d: [['rect', 0, 1.52, 5.9, 0.03, 'soft'], ['rect', 7.433, 1.52, 5.9, 0.03, 'soft'], ['hex', 6.417, 1.33, 0.5, 0.43, 'accent']],
        t: [1.6, 0.25, 10.133, 1.0], b: [0.8, 2.0, 11.75, 4.7],
      },
    },
    toc: {
      bg: 'bg', tc: 'accent', chip: 'hex', chipColor: 'accent', chipText: 'bg',
      d: [['hex', -0.9, 5.6, 2.2, 1.9, 'primary'], ['hex', 0.85, 6.6, 2.2, 1.9, 'secondary'], ['rect', 1.6, 1.42, 11.0, 0.03, 'soft']],
      t: [1.6, 0.3, 11.0, 1.05], b: [0.9, 1.75, 11.7, 4.7], n: [3.2, 6.95, 0.9, 0.35],
    },
    thanks: {
      bg: 'bg', tc: 'onPrimary', qc: 'muted',
      d: [
        ['hex', 3.067, 0.65, 7.2, 6.2, 'primary'], ['hex', 0.6, 4.6, 2.2, 1.9, 'accent'], ['hex', -1.15, 3.6, 2.2, 1.9, 'secondary'],
        ['hex', 10.5, 1.0, 2.2, 1.9, 'accent'], ['hex', 12.25, 2.0, 2.2, 1.9, 'secondary'],
      ],
      t: [4.4, 2.1, 4.533, 1.9], q: [4.6, 4.2, 4.133, 0.9],
    },
  },

  {
    id: 'nature',
    name: 'تلال خضراء',
    fonts: { head: 'Arial', body: 'Arial' },
    colors: {
      primary: '1F4D2B', secondary: '7DB37A', accent: 'E9A23B', bg: 'FBFDF6', tint: 'EDF5E1',
      text: '1E2F22', muted: '4F6653', onPrimary: 'FFFFFF', soft: 'CBE0B8',
    },
    cover: {
      bg: 'tint',
      d: [['ellipse', 2.7, 0.55, 1.15, 1.15, 'accent'], ['ellipse', 5.5, 3.95, 13.0, 6.0, 'soft'], ['ellipse', -6.0, 4.15, 13.0, 6.0, 'secondary'], ['ellipse', -5.0, 4.6, 23.333, 9.0, 'primary']],
      align: 'start', tc: 'primary', c: 'muted', strong: 'onPrimary', namesC: 'soft', supC: 'soft',
      inst: [4.4, 0.4, 8.1, 1.15], logo: [0.8, 0.45, 1.3, 1.3],
      title: [1.2, 1.65, 11.3, 1.5], sub: [1.2, 3.2, 11.3, 0.6],
      names: [5.6, 5.3, 6.8, 1.95], sup: [0.9, 5.3, 4.3, 1.1], year: [0.9, 6.6, 4.3, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', fc: 'text', img: 'end',
        d: [['ellipse', -3.0, 6.35, 11.0, 4.0, 'soft'], ['ellipse', 5.5, 6.5, 11.0, 4.0, 'secondary'], ['ellipse', 12.1, 0.4, 0.8, 0.8, 'accent']],
        t: [1.6, 0.3, 10.3, 1.05], b: [0.8, 1.6, 11.6, 4.65],
      },
      B: {
        bg: 'bg', tc: 'onPrimary', img: 'start',
        cards: { as: 'rows', fill: 'tint', round: true, chip: 'ellipse', chipColor: 'secondary', chipText: 'text' },
        d: [['ellipse', -2.0, -3.2, 17.333, 4.65, 'primary'], ['ellipse', 0.7, 6.95, 0.3, 0.3, 'tint']],
        t: [2.2, 0.05, 8.933, 1.05], b: [0.8, 1.8, 11.75, 4.85],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [['ellipse', 8.6, -1.6, 7.6, 10.7, 'secondary'], ['ellipse', 9.0, -1.5, 7.5, 10.5, 'primary'], ['ellipse', 8.6, 5.9, 0.9, 0.9, 'accent']],
        t: [9.95, 1.7, 3.0, 4.1], b: [0.7, 0.8, 7.75, 5.9], l: [11.3, 0.4, 0.95, 0.95], f: [1.7, 6.95, 6.7, 0.35],
      },
      D: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'soft', img: 'end',
        d: [['ellipse', 9.8, -1.9, 5.2, 3.5, 'secondary', 0.35], ['ellipse', -2.2, 6.1, 5.0, 3.2, 'secondary', 0.5], ['ellipse', 0.4, 5.9, 0.4, 0.4, 'accent']],
        t: [1.6, 0.3, 11.0, 1.05], b: [1.3, 1.75, 11.3, 4.9], f: [3.2, 6.95, 9.4, 0.35],
      },
    },
    toc: {
      bg: 'tint', tc: 'primary', chip: 'ellipse', chipColor: 'secondary', chipText: 'text',
      d: [['ellipse', -4.0, 6.75, 21.333, 4.0, 'soft'], ['ellipse', 12.1, 0.4, 0.8, 0.8, 'accent']],
      t: [1.6, 0.3, 10.3, 1.05], b: [0.9, 1.7, 11.5, 4.9],
    },
    thanks: {
      bg: 'tint', tc: 'primary', qc: 'onPrimary',
      d: [['ellipse', 5.917, 0.5, 1.5, 1.5, 'accent'], ['ellipse', 5.5, 3.9, 13.0, 6.0, 'soft'], ['ellipse', -6.0, 4.0, 13.0, 6.0, 'secondary'], ['ellipse', -5.0, 4.5, 23.333, 9.0, 'primary']],
      t: [1.4, 2.1, 10.533, 1.7], q: [1.4, 5.1, 10.533, 0.9],
    },
  },

  {
    id: 'khatam',
    name: 'زخرفة إسلامية',
    fonts: { head: 'Times New Roman', body: 'Arial' },
    colors: {
      primary: '0D4D43', secondary: '1B7F6B', accent: 'C9A24B', bg: 'FFFDF7', tint: 'F3EEDF',
      text: '22302C', muted: '5D6A63', onPrimary: 'FFFDF5', soft: 'D9CFAF',
    },
    cover: {
      bg: 'primary',
      d: [
        ['star', 3.417, 0.5, 6.5, 6.5, 'secondary', 0.4], ['star', 4.417, 1.5, 4.5, 4.5, 'primary', 0.7],
        ...stars(0.12, 0.42, 'accent'), ...stars(6.96, 0.42, 'accent'),
        ['rect', 0, 0.62, 13.333, 0.03, 'accent'], ['rect', 0, 6.85, 13.333, 0.03, 'accent'],
      ],
      align: 'center', tc: 'onPrimary', c: 'soft', strong: 'onPrimary',
      inst: [2.8, 0.8, 7.733, 1.2], logo: [0.8, 0.85, 1.25, 1.25],
      title: [1.1, 2.1, 11.133, 1.5], sub: [1.1, 3.65, 11.133, 0.6],
      names: [5.7, 4.6, 6.6, 2.1], sup: [1.0, 4.6, 4.3, 1.1], year: [1.0, 6.2, 4.3, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', ta: 'center', img: 'end',
        d: [['rect', 0, 1.52, 13.333, 0.02, 'accent'], ...stars(1.36, 0.34, 'accent')],
        t: [1.6, 0.2, 10.133, 1.05], b: [1.0, 2.0, 11.333, 4.7],
      },
      B: {
        bg: 'bg', tc: 'primary', img: 'start',
        d: [
          ['rect', 12.283, 0, 1.05, 7.5, 'primary'], ['rect', 12.2, 0, 0.04, 7.5, 'accent'],
          ...Array.from({ length: 7 }, (_, i) => ['star', 12.428, 0.16 + i * 1.07, 0.76, 0.76, i % 2 ? 'secondary' : 'accent']),
        ],
        t: [1.6, 0.3, 10.3, 1.05], b: [0.7, 1.7, 11.2, 5.0], f: [3.2, 6.95, 8.7, 0.35],
      },
      C: {
        bg: 'tint', tc: 'onPrimary', img: 'top',
        d: [['star', 8.35, 0.95, 5.6, 5.6, 'accent'], ['star', 8.5, 1.1, 5.3, 5.3, 'primary']],
        t: [9.6, 2.2, 3.1, 3.1], b: [0.7, 0.8, 7.6, 5.9], l: [8.5, 0.35, 0.85, 0.85], f: [1.7, 6.95, 6.6, 0.35],
      },
      D: {
        bg: 'tint', tc: 'primary', img: 'end',
        cards: { as: 'grid', fill: 'bg', line: 'accent', chip: 'star', chipColor: 'primary', chipText: 'onPrimary' },
        d: [['star', 12.15, 0.4, 0.85, 0.85, 'accent'], ['rect', 1.6, 1.42, 10.4, 0.03, 'accent']],
        t: [1.6, 0.3, 10.4, 1.05], b: [0.8, 1.75, 11.75, 4.9],
      },
    },
    toc: {
      bg: 'bg', tc: 'onPrimary', chip: 'star', chipColor: 'primary', chipText: 'onPrimary',
      d: [['rect', 0, 0, 13.333, 1.35, 'primary'], ['star', 11.95, 0.2, 0.95, 0.95, 'accent'], ['rect', 0, 1.42, 13.333, 0.03, 'accent']],
      t: [1.6, 0.15, 10.1, 1.05], b: [0.9, 1.85, 11.6, 4.8],
    },
    thanks: {
      bg: 'primary', tc: 'onPrimary', qc: 'soft',
      d: [['star', 2.917, 0, 7.5, 7.5, 'secondary', 0.4], ...stars(0.12, 0.42, 'accent'), ...stars(6.96, 0.42, 'accent'), ['star', 6.442, 4.15, 0.45, 0.45, 'accent']],
      t: [1.4, 2.0, 10.533, 1.9], q: [1.4, 4.75, 10.533, 0.9],
    },
  },

  {
    id: 'notebook',
    name: 'دفتر ملاحظات',
    fonts: { head: 'Tahoma', body: 'Tahoma' },
    colors: {
      primary: '22408F', secondary: '7FA6E8', accent: 'E4572E', bg: 'FFFDF5', tint: 'FFF0B3',
      text: '22252E', muted: '565B6B', onPrimary: 'FFFFFF', soft: 'CFE0F5',
    },
    cover: {
      bg: 'primary',
      d: [
        ['rect', 0.9, 0.75, 10.7, 6.1, 'bg'], ['rect', 1.3, 4.35, 9.9, 0.03, 'accent'], ['rect', 12.0, 0, 0.03, 7.5, 'secondary'],
        ...rings(12.45),
      ],
      align: 'center', tc: 'primary', c: 'muted', strong: 'text',
      inst: [3.0, 0.95, 6.5, 1.2], logo: [1.3, 1.0, 1.2, 1.2],
      title: [1.3, 2.2, 9.9, 1.4], sub: [1.3, 3.65, 9.9, 0.55],
      names: [5.5, 4.55, 5.7, 2.15], sup: [1.3, 4.55, 4.0, 1.1], year: [1.3, 6.15, 4.0, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', img: 'end',
        d: [...Array.from({ length: 12 }, (_, i) => ['rect', 0, 1.5 + i * 0.5, 13.333, 0.012, 'soft']), ['rect', 12.1, 0, 0.03, 7.5, 'accent'], ...rings(12.5, 'soft')],
        t: [1.6, 0.35, 10.3, 1.05], b: [0.8, 1.7, 11.0, 5.0], f: [3.2, 6.95, 8.6, 0.35],
      },
      B: {
        bg: 'soft', tc: 'primary', fc: 'text', img: 'start',
        cards: { as: 'cols', fill: 'tint', tape: 'accent', chipText: 'primary' },
        d: [['rect', 10.6, 1.35, 2.0, 0.08, 'accent']],
        t: [1.6, 0.25, 11.0, 1.05], b: [0.8, 1.95, 11.75, 4.6],
      },
      C: {
        bg: 'bg', tc: 'primary', img: 'top',
        d: [['rect', 9.45, 0.85, 3.4, 5.5, 'soft'], ['rect', 9.35, 0.75, 3.4, 5.5, 'tint'], ['rect', 10.45, 0.55, 1.2, 0.4, 'accent', 0.75], ['frame', 0.5, 0.5, 8.4, 6.25, 'secondary']],
        t: [9.55, 1.2, 3.0, 4.7], b: [0.8, 0.75, 7.8, 5.75], l: [0.6, 6.0, 0.01, 0.01], f: [1.7, 6.95, 7.2, 0.35],
      },
      D: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'soft', img: 'end',
        d: [...Array.from({ length: 25 }, (_, i) => ['rect', i * 0.5333, 0, 0.008, 7.5, 'secondary', 0.25]), ...Array.from({ length: 14 }, (_, i) => ['rect', 0, i * 0.5333, 13.333, 0.008, 'secondary', 0.25]), ['rect', 9.8, 1.4, 2.8, 0.1, 'accent']],
        t: [1.6, 0.3, 11.0, 1.05], b: [1.2, 1.8, 11.4, 4.9],
      },
    },
    toc: {
      bg: 'bg', tc: 'primary', chip: 'rect', chipColor: 'tint', chipText: 'primary',
      d: [...Array.from({ length: 12 }, (_, i) => ['rect', 0, 1.5 + i * 0.5, 13.333, 0.012, 'soft']), ['rect', 12.1, 0, 0.03, 7.5, 'accent'], ...rings(12.5, 'soft')],
      t: [1.6, 0.35, 10.3, 1.05], b: [0.8, 1.75, 11.1, 4.9], f: [3.2, 6.95, 8.6, 0.35],
    },
    thanks: {
      bg: 'primary', tc: 'primary', qc: 'text',
      d: [['rect', 3.05, 1.45, 7.4, 4.8, 'secondary'], ['rect', 2.9, 1.3, 7.4, 4.8, 'tint'], ['rect', 5.8, 1.05, 1.7, 0.5, 'accent', 0.8]],
      t: [3.2, 1.9, 6.8, 2.0], q: [3.2, 4.3, 6.8, 0.9],
    },
  },

  {
    id: 'circuit',
    name: 'لوحة إلكترونية',
    fonts: { head: 'Tahoma', body: 'Tahoma' },
    colors: {
      primary: '14532F', secondary: '2E9E63', accent: 'F2B632', bg: '08210F', tint: '0F3119',
      text: 'E9F7EE', muted: 'A6C9B2', onPrimary: 'F5FFF8', soft: '2C6B43',
    },
    cover: {
      bg: 'bg',
      d: [
        ...[0, 1, 2, 3, 4].flatMap((i) => trace(3.7, 3.03 + i * 0.4, [0.9, 1.5, 0.6, 1.5, 0.9][i], 'soft')),
        ...[0, 2, 4].flatMap((i) => trace(0.9, 3.03 + i * 0.4, [-0.7, 0, -0.45, 0, -0.7][i], 'soft')),
        ['rect', 1.67, 0, 0.05, 2.3, 'soft'], ['rect', 2.47, 0.0, 0.05, 2.3, 'soft'], ['rect', 1.67, 5.4, 0.05, 2.1, 'soft'], ['rect', 2.47, 5.4, 0.05, 2.1, 'soft'],
        ...chip(1.05, 2.6, 2.5, 'primary', 'accent'),
        ['rect', 10.0, 4.42, 2.5, 0.06, 'accent'],
      ],
      align: 'start', tc: 'onPrimary', c: 'muted', strong: 'text',
      inst: [5.4, 0.45, 7.1, 1.25], logo: [1.65, 3.2, 1.3, 1.3],
      title: [5.4, 1.95, 7.1, 1.65], sub: [5.4, 3.65, 7.1, 0.65],
      names: [8.0, 4.75, 4.5, 2.3], sup: [5.0, 4.95, 2.8, 1.2], year: [5.0, 6.5, 2.8, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'onPrimary', img: 'end',
        d: [...chip(11.85, 0.45, 0.8, 'primary', 'accent'), ...trace(11.5, 1.5, -9.8, 'accent'), ['rect', 0, 7.42, 13.333, 0.08, 'secondary']],
        t: [1.6, 0.3, 9.9, 1.05], b: [0.9, 1.8, 11.7, 4.9],
      },
      B: {
        bg: 'tint', tc: 'accent', img: 'start',
        cards: { as: 'grid', fill: 'bg', line: 'secondary', chip: 'rect', chipColor: 'accent', chipText: 'bg' },
        d: [...trace(13.333, 0.55, -0.9, 'secondary'), ...trace(13.333, 0.85, -0.5, 'accent'), ...trace(13.333, 1.15, -0.9, 'secondary')],
        t: [1.6, 0.3, 10.6, 1.05], b: [0.8, 1.7, 11.75, 4.95],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [...chip(9.3, 1.75, 3.4, 'primary', 'accent').slice(0, -1), ['rect', 10.98, 5.69, 0.05, 1.81, 'secondary'], ['rect', 10.98, 0, 0.05, 1.21, 'secondary']],
        t: [9.55, 2.0, 2.9, 2.9], b: [0.7, 0.8, 7.7, 5.9], f: [1.7, 6.95, 6.9, 0.35],
      },
      D: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'onPrimary', img: 'end',
        d: [['rect', 12.85, 0, 0.483, 7.5, 'bg'], ...Array.from({ length: 12 }, (_, i) => ['rect', 12.75, 0.25 + i * 0.6, 0.35, 0.3, 'accent']), ['rect', 1.6, 1.42, 10.8, 0.04, 'accent']],
        t: [1.6, 0.3, 10.8, 1.05], b: [1.0, 1.8, 11.3, 4.9], f: [3.2, 6.95, 9.1, 0.35],
      },
    },
    toc: {
      bg: 'bg', tc: 'accent', chip: 'rect', chipColor: 'accent', chipText: 'bg',
      d: [...trace(13.333, 1.45, -11.7, 'secondary'), ['rect', 0, 7.42, 13.333, 0.08, 'accent']],
      t: [1.6, 0.3, 10.95, 1.05], b: [0.9, 1.85, 11.6, 4.8],
    },
    thanks: {
      bg: 'bg', tc: 'onPrimary', qc: 'muted',
      d: [
        ...[0, 1, 2, 3, 4].flatMap((i) => [...trace(2.2, 1.6 + i * 1.02, [-1.6, -0.9, -2.0, -0.9, -1.6][i], 'secondary'), ...trace(11.1, 1.6 + i * 1.02, [1.6, 0.9, 2.0, 0.9, 1.6][i], 'secondary')]),
        ['rect', 2.2, 1.2, 8.933, 5.0, 'primary'], ['frame', 2.45, 1.45, 8.433, 4.5, 'accent'],
      ],
      t: [2.7, 1.9, 7.933, 2.0], q: [2.7, 4.2, 7.933, 0.9],
    },
  },

  {
    id: 'medical',
    name: 'طبي هادئ',
    fonts: { head: 'Arial', body: 'Arial' },
    colors: {
      primary: '08566D', secondary: '55B5C8', accent: 'E4572E', bg: 'FFFFFF', tint: 'E9F5F8',
      text: '14303A', muted: '48626C', onPrimary: 'FFFFFF', soft: 'BFE1E9',
    },
    cover: {
      bg: 'bg',
      d: [['rect', 0, 0, 4.4, 7.5, 'primary'], ...cross(-0.9, 3.7, 4.8, 'secondary', 0.35), ...cross(2.95, 2.5, 1.0, 'onPrimary'), ['rect', 4.4, 0, 0.1, 7.5, 'accent']],
      align: 'start', tc: 'primary', c: 'muted', strong: 'text',
      inst: [5.2, 0.45, 7.3, 1.25], logo: [0.6, 0.55, 1.4, 1.4],
      title: [5.1, 1.95, 7.4, 1.75], sub: [5.1, 3.75, 7.4, 0.65],
      names: [8.0, 4.75, 4.5, 2.3], sup: [5.1, 4.75, 2.8, 1.2], year: [5.1, 6.5, 2.8, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', img: 'end',
        d: [...cross(11.85, 0.42, 0.8, 'accent'), ['rect', 1.6, 1.42, 9.95, 0.04, 'secondary'], ['rect', 0, 7.38, 13.333, 0.12, 'primary']],
        t: [1.6, 0.3, 9.95, 1.05], b: [0.8, 1.75, 11.85, 4.9],
      },
      B: {
        bg: 'tint', tc: 'onPrimary', img: 'start',
        cards: { as: 'rows', fill: 'bg', round: true, bar: 'secondary', chip: 'ellipse', chipColor: 'primary', chipText: 'onPrimary' },
        d: [['round', 4.6, 0.35, 8.1, 0.98, 'primary'], ...cross(3.8, 0.58, 0.5, 'accent')],
        t: [4.9, 0.35, 7.5, 0.98], b: [0.8, 1.75, 11.9, 4.85],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [['round', 9.3, 0.5, 3.55, 6.45, 'primary'], ...cross(10.475, 5.3, 1.2, 'secondary', 0.6)],
        t: [9.6, 1.6, 2.95, 3.5], b: [0.7, 0.8, 8.1, 5.9], l: [10.6, 0.7, 0.9, 0.9], f: [1.7, 6.95, 7.1, 0.35],
      },
      D: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'onPrimary', img: 'end',
        d: [...cross(10.6, -1.3, 3.6, 'secondary', 0.25), ...cross(-1.0, 5.2, 3.0, 'secondary', 0.25), ['rect', 10.4, 1.42, 2.1, 0.07, 'soft']],
        t: [1.6, 0.3, 10.9, 1.05], b: [1.2, 1.8, 11.3, 4.9], n: [2.2, 6.95, 0.9, 0.35], f: [3.6, 6.95, 9.0, 0.35],
      },
    },
    toc: {
      bg: 'tint', tc: 'primary', chip: 'ellipse', chipColor: 'primary', chipText: 'onPrimary',
      d: [['rect', 0, 0, 0.35, 7.5, 'primary'], ...cross(11.85, 0.42, 0.8, 'accent'), ['rect', 1.6, 1.42, 9.95, 0.04, 'secondary']],
      t: [1.6, 0.3, 9.95, 1.05], b: [0.9, 1.8, 11.6, 4.8],
    },
    thanks: {
      bg: 'primary', tc: 'onPrimary', qc: 'soft',
      d: [...cross(3.867, 0.95, 5.6, 'secondary', 0.25), ...cross(1.0, 5.4, 1.1, 'soft', 0.5), ...cross(11.3, 0.9, 1.1, 'soft', 0.5)],
      t: [1.4, 2.1, 10.533, 2.0], q: [1.4, 4.5, 10.533, 0.9],
    },
  },

  {
    id: 'chart',
    name: 'بيانات وأعمدة',
    fonts: { head: 'Arial', body: 'Arial' },
    colors: {
      primary: '1B2A6B', secondary: '3F7AE0', accent: '14B8A0', bg: 'FFFFFF', tint: 'EDF2FD',
      text: '1A2140', muted: '515D86', onPrimary: 'FFFFFF', soft: 'C4D4F5',
    },
    cover: {
      bg: 'tint',
      d: [
        ...[1.5, 3.0, 4.5, 6.0].map((y) => ['rect', 0.5, y, 4.3, 0.015, 'soft']),
        ...columns(0.6, 7.5, 0.62, [2.2, 3.1, 2.7, 4.3, 5.4], ['primary', 'secondary', 'accent']),
        ['rect', 5.3, 4.5, 7.2, 0.03, 'soft'],
      ],
      align: 'start', tc: 'primary', c: 'muted', strong: 'text',
      inst: [5.3, 0.45, 7.2, 1.25], logo: [0.6, 0.4, 1.3, 1.3],
      title: [5.3, 1.95, 7.2, 1.7], sub: [5.3, 3.7, 7.2, 0.65],
      names: [8.2, 4.75, 4.3, 2.3], sup: [5.3, 4.75, 2.8, 1.2], year: [5.3, 6.5, 2.8, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', img: 'end',
        d: [...columns(11.75, 1.38, 0.2, [0.35, 0.6, 0.48, 0.95], ['primary', 'secondary', 'accent']), ['rect', 0.8, 1.42, 11.95, 0.05, 'primary']],
        t: [1.6, 0.25, 9.9, 1.05], b: [0.8, 1.8, 11.9, 4.9],
      },
      B: {
        bg: 'tint', tc: 'primary', img: 'start',
        cards: { as: 'cols', fill: 'bg', bar: 'accent', chip: 'rect', chipColor: 'secondary', chipText: 'bg' },
        d: [['rect', 0, 6.85, 13.333, 0.65, 'bg'], ['rect', 0, 6.83, 13.333, 0.03, 'secondary'], ['rect', 12.75, 0.45, 0.14, 0.75, 'accent'], ['rect', 12.95, 0.45, 0.14, 0.75, 'secondary']],
        t: [1.6, 0.3, 10.95, 1.05], b: [0.8, 1.7, 11.75, 4.85],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [['rect', 9.2, 0, 4.133, 7.5, 'primary'], ...columns(9.45, 7.5, 0.5, [0.7, 1.2, 0.95, 1.6, 2.1], ['secondary', 'accent'])],
        t: [9.6, 1.3, 3.35, 3.7], b: [0.7, 0.8, 7.9, 5.9], l: [10.8, 0.3, 0.9, 0.9], f: [1.7, 6.95, 6.9, 0.35],
      },
      D: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'soft', img: 'end',
        d: [...[1.55, 2.85, 4.15, 5.45, 6.75].map((y) => ['rect', 0.6, y, 12.133, 0.012, 'secondary', 0.6]), ['rect', 12.8, 0.35, 0.12, 1.0, 'accent']],
        t: [1.6, 0.3, 11.0, 1.05], b: [1.0, 1.75, 11.6, 4.85],
      },
    },
    toc: {
      bg: 'bg', tc: 'onPrimary', chip: 'rect', chipColor: 'secondary', chipText: 'bg',
      d: [['rect', 0, 0, 13.333, 1.4, 'primary'], ...columns(11.6, 1.4, 0.24, [0.4, 0.7, 0.55, 1.05], ['secondary', 'accent'])],
      t: [1.6, 0.15, 9.8, 1.05], b: [0.9, 1.85, 11.6, 4.8],
    },
    thanks: {
      bg: 'primary', tc: 'onPrimary', qc: 'soft',
      d: columns(0.35, 7.5, 0.7, [1.6, 1.1, 1.9, 1.3, 0.8, 1.2, 0.7, 1.0, 1.5, 1.1, 1.8, 1.4, 2.1, 1.7], ['secondary', 'accent'], 0.8),
      t: [1.4, 1.2, 10.533, 1.9], q: [1.4, 3.5, 10.533, 0.9],
    },
  },

  {
    id: 'space',
    name: 'فضاء ومدارات',
    fonts: { head: 'Tahoma', body: 'Tahoma' },
    colors: {
      primary: '2A2166', secondary: '6B5BE0', accent: 'FF8E5E', bg: '0C0A24', tint: '161238',
      text: 'F1EFFF', muted: 'B7B1DC', onPrimary: 'FFFFFF', soft: '4B4494',
    },
    cover: {
      bg: 'bg',
      d: [
        ...sky(0.2, 0.2, 12.9, 7.1, 44, 'muted'),
        ['ring', 2.917, 0, 7.5, 7.5, 'soft'], ['ring', 1.167, -1.75, 11.0, 11.0, 'primary'],
        ['ellipse', 9.55, 0.75, 0.75, 0.75, 'accent'], ['ellipse', 2.6, 5.2, 1.1, 1.1, 'secondary'], ['ellipse', 0.9, 2.3, 0.4, 0.4, 'accent'],
      ],
      align: 'center', tc: 'onPrimary', c: 'muted', strong: 'text',
      inst: [3.4, 0.45, 6.0, 1.2], logo: [0.7, 0.45, 1.3, 1.3],
      title: [1.5, 1.95, 10.333, 1.55], sub: [1.5, 3.55, 10.333, 0.6],
      names: [6.9, 4.6, 5.4, 2.3], sup: [3.9, 4.6, 2.9, 1.2], year: [3.9, 6.3, 2.9, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'onPrimary', img: 'end',
        d: [...sky(1.7, 0.1, 10.0, 0.25, 9, 'muted'), ['ring', 11.75, 0.25, 1.15, 1.15, 'soft'], ['ellipse', 12.0, 0.5, 0.65, 0.65, 'accent'], ['ellipse', 11.72, 1.05, 0.22, 0.22, 'secondary'], ['rect', 7.5, 1.45, 4.0, 0.04, 'secondary']],
        t: [1.6, 0.35, 9.9, 1.0], b: [0.9, 1.75, 11.6, 4.95],
      },
      B: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'muted', img: 'start',
        d: [['ellipse', 10.4, -4.0, 6.0, 6.0, 'secondary', 0.35], ['ring', 9.9, -4.5, 7.0, 7.0, 'secondary'], ['ellipse', -1.4, 6.2, 2.6, 2.6, 'bg', 0.6], ['ellipse', 9.75, 0.2, 0.3, 0.3, 'accent']],
        t: [1.6, 0.35, 10.9, 1.05], b: [1.2, 1.8, 11.3, 4.85], n: [1.6, 6.95, 0.9, 0.35],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [...sky(9.1, 0.2, 4.0, 7.0, 16, 'muted'), ['ring', 8.95, 1.45, 4.6, 4.6, 'soft'], ['ellipse', 9.2, 1.7, 4.1, 4.1, 'primary'], ['ellipse', 9.2, 5.1, 0.6, 0.6, 'accent']],
        t: [9.75, 2.3, 3.0, 2.9], b: [0.7, 0.8, 7.9, 5.9], l: [12.0, 0.4, 0.9, 0.9], f: [1.7, 6.95, 6.9, 0.35],
      },
      D: {
        bg: 'tint', tc: 'accent', ta: 'center', img: 'end',
        cards: { as: 'grid', fill: 'primary', round: true, chip: 'ellipse', chipColor: 'accent', chipText: 'bg' },
        d: [['ring', 0.4, 0.2, 1.05, 1.05, 'tint'], ['ellipse', 11.9, 0.5, 0.35, 0.35, 'secondary'], ['ellipse', 12.4, 0.62, 0.12, 0.12, 'accent'], ['rect', 5.417, 1.42, 2.5, 0.05, 'secondary']],
        t: [1.6, 0.3, 10.133, 1.05], b: [0.8, 1.75, 11.75, 4.9],
      },
    },
    toc: {
      bg: 'bg', tc: 'onPrimary', chip: 'ellipse', chipColor: 'secondary', chipText: 'bg',
      d: [...sky(0.2, 1.4, 12.9, 0.25, 14, 'muted'), ['ellipse', 12.0, 0.45, 0.75, 0.75, 'accent'], ['ring', 11.8, 0.25, 1.15, 1.15, 'soft']],
      t: [1.6, 0.3, 10.0, 1.05], b: [0.9, 1.85, 11.6, 4.8],
    },
    thanks: {
      bg: 'bg', tc: 'onPrimary', qc: 'muted',
      d: [
        ...sky(0.2, 0.2, 12.9, 7.1, 44, 'muted'), ['ellipse', 3.367, 0.45, 6.6, 6.6, 'primary'], ['ring', 2.467, -0.45, 8.4, 8.4, 'soft'],
        ['ellipse', 2.35, 4.9, 0.8, 0.8, 'accent'], ['ellipse', 10.3, 1.4, 0.5, 0.5, 'secondary'],
      ],
      t: [3.9, 2.0, 5.533, 1.9], q: [4.2, 4.2, 4.933, 0.9],
    },
  },

  {
    id: 'sunset',
    name: 'غروب دافئ',
    fonts: { head: 'Arial', body: 'Arial' },
    colors: {
      primary: '3B1C54', secondary: 'C2456B', accent: 'FF9F45', bg: 'FFFBF7', tint: 'FCEDE2',
      text: '2E1F38', muted: '6A5670', onPrimary: 'FFFFFF', soft: 'F2C9B4',
    },
    cover: {
      bg: 'primary',
      d: [
        ...sun(0.7, 1.5, 4.6, 'accent', 'primary'),
        ['triBR', -1.0, 4.9, 3.2, 2.6, 'secondary'], ['triBL', 2.2, 4.9, 3.4, 2.6, 'secondary'], ['triBL', 0, 5.7, 3.0, 1.8, 'bg', 0.16],
        ['rect', 9.6, 4.45, 2.9, 0.06, 'accent'],
      ],
      align: 'start', tc: 'onPrimary', c: 'soft', strong: 'onPrimary',
      inst: [5.6, 0.45, 6.9, 1.25], logo: [0.6, 0.3, 1.1, 1.1],
      title: [5.6, 1.95, 6.9, 1.7], sub: [5.6, 3.7, 6.9, 0.65],
      names: [8.7, 4.75, 3.8, 2.3], sup: [5.8, 4.75, 2.8, 1.2], year: [5.8, 6.5, 2.8, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', img: 'end',
        d: [...sun(11.75, 0.35, 1.05, 'accent', 'bg'), ['rect', 0, 7.4, 4.444, 0.1, 'accent'], ['rect', 4.444, 7.4, 4.445, 0.1, 'secondary'], ['rect', 8.889, 7.4, 4.444, 0.1, 'primary']],
        t: [1.6, 0.35, 9.9, 1.05], b: [0.8, 1.7, 11.9, 4.95],
      },
      B: {
        bg: 'primary', tc: 'accent', bc: 'onPrimary', fc: 'soft', img: 'start',
        d: [['ellipse', 9.9, 5.9, 5.0, 5.0, 'accent', 0.25], ['ellipse', 10.7, 6.7, 3.4, 3.4, 'secondary', 0.6], ['rect', 0, 1.45, 13.333, 0.03, 'secondary']],
        t: [1.6, 0.3, 10.95, 1.05], b: [0.9, 1.75, 11.6, 4.1], f: [1.7, 6.95, 7.9, 0.35],
      },
      C: {
        bg: 'bg', tc: 'onPrimary', img: 'top',
        d: [['rect', 9.3, 0, 4.033, 7.5, 'secondary'], ['ellipse', 9.9, 5.3, 2.9, 2.9, 'accent'], ['triBR', 9.3, 6.0, 2.0, 1.5, 'primary'], ['triBL', 11.3, 6.0, 2.033, 1.5, 'primary']],
        t: [9.65, 1.4, 3.35, 3.6], b: [0.7, 0.8, 8.0, 5.9], l: [10.85, 0.35, 0.95, 0.95], f: [1.7, 6.95, 7.0, 0.35],
      },
      D: {
        bg: 'tint', tc: 'primary', img: 'end',
        cards: { as: 'rows', fill: 'bg', bar: 'accent', chip: 'ellipse', chipColor: 'secondary', chipText: 'onPrimary' },
        d: [['triTR', 11.2, 0, 2.133, 1.5, 'accent'], ['triTR', 12.0, 0, 1.333, 0.95, 'secondary']],
        t: [1.6, 0.35, 9.7, 1.05], b: [0.8, 1.75, 11.75, 4.9],
      },
    },
    toc: {
      bg: 'bg', tc: 'onPrimary', chip: 'ellipse', chipColor: 'secondary', chipText: 'onPrimary',
      d: [['rect', 0, 0, 13.333, 1.3, 'primary'], ['rect', 0, 1.3, 13.333, 0.08, 'secondary'], ['rect', 0, 1.38, 13.333, 0.05, 'accent']],
      t: [1.6, 0.13, 11.0, 1.05], b: [0.9, 1.85, 11.6, 4.8],
    },
    thanks: {
      bg: 'primary', tc: 'onPrimary', qc: 'soft',
      d: [['ellipse', 4.167, 4.9, 5.0, 5.0, 'accent'], ['triBR', -0.5, 5.6, 5.5, 1.9, 'secondary'], ['triBL', 5.0, 5.6, 4.0, 1.9, 'secondary'], ['triBR', 7.2, 6.1, 3.5, 1.4, 'secondary'], ['triBL', 10.7, 6.1, 3.5, 1.4, 'secondary']],
      t: [1.4, 1.0, 10.533, 1.9], q: [1.4, 3.3, 10.533, 0.9],
    },
  },

  {
    id: 'pastel',
    name: 'باستيل ناعم',
    fonts: { head: 'Tahoma', body: 'Tahoma' },
    colors: {
      primary: '6A4790', secondary: 'F3A5BF', accent: '7CC4E4', bg: 'FFFDFE', tint: 'F6EDFA',
      text: '3A2E46', muted: '6A5C7B', onPrimary: 'FFFFFF', soft: 'E4D2EF',
    },
    cover: {
      bg: 'tint',
      d: [
        ['ellipse', -1.6, -1.9, 5.6, 5.0, 'secondary', 0.55], ['ellipse', 9.6, 4.6, 5.6, 5.0, 'accent', 0.5], ['ellipse', -1.0, 5.2, 3.6, 3.6, 'soft'], ['ellipse', 11.2, -1.0, 3.0, 3.0, 'soft'],
        ['round', 1.2, 0.6, 10.933, 6.3, 'bg'], ['round', 5.417, 4.25, 2.5, 0.08, 'secondary'],
      ],
      align: 'center', tc: 'primary', c: 'muted', strong: 'text',
      inst: [3.2, 0.85, 6.933, 1.15], logo: [1.7, 0.95, 1.2, 1.2],
      title: [1.8, 2.05, 9.733, 1.45], sub: [1.8, 3.55, 9.733, 0.6],
      names: [6.2, 4.55, 5.2, 2.15], sup: [1.9, 4.55, 4.0, 1.1], year: [1.9, 6.1, 4.0, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', img: 'end',
        d: [['ellipse', 11.3, -1.5, 3.6, 3.0, 'secondary', 0.6], ['ellipse', 12.3, 0.6, 1.7, 1.7, 'accent', 0.6], ['ellipse', -1.0, 6.5, 2.2, 2.2, 'soft', 0.6]],
        t: [1.6, 0.35, 9.6, 1.05], b: [0.9, 1.75, 11.2, 4.85], n: [1.5, 6.95, 0.9, 0.35],
      },
      B: {
        bg: 'tint', tc: 'primary', ta: 'center', img: 'start',
        cards: { as: 'cols', fill: 'bg', round: true, chip: 'ellipse', chipColor: 'secondary', chipText: 'text' },
        d: [['round', 2.4, 0.3, 8.533, 1.05, 'bg'], ['ellipse', 11.7, 0.55, 0.5, 0.5, 'accent'], ['ellipse', 12.4, 0.55, 0.5, 0.5, 'secondary']],
        t: [2.7, 0.3, 7.933, 1.05], b: [0.8, 1.75, 11.75, 4.85],
      },
      C: {
        bg: 'soft', tc: 'primary', fc: 'text', img: 'top',
        d: [['round', 0.45, 0.5, 8.6, 6.3, 'bg'], ['ellipse', 9.35, 1.7, 3.75, 3.75, 'bg'], ['ellipse', 12.0, 5.2, 1.0, 1.0, 'secondary'], ['ellipse', 9.5, 5.6, 0.6, 0.6, 'accent']],
        t: [9.8, 2.2, 2.85, 2.75], b: [0.8, 0.75, 7.9, 5.8], l: [10.8, 0.5, 0.95, 0.95], f: [1.7, 6.95, 7.2, 0.35],
      },
      D: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'soft', img: 'end',
        d: [['ellipse', -1.3, 5.7, 3.4, 3.0, 'secondary', 0.4], ['ellipse', 11.6, -1.5, 3.2, 3.0, 'accent', 0.35], ['round', 9.5, 1.42, 2.1, 0.08, 'secondary']],
        t: [1.6, 0.3, 10.0, 1.05], b: [1.2, 1.8, 11.2, 4.85], n: [2.4, 6.95, 0.9, 0.35], f: [3.8, 6.95, 8.6, 0.35],
      },
    },
    toc: {
      bg: 'tint', tc: 'primary', chip: 'ellipse', chipColor: 'secondary', chipText: 'text',
      d: [['round', 0.6, 1.6, 12.133, 5.2, 'bg'], ['ellipse', 11.7, 0.5, 0.65, 0.65, 'accent'], ['ellipse', 12.2, 0.5, 0.65, 0.65, 'secondary', 0.8]],
      t: [1.6, 0.3, 9.9, 1.05], b: [1.0, 1.9, 11.333, 4.6],
    },
    thanks: {
      bg: 'soft', tc: 'primary', qc: 'text',
      d: [['ellipse', -1.4, -1.4, 5.4, 5.0, 'secondary', 0.6], ['ellipse', 9.4, 3.9, 5.4, 5.0, 'accent', 0.6], ['ellipse', 2.417, 0.75, 8.5, 6.0, 'bg']],
      t: [3.2, 2.0, 6.933, 1.9], q: [3.7, 4.2, 5.933, 0.9],
    },
  },

  {
    id: 'journal',
    name: 'صحيفة كلاسيكية',
    fonts: { head: 'Times New Roman', body: 'Times New Roman' },
    colors: {
      primary: '1C1B19', secondary: '8A8272', accent: 'A8231C', bg: 'FBF8F0', tint: 'EFE9DA',
      text: '24221E', muted: '59544A', onPrimary: 'FBF8F0', soft: 'CFC6B2',
    },
    cover: {
      bg: 'bg',
      d: [
        ['rect', 0.6, 0.35, 12.133, 0.1, 'primary'], ['rect', 0.6, 0.52, 12.133, 0.02, 'primary'],
        ['rect', 0.6, 1.72, 12.133, 0.02, 'primary'], ['rect', 0.6, 4.35, 12.133, 0.02, 'primary'], ['rect', 0.6, 4.42, 12.133, 0.06, 'primary'],
        ['rect', 6.66, 4.7, 0.015, 2.2, 'secondary'], ['rect', 0.6, 7.05, 12.133, 0.1, 'accent'],
      ],
      align: 'center', tc: 'primary', c: 'muted', strong: 'text',
      inst: [2.4, 0.6, 8.533, 1.1], logo: [0.7, 0.62, 1.05, 1.05],
      title: [0.8, 1.9, 11.733, 1.65], sub: [0.8, 3.6, 11.733, 0.6],
      names: [7.0, 4.65, 5.6, 2.25], sup: [0.8, 4.65, 5.5, 1.1], year: [0.8, 6.35, 5.5, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', ta: 'center', img: 'end',
        d: [['rect', 0.6, 0.22, 12.133, 0.06, 'primary'], ['rect', 0.6, 1.38, 12.133, 0.02, 'primary'], ['rect', 0.6, 1.45, 12.133, 0.02, 'primary'], ['rect', 0.6, 6.85, 12.133, 0.02, 'secondary']],
        t: [1.7, 0.32, 9.933, 1.0], b: [0.8, 1.75, 11.733, 4.9], l: [0.65, 0.38, 0.85, 0.85],
      },
      B: {
        bg: 'tint', tc: 'accent', img: 'start',
        cards: { as: 'cols', fill: 'bg', line: 'secondary', chipText: 'accent' },
        d: [['rect', 1.6, 1.4, 11.1, 0.06, 'primary'], ['rect', 1.6, 1.5, 11.1, 0.015, 'primary']],
        t: [1.6, 0.3, 11.1, 1.05], b: [0.8, 1.8, 11.9, 4.85],
      },
      C: {
        bg: 'bg', tc: 'primary', img: 'top',
        d: [['rect', 9.25, 0.6, 0.02, 6.2, 'primary'], ['rect', 9.6, 1.45, 3.15, 0.1, 'accent'], ['rect', 9.6, 5.45, 3.15, 0.02, 'primary'], ['rect', 9.6, 5.52, 3.15, 0.02, 'primary']],
        t: [9.6, 1.7, 3.15, 3.6], b: [0.7, 0.7, 8.2, 6.0], l: [11.8, 0.4, 0.9, 0.9], f: [1.7, 6.95, 7.2, 0.35],
      },
      D: {
        bg: 'primary', tc: 'onPrimary', bc: 'onPrimary', fc: 'soft', img: 'end',
        d: [['frame', 0.3, 0.2, 12.733, 7.1, 'secondary'], ['rect', 1.6, 1.42, 10.95, 0.03, 'soft'], ['rect', 11.45, 1.38, 1.1, 0.1, 'accent']],
        t: [1.6, 0.33, 10.95, 1.02], b: [0.9, 1.75, 11.65, 4.9], f: [3.2, 6.85, 9.35, 0.35], n: [0.6, 6.85, 0.9, 0.35], l: [0.6, 0.4, 0.85, 0.85],
      },
    },
    toc: {
      bg: 'bg', tc: 'primary', chip: 'rect', chipColor: 'primary', chipText: 'onPrimary',
      d: [['rect', 0.6, 0.2, 12.133, 0.08, 'accent'], ['rect', 0.6, 1.4, 12.133, 0.02, 'primary'], ['rect', 0.6, 1.47, 12.133, 0.02, 'primary'], ['rect', 0.6, 6.85, 12.133, 0.02, 'secondary']],
      t: [1.7, 0.32, 10.9, 1.0], b: [0.9, 1.8, 11.533, 4.85], l: [0.65, 0.38, 0.85, 0.85],
    },
    thanks: {
      bg: 'tint', tc: 'primary', qc: 'accent',
      d: [['rect', 2.2, 1.6, 8.933, 0.1, 'primary'], ['rect', 2.2, 1.77, 8.933, 0.02, 'primary'], ['rect', 2.2, 5.7, 8.933, 0.02, 'primary'], ['rect', 2.2, 5.79, 8.933, 0.1, 'primary']],
      t: [2.2, 2.0, 8.933, 2.0], q: [2.2, 4.3, 8.933, 0.9],
    },
  },

  {
    id: 'royal',
    name: 'ماسي ملكي',
    fonts: { head: 'Times New Roman', body: 'Arial' },
    colors: {
      primary: '5A0F2E', secondary: '96355A', accent: 'D8A284', bg: 'FFFBF9', tint: 'F8ECE8',
      text: '321420', muted: '70505B', onPrimary: 'FFF8F4', soft: 'E6C7BE',
    },
    cover: {
      bg: 'primary',
      d: [
        ['diamond', -2.2, 0.35, 6.8, 6.8, 'secondary', 0.5], ['diamond', -1.0, 1.55, 4.4, 4.4, 'accent', 0.35], ['diamond', 0.1, 2.65, 2.2, 2.2, 'accent'],
        ...chain(4.4, 0.0, 0.5, 15, ['secondary', 'accent'], true),
      ],
      align: 'start', tc: 'onPrimary', c: 'soft', strong: 'onPrimary',
      inst: [5.4, 0.45, 7.1, 1.25], logo: [0.55, 0.35, 1.2, 1.2],
      title: [5.3, 1.95, 7.2, 1.75], sub: [5.3, 3.75, 7.2, 0.65],
      names: [8.2, 4.75, 4.3, 2.3], sup: [5.3, 4.75, 2.8, 1.2], year: [5.3, 6.5, 2.8, 0.45],
    },
    variants: {
      A: {
        bg: 'bg', tc: 'primary', img: 'end',
        d: [...chain(0, 7.36, 0.28, 48, ['accent', 'primary']), ['diamond', 11.8, 0.35, 1.0, 1.0, 'primary'], ['diamond', 12.05, 0.6, 0.5, 0.5, 'accent'], ['rect', 1.6, 1.45, 9.95, 0.03, 'accent']],
        t: [1.6, 0.33, 9.95, 1.05], b: [0.9, 1.75, 11.6, 4.9],
      },
      B: {
        bg: 'primary', tc: 'accent', bc: 'onPrimary', fc: 'soft', img: 'start',
        d: [['diamond', 11.333, -2.0, 4.0, 4.0, 'secondary', 0.6], ['diamond', -2.0, 5.5, 4.0, 4.0, 'secondary', 0.6], ...chain(9.4, 1.35, 0.2, 10, ['accent'])],
        t: [1.6, 0.25, 9.9, 1.05], b: [1.3, 1.8, 11.0, 4.85], n: [2.3, 6.95, 0.9, 0.35], f: [3.7, 6.95, 8.6, 0.35],
      },
      C: {
        bg: 'tint', tc: 'onPrimary', img: 'top',
        d: [['rect', 9.75, 0, 3.583, 7.5, 'primary'], ...chain(9.5, 0, 0.5, 15, ['accent', 'secondary'], true)],
        t: [10.15, 1.5, 2.95, 4.4], b: [0.7, 0.8, 8.2, 5.9], l: [11.15, 0.4, 0.95, 0.95], f: [1.7, 6.95, 7.2, 0.35],
      },
      D: {
        bg: 'tint', tc: 'primary', ta: 'center', img: 'end',
        cards: { as: 'rows', fill: 'bg', line: 'soft', chip: 'diamond', chipColor: 'primary', chipText: 'onPrimary' },
        d: [['rect', 1.6, 1.5, 4.5, 0.03, 'accent'], ['rect', 7.233, 1.5, 4.5, 0.03, 'accent'], ...chain(6.217, 1.365, 0.3, 3, ['accent', 'primary'])],
        t: [1.6, 0.25, 10.133, 1.05], b: [0.9, 1.9, 11.533, 4.75],
      },
    },
    toc: {
      bg: 'bg', tc: 'onPrimary', chip: 'diamond', chipColor: 'primary', chipText: 'onPrimary',
      d: [['rect', 0, 0, 13.333, 1.35, 'primary'], ...chain(0, 1.21, 0.28, 48, ['accent', 'secondary'])],
      t: [1.6, 0.1, 11.0, 1.05], b: [0.9, 1.85, 11.6, 4.8],
    },
    thanks: {
      bg: 'primary', tc: 'onPrimary', qc: 'soft',
      d: [['diamond', 2.167, -0.75, 9.0, 9.0, 'secondary', 0.45], ['diamond', 3.917, 1.0, 5.5, 5.5, 'primary', 0.6], ...chain(0, 0, 0.4167, 32, ['accent', 'secondary']), ...chain(0, 7.083, 0.4167, 32, ['accent', 'secondary'])],
      t: [1.4, 1.9, 10.533, 1.9], q: [1.4, 4.3, 10.533, 0.9],
    },
  },
];

export const getTemplate = (id) => TEMPLATES.find((t) => t.id === id) || TEMPLATES[0];
