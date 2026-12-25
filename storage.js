/**
 * Storage. Project text lives in localStorage (written at once, so closing the app loses nothing);
 * images live in IndexedDB and are referenced by id.
 */
import { T } from './strings.js';
import { TEMPLATES } from './templates.js';
import { VARIANTS } from './slides.js';

const PROJECT = 'pb:project:';
const DEFAULTS = 'pb:defaults';
const THEME = 'pb:theme';

const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const parse = (s) => {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
};

// ---------------------------------------------------------------- project shape

const str = (v, d = '') => (typeof v === 'string' ? v : d);
const bool = (v, d) => (typeof v === 'boolean' ? v : d);
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
const imageRef = (v) =>
  v && typeof v.id === 'string' && v.w > 0 && v.h > 0 ? { id: v.id, w: Number(v.w), h: Number(v.h) } : null;
const templateIds = TEMPLATES.map((t) => t.id);
export const SIZES = [20, 22, 24, 26, 28, 32];

export const newSlide = (v = {}) => ({
  id: str(v.id) || newId(),
  title: str(v.title),
  body: str(v.body),
  mode: oneOf(v.mode, ['text', 'bullets'], 'text'),
  image: imageRef(v.image),
  split: bool(v.split, false), // keeps a picture box beside the text even before a picture is chosen
  imageHint: str(v.imageHint), // what the AI suggests for that box
  variant: oneOf(v.variant, VARIANTS, null), // null = automatic rotation
  template: oneOf(v.template, templateIds, null), // null = the deck's template
  size: oneOf(v.size, SIZES, null), // null = the deck's size
  notes: str(v.notes),
});

/** Coerces anything (an older version, an imported file) to a complete, safe project. */
export function normalize(v) {
  const raw = v && typeof v === 'object' ? v : {};
  const c = raw.cover || {};
  const o = raw.options || {};
  const seen = new Set(['design', 'cover', 'toc', 'refs', 'thanks']); // ids the editor uses itself
  return {
    id: str(raw.id) || newId(),
    name: str(raw.name),
    updatedAt: Number(raw.updatedAt) || Date.now(),
    template: oneOf(raw.template, templateIds, templateIds[0]),
    cover: {
      title: str(c.title),
      subtitle: str(c.subtitle),
      participants: Array.isArray(c.participants) ? c.participants.map((x) => str(x)) : [''],
      supervisor: str(c.supervisor) && [str(c.supTitle), str(c.supervisor)].filter(Boolean).join(' '), // the old separate title joins the name
      university: str(c.university),
      college: str(c.college),
      department: str(c.department),
      stage: str(c.stage),
      year: str(c.year),
      logo: imageRef(c.logo),
    },
    slides: (Array.isArray(raw.slides) ? raw.slides : []).map((x) => {
      const s = newSlide(x || {});
      if (seen.has(s.id)) s.id = newId();
      seen.add(s.id);
      return s;
    }),
    options: {
      toc: bool(o.toc, true),
      refs: bool(o.refs, false),
      numbers: bool(o.numbers, true),
      footer: oneOf(o.footer, ['none', 'title', 'stage'], 'none'),
      fontSize: oneOf(o.fontSize, SIZES, 24),
    },
    refs: { title: str(raw.refs?.title, T.defaults.refsTitle), body: str(raw.refs?.body) },
    thanks: {
      text: str(raw.thanks?.text, T.defaults.thanks),
      question: str(raw.thanks?.question, T.defaults.question),
      showQuestion: bool(raw.thanks?.showQuestion, true),
    },
  };
}

// ---------------------------------------------------------------- projects

export const projectKey = (id) => PROJECT + id;

export function listProjects() {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(PROJECT))
    .map((k) => parse(localStorage.getItem(k)))
    .filter(Boolean)
    .map(normalize)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export const loadProject = (id) => {
  const raw = parse(localStorage.getItem(projectKey(id)));
  return raw && normalize(raw);
};

/** Throws when storage is full; callers show the message. */
export function saveProject(p) {
  p.updatedAt = Date.now();
  localStorage.setItem(projectKey(p.id), JSON.stringify(p));
}

