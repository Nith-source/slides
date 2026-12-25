/** Small DOM helpers: element builder, icons, message bar and dialogs. */
import { T } from './strings.js';

/** h('button', { class: 'btn', onclick }, 'text', child). Text is always inserted as text, never as HTML. */
export function h(tag, props = {}, ...children) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k in n && k !== 'list' && k !== 'form') n[k] = v;
    else n.setAttribute(k === 'class' ? 'class' : k, v === true ? '' : v);
  }
  n.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return n;
}

// 24px outline icons.
const ICONS = {
  add: 'M12 5v14M5 12h14',
  back: 'M9 6l6 6-6 6',
  forward: 'M15 6l-6 6 6 6',
  up: 'M6 15l6-6 6 6',
  down: 'M6 9l6 6 6-6',
  close: 'M6 6l12 12M18 6L6 18',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 010 12h-3',
  redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 000 12h3',
  play: 'M7 4l13 8-13 8z',
  download: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  upload: 'M12 16V5M7 9l5-5 5 5M5 20h14',
  share: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  menu: 'M4 7h16M4 12h16M4 17h16',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15 9h.01',
  camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 100-6 3 3 0 000 6z',
  help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 113.5 2.3c-.7.3-1 .8-1 1.7M12 17h.01',
  edit: 'M4 20h4L19 9l-4-4L4 16z',
  word: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  slides: 'M3 5h18v11H3zM12 16v4M8 20h8',
  check: 'M5 12l5 5 9-10',
  ai: 'M11 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  template: 'M4 5h16v14H4zM4 10h16M10 10v9',
  theme: 'M12 21a9 9 0 110-18 9 9 0 010 18zM12 3v18M12 8h7.5M12 13h8.8M12 18h5.5',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5M12 8h.01',
  phone: 'M6 3h3l2 5-2.5 1.5a11 11 0 006 6L16 13l5 2v3a3 3 0 01-3 3A15 15 0 013 6a3 3 0 013-3z',
  person: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  quote: 'M10 7H5v5h5zM10 12c0 3-1.500 4.500-4 5M19 7h-5v5h5zM19 12c0 3-1.500 4.500-4 5',
  list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
};

export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

export const button = (label, onclick, { kind = 'secondary', icon: name, ...rest } = {}) =>
  h('button', { type: 'button', class: `btn ${kind}`, onclick, ...rest }, name && icon(name), h('span', {}, label));

export const iconButton = (name, label, onclick, props = {}) =>
  h('button', { type: 'button', class: 'icon-btn', title: label, 'aria-label': label, onclick, ...props }, icon(name));

let toastTimer;
/** A short message at the bottom. `action`: [label, handler]. */
export function toast(message, { error = false, action } = {}) {
  const bar = document.getElementById('toast');
  bar.replaceChildren(h('span', {}, message), action ? button(action[0], action[1], { kind: 'ghost' }) : '');
  bar.className = error ? 'show error' : 'show';
  clearTimeout(toastTimer);
  if (!action) toastTimer = setTimeout(() => (bar.className = ''), error ? 7000 : 3000);
}

/** Opens a modal dialog and returns a function that closes it. */
export function dialog(title, content, { onClose, className = '' } = {}) {
  const close = () => d.close();
  const d = h(
    'dialog',
    { class: className, 'aria-label': title },
    h('div', { class: 'dialog-head' }, h('h2', {}, title), iconButton('close', T.close, close)),
    h('div', { class: 'dialog-body' }, content),
  );
  d.addEventListener('close', () => {
    d.remove();
    onClose?.();
  });
  d.addEventListener('click', (e) => e.target === d && close());
  document.body.append(d);
  d.showModal();
  return close;
}

export function confirmDialog(title, text, action, run) {
  const close = dialog(title, [
    h('p', {}, text),
    h('div', { class: 'row end' }, button(T.cancel, () => close()), button(action, () => {
      close();
      run();
    }, { kind: 'danger' })),
  ]);
}

export function promptDialog(title, value, run) {
  const input = h('input', { type: 'text', value, 'aria-label': title, maxLength: 120 });
  const close = dialog(title, h('form', {
    onsubmit: (e) => {
      e.preventDefault();
      close();
      run(input.value.trim());
    },
  }, input, h('div', { class: 'row end' }, button(T.cancel, () => close()), h('button', { class: 'btn primary' }, T.save))));
  input.select();
}

/** Opens the file picker and passes the chosen file on. */
export function pickFile(accept, run, capture) {
  // For "any file", newer Android versions show only the camera and photos inside an app.
  if (!accept && window.nativeApp === 'android') accept = 'application/*,text/*';
  const input = h('input', { type: 'file', accept, hidden: true, onchange: () => {
    input.remove();
    if (input.files[0]) run(input.files[0]);
  } });
  if (capture) input.setAttribute('capture', 'environment');
  input.addEventListener('cancel', () => input.remove());
  document.body.append(input); // iOS ignores inputs that are not in the page
  input.click();
}

export const emblem = () => h('div', { class: 'emblem', 'aria-hidden': 'true' }, h('span'));
