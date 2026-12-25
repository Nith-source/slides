/** Builds the .pptx from the same primitives the preview draws, then shares or downloads it. */
import { W, H, clean, detectDir } from './slides.js';
import { T } from './strings.js';

const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';

let library;
/** The PptxGenJS bundle (which contains JSZip) is local and loaded on the first use. */
export function loadLibrary() {
  library ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = new URL('./vendor/pptxgen.bundle.js', import.meta.url).href;
    s.onload = () => resolve(window.PptxGenJS);
    s.onerror = () => {
      library = null;
      s.remove();
      reject(new Error('PptxGenJS did not load'));
    };
    document.head.append(s);
  });
  return library;
}

function addText(slide, p, at) {
  const runs = p.paras.map(({ text, dir }, i) => ({
    text,
    options: {
      rtlMode: dir === 'rtl',
      align: p.align === 'start' ? (dir === 'rtl' ? 'right' : 'left') : p.align,
      lang: dir === 'rtl' ? 'ar-IQ' : 'en-US',
      breakLine: i < p.paras.length - 1,
      bullet: p.bullet ? { ...(p.bullet === 'number' && { type: 'number' }), indent: p.indent } : false,
      fontFace: p.font,
      fontSize: p.size,
      bold: p.bold,
      color: p.color,
      lineSpacingMultiple: p.spacing,
      paraSpaceAfter: p.gap,
    },
  }));
  slide.addText(runs, { ...at, margin: 0, valign: p.valign, objectName: p.name });
}

/** PowerPoint's own shapes for the polygons in slides.js. Its right triangle fills the bottom left corner. */
const SHAPES = {
  diamond: ['diamond'], hex: ['hexagon'], star: ['star8'], slantR: ['parallelogram'], slantL: ['parallelogram', { flipH: true }],
  triBL: ['rtTriangle'], triBR: ['rtTriangle', { flipH: true }], triTL: ['rtTriangle', { flipV: true }], triTR: ['rtTriangle', { flipH: true, flipV: true }],
};

function addPrim(slide, p, images) {
  const at = { x: p.x, y: p.y, w: p.w, h: p.h };
  const fill = { color: p.color, transparency: Math.round((1 - p.opacity) * 100) };
  const line = { color: p.color, width: 1.5 };
  if (p.type === 'rect') slide.addShape('rect', { ...at, fill });
  else if (p.type === 'ellipse') slide.addShape('ellipse', { ...at, fill });
  else if (p.type === 'round') slide.addShape('roundRect', { ...at, fill, rectRadius: Math.min(p.w, p.h) * 0.12 });
  else if (p.type === 'frame') slide.addShape('rect', { ...at, line });
  else if (p.type === 'ring') slide.addShape('ellipse', { ...at, line });
  else if (SHAPES[p.type]) slide.addShape(SHAPES[p.type][0], { ...at, fill, ...SHAPES[p.type][1] });
  else if (p.type === 'image') slide.addImage({ ...at, data: images.get(p.id), altText: p.name, objectName: p.name });
  else if (p.type === 'text' && !p.placeholder) addText(slide, p, at);
  else if (p.type === 'number') {
    slide.slideNumber = { ...at, fontFace: p.font, fontSize: p.size, color: p.color, align: 'center', valign: 'middle', margin: 0 };
  }
}