export const deleteProject = (id) => localStorage.removeItem(projectKey(id));

export const projectName = (p) => p.name.trim() || p.cover.title.trim() || T.untitled;

export const duplicateProject = (p) =>
  saveProject(normalize({ ...p, id: newId(), name: projectName(p) + T.copySuffix }));

const REMEMBERED = ['university', 'college', 'department', 'stage', 'year', 'logo'];

function academicYear() {
  const now = new Date();
  const y = now.getFullYear() - (now.getMonth() < 7 ? 1 : 0);
  return `${y}-${y + 1}`;
}

/** A new project. Its template is the one after the latest project's, so decks do not all look the same. */
export function createProject() {
  const template = templateIds[(templateIds.indexOf(listProjects()[0]?.template) + 1) % templateIds.length];
  const saved = parse(localStorage.getItem(DEFAULTS)) || { university: T.defaults.university, department: T.defaults.department };
  return normalize({ template, cover: { year: academicYear(), ...saved }, slides: [{}] });
}

export function rememberDefaults(cover) {
  localStorage.setItem(DEFAULTS, JSON.stringify(Object.fromEntries(REMEMBERED.map((k) => [k, cover[k]]))));
}

// ---------------------------------------------------------------- Word reports

const REPORT = 'pb:report:';
export const REPORT_FONTS = ['Times New Roman', 'Arial', 'Tahoma']; // the fonts slides.js can measure
export const REPORT_SIZES = [12, 13, 14, 16];
export const LOGO_SCALES = [0.7, 1, 1.5, 2];
export const MAX_PAGES = 30;
const within = (v, min, max, d) => (Number(v) >= min && Number(v) <= max ? Number(v) : d);

/**
 * `pages`: how many pages the teacher asked for, without the cover and the contents.
 * In a section's body each line is a paragraph; "## " starts a subheading and "- " a list item.
 */
export function normalizeReport(v) {
  const raw = v && typeof v === 'object' ? v : {};
  const c = raw.cover || {};
  const o = raw.options || {};
  const list = (x) => (Array.isArray(x) ? x : []);
  return {
    id: str(raw.id) || newId(),
    updatedAt: Number(raw.updatedAt) || Date.now(),
    pages: Math.round(within(raw.pages, 1, MAX_PAGES, 5)),
    cover: {
      ...Object.fromEntries(['title', 'subject', 'supervisor', 'university', 'college', 'department', 'stage', 'year'].map((k) => [k, str(c[k])])),
      participants: list(c.participants).map((x) => str(x)),
      logo: imageRef(c.logo),
    },
    sections: list(raw.sections).map((s) => ({ title: str(s?.title), body: str(s?.body) })),
    refs: str(raw.refs),
    options: {
      cover: bool(o.cover, true),
      toc: bool(o.toc, true),
      font: oneOf(o.font, REPORT_FONTS, REPORT_FONTS[0]),
      size: oneOf(o.size, REPORT_SIZES, 14),
      spacing: within(o.spacing, 1, 2, 1.5),
      logoScale: oneOf(o.logoScale, LOGO_SCALES, 1),
    },
  };
}

export const reportKey = (id) => REPORT + id;
export const listReports = () =>
  Object.keys(localStorage).filter((k) => k.startsWith(REPORT)).map((k) => parse(localStorage.getItem(k))).filter(Boolean)
    .map(normalizeReport).sort((a, b) => b.updatedAt - a.updatedAt);
export const loadReport = (id) => {
  const raw = parse(localStorage.getItem(reportKey(id)));
  return raw && normalizeReport(raw);
};
/** Throws when storage is full; callers show the message. */
export function saveReport(r) {
  r.updatedAt = Date.now();
  localStorage.setItem(reportKey(r.id), JSON.stringify(r));
}
export const deleteReport = (id) => localStorage.removeItem(reportKey(id));
export const reportName = (r) => r.cover.title.trim() || T.report.untitled;
export const duplicateReport = (r) => saveReport(normalizeReport({ ...r, id: newId(), cover: { ...r.cover, title: reportName(r) + T.copySuffix } }));

