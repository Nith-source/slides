/** Writes the blocks of report.js as an editable Word file: real headings, lists, a contents field and page numbers. */
import { LATIN, fileName, loadLibrary, xml } from './export.js';
import { COLOR, INDENT, PAGE } from './report.js';
import { T } from './strings.js';

const DOCX = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const ARABIC_WORDS = /(\p{Script=Arabic}+(?:[ ،؛]+\p{Script=Arabic}+)*)/u;
const twips = (points) => Math.round(points * 20);

/** Word shows "2026-2027" reversed inside a right-to-left run, so each direction gets its own runs. */
function runs(text, dir, props = '') {
  const run = (part, rtl) => part && `<w:r><w:rPr>${props}${rtl ? '<w:rtl/>' : ''}</w:rPr><w:t xml:space="preserve">${xml(part)}</w:t></w:r>`;
  return text.split(dir === 'rtl' ? LATIN : ARABIC_WORDS).map((part, i) => run(part, (dir === 'rtl') === !(i % 2))).join('');
}

const sizes = (points) => `<w:sz w:val="${Math.round(points * 2)}"/><w:szCs w:val="${Math.round(points * 2)}"/>`;
const BOLD = '<w:b/><w:bCs/>';
const bidi = (dir) => (dir === 'rtl' ? '<w:bidi/>' : '<w:bidi w:val="0"/>');
const field = (code, shown) => `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${code} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>${shown}</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>`;

function styles({ font, size, spacing }) {
  const paragraph = (id, name, ppr, rpr = '', next = '') =>
    `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/>${next}<w:qFormat/><w:pPr>${ppr}</w:pPr><w:rPr>${rpr}</w:rPr></w:style>`;
  const space = (before, after, line) => `<w:spacing w:before="${twips(before)}" w:after="${twips(after)}" w:line="${Math.round(line * 240)}" w:lineRule="auto"/>`;
  const heading = (level, points, before, after) => paragraph(`Heading${level}`, `heading ${level}`, `<w:keepNext/><w:keepLines/>${space(before, after, 1.15)}<w:outlineLvl w:val="${level - 1}"/>`, `${BOLD}<w:color w:val="${COLOR}"/>${sizes(points)}`, '<w:next w:val="Normal"/>');
  const tab = `<w:tabs><w:tab w:val="right" w:leader="dot" w:pos="${twips(PAGE.w - 2 * PAGE.margin)}"/></w:tabs>`;
  return `${HEAD}<w:styles ${NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:eastAsia="${font}" w:cs="${font}"/>${sizes(size)}<w:lang w:val="en-US" w:eastAsia="en-US" w:bidi="ar-IQ"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:widowControl w:val="0"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/><w:pPr>${space(0, 6, spacing)}</w:pPr></w:style>
${heading(1, size + 4, 14, 6)}${heading(2, size + 1, 8, 4)}
${paragraph('ListParagraph', 'List Paragraph', space(0, 3, spacing))}
${paragraph('TOCHeading', 'TOC Heading', `${space(0, 12, 1.15)}<w:jc w:val="center"/>`, `${BOLD}<w:color w:val="${COLOR}"/>${sizes(size + 4)}`)}
${paragraph('TOC1', 'toc 1', tab + space(0, 0, 1.5))}${paragraph('TOC2', 'toc 2', `${tab}${space(0, 0, 1.5)}<w:ind w:left="${twips(INDENT)}"/>`)}
${paragraph('Cover', 'Cover', `${space(0, 0, 1.15)}<w:jc w:val="center"/>`)}</w:styles>`;
}

const level = (id, format, text) => `<w:abstractNum w:abstractNumId="${id}"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="${format}"/><w:lvlText w:val="${text}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${twips(INDENT)}" w:hanging="${twips(INDENT)}"/></w:pPr></w:lvl></w:abstractNum>`;
const NUMBERING = `${HEAD}<w:numbering ${NS}>${level(0, 'bullet', '•')}${level(1, 'decimal', '%1.')}<w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num><w:num w:numId="2"><w:abstractNumId w:val="1"/></w:num></w:numbering>`;

const pageSetup = (dir, inside = '', type = '') =>
  `<w:sectPr>${inside}${type}<w:pgSz w:w="${twips(PAGE.w)}" w:h="${twips(PAGE.h)}"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/>${inside ? '<w:pgNumType w:start="1"/>' : ''}${dir === 'rtl' ? '<w:bidi/>' : ''}</w:sectPr>`;

