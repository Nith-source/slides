/**
 * The editor: slide list, form for the selected item, and live preview.
 * Phones show either the list or the form; from 1024px all three panes are visible.
 */
import { T } from './strings.js';
import { TEMPLATES } from './templates.js';
import { SAMPLE } from './sample.js';
import { button, dialog, h, icon, iconButton, pickFile, toast } from './ui.js';
import { SIZES, addImage, images, newSlide, normalize, projectName, rememberDefaults, saveProject } from './storage.js';
import { VARIANTS, buildDeck, detectDir, splitSentences } from './slides.js';
import { drawSlide } from './preview.js';
import { buildPptx, canShare, downloadAll, share } from './export.js';
import { buildPdf } from './pdf-export.js';

let root;
let project = null;
let sel = ''; // '' = the list on phones; otherwise 'design' | 'cover' | 'toc' | slide id | 'refs' | 'thanks'
let deck = [];
let ui = {}; // the three panes and the parts that update while typing

const wide = matchMedia('(min-width: 1024px)');
const current = () => sel || 'design';

// ---------------------------------------------------------------- opening and closing

export function openEditor(container, p, selection) {
  root = container;
  project = p;
  undoStack = [];
  redoStack = [];
  typingKey = null;
  sel = selection || '';
  render();
}

/** Called on navigation. False when that project is not the open one. */
export function showSelection(id, selection) {
  if (project?.id !== id) return false;
  sel = selection || '';
  typingKey = null;
  render();
  return true;
}

export function closeEditor() {
  project = null;
}

wide.addEventListener('change', () => project && render());

const go = (key) => (location.hash = `#/p/${project.id}/${key}`);

// ---------------------------------------------------------------- changes, autosave, undo

let undoStack = [];
let redoStack = [];
let typingKey = null;
let typingTime = 0;

function persist() {
  try {
    saveProject(project);
  } catch (e) {
    console.error(e);
    toast(T.saveFailed, { error: true });
  }
}

/**
 * The only way the project changes. Typing in one field (same `key`) counts as one undo step
 * and refreshes only the preview, so the field keeps its focus.
 */
function change(run, key = null) {
  const now = Date.now();
  const sameTyping = key && key === typingKey && now - typingTime < 2000;
  if (!sameTyping) {
    undoStack.push(JSON.stringify(project));
    if (undoStack.length > 100) undoStack.shift();
  }
  redoStack = [];
  typingKey = key;
  typingTime = now;
  run(project);
  persist();
  if (key) return refresh();
  // Rebuilding the page drops the keyboard focus: give it back to the same control.
  const controls = () => [...root.querySelectorAll('button, select, input[type=checkbox]')];
  const at = controls().indexOf(document.activeElement);
  render();
  if (at >= 0) controls()[at]?.focus({ preventScroll: true });
}

function travel(from, to) {
  if (!from.length) return;
  to.push(JSON.stringify(project));
  project = normalize(JSON.parse(from.pop()));
  typingKey = null;
  persist();
  render();
}
const undo = () => travel(undoStack, redoStack);
const redo = () => travel(redoStack, undoStack);

// ---------------------------------------------------------------- rendering

const slideItem = () => project.slides.find((s) => s.id === sel);

/** Keys of everything the user can select, in order. */
const order = () => ['design', ...deck.map((s) => s.key)];

const nameOf = (key) => {
  const i = project.slides.findIndex((s) => s.id === key);
  return i < 0 ? T[key] : project.slides[i].title.trim() || T.slide(i + 1);
};

