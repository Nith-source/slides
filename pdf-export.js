/** Builds the .pdf: every page is a sharp picture of the slide, so Arabic text looks exactly like the preview. */
import { W, H, clean } from './slides.js';
import { drawSlide } from './preview.js';
import { fileName } from './export.js';

const WIDTH = 2560; // pixels
const HEIGHT = Math.round((WIDTH * H) / W);

async function drawPage(slide, images, ctx) {
  const svg = drawSlide(slide, images);
  svg.setAttribute('width', WIDTH);
  svg.setAttribute('height', HEIGHT);
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    ctx.drawImage(img, 0, 0, WIDTH, HEIGHT);
    if (slide.prims.some((p) => p.type === 'image')) {
      // Safari may leave out the pictures inside an SVG the first time it is drawn.
      await new Promise((r) => setTimeout(r, 150));
      ctx.drawImage(img, 0, 0, WIDTH, HEIGHT);
    }
  } finally {
    URL.revokeObjectURL(url);
  }
  // Not toBlob(): Chrome delays it by about a second per slide while something moves on the page.
  const data = ctx.canvas.toDataURL('image/jpeg', 0.92);
  if (!data.startsWith('data:image/jpeg')) throw new Error('The slide picture was not created');
  return Uint8Array.from(atob(data.slice(data.indexOf(',') + 1)), (ch) => ch.charCodeAt(0));
}

// shortcut: text in the PDF cannot be selected or searched, add an invisible text layer if users ask for it.
export async function buildPdf(deck, images, title) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');

  const parts = [];
  const offsets = [];
  let size = 0;
  const add = (part) => {
    parts.push(part);
    size += part.length; // all text here is ASCII
  };
  const object = (...content) => {
    offsets.push(size);
    add(`${offsets.length} 0 obj\n`);
    content.forEach(add);
    add('\nendobj\n');
  };

  const hexTitle = [...`\uFEFF${clean(title)}`.split('')].map((ch) => ch.charCodeAt(0).toString(16).padStart(4, '0')).join('');
  const box = `${W * 72} ${H * 72}`;
  add('%PDF-1.4\n');
  object('<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /DisplayDocTitle true >> >>');
  object(`<< /Type /Pages /Count ${deck.length} /Kids [${deck.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`);
  object(`<< /Title <${hexTitle}> >>`);
  for (const slide of deck) {
    const picture = await drawPage(slide, images, ctx);
    const n = offsets.length + 1;
    const draw = `${W * 72} 0 0 ${H * 72} 0 0 cm /Im Do`;
    object(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${box}] /Contents ${n + 1} 0 R /Resources << /XObject << /Im ${n + 2} 0 R >> >> >>`);
    object(`<< /Length ${draw.length} >>\nstream\n`, draw, '\nendstream');
    object(`<< /Type /XObject /Subtype /Image /Width ${WIDTH} /Height ${HEIGHT} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${picture.length} >>\nstream\n`, picture, '\nendstream');
  }
  const start = size;
  const count = offsets.length + 1;
  add(`xref\n0 ${count}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`);
  add(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new File(parts, fileName(title, 'pdf'), { type: 'application/pdf' });
}
