/** Draws a slide from slides.js as SVG. 1 inch = 100 units, so it stays sharp at any size. */
import { W, H, cssFont, polygon } from './slides.js';

const NS = 'http://www.w3.org/2000/svg';
const U = 100;

export const el = (tag, attrs) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  return n;
};

export const textEl = (content, font, attrs) => {
  const n = el('text', attrs);
  n.style.fontFamily = cssFont(font);
  n.textContent = content;
  return n;
};

function drawText(p, accent, svg) {
  const px = (p.size / 72) * U;
  const line = px * p.lineHeight;
  const indent = (p.indent / 72) * U;
  let y = p.y * U;
  if (p.valign === 'middle') y += ((p.h - p.height) * U) / 2;
  p.paras.forEach((para, n) => {
    const rtl = para.dir === 'rtl';
    const side = p.align === 'start' ? (rtl ? 'right' : 'left') : p.align;
    const edge = (side === 'right' ? p.x + p.w : p.x) * U;
    const center = side === 'center';
    const anchor = center ? 'middle' : (side === 'right') === rtl ? 'start' : 'end';
    const x = center ? (p.x + p.w / 2) * U : edge + (rtl ? -indent : indent);
    const base = {
      fill: `#${p.color}`, 'font-size': px, direction: para.dir,
      'font-weight': p.bold ? 700 : 400, opacity: p.placeholder ? 0.35 : 1,
    };
    para.lines.forEach((text, i) => {
      const at = y + line - px * p.descent;
      if (p.bullet && i === 0) {
        svg.append(textEl(p.bullet === 'number' ? `${n + 1}.` : '•', p.font, { ...base, x: edge, y: at, fill: `#${accent}` }));
      }
      svg.append(textEl(text, p.font, { ...base, x, y: at, 'text-anchor': anchor }));
      y += line;
    });
    y += (p.gap / 72) * U;
  });
}

/** `images`: Map of image id to data URL. */
export function drawSlide(slide, images, label = '') {
  const svg = el('svg', { viewBox: `0 0 ${W * U} ${H * U}`, class: 'slide-svg', role: 'img', 'aria-label': label });
  svg.append(el('rect', { width: W * U, height: H * U, fill: `#${slide.bg}` }));
  for (const p of slide.prims) {
    const box = { x: p.x * U, y: p.y * U, width: p.w * U, height: p.h * U };
    const oval = { cx: (p.x + p.w / 2) * U, cy: (p.y + p.h / 2) * U, rx: (p.w / 2) * U, ry: (p.h / 2) * U };
    const fill = { fill: `#${p.color}`, 'fill-opacity': p.opacity };
    const stroke = { fill: 'none', stroke: `#${p.color}`, 'stroke-width': 2 };
    if (p.type === 'rect') svg.append(el('rect', { ...box, ...fill }));
    else if (p.type === 'round') svg.append(el('rect', { ...box, ...fill, rx: Math.min(p.w, p.h) * 0.12 * U }));
    else if (p.type === 'frame') svg.append(el('rect', { ...box, ...stroke }));
    else if (p.type === 'ellipse') svg.append(el('ellipse', { ...oval, ...fill }));
    else if (p.type === 'ring') svg.append(el('ellipse', { ...oval, ...stroke }));
    else if (polygon(p.type, 1, 1)) {
      svg.append(el('polygon', { points: polygon(p.type, p.w, p.h).map(([x, y]) => `${(p.x + x) * U},${(p.y + y) * U}`).join(' '), ...fill }));
    } else if (p.type === 'text') drawText(p, slide.accent, svg);
    else if (p.type === 'image') {
      const href = images.get(p.id);
      svg.append(href ? el('image', { ...box, href }) : el('rect', { ...box, fill: '#888', 'fill-opacity': 0.3 }));
    } else if (p.type === 'number') {
      const px = (p.size / 72) * U;
      svg.append(textEl(p.value, p.font, {
        x: oval.cx, y: oval.cy + px * 0.36, fill: `#${p.color}`, 'font-size': px, 'text-anchor': 'middle',
      }));
    }
  }
  return svg;
}