function render() {
  deck = buildDeck(project);
  if (sel && !order().includes(sel)) {
    sel = 'design';
    history.replaceState(null, '', `#/p/${project.id}/design`);
  }
  document.title = `${projectName(project)} - ${T.appName}`;
  const keep = { list: ui.list?.scrollTop || 0, sameForm: ui.form?.dataset.key === current(), form: ui.form?.scrollTop || 0 };
  ui = {
    undo: iconButton('undo', T.undo, undo),
    redo: iconButton('redo', T.redo, redo),
    list: h('nav', { class: 'pane list-pane', 'aria-label': T.slidesCount(project.slides.length) }),
    form: h('main', { class: 'pane form-pane', 'data-key': current() }),
    live: h('aside', { class: 'pane live-pane', 'aria-label': T.preview }),
  };
  fillList();
  fillForm();
  root.className = `editor ${sel ? 'show-form' : 'show-list'}`;
  root.replaceChildren(
    h('header', { class: 'topbar' },
      iconButton('back', T.back, () => (location.hash = sel && !wide.matches ? `#/p/${project.id}` : '#/slides')),
      h('span', { class: 'mark' }),
      h('h1', {}, projectName(project)),
      ui.undo, ui.redo,
      iconButton('play', T.preview, openPreview, { class: 'icon-btn wide-only' }),
      button(T.export, startExport, { kind: 'primary compact', icon: 'download' })),
    ui.list, ui.form, ui.live,
    h('footer', { class: 'actions list-actions' }, button(T.addSlide, askSlide, { kind: 'hero', icon: 'add' }), button(T.template, () => go('design'), { icon: 'template' }), button(T.preview, openPreview, { icon: 'play' })),
    h('footer', { class: 'actions form-actions' }, stepButton(-1), stepButton(1)),
  );
  updateLive();
  ui.list.scrollTop = keep.list;
  if (keep.sameForm) ui.form.scrollTop = keep.form;
  else if (!wide.matches) scrollTo(0, 0);
}

function stepButton(step) {
  const keys = order();
  const target = keys[keys.indexOf(current()) + step];
  return button(step > 0 ? T.next : T.prev, () => go(target), { disabled: !target, kind: step > 0 ? 'primary' : 'secondary' });
}

/** After typing: recompute the slides and update what depends on them, leaving the form alone. */
function refresh() {
  deck = buildDeck(project);
  if (wide.matches || !sel) fillList();
  updateLive();
  root.querySelector('.topbar h1').textContent = projectName(project);
}

const currentSlide = () => deck.find((s) => s.key === current()) || deck[0];

function updateLive() {
  ui.undo.disabled = !undoStack.length;
  ui.redo.disabled = !redoStack.length;
  const s = currentSlide();
  const draw = () => drawSlide(s, images, nameOf(s.key));
  const problems = s.errors.map((e) => h('p', { class: 'warning' }, e));
  ui.live.replaceChildren(h('button', { type: 'button', class: 'live-slide', onclick: openPreview, title: T.preview }, draw()), ...problems.map((n) => n.cloneNode(true)));
  ui.mini?.replaceChildren(draw());
  ui.problems?.replaceChildren(...problems);
  if (ui.counter) updateCounter(s);
}

// ---------------------------------------------------------------- slide list

function fillList() {
  const scroll = ui.list.scrollTop;
  ui.list.replaceChildren(
    h('button', { type: 'button', class: 'list-item design', 'aria-current': String(current() === 'design'), onclick: () => go('design') }, icon('template'),
      h('span', { class: 'list-text' }, h('strong', {}, T.design), h('small', {}, T.templateNow(TEMPLATES.find((t) => t.id === project.template).name, TEMPLATES.length)))),
    h('ol', {}, deck.map(listItem)),
    button(T.addSlide, askSlide, { icon: 'add', class: 'btn secondary wide-only' }));
  ui.list.scrollTop = scroll;
}

function listItem(s) {
  const index = project.slides.findIndex((x) => x.id === s.key);
  const li = h('li', { class: `list-item status-${s.status}`, 'aria-current': String(current() === s.key) },
    h('button', { type: 'button', class: 'list-open', onclick: () => go(s.key) },
      h('span', { class: 'thumb' }, drawSlide(s, images)),
      h('span', { class: 'list-text' }, h('strong', {}, nameOf(s.key)), s.errors.length > 0 && h('small', { class: 'warning' }, s.errors[0]))));
  if (index < 0) return li;
  li.append(h('div', { class: 'list-tools' },
    iconButton('up', T.moveUp, () => move(index, index - 1), { disabled: index === 0 }),
    iconButton('down', T.moveDown, () => move(index, index + 1), { disabled: index === project.slides.length - 1 }),
    iconButton('copy', T.duplicate, () => duplicate(index)),
    iconButton('trash', T.remove, () => removeSlide(index))));
  if (matchMedia('(pointer: fine)').matches) {
    li.draggable = true;
    li.addEventListener('dragstart', (e) => e.dataTransfer.setData('text/x-slide', String(index)));
    li.addEventListener('dragover', (e) => {
      if (!e.dataTransfer.types.includes('text/x-slide')) return;
      e.preventDefault();
      li.classList.add('drop');
    });
    li.addEventListener('dragleave', () => li.classList.remove('drop'));
    li.addEventListener('drop', (e) => {
      e.preventDefault();
      li.classList.remove('drop');
      const from = e.dataTransfer.getData('text/x-slide');
      if (from !== '') move(Number(from), index);
    });
  }
  return li;
}

