/**
 * Layout engine: turns a project into a list of slides made of simple primitives.
 * The preview (preview.js) and the PowerPoint file (export.js) both draw this same list,
 * which is what keeps them alike. Units: inches; font sizes: points.
 */
import { DEFAULT_SLOTS, getTemplate } from './templates.js';
import { T } from './strings.js';

export const W = 13.333;
export const H = 7.5;
export const VARIANTS = ['A', 'B', 'C', 'D'];
export const BODY_MIN = 18;
export const TITLE_MIN = 28;
const BULLET_INDENT = 25; // points

/** Corner points of the polygon shapes, as fractions of their box (hexagon and slant follow PowerPoint's own proportions). */
export function polygon(type, w, h) {
  const cut = Math.min(w, h) * 0.25;
  const star = () => Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? 0.765 : 1; // two squares, one turned by 45 degrees
    const a = (i * Math.PI) / 8;
    return [(w / 2) * (1 + r * Math.sin(a)), (h / 2) * (1 - r * Math.cos(a))];
  });
  return {
    diamond: [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]],
    hex: [[0, h / 2], [cut, 0], [w - cut, 0], [w, h / 2], [w - cut, h], [cut, h]],
    star: type === 'star' && star(),
    slantR: [[0, h], [cut, 0], [w, 0], [w - cut, h]],
    slantL: [[0, 0], [w - cut, 0], [w, h], [cut, h]],
    triTL: [[0, 0], [w, 0], [0, h]],
    triTR: [[0, 0], [w, 0], [w, h]],
    triBL: [[0, 0], [w, h], [0, h]],
    triBR: [[w, 0], [w, h], [0, h]],
  }[type];
}
const MIRROR = { slantR: 'slantL', slantL: 'slantR', triTL: 'triTR', triTR: 'triTL', triBL: 'triBR', triBR: 'triBL' };

const ARABIC = /\p{Script=Arabic}/u;

/** 'rtl' when at least 30% of the letters are Arabic, so "CNN هي شبكة" still reads right to left. */
export function detectDir(text, fallback = 'rtl') {
  let ar = 0;
  let all = 0;
  for (const ch of text || '') {
    if (!/\p{L}/u.test(ch)) continue;
    all++;
    if (ARABIC.test(ch)) ar++;
  }
  return all ? (ar / all >= 0.3 ? 'rtl' : 'ltr') : fallback;
}

// ---------------------------------------------------------------- text measuring

// Line metrics in em: [line height, descent].
const METRICS = { Arial: [1.15, 0.212], Tahoma: [1.207, 0.207], 'Times New Roman': [1.15, 0.216] };
// Widths at 100px of the two samples in the real fonts: [Arabic, Latin, Arabic bold, Latin bold].
// Devices without the font (Android) measure a substitute; the ratio corrects it.
const SAMPLES = ['نظام الاتصالات والشبكات الحاسوبية في التعليم', 'The quick brown fox jumps over lazy dogs 0123'];
const REFERENCE = {
  Arial: [1477, 2112, 1498, 2267],
  Tahoma: [1931, 2112, 2214, 2397],
  'Times New Roman': [1463, 1944, 1484, 2037],
};
const SAFETY = 0.97; // margin for small differences between the canvas and PowerPoint

let canvas;
const widthCache = new Map();
const ratioCache = new Map();

export const cssFont = (font) => `"${font}", "Noto Sans Arabic", "Geeza Pro", sans-serif`;

function rawWidth(text, font, bold) {
  canvas ||= document.createElement('canvas').getContext('2d');
  canvas.font = `${bold ? 'bold ' : ''}100px ${cssFont(font)}`;
  return canvas.measureText(text).width;
}

/** Width of a word in em. */
function emWidth(word, font, bold) {
  const key = `${font}|${bold ? 1 : 0}|${word}`;
  let w = widthCache.get(key);
  if (w === undefined) {
    const i = (ARABIC.test(word) ? 0 : 1) + (bold ? 2 : 0);
    const rKey = font + i;
    if (!ratioCache.has(rKey)) ratioCache.set(rKey, REFERENCE[font][i] / rawWidth(SAMPLES[i % 2], font, bold));
    w = (rawWidth(word, font, bold) / 100) * ratioCache.get(rKey);
    if (widthCache.size > 20000) widthCache.clear();
    widthCache.set(key, w);
  }
  return w;
}