/** A new report, with the university from the last cover and the names from the last report. */
export const createReport = () =>
  normalizeReport({ cover: { ...createProject().cover, title: '', participants: listReports()[0]?.cover.participants ?? [''] }, sections: [{}] });

export const getTheme = () => localStorage.getItem(THEME);
export const setTheme = (t) => localStorage.setItem(THEME, t);

// ---------------------------------------------------------------- images

/** Images in memory: id to data URL. Read by the preview and the export. */
export const images = new Map();

let db;
const openDb = () =>
  (db ||= new Promise((resolve, reject) => {
    const r = indexedDB.open('pb-images', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('images', { keyPath: 'id' });
    r.onsuccess = () => {
      // Safari may close the connection in the background: reopen on the next use.
      r.result.onclose = () => (db = null);
      resolve(r.result);
    };
    r.onerror = () => {
      db = null;
      reject(r.error);
    };
  }));

async function store(mode, run) {
  const tx = (await openDb()).transaction('images', mode);
  const request = run(tx.objectStore('images'));
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(request?.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

async function putImage(data, w, h) {
  const id = newId();
  await store('readwrite', (s) => s.put({ id, data, time: Date.now() }));
  images.set(id, data);
  return { id, w, h };
}

const projectImages = (p) => [p.cover.logo, ...(p.slides ?? []).map((s) => s.image)] // a report has no slides
  .filter(Boolean).map((i) => i.id);

/** Loads a project's images into memory. */
export async function loadImages(p) {
  await Promise.all(
    projectImages(p).filter((id) => !images.has(id)).map(async (id) => {
      const row = await store('readonly', (s) => s.get(id));
      if (row) images.set(id, row.data);
    }),
  );
}

/** Resizes and compresses a picked file, then stores it. Logos keep their transparency. */
export async function addImage(file, isLogo = false) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, (isLogo ? 600 : 1600) / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * k));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * k));
    const g = canvas.getContext('2d');
    if (!isLogo) {
      g.fillStyle = '#fff';
      g.fillRect(0, 0, canvas.width, canvas.height);
    }
    g.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await putImage(canvas.toDataURL(isLogo ? 'image/png' : 'image/jpeg', 0.85), canvas.width, canvas.height);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Deletes images nothing uses. One day of grace protects an image just added in another tab. */
export async function cleanImages() {
  const used = new Set([...listProjects(), ...listReports()].flatMap(projectImages));
  used.add(parse(localStorage.getItem(DEFAULTS))?.logo?.id);
  const rows = await store('readonly', (s) => s.getAll());
  const old = rows.filter((r) => !used.has(r.id) && Date.now() - r.time > 86400000);
  if (old.length) await store('readwrite', (s) => void old.forEach((r) => s.delete(r.id)));
}

// ---------------------------------------------------------------- sharing a project as a file

const FORMAT = 'presentation-builder';
const IMAGE_DATA = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/;

export async function projectToJson(p) {
  await loadImages(p);
  const data = Object.fromEntries(projectImages(p).filter((id) => images.has(id)).map((id) => [id, images.get(id)]));
  return JSON.stringify({ format: FORMAT, version: 1, project: p, images: data });
}

/** Always creates a new project, so an import never overwrites the user's own copy. */
export async function projectFromJson(text) {
  const file = parse(text);
  if (file?.format !== FORMAT || !file.project) throw new Error('Not a project file');
  const p = normalize({ ...file.project, id: newId() });
  const stored = new Map();
  const bring = async (ref) => {
    const data = ref && file.images?.[ref.id];
    if (typeof data !== 'string' || !IMAGE_DATA.test(data)) return null;
    if (!stored.has(ref.id)) stored.set(ref.id, await putImage(data, ref.w, ref.h));
    return stored.get(ref.id);
  };
  p.cover.logo = await bring(p.cover.logo);
  for (const s of p.slides) s.image = await bring(s.image);
  saveProject(p);
  return p;
}
