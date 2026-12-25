/** Lays a report out on A4 pages the way Word does, for the page count, the preview and the contents page. docx.js writes the same blocks. */
import { METRICS, clean, detectDir, rawWidth, wrap } from './slides.js';
import { el, textEl } from './preview.js';
import { T } from './strings.js';

// Points
export const PAGE = { w: 595.3, h: 841.9, margin: 72 };
const WIDTH = PAGE.w - 2 * PAGE.margin;
const HEIGHT = PAGE.h - 2 * PAGE.margin;
export const INDENT = 22;
export const COLOR = '1F3864';
const HEADING_SPACING = 1.15;
const SQUEEZE = 1.02; // Word fits slightly more on a line than the measured widths say (checked against Word in three fonts and both languages)

const textLines = (s) => clean(s).split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean);

/** Paragraph kinds: h1, h2, p, bullet, number (references). `lines` is what fits the page width. */
function makeBlock(kind, text, r, base) {
  const { font, size } = r.options;
  const dir = detectDir(text, base);
  const look = {
    h1: { size: size + 4, bold: true, before: 14, after: 6 },
    h2: { size: size + 1, bold: true, before: 8, after: 4 },
    p: { size, justify: true, before: 0, after: 6 },
    bullet: { size, indent: INDENT, before: 0, after: 3 },
    number: { size, indent: INDENT, before: 0, after: 3 },
  }[kind];
  const b = { kind, text, dir, font, bold: false, indent: 0, ...look };
  b.lines = wrap(text, font, b.bold, ((WIDTH - b.indent) * SQUEEZE) / b.size);
  return b;
}

/** A line of the text that starts a new page. */
export const PAGE_BREAK = '---';
const isBreak = (l) => /^-{3,}$/.test(l);

