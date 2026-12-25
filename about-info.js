/** Everything written on the «حولنا» page. To change the page, change only this file. */

/** build_release.ps1 writes the version from native/pubspec.yaml here. */
export const VERSION = '1.10.1';

export const ABOUT = {
  slogan: 'وقتك للبحث، والتنسيق علينا.',
  intro: [
    'باني العروض تطبيق يحوّل عنوان بحثك ونصّه إلى عرض PowerPoint أو PDF منسّق وجاهز للتقديم، دون خبرة في التصميم.',
    'يعمل دون إنترنت، وتبقى عروضك محفوظة على جهازك.',
  ],
  creatorsTitle: 'منشئ التطبيق',
  creatorsIntro: 'صُمم هذا التطبيق وطُوّر بواسطة:',
  // photo: a square picture in icons/, such as 'icons/ahmed.jpg' (add it to FILES in service-worker.js too).
  // An empty photo shows a person icon; an empty phone shows no button.
  creators: [
    { name: 'أحمد بركات السعدوني', role: 'مطور التطبيق', photo: 'icons/ahmed.jpg', phone: '07763309569' },
  ],
  closing: 'لأن الفكرة الجيدة تستحق عرضًا يليق بها، صنعنا باني العروض ليكون خطوتك الأسهل نحو تقديم ناجح.',
  madeIn: 'صُمم وطُوّر في العراق',
  rights: 'جميع الحقوق محفوظة © 2026',
};
