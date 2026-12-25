/** The page of one report: its length, cover, sections and format, with a preview of the Word pages. */
import { T } from './strings.js';
import { button, confirmDialog, dialog, h, iconButton, toast } from './ui.js';
import { LOGO_SCALES, REPORT_FONTS, REPORT_SIZES, MAX_PAGES, images, rememberDefaults, reportName, saveReport } from './storage.js';
import { detectDir } from './slides.js';
import { exportFiles, field, picture, section, segmented, toggle } from './editor.js';
import { PAGE_BREAK, drawPage, fitPages, layoutReport } from './report.js';
import { growReport } from './report-ai.js';
import { buildDocx } from './docx.js';

const R = T.report;
const wide = matchMedia('(min-width: 1024px)');
let root;
let report = null;
let opened; // indexes of the sections shown open
let timer;

export function openReport(container, r) {
  root = container;
  report = r;
  opened = new Set(r.sections.length === 1 ? [0] : []);
  render();
  scrollTo(0, 0);
}

export function closeReport() {
  report = null;
  clearTimeout(timer);
}

wide.addEventListener('change', () => report && render());

function persist() {
  try {
    saveReport(report);
  } catch (e) {
    console.error(e);
    toast(T.saveFailed, { error: true });
  }
}

/** Typing refreshes only the page count and the preview, so the field keeps its focus. */
function typed() {
  persist();
  clearTimeout(timer);
  timer = setTimeout(refresh, 250);
}

function change(run) {
  run(report);
  persist();
  const top = scrollY;
  const pane = root.querySelector('.form-pane')?.scrollTop;
  render();
  scrollTo(0, top);
  root.querySelector('.form-pane').scrollTop = pane;
}

function input(object, prop, { multiline, after, ...props } = {}) {
  const node = h(multiline ? 'textarea' : 'input', {
    ...(multiline ? { rows: multiline } : { type: 'text' }), value: object[prop], ...props,
    oninput: () => {
      node.dir = detectDir(node.value);
      object[prop] = node.value;
      after?.();
      typed();
    },
  });
  node.dir = detectDir(node.value);
  return node;
}

const sheets = (layout) => layout.all.map((p) => h('div', { class: 'sheet' }, drawPage(p, images)));

function refresh() {
  if (!report) return;
  const layout = layoutReport(report);
  const right = layout.pages === report.pages;
  const now = root.querySelector('.pages-now');
  now.textContent = R.now(layout.pages);
  now.className = `pages-now ${right ? 'done' : 'warning'}`;
  root.querySelector('.grow').hidden = layout.pages >= report.pages || !report.sections.some((s) => s.body.trim());
  root.querySelector('.topbar h1').textContent = reportName(report);
  if (wide.matches) root.querySelector('.live-pane').replaceChildren(...sheets(layout));
}

function openPreview() {
  dialog(T.preview, h('div', { class: 'sheets' }, sheets(layoutReport(report))), { className: 'fullscreen' });
}

function startExport() {
  const missing = !report.cover.title.trim() ? R.needTitle : !report.sections.some((s) => s.body.trim()) ? R.needText : '';
  if (missing) return toast(missing, { error: true });
  const r = report;
  const body = h('div', { class: 'stack' });
  const close = dialog(T.export, body);
  return exportFiles(async () => [await buildDocx(r, layoutReport(r), images)], body, close);
}

function grow() {
  const r = report;
  const stop = new AbortController();
  const status = h('div', { role: 'status' });
  const close = dialog(R.grow, status, { onClose: () => stop.abort() });
  const work = structuredClone(r);
  growReport(work, stop.signal, (message) => status.replaceChildren(h('p', { class: 'busy' }, message))).then((error) => {
    if (stop.signal.aborted) return;
    if (error) {
      if (!error.shown) console.error(error);
      status.replaceChildren(h('p', { class: 'warning' }, error.shown ? error.message : T.exportFailed));
      return;
    }
    close();
    if (report === r) change(() => Object.assign(r, { sections: work.sections, options: work.options }));
  }).catch((e) => stop.signal.aborted || console.error(e));
}

function lengthCard() {
  const fit = () => {
    let ok;
    change((r) => (ok = fitPages(r)));
    if (ok) return toast(R.fitted);
    return toast(layoutReport(report).pages < report.pages ? R.tooShort : R.tooLong, { error: true });
  };
  return section(R.pages,
    h('div', { class: 'row' },
      h('label', { class: 'row' }, h('span', {}, R.pagesWanted), h('select', { onchange: (e) => change((r) => (r.pages = Number(e.target.value))) },
        Array.from({ length: MAX_PAGES }, (_, i) => h('option', { value: i + 1, selected: i + 1 === report.pages }, String(i + 1))))),
      h('strong', { class: 'pages-now', role: 'status' }),
      button(R.fit, fit)),
    button(R.grow, grow, { icon: 'ai', class: 'btn secondary grow' }),
    h('small', {}, R.pagesHint));
}