function bodyBlocks(r, dir) {
  const blocks = [];
  let newPage = false;
  const add = (kind, text) => {
    blocks.push({ ...makeBlock(kind, text, r, dir), newPage: newPage && blocks.length > 0 });
    newPage = false;
  };
  for (const s of r.sections) {
    const lines = textLines(s.body);
    if (lines.length && isBreak(lines[0])) newPage = true; // a break above the text takes the section's title with it
    textLines(s.title).slice(0, 1).forEach((t) => add('h1', t));
    lines.forEach((l, i) => {
      if (isBreak(l)) {
        if (i) newPage = true;
        return;
      }
      const [, mark, text] = l.match(/^(#{1,6}|[-•*])\s+(.+)$/) || [null, '', l];
      add(!mark ? 'p' : mark[0] === '#' ? 'h2' : 'bullet', text);
    });
  }
  const refs = textLines(r.refs);
  if (refs.length) add('h1', T.report[dir].refs);
  refs.forEach((t) => add('number', t));
  return blocks;
}

const lineHeight = (b, spacing) => b.size * METRICS[b.font][0] * (b.kind === 'h1' || b.kind === 'h2' ? HEADING_SPACING : spacing);

/** The part of a line's height that its spacing adds. */
const extraSpace = (b, spacing) => lineHeight(b, spacing) - b.size * METRICS[b.font][0];

/** Divides the blocks into pages and stores in each block the page it starts on. */
function paginate(blocks, spacing) {
  const pages = [[]];
  let y = 0;
  let number = 0;
  const extra = (b) => extraSpace(b, spacing);
  blocks.forEach((b, i) => {
    const lh = lineHeight(b, spacing);
    number = b.kind === 'number' ? number + 1 : 0;
    if (b.newPage) {
      pages.push([]);
      y = 0;
    }
    if (y) y += b.before; // Word drops the space at the top of a page
    // A heading stays with the first line under it.
    let need = lh;
    let last = b; // the last line may hang its extra spacing below the margin, as in Word
    if (b.kind === 'h1' || b.kind === 'h2') {
      need = b.lines.length * lh;
      for (let j = i + 1; j < blocks.length; j++) {
        const next = blocks[j];
        if (next.newPage) break;
        const heading = next.kind === 'h1' || next.kind === 'h2';
        need += blocks[j - 1].after + next.before + lineHeight(next, spacing) * (heading ? next.lines.length : 1);
        last = next;
        if (!heading) break;
      }
    }
    b.lines.forEach((text, n) => {
      if (y && y + (n ? lh : need) - extra(n ? b : last) > HEIGHT) {
        pages.push([]);
        y = 0;
      }
      if (!n) b.page = pages.length;
      y += lh;
      pages.at(-1).push({ ...b, text, y, last: n === b.lines.length - 1, mark: n ? '' : b.kind === 'bullet' ? '•' : b.kind === 'number' ? `${number}.` : '' });
    });
    y += b.after;
  });
  return pages;
}

/** The cover, as centred paragraphs that share the free height of the page. */
function coverBlocks(r, dir) {
  const c = r.cover;
  const words = T.report[dir];
  const one = (s) => textLines(s).join(' ');
  const names = c.participants.map(one).filter(Boolean);
  const groups = [
    [[c.university, 18, true], [c.college, 16, true], [c.department, 16, true]],
    c.logo && [['', 0, false, c.logo]],
    [[c.title || T.report.untitled, 26, true, null, true]],
    [c.subject.trim() && [`${words.subject}: ${one(c.subject)}`, 16]],
    names.length && [[words.by, 16, true], ...names.map((n) => [n, 15])],
    c.supervisor.trim() && [[words.sup, 16, true], [c.supervisor, 15]],
    [[[c.stage, c.year].map(one).filter(Boolean).join(' - '), 14]],
  ].map((g) => (g || []).filter((x) => x && (x[3] || one(x[0])))).filter((g) => g.length);
  const { font } = r.options;
  for (let k = 1; ; k -= 0.1) {
    const blocks = groups.map((g) => g.map(([text, size, bold = false, logo, framed]) => {
      if (logo) {
        const scale = Math.min(110 / logo.h, 160 / logo.w) * r.options.logoScale * k;
        return { kind: 'logo', logo, w: logo.w * scale, h: logo.h * scale, before: 0 };
      }
      const t = one(text);
      const b = { kind: 'cover', text: t, dir: detectDir(t, dir), font, size: Math.round(size * k * 2) / 2, bold, framed, before: 0, lines: wrap(t, font, bold, (WIDTH * 0.97) / (size * k)) };
      b.h = b.lines.length * b.size * METRICS[font][0] * HEADING_SPACING + (framed ? 24 : 0);
      return b;
    }));
    const free = HEIGHT - 30 - blocks.flat().reduce((s, b) => s + b.h, 0);
    if (free < 0 && k > 0.5) continue;
    const gap = Math.max(0, Math.floor(free / Math.max(1, blocks.length - 1)));
    blocks.forEach((g, i) => i && (g[0].before = gap));
    return blocks.flat();
  }
}

/** Everything the preview and the Word file need. `pages` counts the text without the cover and the contents. */
export function layoutReport(r) {
  const dir = detectDir(r.cover.title + r.sections.map((s) => s.title + s.body.slice(0, 300)).join(' '));
  const blocks = bodyBlocks(r, dir);
  const body = paginate(blocks, r.options.spacing);
  const cover = r.options.cover ? coverBlocks(r, dir) : [];
  const toc = r.options.toc ? blocks.filter((b) => b.kind === 'h1' || b.kind === 'h2') : [];
  const perPage = Math.floor((HEIGHT - 50) / tocLine(r));
  const tocPages = Array.from({ length: Math.ceil(toc.length / perPage) }, (_, i) => toc.slice(i * perPage, (i + 1) * perPage));
  const common = { font: r.options.font, size: r.options.size, dir };
  return {
    dir, cover, toc, blocks, pages: body.length,
    all: [
      ...(cover.length ? [{ ...common, cover }] : []),
      ...tocPages.map((entries, i) => ({ ...common, toc: entries, first: !i })),
      ...body.map((lines, i) => ({ ...common, lines, number: i + 1 })),
    ],
  };
}

export const tocLine = (r) => r.options.size * METRICS[r.options.font][0] * 1.5;

/** Chooses the line spacing nearest to 1.5 that gives the wanted number of pages. False when none does; the nearest stays. */
export function fitPages(r) {
  const blocks = bodyBlocks(r, 'rtl');
  const steps = Array.from({ length: 15 }, (_, i) => (115 + i * 5) / 100).sort((a, b) => Math.abs(a - 1.5) - Math.abs(b - 1.5));
  // A last page with a few lines looks poor, and Word may differ by some lines, so it counts as half a miss.
  const off = (s) => {
    const pages = paginate(blocks, s);
    return Math.abs(pages.length - r.pages) + (pages.length > 1 && pages.at(-1).length < 6 ? 0.5 : 0);
  };
  let best = steps[0];
  for (const s of steps) if (off(s) < off(best)) best = s;
  r.options.spacing = best;
  return paginate(blocks, best).length === r.pages;
}

export const wordCount = (s) => s.split(/\s+/).filter(Boolean).length;
export const reportWords = (r) => r.sections.reduce((n, s) => n + wordCount(s.body), 0);

/** Draws one entry of layoutReport().all as SVG. */
export function drawPage(page, images) {
  const svg = el('svg', { viewBox: `0 0 ${PAGE.w} ${PAGE.h}`, class: 'sheet-svg', role: 'img', 'aria-label': page.number ? T.report.pagesCount(page.number) : '' });
  svg.append(el('rect', { width: PAGE.w, height: PAGE.h, fill: '#fff' }));
  const left = PAGE.margin;
  const right = PAGE.w - PAGE.margin;
  const middle = PAGE.w / 2;
  const write = (text, b, x, y, anchor = 'start', more = {}) => svg.append(textEl(text, b.font, {
    x, y, 'font-size': b.size, 'font-weight': b.bold ? 700 : 400, direction: b.dir, 'text-anchor': anchor, fill: b.color || '#000', ...more,
  }));
  const drop = (b) => b.size * METRICS[b.font][1];

  if (page.cover) {
    let y = PAGE.margin;
    for (const b of page.cover) {
      y += b.before;
      if (b.kind === 'logo') {
        const href = images.get(b.logo.id);
        if (href) svg.append(el('image', { x: middle - b.w / 2, y, width: b.w, height: b.h, href }));
      } else {
        if (b.framed) for (const at of [y, y + b.h]) svg.append(el('rect', { x: left, y: at, width: right - left, height: 1.5, fill: `#${COLOR}` }));
        const lh = (b.h - (b.framed ? 24 : 0)) / b.lines.length;
        b.lines.forEach((t, i) => write(t, { ...b, color: b.bold ? `#${COLOR}` : '' }, middle, y + (b.framed ? 12 : 0) + lh * (i + 1) - drop(b), 'middle'));
      }
      y += b.h;
    }
  } else if (page.toc) {
    let y = PAGE.margin + 40;
    if (page.first) write(T.report[page.dir].toc, { ...page, size: page.size + 4, bold: true, color: `#${COLOR}` }, middle, PAGE.margin + 20, 'middle');
    const lh = page.size * METRICS[page.font][0] * 1.5;
    const rtl = page.dir === 'rtl';
    for (const b of page.toc) {
      y += lh;
      const inset = b.kind === 'h2' ? INDENT : 0;
      const look = { ...page, dir: b.dir };
      write(b.text, look, rtl ? right - inset : left + inset, y, (b.dir === 'rtl') === rtl ? 'start' : 'end');
      write(String(b.page), { ...page, dir: 'ltr' }, rtl ? left : right, y, rtl ? 'start' : 'end');
    }
  } else {
    for (const b of page.lines) {
      const rtl = b.dir === 'rtl';
      const edge = rtl ? right : left;
      const y = PAGE.margin + b.y - drop(b);
      const look = { ...b, color: b.kind[0] === 'h' ? `#${COLOR}` : '' };
      const free = right - left - (rawWidth(b.text, b.font, b.bold) / 100) * b.size;
      const gaps = b.text.split(' ').length - 1;
      const spread = b.justify && !b.last && gaps && free > 0 ? { 'word-spacing': free / gaps } : {};
      if (b.mark) write(b.mark, b, edge, y);
      write(b.text, look, rtl ? edge - b.indent : edge + b.indent, y, 'start', spread);
    }
    write(String(page.number), { ...page, size: 11, dir: 'ltr' }, middle, PAGE.h - 40, 'middle');
  }
  return svg;
}
