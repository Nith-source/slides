/** Entry point: theme, routing, the home page, and app installation and updates. */
import { T } from './strings.js';
import { SAMPLE } from './sample.js';
import { button, confirmDialog, dialog, emblem, h, icon, iconButton, pickFile, promptDialog, toast } from './ui.js';
import {
  cleanImages, createProject, createReport, deleteProject, deleteReport, duplicateProject, duplicateReport, getTheme, images, listProjects, listReports,
  loadImages, loadProject, loadReport, reportKey, reportName, saveReport,
  normalize, projectFromJson, projectKey, projectName, projectToJson, saveProject, setTheme,
} from './storage.js';
import { canShare, download, fileName, native, share } from './export.js';
import { buildDeck } from './slides.js';
import { drawSlide } from './preview.js';
import { openAi, projectFromAi, pptxAnswer } from './ai.js';
import { closeReport, openReport } from './report-editor.js';
import { REPORTS, reportFromAi } from './report-ai.js';
import { drawPage, layoutReport } from './report.js';
import { aboutPage } from './about.js';
import { closeEditor, editorKeys, openEditor, showSelection } from './editor.js';

const root = document.getElementById('app');

/** Runs something that writes to storage and reports a full disk instead of failing silently. */
function tryStorage(run) {
  try {
    return run();
  } catch (e) {
    console.error(e);
    toast(T.saveFailed, { error: true });
    return undefined;
  }
}

// ---------------------------------------------------------------- title bar: theme, clock, help

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const color = getComputedStyle(document.documentElement).getPropertyValue('--page-bg').trim();
  document.querySelector('meta[name=theme-color]').content = color;
}

let installEvent;
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
});

function openTheme() {
  dialog(T.theme, h('div', { class: 'segmented', role: 'group', 'aria-label': T.theme },
      Object.entries(T.themes).map(([id, name]) =>
        h('button', {
          type: 'button', class: 'segment', 'aria-pressed': String(document.documentElement.dataset.theme === id),
          onclick: (e) => {
            applyTheme(id);
            tryStorage(() => setTheme(id));
            for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
          },
        }, name))));
}

const weekday = new Intl.DateTimeFormat('ar', { weekday: 'long' });
const two = (n) => String(n).padStart(2, '0');
const dateText = (d) => `${d.getFullYear()}/${two(d.getMonth() + 1)}/${two(d.getDate())}`;

function clock() {
  const now = new Date();
  return h('div', { class: 'clock' },
    h('strong', {}, h('span', { class: 'ltr' }, `${now.getHours() % 12 || 12}:${two(now.getMinutes())}`), now.getHours() < 12 ? ' ص' : ' م'),
    h('small', {}, h('span', { class: 'weekday' }, weekday.format(now), ' '), h('span', { class: 'ltr' }, dateText(now))));
}

/** Redraws the clock at the start of every minute, and at once when the app returns to the screen. */
let clockTimer;
function tick() {
  document.querySelector('.clock')?.replaceWith(clock());
  clearTimeout(clockTimer);
  clockTimer = setTimeout(tick, 60050 - (Date.now() % 60000));
}
document.addEventListener('visibilitychange', () => document.hidden || tick());

const titleBar = (start, title, ...end) =>
  h('header', { class: 'topbar' }, start, h('span', { class: 'mark' }), title, clock(), iconButton('theme', T.theme, openTheme), end);

function openHelp() {
  const close = dialog(T.help, [
    installEvent && button(T.installNow, async () => {
      close();
      await installEvent.prompt();
      installEvent = null;
    }, { kind: 'primary', icon: 'download' }),
    [...(native ? [] : T.installSections), ...T.helpSections].map(([title, text]) => h('details', {}, h('summary', {}, title), h('p', {}, text))),
  ]);
}

// ---------------------------------------------------------------- home

const openProject = (p) => (location.hash = `#/p/${p.id}`);

function create(data, sel = '') {
  const p = data;
  if (tryStorage(() => saveProject(p) ?? true)) location.hash = `#/p/${p.id}${sel}`;
}

function createdReport(r) {
  if (tryStorage(() => saveReport(r) ?? true)) location.hash = `#/r/${r.id}`;
}

/** Opens a project file or an AI answer (slides or a report) as a new project. False when the text is neither. */
async function importText(text) {
  try {
    const report = typeof text === 'string' ? reportFromAi(text) : text; // a report made in the app comes ready
    if (report) {
      createdReport(report);
      const short = layoutReport(report).pages < report.pages;
      toast(short ? T.report.tooShort : T.report.ready, { error: short });
      return true;
    }
    const made = projectFromAi(text);
    if (made) saveProject(made);
    const p = made || (await projectFromJson(text));
    toast(made ? T.aiReady : T.imported);
    location.hash = `#/p/${p.id}${made ? '/design' : ''}`; // the AI deck is complete: only its look is left to choose
    return true;
  } catch (e) {
    console.error(e);
    toast(e.name === 'QuotaExceededError' ? T.saveFailed : T.importFailed, { error: true });
    return e.name === 'QuotaExceededError';
  }
}