function coverCard() {
  const c = report.cover;
  const remember = () => {
    try {
      rememberDefaults(c);
    } catch (e) {
      console.error(e); // the report itself is saved separately and reports its own failure
    }
  };
  const unit = (prop) => field(T[prop], input(c, prop, { after: remember }));
  const names = { text: c.participants.join('\n') };
  const r = report;
  return section(R.coverCard,
    toggle(R.optCover, report.options.cover, (v) => change((x) => (x.options.cover = v))),
    field(R.title, input(c, 'title', { multiline: 2 })),
    report.options.cover && [
      field(R.subject, input(c, 'subject')),
      field(R.students, input(names, 'text', { multiline: 3, after: () => (c.participants = names.text.split('\n')) }), R.studentsHint),
      field(R.teacher, input(c, 'supervisor')),
      unit('university'), unit('college'), unit('department'), unit('stage'), unit('year'),
      h('div', { class: 'field' }, h('span', { class: 'field-label' }, T.logo), picture(c.logo, {
        add: T.addLogo, remove: T.removeLogo, isLogo: true,
        set: (img) => report === r && change(() => {
          c.logo = img;
          remember();
        }),
      })),
      c.logo && [h('span', { class: 'field-label' }, R.logoSize),
        segmented(R.logoSize, LOGO_SCALES.map((x, i) => [x, R.logoSizes[i]]), report.options.logoScale, (v) => change((x) => (x.options.logoScale = v)))],
    ]);
}

function sectionCard(s, i) {
  const name = h('strong', {}, s.title || R.section(i + 1));
  const move = (to) => change((r) => {
    r.sections.splice(to, 0, ...r.sections.splice(i, 1));
    opened.clear();
  });
  const text = input(s, 'body', { multiline: 10 });
  const breakPage = () => {
    const at = text.value.slice(0, text.selectionStart).lastIndexOf('\n') + 1;
    text.setRangeText(`${PAGE_BREAK}\n`, at, at, 'end');
    text.dispatchEvent(new Event('input', { bubbles: true }));
    text.focus();
  };
  return h('details', { class: 'report-section', open: opened.has(i), ontoggle: (e) => (e.target.open ? opened.add(i) : opened.delete(i)) },
    h('summary', {}, name),
    h('div', { class: 'stack' },
      field(R.sectionTitle, input(s, 'title', { after: () => (name.textContent = s.title || R.section(i + 1)) })),
      field(T.body, text, R.bodyHint),
      button(R.newPage, breakPage, { icon: 'add' }),
      h('div', { class: 'row' },
        iconButton('up', T.moveUp, () => move(i - 1), { disabled: !i }),
        iconButton('down', T.moveDown, () => move(i + 1), { disabled: i === report.sections.length - 1 }),
        iconButton('trash', T.remove, () => {
          const remove = () => change((r) => {
            r.sections.splice(i, 1);
            opened.clear();
          });
          if (s.title.trim() || s.body.trim()) confirmDialog(R.deleteSection, s.title || R.section(i + 1), T.remove, remove);
          else remove();
        }))));
}

function formatCard() {
  const o = report.options;
  const set = (prop) => (v) => change((r) => (r.options[prop] = v));
  const spacings = [...new Set([1, 1.15, 1.5, 2, o.spacing])].sort((a, b) => a - b);
  return section(R.format,
    h('span', { class: 'field-label' }, R.font), segmented(R.font, REPORT_FONTS.map((f) => [f, f]), o.font, set('font')),
    h('span', { class: 'field-label' }, R.size), segmented(R.size, REPORT_SIZES.map((x) => [x, String(x)]), o.size, set('size')),
    h('span', { class: 'field-label' }, R.spacing), segmented(R.spacing, spacings.map((x) => [x, String(x)]), o.spacing, set('spacing')),
    toggle(T.optToc, o.toc, set('toc')));
}

function render() {
  document.title = `${reportName(report)} - ${T.appName}`;
  root.className = 'editor report show-form';
  root.replaceChildren(
    h('header', { class: 'topbar' },
      iconButton('back', T.back, () => (location.hash = '#/reports')), h('span', { class: 'mark' }), h('h1', {}, reportName(report)),
      button(R.export, startExport, { kind: 'primary compact', icon: 'download' })),
    h('main', { class: 'pane form-pane' },
      lengthCard(),
      coverCard(),
      section(R.sections, report.sections.map(sectionCard), button(R.addSection, () => change((r) => {
        opened.add(r.sections.length);
        r.sections.push({ title: '', body: '' });
      }), { icon: 'add' })),
      section(T.refs, input(report, 'refs', { multiline: 4, 'aria-label': T.refs }), h('small', {}, R.refsHint)),
      formatCard()),
    h('aside', { class: 'pane live-pane', 'aria-label': T.preview }),
    h('footer', { class: 'actions' }, button(T.preview, openPreview, { icon: 'play' }), button(R.export, startExport, { kind: 'primary', icon: 'download' })),
  );
  refresh();
}