function askSlide() {
  const choose = (split) => () => {
    close();
    addSlide(split);
  };
  const close = dialog(T.addSlide, h('div', { class: 'stack' },
    button(T.kindText, choose(false), { icon: 'list' }),
    button(T.kindSplit, choose(true), { icon: 'image' })));
}

function addSlide(split = false) {
  const slide = newSlide({ split });
  const at = project.slides.findIndex((s) => s.id === sel);
  change((p) => p.slides.splice(at < 0 ? p.slides.length : at + 1, 0, slide));
  go(slide.id);
}

const move = (from, to) => from !== to && change((p) => p.slides.splice(to, 0, ...p.slides.splice(from, 1)));

const duplicate = (i) => change((p) => p.slides.splice(i + 1, 0, newSlide({ ...p.slides[i], id: '' })));

function removeSlide(i) {
  const wasOpen = project.slides[i].id === sel;
  const neighbour = project.slides[i + 1] || project.slides[i - 1];
  if (wasOpen) {
    sel = neighbour ? neighbour.id : 'cover';
    history.replaceState(null, '', `#/p/${project.id}/${sel}`);
  }
  change((p) => p.slides.splice(i, 1));
  toast(T.remove, { action: [T.undo, () => {
    undo();
    toast(T.saved);
  }] });
}

// ---------------------------------------------------------------- form building blocks

export const field = (label, control, hint) =>
  h('label', { class: 'field' }, h('span', { class: 'field-label' }, label), control, hint && h('small', {}, hint));

export const section = (title, ...content) => h('section', { class: 'card' }, h('h2', {}, title), content);

/** A text field bound to the project. `get(p)` returns the object that holds `prop`. */
function input(get, prop, { key = prop, multiline, after, ...props } = {}) {
  const node = h(multiline ? 'textarea' : 'input', {
    ...(multiline ? { rows: multiline } : { type: 'text' }),
    value: get(project)[prop],
    ...props,
    oninput: () => {
      node.dir = detectDir(node.value);
      change((p) => {
        get(p)[prop] = node.value;
        after?.(p);
      }, `${sel}:${key}`);
    },
  });
  node.dir = detectDir(node.value);
  return node;
}

const select = (label, options, value, onchange) => {
  const node = h('select', { 'aria-label': label, onchange: () => onchange(node.value) },
    options.map(([v, name]) => h('option', { value: v, selected: String(v) === String(value) }, name)));
  return node;
};

export const toggle = (label, checked, run) =>
  h('label', { class: 'toggle' }, h('input', { type: 'checkbox', checked, onchange: (e) => run(e.target.checked) }), h('span', {}, label));

export const segmented = (label, options, value, run) =>
  h('div', { class: 'segmented', role: 'group', 'aria-label': label }, options.map(([v, name]) =>
    h('button', { type: 'button', class: 'segment', 'aria-pressed': String(v === value), onclick: () => run(v) }, name)));

export function picture(ref, { add, remove, set, isLogo }) {
  const pick = (capture) => pickFile('image/*', async (file) => {
    const projectId = project?.id;
    try {
      const img = await addImage(file, isLogo);
      if (project?.id === projectId) set(img);
    } catch (e) {
      console.error(e);
      toast(T.imageFailed, { error: true });
    }
  }, capture);
  if (ref) {
    return h('div', { class: 'row' },
      images.has(ref.id) ? h('img', { class: 'picture', src: images.get(ref.id), alt: '' }) : h('p', { class: 'warning' }, T.imageMissing),
      button(remove, () => set(null), { kind: 'danger', icon: 'trash' }));
  }
  return h('div', { class: 'row' },
    button(add, () => pick(false), { icon: 'image' }),
    !isLogo && matchMedia('(pointer: coarse)').matches && button(T.fromCamera, () => pick(true), { icon: 'camera' }));
}

// ---------------------------------------------------------------- forms