function picture({ w, h }) {
  const size = `cx="${Math.round(w * 12700)}" cy="${Math.round(h * 12700)}"`;
  return `<w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent ${size}/><wp:docPr id="1" name="Logo"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="1" name="Logo"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rIdLogo"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext ${size}/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
}

function coverParagraph(b, logo) {
  if (b.kind === 'logo') return logo ? `<w:p><w:pPr><w:pStyle w:val="Cover"/><w:spacing w:before="${twips(b.before)}" w:line="240" w:lineRule="auto"/></w:pPr>${picture(b)}</w:p>` : '';
  const edge = (side) => `<w:${side} w:val="single" w:sz="12" w:space="12" w:color="${COLOR}"/>`;
  return `<w:p><w:pPr><w:pStyle w:val="Cover"/>${b.framed ? `<w:pBdr>${edge('top')}${edge('bottom')}</w:pBdr>` : ''}${bidi(b.dir)}<w:spacing w:before="${twips(b.before)}"/></w:pPr>${runs(b.text, b.dir, `${b.bold ? `${BOLD}<w:color w:val="${COLOR}"/>` : ''}${sizes(b.size)}`)}</w:p>`;
}

/** The entries carry the page numbers of our own layout, so the page is right before Word updates it. */
function contents({ toc, dir }) {
  const mark = (type) => `<w:r><w:fldChar w:fldCharType="${type}"/></w:r>`;
  const start = `${mark('begin')}<w:r><w:instrText xml:space="preserve"> TOC \\o "1-2" \\h \\z \\u </w:instrText></w:r>${mark('separate')}`;
  return `<w:p><w:pPr><w:pStyle w:val="TOCHeading"/><w:pageBreakBefore/>${bidi(dir)}</w:pPr>${runs(T.report[dir].toc, dir)}</w:p>${toc.map((b, i) =>
    `<w:p><w:pPr><w:pStyle w:val="TOC${b.kind[1]}"/>${bidi(dir)}</w:pPr>${i ? '' : start}<w:hyperlink w:anchor="_Toc${i + 1}" w:history="1">${runs(b.text, b.dir)}<w:r><w:tab/></w:r>${field(`PAGEREF _Toc${i + 1} \\h`, b.page)}</w:hyperlink>${i === toc.length - 1 ? mark('end') : ''}</w:p>`).join('')}`;
}

function bodyParagraph(b, toc) {
  const style = { h1: 'Heading1', h2: 'Heading2', bullet: 'ListParagraph', number: 'ListParagraph' }[b.kind];
  const list = { bullet: 1, number: 2 }[b.kind];
  const n = toc.indexOf(b) + 1;
  return `<w:p><w:pPr>${style ? `<w:pStyle w:val="${style}"/>` : ''}${b.newPage ? '<w:pageBreakBefore/>' : ''}${list ? `<w:numPr><w:ilvl w:val="0"/><w:numId w:val="${list}"/></w:numPr>` : ''}${bidi(b.dir)}${b.newPage ? '<w:spacing w:before="0"/>' : ''}${b.justify ? '<w:jc w:val="both"/>' : ''}</w:pPr>${n ? `<w:bookmarkStart w:id="${n}" w:name="_Toc${n}"/>` : ''}${runs(b.text, b.dir)}${n ? `<w:bookmarkEnd w:id="${n}"/>` : ''}</w:p>`;
}

/** `layout` comes from layoutReport(r). */
export async function buildDocx(r, layout, images) {
  await loadLibrary(); // holds JSZip
  const { dir, cover, toc, blocks } = layout;
  const logoRef = cover.find((b) => b.kind === 'logo')?.logo;
  const [, type, data] = (logoRef && images.get(logoRef.id)?.match(/^data:image\/(png|jpeg);base64,(.+)$/)) || [];
  const front = `${cover.map((b) => coverParagraph(b, data)).join('')}${toc.length ? contents(layout) : ''}`;
  const footer = '<w:footerReference w:type="default" r:id="rIdFooter"/>';
  const document = `${HEAD}<w:document ${NS}><w:body>${front && `${front}<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/>${pageSetup(dir)}</w:pPr></w:p>`}${blocks.map((b) => bodyParagraph(b, toc)).join('')}${pageSetup(dir, footer)}</w:body></w:document>`;

  const rel = (id, kind, target) => `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${kind}" Target="${target}"/>`;
  const RELS = `${HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">`;
  const part = (name, kind) => `<Override PartName="/word/${name}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${kind}+xml"/>`;
  const zip = new window.JSZip();
  zip.file('[Content_Types].xml', `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/>${part('document', 'document.main')}${part('styles', 'styles')}${part('numbering', 'numbering')}${part('settings', 'settings')}${part('footer1', 'footer')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`);
  zip.file('_rels/.rels', `${RELS}${rel('rId1', 'officeDocument', 'word/document.xml')}<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`);
  zip.file('docProps/core.xml', `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${xml(r.cover.title)}</dc:title></cp:coreProperties>`);
  zip.file('word/_rels/document.xml.rels', `${RELS}${rel('rIdStyles', 'styles', 'styles.xml')}${rel('rIdNumbering', 'numbering', 'numbering.xml')}${rel('rIdSettings', 'settings', 'settings.xml')}${rel('rIdFooter', 'footer', 'footer1.xml')}${data ? rel('rIdLogo', 'image', `media/logo.${type}`) : ''}</Relationships>`);
  zip.file('word/document.xml', document);
  zip.file('word/styles.xml', styles(r.options));
  zip.file('word/numbering.xml', NUMBERING);
  zip.file('word/settings.xml', `${HEAD}<w:settings ${NS}><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
  zip.file('word/footer1.xml', `${HEAD}<w:ftr ${NS}><w:p><w:pPr><w:jc w:val="center"/></w:pPr>${field('PAGE', '1')}</w:p></w:ftr>`);
  if (data) zip.file(`word/media/logo.${type}`, data, { base64: true });
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: DOCX });
  return new File([blob], fileName(r.cover.title, 'docx'), { type: DOCX });
}