/** Greedy wrap, the way PowerPoint does it. `width` in em. */
function wrap(text, font, bold, width) {
  const lines = [];
  const space = emWidth(' ', font, bold);
  let line = '';
  let used = 0;
  for (let word of text.split(/\s+/).filter(Boolean)) {
    let w = emWidth(word, font, bold);
    if (line && used + space + w > width) {
      lines.push(line);
      line = '';
      used = 0;
    }
    while (w > width && word.length > 1) {
      let n = word.length - 1;
      while (n > 1 && emWidth(word.slice(0, n), font, bold) > width) n--;
      lines.push(word.slice(0, n));
      word = word.slice(n);
      w = emWidth(word, font, bold);
    }
    used = line ? used + space + w : w;
    line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

/** Largest size between max and min at which the paragraphs fit the box. */
export function fitText(paras, { w, h, font, bold, spacing = 1, gap = 0, max, min, indent = 0 }) {
  const lh = METRICS[font][0] * spacing;
  for (let size = max; ; size--) {
    const em = ((w * 72 - indent) * SAFETY) / size;
    const lines = paras.map((p) => wrap(p, font, bold, em));
    const height = (lines.reduce((s, l) => s + l.length, 0) * size * lh + paras.length * gap) / 72;
    const ok = height <= h;
    if (ok || size <= min) return { size, lines, height, ok };
  }
}

// ---------------------------------------------------------------- text helpers

/** Removes characters that would corrupt the PowerPoint XML (text pasted from Word contains some). */
export const clean = (s) =>
  String(s ?? '')
    .replace(/\r\n?|\v|\f|\p{Zl}|\p{Zp}/gu, '\n')
    .replace(/(?![\n\t])\p{Cc}|\p{Cs}|\p{Noncharacter_Code_Point}/gu, '');

const oneLine = (s) => clean(s).replace(/\s+/g, ' ').trim();

const BULLET_MARK = /^\s*[•●▪◦*·\-–]\s+/;
const toLines = (s, strip) =>
  clean(s).split('\n').map((l) => (strip ? l.replace(BULLET_MARK, '') : l).trim()).filter(Boolean);

/** One bullet per sentence. Short abbreviations ("د.", "أ.د.", "1.") do not end a sentence. */
export function splitSentences(text) {
  const out = [];
  for (const line of toLines(text, true)) {
    let current = '';
    for (const part of line.replace(/([.!?؟؛])\s+/g, '$1\n').split('\n')) {
      current = current ? `${current} ${part}` : part;
      const lastWord = current.split(' ').pop();
      if (lastWord.endsWith('.') && lastWord.replace(/\./g, '').length <= 2) continue;
      out.push(current);
      current = '';
    }
    if (current) out.push(current);
  }
  return out.map((s) => s.replace(/[.؛]$/, '').trim()).filter(Boolean);
}

// ---------------------------------------------------------------- slide assembly

/** Collects primitives for one slide, mirroring them when the deck is left to right. */
class Slide {
  constructor(kind, tpl, deckDir, layout) {
    Object.assign(this, { kind, tpl, deckDir, prims: [], errors: [], status: 'ok', notes: '' });
    this.bg = tpl.colors[layout.bg];
    this.accent = tpl.colors.accent;
    for (const [type, x, y, w, h, color, opacity = 1] of layout.d || []) {
      this.add({ type, color: tpl.colors[color], opacity }, [x, y, w, h]);
    }
  }

  add(prim, [x, y, w, h]) {
    const ltr = this.deckDir === 'ltr';
    this.prims.push({ ...prim, type: (ltr && MIRROR[prim.type]) || prim.type, x: ltr ? W - x - w : x, y, w, h });
  }

  /**
   * Adds a fitted text box and returns the fit.
   * o: color, max, min (or a fixed `size`), bold, font, align, valign, spacing, gap, bullet,
   *    placeholder, paraDir (direction per paragraph instead of per field).
   */
  text(box, paras, o) {
    const shown = paras.length ? paras : [o.placeholder];
    const font = o.font || this.tpl.fonts.body;
    const spacing = o.spacing || 1;
    const gap = o.gap || 0;
    const indent = o.bullet ? BULLET_INDENT : 0;
    const fit = fitText(shown, {
      w: box[2], h: box[3], font, bold: o.bold, spacing, gap, indent, max: o.size || o.max, min: o.size || o.min,
    });
    const fieldDir = detectDir(shown.join(' '), this.deckDir);
    this.add({
      type: 'text',
      name: o.name,
      placeholder: !paras.length,
      paras: shown.map((text, i) => ({ text, lines: fit.lines[i], dir: o.paraDir ? detectDir(text, fieldDir) : fieldDir })),
      size: fit.size,
      height: fit.height,
      font,
      bold: !!o.bold,
      color: this.tpl.colors[o.color],
      // Cover, contents and footer texts stay on the slide's reading side whatever their language.
      align: o.align === 'side' ? (this.deckDir === 'rtl' ? 'right' : 'left') : o.align || 'start',
      valign: o.valign || 'top',
      spacing,
      gap,
      lineHeight: METRICS[font][0] * spacing,
      descent: METRICS[font][1],
      bullet: o.bullet,
      indent,
    }, box);
    return fit;
  }

  fail(message) {
    this.status = 'long';
    if (!this.errors.includes(message)) this.errors.push(message);
  }

  title(box, text, o = {}) {
    const t = oneLine(text);
    const fit = this.text(box, t ? [t] : [], {
      name: 'Title', font: this.tpl.fonts.head, bold: true, max: 34, min: TITLE_MIN, valign: 'middle', ...o,
    });
    if (t && !fit.ok) this.fail(T.longTitle);
  }

  /** Places an image inside the box without distorting it and returns where it landed. */
  image([x, y, w, h], img, name, top = false) {
    const k = Math.min(w / img.w, h / img.h);
    const at = [x + (w - img.w * k) / 2, y + (top ? 0 : (h - img.h * k) / 2), img.w * k, img.h * k];
    this.add({ type: 'image', id: img.id, name }, at);
    return at;
  }

  logo(logo, [x, y, w, h]) {
    if (!logo) return;
    this.add({ type: 'round', color: 'FFFFFF', opacity: 1 }, [x, y, w, h]);
    this.image([x + w * 0.1, y + h * 0.1, w * 0.8, h * 0.8], logo, 'Logo');
  }
}

function coverSlide(p, tpl, deckDir) {
  const L = tpl.cover;
  const c = p.cover;
  const words = T.deck[deckDir];
  const align = L.align === 'center' ? 'center' : 'side';
  const s = new Slide('cover', tpl, deckDir, L);
  s.logo(c.logo, L.logo);

  const unit = [c.department, c.stage].map(oneLine).filter(Boolean).join(' - ');
  const inst = [c.university, c.college, unit].map(oneLine).filter(Boolean);
  if (inst.length && !s.text(L.inst, inst, { name: 'Institution', color: L.c, align, max: 20, min: 12, spacing: 1.1 }).ok) s.fail(T.longCover);

  if (!oneLine(c.title)) s.fail(T.needTitle);
  s.title(L.title, c.title, { color: L.tc, align, max: 44, placeholder: T.title });
  const sub = oneLine(c.subtitle);
  if (sub && !s.text(L.sub, [sub], { name: 'Subtitle', color: L.c, align, max: 24, min: 14, valign: 'middle' }).ok) s.fail(T.longCover);

  const names = c.participants.map(oneLine).filter(Boolean);
  if (names.length) addNames(s, L, words.by, names);

  const supervisor = oneLine(c.supervisor);
  if (supervisor) {
    const [x, y, w, h] = L.sup;
    s.text([x, y, w, 0.4], [words.sup], { name: 'Supervisor label', color: L.supC || L.c, size: 16, align: 'side' });
    const full = [oneLine(c.supTitle), supervisor].filter(Boolean).join(' ');
    if (!s.text([x, y + 0.42, w, h - 0.42], [full], { name: 'Supervisor', color: L.supStrong || L.strong, bold: true, max: 22, min: 13, align: 'side' }).ok) s.fail(T.longCover);
  }
  const year = oneLine(c.year);
  if (year && !s.text(L.year, [year], { name: 'Academic year', color: L.supC || L.c, max: 16, min: 11, align: 'side' }).ok) s.fail(T.longCover);
  return s;
}

/** Participants: the biggest size, in up to 4 columns, that keeps every name on one line. */
function addNames(s, L, label, names) {
  const GAP = 0.25;
  const [x, y, w, h] = L.names;
  const font = s.tpl.fonts.body;
  const room = h - 0.42;
  const tryFit = (size, cols) => {
    const rows = Math.ceil(names.length / cols);
    const colW = (w - (cols - 1) * GAP) / cols;
    const tall = (rows * size * METRICS[font][0] * 1.1) / 72 > room;
    const fits = !tall && names.every((n) => fitText([n], { w: colW, h: 9, font, bold: true, max: size, min: size }).lines[0].length === 1);
    return fits ? { size, rows, cols, colW } : null;
  };
  let best = null;
  for (let size = 22; size >= 11 && !best; size--) {
    for (let cols = 1; cols <= 4 && !best; cols++) best = tryFit(size, cols);
  }
  if (!best) {
    s.fail(T.longNames);
    best = { size: 11, rows: Math.ceil(names.length / 2), cols: 2, colW: (w - GAP) / 2 };
  }
  s.text([x, y, w, 0.4], [label], { name: 'Participants label', color: L.namesC || L.c, size: 16, align: 'side' });
  for (let i = 0; i * best.rows < names.length; i++) {
    // The first column sits at the reading start: right in Arabic.
    const cx = x + w - best.colW - i * (best.colW + GAP);
    s.text([cx, y + 0.42, best.colW, room], names.slice(i * best.rows, (i + 1) * best.rows), {
      name: 'Participants', color: L.strong, bold: true, size: best.size, spacing: 1.1, align: 'side',
    });
  }
}

/** Slide number, footer and the small logo shared by contents, text and reference slides. */
function furniture(s, p, L, number) {
  const slots = { ...DEFAULT_SLOTS, ...L };
  const color = L.fc || 'muted';
  const font = s.tpl.fonts.body;
  s.logo(p.cover.logo, slots.l);
  if (p.options.numbers) s.add({ type: 'number', value: number, size: 14, font, color: s.tpl.colors[color] }, slots.n);

  let text = oneLine({ title: p.cover.title, stage: p.cover.stage }[p.options.footer]);
  if (!text) return;
  // The footer is one decorative line: shorten it instead of blocking the export.
  const fits = (t) => fitText([t], { w: slots.f[2], h: 9, font, max: 12, min: 12 }).lines[0].length === 1;
  if (!fits(text)) {
    while (text && !fits(`${text}…`)) text = text.slice(0, -1);
    text = `${text.trim()}…`;
  }
  s.text(slots.f, [text], { name: 'Footer', color, size: 12, valign: 'middle', align: 'side' });
}

/**
 * Draws bullet points as cards, all in one size. Returns that size, or 0 when they do not fit:
 * the caller then draws a normal list in the same box.
 */
function addCards(s, [x, y, w, h], paras, o, max) {
  const n = paras.length;
  const GAP = 0.2;
  const PAD = 0.22;
  if (n < 2 || n > 6 || (o.as === 'cols' && n > 4)) return 0;
  const cols = o.as === 'cols' ? n : o.as === 'grid' ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const cw = (w - (cols - 1) * GAP) / cols;
  const ch = Math.min((h - (rows - 1) * GAP) / rows, o.as === 'rows' ? 1.45 : 9);
  const tall = o.as === 'cols';
  const chip = tall ? 0.8 : Math.min(0.75, ch * 0.72);
  const cells = paras.map((_, i) => {
    const last = i === n - 1 && n % cols === 1 && cols === 2; // an odd last card takes the whole row
    const width = last ? w : cw;
    const cx = x + w - width - (last ? 0 : (i % cols) * (cw + GAP)); // the first card sits at the reading start
    return [cx, y + Math.floor(i / cols) * (ch + GAP), width, ch];
  });
  const inner = cells.map(([cx, cy, width]) => (tall
    ? [cx + PAD, cy + chip + PAD * 2, width - PAD * 2, ch - chip - PAD * 3]
    : [cx + PAD, cy + 0.08, width - chip - PAD * 3, ch - 0.16]));
  const font = s.tpl.fonts.body;
  const fits = paras.map((text, i) => fitText([text], { w: inner[i][2], h: inner[i][3], font, spacing: 1.1, max, min: BODY_MIN }));
  if (fits.some((f) => !f.ok)) return 0;
  const size = Math.min(...fits.map((f) => f.size));
  const color = s.tpl.colors;
  cells.forEach((cell, i) => {
    const [cx, cy, width] = cell;
    s.add({ type: o.round ? 'round' : 'rect', color: color[o.fill], opacity: 1 }, cell);
    if (o.line) s.add({ type: 'frame', color: color[o.line], opacity: 1 }, cell);
    if (o.bar) s.add({ type: 'rect', color: color[o.bar], opacity: 1 }, tall ? [cx, cy, width, 0.08] : [cx + width - 0.08, cy, 0.08, ch]);
    if (o.tape) s.add({ type: 'rect', color: color[o.tape], opacity: 0.75 }, [cx + width / 2 - 0.45, cy - 0.15, 0.9, 0.3]);
    const at = [cx + width - chip - PAD, tall ? cy + PAD : cy + (ch - chip) / 2, chip, chip];
    if (o.chip) s.add({ type: o.chip, color: color[o.chipColor], opacity: 1 }, at);
    s.text(at, [String(i + 1)], { name: 'Card number', color: o.chipText, bold: true, align: 'center', valign: 'middle', size: Math.round(chip * (o.chip ? 26 : 44)) });
    s.text(inner[i], [paras[i]], { name: 'Body', color: 'text', size, spacing: 1.1, valign: tall ? 'top' : 'middle' });
  });
  return size;
}

/** `final`: the deck as exported, where an empty picture box is left out and the text takes the whole slide. */
function contentSlide(p, tpl, deckDir, item, index, number, final) {
  const pictured = !!(item.image || item.split);
  let variant = item.variant || VARIANTS[index % VARIANTS.length];
  // Stacked boxes are flat and hold little text, so they are used only when chosen by hand.
  if (pictured && !item.variant && tpl.variants[variant].img === 'top') variant = 'A';
  const L = tpl.variants[variant];
  const isRefs = item.kind === 'refs';
  // An English slide in an Arabic deck is mirrored as a whole, so its title still meets its decoration.
  deckDir = detectDir(item.title || item.body, deckDir);
  const s = new Slide(item.kind || 'slide', tpl, deckDir, L);
  s.title(L.t, item.title, { color: L.tc, align: L.ta, placeholder: T.slideTitle });

  const bullets = item.mode === 'bullets';
  const paras = toLines(item.body, bullets);
  let box = L.b;
  if (pictured && !(final && !item.image)) {
    const [x, y, w, h] = box;
    const GAP = 0.35;
    let area = box;
    if (L.img === 'top') {
      const ih = (h - GAP) * 0.42;
      area = [x, y, w, ih];
      box = [x, y + ih + GAP, w, h - ih - GAP];
    } else {
      const atEnd = L.img === 'end'; // the end of the line: left in Arabic
      const iw = (w - GAP) * 0.46;
      area = [atEnd ? x : x + w - iw, y, iw, h];
      box = [atEnd ? x + iw + GAP : x, y, w - iw - GAP, h];
    }
    // Text and picture sit in two matching boxes. A picture without text takes the whole area.
    if (!paras.length && item.image) area = L.b;
    const inset = ([a, b, c, d], pad) => [a + pad, b + pad, c - pad * 2, d - pad * 2];
    for (const panel of area === L.b ? [area] : [area, box]) {
      s.add({ type: 'rect', color: tpl.colors[L.bc ? 'secondary' : L.bg === 'tint' ? 'bg' : 'tint'], opacity: L.bc ? 0.3 : 1 }, panel);
      s.add({ type: 'frame', color: tpl.colors.soft, opacity: 1 }, panel);
    }
    if (item.image) s.image(inset(area, 0.12), item.image, 'Image');
    else {
      s.text(inset(area, 0.4), [], {
        name: 'Picture place', color: L.bc || 'text', align: 'center', valign: 'middle', max: 20, min: 12,
        placeholder: oneLine(item.imageHint) || T.imageHere,
      });
    }
    box = inset(box, 0.22);
  }
  const max = item.size || p.options.fontSize;
  const cardSize = L.cards && bullets && !isRefs && box === L.b ? addCards(s, box, paras, L.cards, max) : 0;
  if (cardSize) {
    s.body = { size: cardSize, status: cardSize < max ? 'small' : 'ok' };
    if (s.status === 'ok') s.status = s.body.status;
  } else if (paras.length || !item.image) {
    const fit = s.text(box, paras, {
      name: 'Body', color: L.bc || 'text', max, min: BODY_MIN, spacing: 1.15, gap: 8, paraDir: isRefs,
      bullet: bullets ? (isRefs ? 'number' : 'dot') : null, placeholder: T.body,
    });
    if (paras.length) {
      s.body = { size: fit.size, status: !fit.ok ? 'long' : fit.size < max ? 'small' : 'ok' };
      if (!fit.ok) s.fail(T.longText);
      else if (s.status === 'ok') s.status = s.body.status;
    }
  }
  furniture(s, p, L, number);
  s.notes = clean(item.notes).trim();
  return s;
}

function tocSlide(p, tpl, deckDir, number) {
  const L = tpl.toc;
  const s = new Slide('toc', tpl, deckDir, L);
  s.title(L.t, T.deck[deckDir].toc, { color: L.tc });
  const entries = p.slides.map((x) => oneLine(x.title)).filter(Boolean);
  if (p.options.refs && oneLine(p.refs.title)) entries.push(oneLine(p.refs.title));
  if (entries.length) {
    const GUTTER = 0.5;
    const [x, y, w, h] = L.b;
    const cols = entries.length <= 5 ? 1 : entries.length <= 16 ? 2 : 3;
    const rows = Math.ceil(entries.length / cols);
    const colW = (w - (cols - 1) * GUTTER) / cols;
    const rowH = Math.min(0.95, h / rows);
    const chip = Math.min(0.62, rowH * 0.72);
    const cell = { w: colW - chip - 0.25, h: rowH * 0.94 };
    // One size for all entries: the largest that fits the longest of them.
    const fits = entries.map((t) => fitText([t], { ...cell, font: tpl.fonts.body, max: 24, min: 14 }));
    const size = Math.min(...fits.map((f) => f.size));
    if (fits.some((f) => !f.ok)) s.fail(T.longToc);
    entries.forEach((text, i) => {
      const cx = x + w - colW - Math.floor(i / rows) * (colW + GUTTER);
      const cy = y + (i % rows) * rowH;
      const at = [cx + colW - chip, cy + (rowH - chip) / 2, chip, chip];
      s.add({ type: L.chip, color: tpl.colors[L.chipColor], opacity: 1 }, at);
      s.text(at, [String(i + 1)], { name: 'Entry number', color: L.chipText, bold: true, align: 'center', valign: 'middle', size: Math.round(chip * 28) });
      s.text([cx, cy + rowH * 0.03, cell.w, cell.h], [text], { name: 'Entry', color: 'text', size, valign: 'middle', align: 'side' });
    });
  }
  furniture(s, p, L, number);
  return s;
}

function thanksSlide(p, tpl, deckDir) {
  const L = tpl.thanks;
  const s = new Slide('thanks', tpl, deckDir, L);
  s.title(L.t, p.thanks.text, { color: L.tc, align: 'center', max: 60, placeholder: T.defaults.thanks });
  const q = oneLine(p.thanks.question);
  if (p.thanks.showQuestion && q && !s.text(L.q, [q], { name: 'Question', color: L.qc, align: 'center', valign: 'middle', max: 30, min: 18 }).ok) s.fail(T.longTitle);
  return s;
}

/** The whole deck, in order. Each slide has a `key` matching the editor's list. `final`: see contentSlide. */
export function buildDeck(p, final = false) {
  const tpl = getTemplate(p.template);
  const dir = detectDir(p.cover.title || p.slides.map((x) => x.title).join(' '));
  const deck = [];
  const push = (key, slide) => deck.push(Object.assign(slide, { key }));
  push('cover', coverSlide(p, tpl, dir));
  if (p.options.toc) push('toc', tocSlide(p, tpl, dir, deck.length + 1));
  p.slides.forEach((item, i) => {
    push(item.id, contentSlide(p, item.template ? getTemplate(item.template) : tpl, dir, item, i, deck.length + 1, final));
  });
  if (p.options.refs) {
    push('refs', contentSlide(p, tpl, dir, { ...p.refs, kind: 'refs', mode: 'bullets' }, p.slides.length, deck.length + 1));
  }
  push('thanks', thanksSlide(p, tpl, dir));
  deck.dir = dir;
  return deck;
}