function fillForm() {
  const key = current();
  const build = { design: designForm, cover: coverForm, toc: tocForm, refs: refsForm, thanks: thanksForm }[key] || slideForm;
  if (key !== 'design') {
    ui.mini = h('button', { type: 'button', class: 'mini-slide narrow-only', 'aria-label': T.preview, onclick: openPreview });
    ui.problems = h('div', { class: 'narrow-only', role: 'status' });
  }
  ui.form.append(...[ui.mini, ui.problems, build()].flat().filter(Boolean));
}

function designForm() {
  const sample = { ...normalize(SAMPLE), id: project.id };
  const base = project.cover.title.trim() ? project : sample;
  const choose = (id) => change((p) => {
    p.template = id;
    p.slides.forEach((s) => (s.template = null));
  });
  const set = (prop) => (v) => change((p) => (p.options[prop] = v));
  const o = project.options;
  return [
    section(T.template, h('div', { class: 'gallery' }, TEMPLATES.map((t) => {
      const slides = buildDeck({ ...base, template: t.id, slides: base.slides.map((s) => ({ ...s, template: null })) });
      const text = slides.filter((s) => s.kind === 'slide');
      return h('button', { type: 'button', class: 'template', 'aria-pressed': String(project.template === t.id), onclick: () => choose(t.id) },
        drawSlide(slides[0], images),
        h('span', { class: 'template-more' }, text.slice(0, 2).map((s) => drawSlide(s, images))),
        h('strong', {}, t.name));
    }))),
    section(T.fontSize, segmented(T.fontSize, SIZES.map((s) => [s, s]), o.fontSize, (size) => change((p) => {
      p.options.fontSize = size;
      p.slides.forEach((s) => (s.size = null));
    })), h('small', {}, T.fontSizeHint)),
    section(T.extraSlides, toggle(T.optToc, o.toc, set('toc')), toggle(T.optRefs, o.refs, set('refs')), toggle(T.optNumbers, o.numbers, set('numbers'))),
    section(T.footer, segmented(T.footer, Object.entries(T.footers), o.footer, set('footer'))),
  ];
}

function coverForm() {
  const cover = (p) => p.cover;
  const unit = { after: (p) => {
    try {
      rememberDefaults(p.cover);
    } catch (e) {
      console.error(e); // the project itself is saved separately and reports its own failure
    }
  } };
  const people = project.cover.participants;
  const focusName = (i) => ui.form.querySelectorAll('.person input')[i]?.focus();
  const addName = () => {
    change((p) => p.cover.participants.push(''));
    focusName(people.length - 1);
  };
  const person = (_, i) => h('div', { class: 'person' },
    input((p) => p.cover.participants, i, {
      key: `person${i}`, 'aria-label': T.participant(i + 1), placeholder: T.participant(i + 1), enterKeyHint: 'next',
      onkeydown: (e) => {
        if (e.key !== 'Enter' || e.ctrlKey || e.isComposing) return;
        e.preventDefault();
        if (i === people.length - 1) addName();
        else focusName(i + 1);
      },
    }),
    iconButton('up', T.moveUp, () => change((p) => p.cover.participants.splice(i - 1, 0, ...p.cover.participants.splice(i, 1))), { disabled: i === 0 }),
    iconButton('trash', T.remove, () => change((p) => p.cover.participants.splice(i, 1))));
  const stages = h('datalist', { id: 'stages' }, T.stages.map((value) => h('option', { value })));
  return [
    h('section', { class: 'card' }, field(T.title, input(cover, 'title', { multiline: 2, required: true })), field(T.subtitle, input(cover, 'subtitle'))),
    section(T.participants, people.map(person), button(T.addParticipant, addName, { icon: 'add' })),
    section(T.supervisor, h('div', { class: 'row' },
      input(cover, 'supervisor', { 'aria-label': T.supName, placeholder: T.supName }))),
    section(T.institution, h('small', {}, T.institutionHint),
      field(T.university, input(cover, 'university', unit)), field(T.college, input(cover, 'college', unit)),
      field(T.department, input(cover, 'department', unit)), field(T.stage, input(cover, 'stage', { ...unit, list: 'stages' })), stages,
      field(T.year, input(cover, 'year', unit))),
    section(T.logo, picture(project.cover.logo, {
      add: T.addLogo, remove: T.removeLogo, isLogo: true,
      set: (img) => change((p) => {
        p.cover.logo = img;
        unit.after(p);
      }),
    })),
  ];
}

