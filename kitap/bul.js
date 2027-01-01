'use strict';
// Uygulamadan paylasilan /kitap/?e=<eser kimligi> adresi. Kitabin hazir
// sayfasi varsa oraya gidiliyor; yoksa (yeni eklenen kitap) bilgisi
// katalogdan okunup burada gosteriliyor.
(async () => {
  const baslik = document.getElementById('baslik');
  const yazar = document.getElementById('yazar');
  const yok = () => { baslik.textContent = 'Kitap bulunamadı'; yazar.textContent = 'Bağlantı eski veya eksik olabilir.'; };
  const e = new URLSearchParams(location.search).get('e') || '';
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(e)) return yok();
  try {
    const l = await fetch('/kitap/adresler.json');
    const ad = l.ok && (await l.json())[e];
    if (ad) return location.replace(`/kitap/${ad}/`);
  } catch { /* liste inmedi: katalogdan okunuyor */ }
  try {
    // Anahtar gizli degil; uygulamanin icinde de var, yalnizca okuyor.
    const y = await fetch('https://pwqyrqwwanlkzgavxoyi.supabase.co/rest/v1/books?select=title,authors,cover_url,page_count,published_year'
      + `&work_id=eq.${e}&order=published_year.desc.nullslast&limit=1`, { headers: { apikey: 'sb_publishable_sKx03JUuibxckBTPvc2eJg_cZrpMz3f' } });
    const [k] = y.ok ? await y.json() : [];
    if (!k) return yok();
    baslik.textContent = k.title;
    yazar.textContent = [(k.authors || []).join(', '), k.published_year, k.page_count && k.page_count + ' sayfa'].filter(Boolean).join(' · ');
    document.title = k.title + ' | Kitaplık';
    const kapak = document.getElementById('kapak');
    kapak.querySelector('.harf').textContent = k.title;
    kapak.hidden = false;
    // Satis sitelerinin kapaklari sitede kullanilmiyor (izinleri yok).
    const u = (k.cover_url || '').replace('http://', 'https://');
    if (u.startsWith('https://') && !/kitapyurdu\.com|dr\.com\.tr|teklifkitap\.com/.test(u)) {
      const r = document.createElement('img');
      r.alt = k.title + ' kitap kapağı'; r.referrerPolicy = 'no-referrer'; r.src = u;
      kapak.append(r);
    }
  } catch { yok(); }
})();
