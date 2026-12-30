'use strict';
// Sayfa cihaza gore uyarlaniyor. Betik calismazsa her sey yine gorunuyor:
// App Store dugmesi acik, Google Play "yakında".
(() => {
  // Uygulama Play Store'a cikinca `true` yapin; dugme kendiliginden acilir.
  const PLAY_YAYINDA = false;
  const PLAY = 'https://play.google.com/store/apps/details?id=com.kitaplik.app&hl=tr';

  const ua = navigator.userAgent;
  // iPad kendini Mac olarak tanitiyor; dokunmatik olmasindan anlasiliyor.
  const apple = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  document.documentElement.dataset.cihaz = /Android/.test(ua) ? 'android' : apple ? 'apple' : 'bilgisayar';

  // Yuklenmeyen kapak kaldiriliyor; altindaki kitap adi gorunuyor.
  document.addEventListener('error', (o) => {
    if (o.target.matches?.('.kapak img')) o.target.remove();
  }, true);

  document.addEventListener('DOMContentLoaded', () => {
    if (PLAY_YAYINDA) {
      for (const s of document.querySelectorAll('.play')) {
        const a = document.createElement('a');
        a.className = 'indir play';
        a.href = PLAY;
        a.textContent = "Google Play'den indir";
        s.replaceWith(a);
      }
      for (const p of document.querySelectorAll('.play-notu')) p.remove();
    }

    // Kitaplar sayfasindaki arama: Turkce harf ve bosluk fark etmiyor.
    const ara = document.getElementById('kitap-ara');
    if (ara) {
      const sade = (s) => s.toLowerCase().replace(/ı/g, 'i').normalize('NFD').replace(/[^a-z0-9]/g, '');
      const bolumler = [...document.querySelectorAll('.harfler')].map((b) => [b, [...b.querySelectorAll('li')].map((l) => [l, sade(l.textContent)])]);
      const suz = () => {
        const a = sade(ara.value); let n = 0;
        for (const [b, l] of bolumler) {
          let var_ = 0;
          for (const [x, m] of l) { x.hidden = !m.includes(a); if (!x.hidden) var_++; }
          b.hidden = !var_; n += var_;
        }
        document.querySelector('.harf-gecis').hidden = !!a;
        document.getElementById('kitap-yok').hidden = n > 0;
      };
      ara.hidden = false;
      ara.addEventListener('input', suz);
      suz();
    }

    // Uzun sayfalarda (gizlilik, kosullar, destek) genis ekranda yan icindekiler.
    const ana = document.querySelector('main.belge');
    if (!ana) return;
    const liste = document.createElement('nav');
    liste.className = 'icindekiler';
    liste.setAttribute('aria-label', 'Bu sayfada');
    ana.querySelectorAll('h2').forEach((h, i) => {
      if (!h.id) h.id = 'bolum-' + (i + 1);
      const a = document.createElement('a');
      a.href = '#' + h.id;
      a.textContent = h.textContent;
      liste.append(a);
    });
    ana.before(liste);
  });
})();
