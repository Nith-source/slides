/** The «حولنا» page. Its words are in about-info.js. */
import { T } from './strings.js';
import { ABOUT, VERSION } from './about-info.js';
import { emblem, h, icon, toast } from './ui.js';
import { copy, native } from './export.js';

/** Phones open the dialler; computers copy the number. */
async function call(phone) {
  if (native === 'android') return window.flutter_inappwebview.callHandler('dial', phone);
  if (!native && matchMedia('(pointer: coarse)').matches) return void (location.href = `tel:${phone}`);
  try {
    await copy(phone);
    toast(T.phoneCopied);
  } catch (e) {
    console.error(e);
    toast(phone);
  }
}

export function creatorCard({ name, role, photo, phone }) {
  const face = h('span', { class: 'face' }, icon('person'));
  if (photo) {
    const img = h('img', { src: photo, alt: '', onerror: () => img.replaceWith(icon('person')) });
    face.replaceChildren(img);
  }
  return h('article', { class: 'creator', 'aria-label': `${name}، ${role}` },
    h('div', { class: 'ring' }, face),
    h('h3', {}, name),
    h('span', { class: 'role-pill' }, role),
    phone && h('button', { type: 'button', class: 'btn secondary', 'aria-label': `${T.phone}: ${phone}`, onclick: () => call(phone) }, icon('phone'), h('span', { class: 'ltr' }, phone)));
}

export const aboutPage = () => [
  h('section', { class: 'brand' },
    emblem(), h('p', { class: 'latin' }, T.appLatin), h('h2', {}, T.appName), h('p', { class: 'tagline' }, T.tagline),
    h('p', { class: 'slogan' }, ABOUT.slogan), h('div', { class: 'fade-line' })),
  h('section', { class: 'about-card' }, ABOUT.intro.map((text) => h('p', {}, text))),
  h('section', { class: 'creators' },
    h('div', { class: 'ornament' }, h('h2', {}, ABOUT.creatorsTitle)),
    h('p', { class: 'tagline' }, ABOUT.creatorsIntro),
    h('div', { class: 'creator-row' }, ABOUT.creators.map(creatorCard))),
  h('section', { class: 'about-card closing' }, icon('quote'), h('p', {}, ABOUT.closing)),
  h('footer', { class: 'about-foot' },
    h('div', { class: 'fade-line' }), h('p', {}, ABOUT.madeIn), h('p', {}, ABOUT.rights),
    h('p', {}, T.version, ' ', h('span', { class: 'ltr' }, VERSION))),
];