export const LATIN = /([A-Za-z0-9]+(?:[ .,:/_+&@#'-]+[A-Za-z0-9]+)*)/;

/**
 * Text runs of one Arabic paragraph. PowerPoint shows "ESP32" as "32ESP" and "2026-2027" reversed
 * when they sit in a run marked as Arabic, so Latin words and numbers get their own English run.
 */
const arabicRuns = (text, props) =>
  text.split(LATIN).map((part, i) => part && `<a:r>${i % 2 ? props.replace('lang="ar-IQ"', 'lang="en-US"') : props}<a:t>${xml(part)}</a:t></a:r>`).join('');

export const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const ENTITIES = { '&lt;': '<', '&gt;': '>', '&quot;': '"', '&apos;': "'", '&amp;': '&' };
const unxml = (s) => s.replace(/&(?:lt|gt|quot|apos|amp);/g, (e) => ENTITIES[e]);

const notesParagraph = (text) => {
  const rtl = detectDir(text) === 'rtl';
  const runs = rtl ? arabicRuns(text, '<a:rPr lang="ar-IQ" dirty="0"/>') : `<a:r><a:rPr lang="en-US" dirty="0"/><a:t>${xml(text)}</a:t></a:r>`;
  return `<a:p><a:pPr algn="${rtl ? 'r' : 'l'}" rtl="${rtl ? 1 : 0}"/>${runs}</a:p>`;
};

/** Finishes what PptxGenJS cannot do: bullet colour, mixed Arabic and Latin runs, right-to-left notes. */
async function polish(buffer, deck) {
  const zip = await window.JSZip.loadAsync(buffer);
  const edit = async (path, change) => zip.file(path, change(await zip.file(path).async('string')));
  for (const [i, s] of deck.entries()) {
    await edit(`ppt/slides/slide${i + 1}.xml`, (x) =>
      x.replace(/<a:buSzPct/g, `<a:buClr><a:srgbClr val="${s.accent}"/></a:buClr><a:buSzPct`)
        .replace(/<a:r>(<a:rPr lang="ar-IQ"[^]*?<\/a:rPr>)<a:t>([^<]*)<\/a:t><\/a:r>/g, (_, props, text) => arabicRuns(unxml(text), props)));
    if (s.notes) {
      const paragraphs = s.notes.split('\n').map(notesParagraph).join('');
      await edit(`ppt/notesSlides/notesSlide${i + 1}.xml`, (x) =>
        x.replace(/(idx="1"[^]*?<a:lstStyle\/>)<a:p>[^]*?<\/a:p>/, (_, head) => head + paragraphs));
    }
  }
  return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: PPTX });
}

export async function buildPptx(deck, images, title) {
  const PptxGenJS = await loadLibrary();
  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'WIDE', width: W, height: H });
  pptx.layout = 'WIDE';
  pptx.rtlMode = deck.dir === 'rtl';
  pptx.title = xml(clean(title));
  pptx.theme = { headFontFace: deck[0].tpl.fonts.head, bodyFontFace: deck[0].tpl.fonts.body };
  for (const s of deck) {
    const slide = pptx.addSlide();
    slide.background = { color: s.bg };
    for (const p of s.prims) addPrim(slide, p, images);
    if (s.notes) slide.addNotes(s.notes);
  }
  const blob = await polish(await pptx.write({ outputType: 'arraybuffer' }), deck);
  return new File([blob], fileName(title, 'pptx'), { type: PPTX });
}

// ---------------------------------------------------------------- handing the file to the user

export const fileName = (title, ext) =>
  `${clean(title).replace(/[\\/:*?"<>|\s]+/g, ' ').trim().slice(0, 80).replace(/[. ]+$/, '') || 'presentation'}.${ext}`;

/** 'android' or 'windows' inside the installed native apps (set by native/lib/main.dart), otherwise undefined. */
export const native = window.nativeApp;

/** The web view in the Windows app may stop at a clipboard permission, so the native app copies. */
export const copy = (text) => (native ? window.flutter_inappwebview.callHandler('copy', text) : navigator.clipboard.writeText(text));

/** What the user copied. A browser may refuse, or ask first. */
export const paste = async () => (native ? window.flutter_inappwebview.callHandler('paste') : navigator.clipboard.readText());

/** Web views cannot download or share, so the native app does it. */
async function encode(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return [file.name, file.type, btoa(binary)];
}

async function sendToNative(action, files) {
  return window.flutter_inappwebview.callHandler(action, ...(await Promise.all(files.map(encode))).flat());
}

/** Returns the message to show, or '' when the user closed the save window. */
export async function download(file) {
  if (native) return (await sendToNative('save', [file])) ? T.fileSaved : '';
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return T.downloaded;
}

export async function downloadAll(files) {
  let message = '';
  for (const [i, file] of files.entries()) {
    if (i && !native) await new Promise((r) => setTimeout(r, 800)); // browsers drop a download that starts at the same moment
    message = (await download(file)) || message;
  }
  return message;
}

/** Sharing is offered on touch devices only; computers simply download. */
export const canShare = (files) =>
  native ? native === 'android' : matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files });

/**
 * Must run directly inside a tap: Safari refuses a share that starts after a long wait.
 * Returns 'shared', 'cancelled', or 'downloaded' when the browser refuses this file type.
 */
export async function share(files) {
  if (native) return (await sendToNative('share', files)) ? 'shared' : 'cancelled';
  try {
    await navigator.share({ files, title: files[0].name });
    return 'shared';
  } catch (e) {
    if (e.name === 'AbortError') return 'cancelled';
    await downloadAll(files);
    return 'downloaded';
  }
}