function updateCounter(s) {
  const text = slideItem()?.body ?? project.refs.body;
  const words = text.split(/\s+/).filter(Boolean).length;
  const fit = s.body;
  const label = !fit ? '' : fit.status === 'ok' ? T.fitOk(fit.size) : fit.status === 'small' ? T.fitSmall(fit.size) : T.fitLong;
  ui.counter.className = `counter ${fit?.status || ''}`;
  ui.counter.replaceChildren(h('span', {}, T.counter(words, text.length)), h('strong', {}, label));
}

function slideForm() {
  const item = slideItem();
  const mine = (p) => p.slides.find((s) => s.id === item.id);
  const set = (prop, value) => change((p) => (mine(p)[prop] = value));
  ui.counter = h('div', { class: 'counter', role: 'status' });

  /** A per-slide setting with a button that makes it the setting of the whole presentation. */
  const override = (label, prop, options, deckOptions, deckProp) => {
    const apply = button(T.applyAll, () => {
      change((p) => {
        deckOptions(p)[deckProp] = mine(p)[prop];
        p.slides.forEach((s) => (s[prop] = null));
      });
      toast(T.applied);
    }, { kind: 'ghost', disabled: item[prop] === null });
    return h('div', { class: 'override' }, field(label, select(label, options, item[prop] ?? '', (v) => set(prop, prop === 'size' && v ? Number(v) : v || null))), apply);
  };

  const pictured = item.split || !!item.image;
  return [
    h('section', { class: 'card' },
      segmented(T.kind, [[false, T.kindText], [true, T.kindSplit]], pictured, (v) => v !== pictured && change((p) => Object.assign(mine(p), v ? { split: true } : { split: false, image: null }))),
      field(T.slideTitle, input(mine, 'title', { enterKeyHint: 'next' })),
      h('div', { class: 'row between' },
        segmented(T.bodyMode, [['text', T.modeText], ['bullets', T.modeBullets]], item.mode, (v) => set('mode', v)),
        button(T.toBullets, () => change((p) => {
          const s = mine(p);
          s.body = splitSentences(s.body).join('\n');
          s.mode = 'bullets';
        }), { kind: 'ghost', icon: 'list' })),
      field(T.body, input(mine, 'body', { multiline: 8 })),
      ui.counter),
    section(T.image, picture(item.image, { add: T.fromGallery, remove: T.removeImage, set: (img) => set('image', img) }),
      !item.image && item.imageHint && h('p', {}, T.imageIdea(item.imageHint)),
      !item.image && item.split && h('small', {}, T.splitHint)),
    section(T.slideLook,
      field(T.variant, select(T.variant, [['', T.auto], ...VARIANTS.map((v) => [v, v])], item.variant ?? '', (v) => set('variant', v || null))),
      override(T.template, 'template', [['', T.deckTemplate], ...TEMPLATES.map((t) => [t.id, t.name])], (p) => p, 'template'),
      override(T.fontSize, 'size', [['', T.deckSize], ...SIZES.map((s) => [s, s])], (p) => p.options, 'fontSize')),
    section(T.notes, input(mine, 'notes', { multiline: 3, 'aria-label': T.notes }), h('small', {}, T.notesHint)),
  ];
}

const tocForm = () => section(T.toc, h('p', {}, T.tocAuto), toggle(T.optToc, true, (v) => change((p) => (p.options.toc = v))));

function refsForm() {
  ui.counter = h('div', { class: 'counter', role: 'status' });
  return h('section', { class: 'card' },
    field(T.slideTitle, input((p) => p.refs, 'title')),
    field(T.refs, input((p) => p.refs, 'body', { multiline: 8 }), T.refsHint),
    ui.counter);
}

const thanksForm = () => h('section', { class: 'card' },
  field(T.thanksText, input((p) => p.thanks, 'text')),
  toggle(T.questionOn, project.thanks.showQuestion, (v) => change((p) => (p.thanks.showQuestion = v))),
  project.thanks.showQuestion && field(T.questionText, input((p) => p.thanks, 'question')));

// ---------------------------------------------------------------- full-screen preview