/** A file the user opened from outside (Files, WhatsApp, Explorer), sent by the native app. */
window.openIncoming = importText;

/** Shares the project file on phones and downloads it on computers. */
async function exportProject(p) {
  const file = new File([await projectToJson(p)], fileName(projectName(p), 'json'), { type: 'application/json' });
  const save = async () => {
    const message = await download(file);
    if (message) toast(message);
  };
  if (!canShare([file])) return save();
  // A new tap is needed: Safari blocks a share that starts after loading images.
  const close = dialog(T.ready, h('div', { class: 'stack' },
    button(T.share, async () => {
      if ((await share([file])) === 'downloaded') toast(T.shareBlocked, { error: true });
      close();
    }, { kind: 'hero', icon: 'share' }),
    button(T.download, () => {
      close();
      save();
    }, { icon: 'download' })));
}

function projectOptions(p) {
  const act = (run) => () => {
    close();
    run();
  };
  const close = dialog(projectName(p), h('div', { class: 'stack' },
    button(T.rename, act(() => promptDialog(T.projectName, projectName(p), (name) => {
      tryStorage(() => saveProject({ ...p, name }));
      renderHome();
    })), { icon: 'edit' }),
    button(T.duplicate, act(() => {
      tryStorage(() => duplicateProject(p));
      renderHome();
    }), { icon: 'copy' }),
    button(T.shareProject, act(() => exportProject(p)), { icon: 'share' }),
    button(T.remove, act(() => confirmDialog(T.deleteTitle, T.deleteText(projectName(p)), T.remove, () => {
      deleteProject(p.id);
      renderHome();
    })), { kind: 'danger', icon: 'trash' })));
}

const homeTile = (hue, name, label, onclick) =>
  h('button', { type: 'button', class: `home-tile ${hue}`, onclick }, h('span', { class: 'disc' }, icon(name)), h('span', { class: 'tile-label' }, label));

function projectRow(p) {
  const thumb = h('span', { class: 'thumb' });
  loadImages(p).catch(console.error).then(() => thumb.append(drawSlide(buildDeck(p)[0], images)));
  return h('li', { class: 'card project' },
    h('button', { type: 'button', class: 'project-open', onclick: () => openProject(p) }, thumb,
      h('span', { class: 'project-text' },
        h('strong', {}, projectName(p)),
        h('small', {}, T.slidesCount(p.slides.length)),
        h('small', { class: 'ltr' }, dateText(new Date(p.updatedAt))))),
    iconButton('more', T.options, () => projectOptions(p)));
}

const helpTile = () => h('button', { type: 'button', class: 'small-tile', onclick: openHelp }, icon('help'), h('span', {}, T.help));

/** The first page: slides or a report. */
function renderStart() {
  document.title = T.appName;
  root.className = 'home start';
  root.replaceChildren(
    titleBar(null, h('strong', { class: 'bar-title' }, T.appName), iconButton('info', T.about, () => (location.hash = '#/about'))),
    h('section', { class: 'brand' }, emblem(), h('p', { class: 'latin' }, T.appLatin), h('h1', {}, T.appName), h('p', { class: 'tagline' }, T.tagline), h('div', { class: 'fade-line' })),
    h('h2', { class: 'ask' }, T.startAsk),
    h('section', { class: 'home-grid' },
      homeTile('violet', 'slides', T.startSlides, () => (location.hash = '#/slides')),
      homeTile('blue', 'word', T.startReport, () => (location.hash = '#/reports')),
      h('div', { class: 'wide' }, helpTile())),
  );
}

const sectionBar = (title) => titleBar(iconButton('back', T.back, () => (location.hash = '#/')), h('h1', { class: 'bar-title' }, title));

function reportOptions(r) {
  const act = (run) => () => {
    close();
    run();
    renderReports();
  };
  const close = dialog(reportName(r), h('div', { class: 'stack' },
    button(T.duplicate, act(() => tryStorage(() => duplicateReport(r))), { icon: 'copy' }),
    button(T.remove, act(() => confirmDialog(T.report.deleteTitle, T.deleteText(reportName(r)), T.remove, () => {
      deleteReport(r.id);
      renderReports();
    })), { kind: 'danger', icon: 'trash' })));
}

function reportRow(r) {
  const layout = layoutReport(r);
  const thumb = h('span', { class: 'thumb sheet' });
  loadImages(r).catch(console.error).then(() => thumb.append(drawPage(layout.all[0], images)));
  return h('li', { class: 'card project' },
    h('button', { type: 'button', class: 'project-open', onclick: () => (location.hash = `#/r/${r.id}`) }, thumb,
      h('span', { class: 'project-text' },
        h('strong', {}, reportName(r)),
        h('small', {}, T.report.pagesCount(layout.pages)),
        h('small', { class: 'ltr' }, dateText(new Date(r.updatedAt))))),
    iconButton('more', T.options, () => reportOptions(r)));
}