function openPreview() {
  const start = Math.max(0, deck.findIndex((s) => s.key === current()));
  const pages = buildDeck(project, true).map((s) => h('div', { class: 'page' }, drawSlide(s, images, nameOf(s.key))));
  const count = h('span', { class: 'ltr', role: 'status' });
  let at = start;
  const track = h('div', {
    class: 'track', tabIndex: 0,
    onscroll: () => {
      at = Math.round(Math.abs(track.scrollLeft) / track.clientWidth); // negative in right-to-left pages
      show();
    },
  }, pages);
  const show = () => {
    count.textContent = `${at + 1} / ${pages.length}`;
    before.disabled = at === 0;
    after.disabled = at === pages.length - 1;
  };
  const jump = (i, behavior = 'smooth') => pages[i]?.scrollIntoView({ behavior, inline: 'center', block: 'nearest' });
  const before = iconButton('back', T.prev, () => jump(at - 1));
  const after = iconButton('forward', T.next, () => jump(at + 1));
  const keys = (e) => {
    const step = { ArrowLeft: 1, ArrowRight: -1, PageDown: 1, PageUp: -1, ' ': 1 }[e.key];
    if (!step || (e.key === ' ' && e.target.closest('button'))) return;
    e.preventDefault();
    jump(at + step);
  };
  addEventListener('keydown', keys);
  dialog(T.preview, [track, h('div', { class: 'row center' }, before, count, after)], {
    className: 'fullscreen', onClose: () => removeEventListener('keydown', keys),
  });
  jump(start, 'instant');
  show();
  track.focus();
}

// ---------------------------------------------------------------- export

let exporting = false;

function startExport() {
  if (exporting) return;
  const problems = deck.flatMap((s) => {
    const missing = s.prims.some((p) => p.type === 'image' && !images.has(p.id));
    return [...s.errors, ...(missing ? [T.imageMissing] : [])].map((message) => ({ key: s.key, message }));
  });
  if (problems.length) {
    const close = dialog(T.blocked, h('div', { class: 'stack' }, problems.map(({ key, message }) =>
      h('button', { type: 'button', class: 'problem', onclick: () => {
        close();
        go(key);
      } }, h('strong', {}, nameOf(key)), h('span', {}, message)))));
    return;
  }

  const body = h('div', { class: 'stack' });
  const close = dialog(T.export, body);
  const choice = (label, ...builders) => button(label, () => exportFiles(async () => {
    const final = buildDeck(project, true);
    const files = [];
    for (const build of builders) files.push(await build(final, images, project.cover.title));
    return files;
  }, body, close), { icon: 'download' });
  body.append(h('p', {}, T.exportAs), choice(T.asPptx, buildPptx), choice(T.asPdf, buildPdf), choice(T.asBoth, buildPptx, buildPdf));
}

/** Shows progress in a dialog's `body` while `make` creates the files, then shares or downloads them. */
export async function exportFiles(make, body, close) {
  exporting = true;
  body.replaceChildren(h('p', { class: 'busy', role: 'status' }, T.building));
  try {
    const files = await make();
    if (canShare(files)) {
      // A second tap starts the share: Safari only allows it right after a touch.
      body.replaceChildren(
        h('p', { class: 'done' }, icon('check'), files.length > 1 ? T.readyBoth : T.ready),
        ...files.map((file) => h('p', { class: 'file-name' }, file.name)),
        button(T.share, async () => {
          if ((await share(files)) === 'downloaded') body.append(h('p', { class: 'warning' }, T.shareBlocked));
        }, { kind: 'hero', icon: 'share' }),
        button(T.download, async () => {
          const message = await downloadAll(files);
          if (message) body.append(h('p', { class: 'done', role: 'status' }, icon('check'), message));
        }, { icon: 'download' }),
        h('small', {}, T.shareHint));
    } else {
      close();
      const message = await downloadAll(files);
      if (message) toast(message);
    }
  } catch (e) {
    console.error(e);
    close();
    toast(T.exportFailed, { error: true });
  } finally {
    exporting = false;
  }
}

// ---------------------------------------------------------------- keyboard

export function editorKeys(e) {
  if (!project || !(e.ctrlKey || e.metaKey) || document.querySelector('dialog[open]')) return;
  const key = e.key.toLowerCase();
  const run = {
    enter: () => addSlide(),
    s: () => {
      persist();
      toast(T.saved);
    },
    z: e.shiftKey ? redo : undo,
    y: redo,
  }[key];
  if (!run) return;
  e.preventDefault();
  run();
}