function renderReports() {
  const reports = listReports();
  document.title = `${T.startReport} - ${T.appName}`;
  root.className = 'home';
  root.replaceChildren(
    sectionBar(T.startReport),
    h('section', { class: 'home-grid' },
      homeTile('violet', 'ai', REPORTS.S.ai, () => openAi(importText, REPORTS)),
      homeTile('green', 'add', T.report.create, () => createdReport(createReport()))),
    reports.length ? h('ul', { class: 'projects' }, reports.map(reportRow)) : h('p', { class: 'empty' }, T.report.none),
  );
}

function renderHome() {
  const projects = listProjects();
  document.title = `${T.startSlides} - ${T.appName}`;
  root.className = 'home';
  root.replaceChildren(
    sectionBar(T.startSlides),
    h('section', { class: 'home-grid' },
      homeTile('violet wide', 'ai', T.ai, () => openAi(importText)),
      homeTile('green', 'add', T.newProject, () => create(createProject())),
      homeTile('blue', 'slides', T.demo, () => create(normalize(SAMPLE))),
      h('button', { type: 'button', class: 'small-tile', onclick: () => pickFile('', async (file) => importText(/\.pptx$/i.test(file.name) ? await pptxAnswer(file).catch(() => '') : await file.text())) }, icon('upload'), h('span', {}, T.importProject)),
      helpTile()),
    projects.length ? h('ul', { class: 'projects' }, projects.map(projectRow)) : h('p', { class: 'empty' }, T.noProjects),
  );
}

function renderAbout() {
  document.title = `${T.about} - ${T.appName}`;
  root.className = 'about';
  root.replaceChildren(titleBar(iconButton('back', T.back, () => (location.hash = '#/')), h('h1', {}, T.about)), ...aboutPage());
  scrollTo(0, 0);
}

// ---------------------------------------------------------------- routing: #/ , #/slides , #/reports , #/about , #/p/<project>/<slide>  and  #/r/<report>

async function route() {
  document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  const [, page, id, sel] = location.hash.split('/');
  if (page === 'p') {
    if (showSelection(id, sel)) return;
    const p = loadProject(id);
    if (p) {
      await loadImages(p).catch(console.error);
      openEditor(root, p, sel);
      return;
    }
    history.replaceState(null, '', '#/slides');
  }
  closeEditor();
  closeReport();
  const r = page === 'r' && loadReport(id);
  if (r) {
    await loadImages(r).catch(console.error);
    openReport(root, r);
    return;
  }
  if (page === 'about') renderAbout();
  else if (page === 'reports' || page === 'r') renderReports();
  else if (page === 'slides' || page === 'p') renderHome();
  else renderStart();
  scrollTo(0, 0);
}

/** Android Back button, called by the native app. False on the first page: the app closes. */
window.handleBack = () => {
  const open = [...document.querySelectorAll('dialog[open]')].pop();
  if (open) open.close();
  else if (root.classList.contains('start')) return false;
  else root.querySelector('.topbar .icon-btn').click();
  return true;
};

addEventListener('hashchange', route);
addEventListener('keydown', editorKeys);

// Another tab changed a project: show its version instead of overwriting it.
addEventListener('storage', async (e) => {
  const [, page, id, sel] = location.hash.split('/');
  if (page === 'slides') renderHome();
  else if (page === 'reports') renderReports();
  else if (page === 'r' && e.key === reportKey(id)) route();
  else if (page === 'p' && e.key === projectKey(id)) {
    closeEditor();
    const p = loadProject(id);
    if (!p) return void (location.hash = '#/slides');
    await loadImages(p).catch(console.error);
    openEditor(root, p, sel);
  }
});

if (native) for (const side of ['top', 'bottom']) document.documentElement.style.setProperty(`--safe-${side}`, '0px');
applyTheme(Object.hasOwn(T.themes, getTheme()) ? getTheme() : 'dark');
route();
tick();
cleanImages().catch(console.error);
// Asks the browser not to evict saved projects. Not in the native apps: this request crashes the Windows web view plugin (0.6.0).
if (!native) navigator.storage?.persist?.().catch(console.error);

// ---------------------------------------------------------------- offline use and updates

// The native apps carry their own files; a worker would keep old ones after an update.
if ('serviceWorker' in navigator && !native) {
  const hadWorker = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./service-worker.js').then((reg) => {
    const offer = (worker) => toast(T.updateReady, { action: [T.update, () => worker.postMessage('activate')] });
    if (reg.waiting && hadWorker) offer(reg.waiting);
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      worker.addEventListener('statechange', () => worker.state === 'installed' && navigator.serviceWorker.controller && offer(worker));
    });
  }).catch(console.error);
  navigator.serviceWorker.addEventListener('controllerchange', () => hadWorker && location.reload());
}
