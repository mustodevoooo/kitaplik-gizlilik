'use strict';
// Kitaplik yonetim paneli. Derleme adimi yok, dosya oldugu gibi yayinda.
//
// XSS: panel baskalarinin yazdigi metni YONETICI oturumunda gosteriyor.
// Bu yuzden innerHTML HIC kullanilmiyor; her metin `h()` uzerinden
// textContent olarak giriyor. Bu kural bozulmamali.
(() => {
const URL_ = 'https://pwqyrqwwanlkzgavxoyi.supabase.co';
const ANAHTAR = 'sb_publishable_sKx03JUuibxckBTPvc2eJg_cZrpMz3f'; // gizli degil, uygulamada da var
const BOSTA_DK = 30;
// Oturum sekmeyle birlikte kapaniyor (sessionStorage). Giriste "Bu cihazda
// oturumum acik kalsin" isaretlenirse o cihazda localStorage'da duruyor:
// sekme kapansa da kalir, bosta suresi islemez, sifre ve kod sorulmaz.
const OTURUM = 'kitaplik-yonetim', ACIK = OTURUM + '-acik';
const acikKalsin = () => localStorage.getItem(ACIK) === '1';
const yer_ = () => acikKalsin() ? localStorage : sessionStorage;
const depo = { getItem: (k) => yer_().getItem(k), setItem: (k, v) => yer_().setItem(k, v), removeItem: (k) => { localStorage.removeItem(k); sessionStorage.removeItem(k); } };
const db = supabase.createClient(URL_, ANAHTAR, { auth: { storage: depo, storageKey: OTURUM, detectSessionInUrl: false } });
const kok = document.getElementById('kok');

function h(ad, o, ...cocuk) {
  const e = document.createElement(ad);
  for (const [k, v] of Object.entries(o || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class' || k.includes('-') || k === 'for' || k === 'role') e.setAttribute(k, v);
    else e[k] = v;
  }
  e.append(...cocuk.flat(9).filter((c) => c != null && c !== false));
  return e;
}
// Ic ice dizileri duzlestirir; replaceChildren diziyi yaziya ceviriyor.
const koy = (e, ...ic) => e.replaceChildren(...ic.flat(9).filter((c) => c != null && c !== false));
const p = (m, c) => h('p', { class: c }, m), bos = (m) => p(m, 'bos');
const dugme = (ad, is, c = '') => h('button', { type: 'button', class: 'b ' + c, onclick: async (ev) => {
  const b = ev.currentTarget; b.disabled = true; try { await is(); } catch (x) { bildir(x, true); } finally { b.disabled = false; } } }, ad);
let no = 0;
function alan(ad, girdi) { girdi.id = 'a' + ++no; girdi.classList.add('f'); return h('div', { class: 'alan' }, h('label', { for: girdi.id }, ad), girdi); }
const gir = (o) => h('input', { type: 'text', ...o }), cok = (o) => h('textarea', { rows: 4, ...o });
const haplar = (l, secili, sec) => h('div', { class: 'haplar' }, l.map(([k, ad]) => h('button', { type: 'button', class: 'hap', 'aria-pressed': String(k === secili), onclick: () => sec(k) }, ad)));
const uc = (sol, sag, c) => h('span', { class: 'uc' }, h('span', { class: 'kalin' }, sol), h('span', { class: c || 'soluk' }, sag));
const liste = (l) => h('dl', {}, l.map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, String(b)))));
const detay = (l) => h('dl', { class: 'd' }, l.filter((x) => x[1]).map(([a, b]) => h('div', {}, h('dt', {}, a), h('dd', {}, String(b)))));

const HATALAR = [[/JWT expired|session_not_found|refresh token/i, 'Oturum süresi doldu, yeniden giriş yap.'], [/Failed to fetch|NetworkError|Load failed/i, 'Bağlantı kurulamadı.'], [/yetkisiz/, 'Bu hesap yönetici değil.'], [/Could not find the function|schema cache|does not exist/i, 'Bu bölümün veritabanı kısmı henüz kurulmamış.']];
const hataMetni = (x) => { const m = String(x?.message || x); return (HATALAR.find(([r]) => r.test(m)) || [])[1] || m; };
function bildir(m, hata) {
  const yer = document.getElementById('bildirim'); if (!yer) return;
  yer.replaceChildren(h('div', { class: 'not' + (hata ? ' hata' : ''), role: hata ? 'alert' : 'status' }, h('span', {}, hata ? hataMetni(m) : m), h('button', { type: 'button', onclick: () => yer.replaceChildren() }, 'Tamam')));
}
async function cagir(ad, o) { const { data, error } = await db.rpc(ad, o); if (error) throw error; return data; }

const TZ = { timeZone: 'Europe/Istanbul' };
const gun = (t) => new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', ...TZ });
const saatli = (t) => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...TZ });
function once(t) { const d = Math.round((Date.now() - new Date(t)) / 60000); return d < 1 ? 'az önce' : d < 60 ? d + ' dk önce' : d < 1440 ? Math.floor(d / 60) + ' saat önce' : d < 10080 ? Math.floor(d / 1440) + ' gün önce' : gun(t); }
const TUR = { review: 'inceleme', quote: 'alıntı', discussion: 'düşünce', profile: 'profil', message: 'özel mesaj', review_comment: 'yorum', quote_comment: 'yorum', discussion_comment: 'yorum' };
const DURUM = { aktif: ['Aktif', 'yesil'], yonetici: ['Yönetici', 'soluk'], susturma: ['Susturuldu', 'sari'], aski: ['Askıda', 'kirmizi'] };

// Onay penceresi. `is` hata atarsa pencere acik kaliyor, yazilanlar gitmiyor.
function sor(baslik, icerik, dugmeAdi, is, c = 'bp') {
  const hata = h('div', { role: 'alert', class: 'kirmizi alt' });
  const d = h('dialog', { onclose: () => d.remove() }, h('h2', {}, baslik), icerik, hata, h('div', { class: 'dugmeler' },
    dugme(dugmeAdi, async () => { hata.textContent = ''; try { await is(); d.close(); } catch (x) { hata.textContent = hataMetni(x); } }, c), dugme('Vazgeç', () => d.close())));
  document.body.append(d); d.showModal();
}

// ------------------------------------------------------------------ giris
function kapi(...ic) { kok.replaceChildren(h('div', { class: 'giris' }, h('h1', {}, 'Kitaplık'), p('Yönetim paneli', 'soluk alt'), h('div', { id: 'bildirim' }), ic)); kok.querySelector('input')?.focus(); }
const form = (ad, is, ...ic) => { const b = h('button', { class: 'b bp', type: 'submit' }, ad);
  return h('form', { onsubmit: async (e) => { e.preventDefault(); b.disabled = true; try { await is(); } catch (x) { bildir(x, true); } finally { b.disabled = false; } } }, ic, b); };
// Uygulamadaki kullanici adiyla girisin aynisi. E-posta tarayiciya gelmiyor,
// deneme siniri sunucudaki fonksiyonda.
const AD_HATASI = { 401: 'Kullanıcı adı ya da şifre hatalı.', 403: 'E-posta adresin doğrulanmamış.', 429: 'Çok fazla deneme yapıldı. Biraz bekle ya da e-postanla gir.' };
async function adlaGir(ad, sifre) {
  const { data, error } = await db.functions.invoke('kullanici-adi-giris', { body: { kullanici_adi: ad, sifre } });
  if (error) throw new Error(AD_HATASI[error.context?.status] || 'Kullanıcı adıyla giriş şu an yapılamıyor. E-postanla girebilirsin.');
  const { error: oe } = await db.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token }); if (oe) throw oe;
}
function girisEkrani(mesaj) {
  const e = gir({ autocomplete: 'username', autocapitalize: 'none', spellcheck: false, required: true }), s = gir({ type: 'password', autocomplete: 'current-password', required: true }), kal = h('input', { type: 'checkbox' });
  kapi(form('Giriş yap', async () => { const ad = e.value.trim(), sifre = s.value; s.value = '';
    depo.removeItem(OTURUM); if (kal.checked) localStorage.setItem(ACIK, '1'); else localStorage.removeItem(ACIK);
    // "@ad" kullanici adi, "ad@site" e-posta.
    if (ad.indexOf('@') > 0) { const { error } = await db.auth.signInWithPassword({ email: ad, password: sifre });
      if (error) throw new Error(/Invalid login/i.test(error.message) ? 'E-posta ya da şifre hatalı.' : error.message);
    } else await adlaGir(ad.replace(/^@/, ''), sifre);
    await basla(); }, alan('Kullanıcı adı ya da e-posta', e), alan('Şifre', s), h('label', { class: 'sec' }, kal, 'Bu cihazda oturumum açık kalsın'), p('Yalnızca kendi telefonunda ya da bilgisayarında işaretle.', 'soluk alt')));
  if (mesaj) bildir(mesaj);
}
const kodAlani = () => gir({ inputMode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]{6}', maxLength: 6, required: true });
async function dogrula(factorId, kod) {
  const { error } = await db.auth.mfa.challengeAndVerify({ factorId, code: kod.value.trim() });
  if (error) { kod.value = ''; throw new Error('Kod kabul edilmedi. Uygulamadaki güncel kodu dene.'); } await basla();
}
async function ikinciAdim(f) { const k = kodAlani(); kapi(p('Doğrulama uygulamandaki 6 haneli kodu yaz.'), form('Doğrula', () => dogrula(f.id, k), alan('Kod', k)), h('div', { class: 'bosluk' }, dugme('Çıkış yap', cikis))); }
async function kurulum(eski) {
  for (const f of eski) await db.auth.mfa.unenroll({ factorId: f.id }); // yarim kalmis denemeler
  const { data, error } = await db.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Yönetim paneli' }); if (error) throw error;
  const k = kodAlani();
  kapi(h('h2', {}, 'İki adımlı doğrulamayı kur'), p('Panel yalnızca bununla açılıyor. iPhone’daki Parolalar uygulaması ya da Google Authenticator ile kareyi okut.'),
    h('img', { class: 'kare', alt: 'Doğrulama uygulaması için kare kod', src: data.totp.qr_code }), p(['Okutamazsan bu anahtarı elle gir: ', h('code', {}, data.totp.secret)], 'soluk'),
    form('Kurulumu bitir', () => dogrula(data.id, k), alan('Uygulamada görünen kod', k)));
}
let kimlik = null, sayac = 0;
async function cikis(mesaj) { clearTimeout(sayac); kimlik = null;
  // Baglanti yokken signOut oturumu silmeyebiliyor; cihazda iz kalmasin.
  try { await db.auth.signOut({ scope: 'local' }); } finally { depo.removeItem(OTURUM); localStorage.removeItem(ACIK); }
  document.querySelectorAll('dialog').forEach((d) => d.close()); girisEkrani(typeof mesaj === 'string' ? mesaj : ''); }
async function basla() {
  const { data: { session }, error: oe } = await db.auth.getSession();
  if (!session && oe?.name === 'AuthRetryableFetchError') throw oe; // baglanti yok, oturum duruyor
  if (!session) return girisEkrani();
  const { data: yonetici, error } = await db.rpc('is_admin', { u: session.user.id }); if (error) throw error;
  if (!yonetici) return cikis('Bu hesap yönetici değil.');
  const { data: aal } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== 'aal2') {
    const { data: f, error: fe } = await db.auth.mfa.listFactors(); if (fe) throw fe;
    const tamam = f.totp?.find((x) => x.status === 'verified');
    return tamam ? ikinciAdim(tamam) : kurulum((f.all || []).filter((x) => x.status !== 'verified'));
  }
  kimlik = session.user; kabuk(); bostaKur();
}
function bostaKur() { clearTimeout(sayac); if (kimlik && !acikKalsin()) sayac = setTimeout(() => { if (!acikKalsin()) cikis(BOSTA_DK + ' dakika işlem yapılmadığı için çıkış yapıldı.'); }, BOSTA_DK * 60000); }
// Baska sekmede cikis yapildi ya da oturum baska cihazdan kapatildi.
db.auth.onAuthStateChange((olay) => { if (olay !== 'SIGNED_OUT' || !kimlik) return; clearTimeout(sayac); kimlik = null; localStorage.removeItem(ACIK); document.querySelectorAll('dialog').forEach((d) => d.close()); girisEkrani('Oturum kapandı, yeniden giriş yap.'); });
for (const o of ['click', 'keydown']) document.addEventListener(o, bostaKur, { passive: true });

// ------------------------------------------------------------------ kabuk
const BOLUM = [['ozet', 'Özet', ozet], ['sikayet', 'Şikayetler', sikayetler, 'Topluluk'], ['icerik', 'İçerikler', icerikler], ['kullanici', 'Kullanıcılar', kullanicilar],
  ['katalog', 'Katalog', katalog, 'Kitaplar ve iletişim'], ['duyuru', 'Duyurular', duyurular], ['destek', 'Destek', destek],
  ['istatistik', 'İstatistikler', istatistik, 'Yönetim'], ['sistem', 'Sistem ve ayarlar', sistem], ['gecmis', 'Geçmiş ve yetkiler', gecmis]];
let govde, tur = 0;
function kabuk() {
  govde = h('div', {});
  kok.replaceChildren(h('div', { class: 'kabuk' }, h('nav', { 'aria-label': 'Panel bölümleri' }, h('div', { class: 'marka' }, h('b', {}, 'Kitaplık'), 'Yönetim'),
    h('div', { class: 'sekmeler' }, BOLUM.map(([k, ad, , grup]) => [grup && h('div', { class: 'grup' }, grup), h('button', { type: 'button', class: 'sekme', 'data-k': k, onclick: () => git(k) }, ad)])),
    h('div', { class: 'kim' }, kimlik.email, h('br'), h('button', { type: 'button', onclick: () => cikis() }, 'Çıkış yap'))),
  h('main', {}, h('div', { class: 'ic' }, h('header', {}, h('h1', { id: 'baslik', tabIndex: -1 })), h('div', { id: 'bildirim' }), govde))));
  const ilk = location.hash.slice(1); git(BOLUM.some((b) => b[0] === ilk) ? ilk : 'ozet'); rozetler();
}
async function git(k, arg) {
  const b = BOLUM.find((x) => x[0] === k), bu = ++tur; history.replaceState(null, '', '#' + k);
  document.querySelectorAll('.sekme').forEach((s) => s.dataset.k === k ? s.setAttribute('aria-current', 'page') : s.removeAttribute('aria-current'));
  document.getElementById('baslik').textContent = b[1]; document.getElementById('bildirim').replaceChildren(); govde.replaceChildren(p('Yükleniyor…', 'bekle'));
  try { const e = await b[2](arg); if (bu === tur) koy(govde, e); }
  catch (x) { if (bu === tur) govde.replaceChildren(p(hataMetni(x), 'kirmizi'), dugme('Yeniden dene', () => git(k, arg))); }
}
async function rozetler() { try { const o = await cagir('panel_ozet'); for (const [k, n] of [['sikayet', o.sikayet], ['destek', o.destek + o.veri_talebi]]) { const s = document.querySelector(`.sekme[data-k=${k}]`); s?.querySelector('.sayi')?.remove(); if (n) s?.append(h('span', { class: 'sayi' }, String(n))); } } catch { /* ozet ekrani hatayi zaten gosteriyor */ } }
const goster = (e) => { if (innerWidth <= 820) e.scrollIntoView({ block: 'start' }); };
// Solda liste, sagda secilenin ayrintisi.
function ikili(l, satir, ayrinti, bosMetin) {
  if (!l.length) return bos(bosMetin);
  const sag = h('div', { class: 'kart' }), sol = h('div', {});
  const sec = async (i, dokunus) => { [...sol.children].forEach((c, j) => c.setAttribute('aria-pressed', String(i === j))); sag.replaceChildren(p('Yükleniyor…', 'bekle')); try { koy(sag, await ayrinti(l[i])); } catch (x) { sag.replaceChildren(p(hataMetni(x), 'kirmizi')); } if (dokunus) goster(sag); };
  sol.append(...l.map((x, i) => h('button', { type: 'button', class: 'satir', onclick: () => sec(i, true) }, satir(x)))); sec(0);
  return h('div', { class: 'iki' }, sol, sag);
}
function sutunlar(l, ad) { const enb = Math.max(1, ...l.map((x) => x[1])); return [h('div', { class: 'grafik', role: 'img', 'aria-label': ad + ': ' + l.map((x) => x.join(' ')).join(', ') }, l.map(([, n]) => { const i = h('i'); i.style.height = Math.round(n / enb * 160) + 'px'; return h('div', {}, String(n), i); })), h('div', { class: 'eksen', 'aria-hidden': 'true' }, l.map(([a]) => h('span', {}, a)))]; }
const cubuk = (o) => { const i = h('i'); i.style.width = Math.round(o * 100) + '%'; return h('div', { class: 'cubuk' }, i); };

// ------------------------------------------------------------------ ozet
async function ozet() {
  const [o, as, hatalar] = await Promise.all([cagir('panel_ozet'), cagir('panel_asistanlar').catch(() => null), hataListesi().then((l) => l.filter(cozumlu)).catch(() => [])]);
  const is = (n, ad, not, k, a) => n == null ? null : h('button', { type: 'button', class: 'is' + (n ? '' : ' sifir'), onclick: () => git(k, a) }, h('span', { class: 'n' }, String(n)), h('span', { class: 'o' }, h('span', { class: 'kalin' }, ad), h('br'), h('span', { class: 'soluk' }, not)), h('span', { class: 'a' }, 'Aç'));
  return [h('h2', {}, 'İlgilenmen gerekenler'), h('div', { class: 'isler' },
    is(o.sikayet, 'Bekleyen şikayet', 'İncele, kaldır veya kapat', 'sikayet'), is(o.isaretli, 'İşaretlenen içerik', 'Yasaklı kelime, açık şikayet veya kısa sürede çok paylaşım', 'icerik', 'isaretli'),
    is(o.destek, 'Cevap bekleyen destek mesajı', 'Sitedeki formdan gelenler', 'destek'), is(o.veri_talebi, 'Kişisel veri talebi', o.veri_son_gun ? 'En yakın yasal süre: ' + gun(o.veri_son_gun) : 'Yasal cevap süresi 30 gün', 'destek'),
    is(o.kitap_istegi, 'Kitap isteği', 'Barkodu okutulup bulunamayanlar', 'katalog', 'istek'), is(o.katalog_bildirimi, 'Katalog bildirimi', 'Uygulamadan bırakılan notlar', 'katalog', 'istek'), is(as && as.oneri + hatalar.length, 'Asistan önerisi', as?.dun_gece ? `Son 24 saatte ${as.dun_gece} eksik giderildi` : 'Onayını bekleyen katalog düzeltmeleri', 'katalog', 'onay')),
  h('div', { class: 'iki' }, h('div', {}, h('h2', { class: 'alt' }, 'Son 7 günün paylaşımları'), sutunlar(o.hafta.map((g) => [new Date(g.gun + 'T12:00').toLocaleDateString('tr-TR', { weekday: 'short' }), g.adet]), 'Günlük paylaşım')),
    h('div', {}, h('h2', {}, 'Son 7 gün'), liste([['Toplam üye', o.uye], ['Yeni üye', o.yeni_uye], ['Uygulamayı açan', o.aktif], ['Bitirilen kitap', o.bitirilen], ['E-postasını doğrulamayan', o.yarim_kayit]])))];
}

// ------------------------------------------------------------------ sikayetler
const sicilMetni = (s) => { if (!s) return ''; const l = [s.sikayet > 1 && s.sikayet + ' şikayet', s.kaldirilan && s.kaldirilan + ' içeriği kaldırıldı', s.kisitlama && s.kisitlama + ' kez kısıtlandı'].filter(Boolean); return l.length ? l.join(', ') : 'Daha önce işlem görmemiş'; };
async function sikayetler(sonuc) {
  const l = await cagir('panel_sikayetler', { p_acik: !sonuc });
  const bitir = async (m) => { await git('sikayet', sonuc); rozetler(); bildir(m); };
  return [haplar([[false, 'Bekleyen'], [true, 'Sonuçlanan']], !!sonuc, (k) => git('sikayet', k)), ikili(l,
    (s) => [uc(s.nedenler[0], once(s.son)), h('span', { class: 'soluk' }, [TUR[s.tur], s.hedef.sahip && '@' + s.hedef.sahip.kullanici, s.adet > 1 && s.adet + ' şikayet'].filter(Boolean).join(', '))],
    (s) => {
      const k = (karar, m) => async (neden) => { await cagir('panel_sikayet_karar', { p_tur: s.tur, p_id: s.id, p_karar: karar, p_neden: neden || null }); await bitir(m); };
      const nedenle = (baslik, ad, f, aciklama) => () => { const n = gir({ value: s.nedenler[0], maxLength: 300 }); sor(baslik, [p(aciklama, 'soluk'), alan('Neden', n)], ad, () => f(n.value)); };
      const icerikMi = !['profile', 'message'].includes(s.tur);
      return [p(s.hedef.sahip ? `${s.hedef.sahip.ad}, @${s.hedef.sahip.kullanici} · ${TUR[s.tur]}${s.hedef.kitap ? ' · ' + s.hedef.kitap : ''} · ${once(s.hedef.tarih)}` : TUR[s.tur], 'soluk'),
        s.hedef.var ? h('div', { class: 'metin' + (s.hedef.gizli ? ' silik' : '') }, s.hedef.metin || '(yalnızca puan verilmiş, metin yok)') : p('Bu içerik artık yok, sahibi silmiş olabilir.', 'uyari'),
        detay([['Şikayet nedeni', s.nedenler.join(' · ')], ['Kaç kişi', String(s.adet)], ['Hesabın geçmişi', sicilMetni(s.sicil)], ['Hesap durumu', s.hedef.sahip?.kisit && DURUM[s.hedef.sahip.kisit][0]], ['Karar', sonuc && { kaldirildi: 'İçerik kaldırıldı', kisitlandi: 'Hesap susturuldu', kapatildi: 'Sorun bulunmadı' }[s.durum] + ', ' + saatli(s.karar_at)]]),
        h('div', { class: 'dugmeler' }, sonuc ? dugme('Kararı geri al', async () => { await k('geri_al', 'Karar geri alındı, şikayet yeniden bekliyor. Hesap susturulduysa Kullanıcılar bölümünden açabilirsin.')(); })
          : [icerikMi && s.hedef.var && dugme('İçeriği kaldır', nedenle('İçerik kaldırılsın mı?', 'Kaldır', k('kaldir', 'İçerik kaldırıldı.'), 'Kimse göremez, istersen geri getirebilirsin.'), 'bp'),
            s.hedef.sahip && dugme(icerikMi ? 'Kaldır ve 7 gün sustur' : '7 gün sustur', nedenle('Hesap 7 gün susturulsun mu?', 'Sustur', k(icerikMi ? 'kaldir_sustur' : 'sustur', 'Hesap 7 gün susturuldu.'), 'Okumaya devam eder ama paylaşım, yorum ve mesaj gönderemez.')),
            s.hedef.sahip && dugme('Hesaba git', () => git('kullanici', s.hedef.sahip.kullanici)), dugme('Sorun yok, kapat', () => k('kapat', 'Şikayet kapatıldı.')())])];
    }, sonuc ? 'Henüz sonuçlanan şikayet yok.' : 'Bekleyen şikayet yok. Yenisi gelince telefonuna bildirim düşer.')];
}

// ------------------------------------------------------------------ icerikler
async function icerikler(suzgecIlk) {
  let suzgec = suzgecIlk || null, turu = null, atla = 0; const kutu = h('div', {}), ust = h('div', {}), daha = h('div', { class: 'bosluk' }), ara = gir({ type: 'search', placeholder: 'Metin, kitap veya kullanıcı adı' }); let bekle, istek = 0;
  const satir = (c) => { const k = h('div', { class: 'ayar' }, h('div', {}, p(`@${c.sahip.kullanici} · ${TUR[c.tur]}${c.kitap ? ' · ' + c.kitap : ''} · ${once(c.created_at)}`, 'soluk'), h('div', { class: 'metin k' + (c.gizli ? ' silik' : '') }, c.metin || '(metin yok)'), c.isaret && h('span', { class: 'sari' }, c.isaret)),
    dugme(c.gizli ? 'Geri getir' : 'Kaldır', async () => { const f = async (neden) => { await cagir('panel_icerik_gorunurluk', { p_tur: c.tur, p_id: c.id, p_gizle: !c.gizli, p_neden: neden || null }); k.replaceWith(satir({ ...c, gizli: !c.gizli })); bildir(c.gizli ? 'İçerik geri getirildi.' : 'İçerik kaldırıldı. İstersen geri getirebilirsin.'); };
      if (c.gizli) return f(); const n = gir({ maxLength: 300 }); sor('İçerik kaldırılsın mı?', [p('Kimse göremez, istersen geri getirebilirsin.', 'soluk'), alan('Neden', n)], 'Kaldır', () => f(n.value)); })); return k; };
  const yukle = async (ekle) => { const bu = ++istek; if (!ekle) atla = 0; const l = await cagir('panel_icerikler', { p_arama: ara.value || null, p_tur: turu, p_suzgec: suzgec, p_atla: atla }); if (bu !== istek) return; atla += l.length;
    if (!ekle) kutu.replaceChildren(); kutu.append(...l.map(satir)); if (!atla) kutu.replaceChildren(bos('Buna uyan içerik yok.')); daha.replaceChildren(...(l.length === 50 ? [dugme('Daha fazla', () => yukle(true))] : [])); };
  const ciz = () => ust.replaceChildren(haplar([[null, 'Hepsi'], ['isaretli', 'İşaretlenen'], ['kaldirilan', 'Kaldırılan']], suzgec, (k) => { suzgec = k; ciz(); yukle().catch((x) => bildir(x, true)); }), haplar([[null, 'Her tür'], ['review', 'İnceleme'], ['quote', 'Alıntı'], ['discussion', 'Düşünce'], ['yorum', 'Yorum']], turu, (k) => { turu = k; ciz(); yukle().catch((x) => bildir(x, true)); }));
  ara.addEventListener('input', () => { clearTimeout(bekle); bekle = setTimeout(() => yukle().catch((x) => bildir(x, true)), 300); }); ciz(); await yukle();
  return [alan('Ara', ara), ust, kutu, daha, p('Kullanıcının yalnızca kendine sakladığı notlar ve alıntılar burada görünmez.', 'soluk bosluk')];
}

// ------------------------------------------------------------------ kullanicilar
async function kullanicilar(ilk) {
  const ara = gir({ type: 'search', value: ilk || '' }), kutu = h('div', {}); let bekle, istek = 0;
  const yukle = async () => { const bu = ++istek, l = await cagir('panel_kullanicilar', { p_arama: ara.value || null }); if (bu !== istek) return;
    kutu.replaceChildren(ikili(l, (u) => [uc(u.ad, ...DURUM[u.durum]), h('span', { class: 'soluk' }, '@' + u.kullanici)], kisi, 'Bu ada uyan kullanıcı yok.')); };
  async function kisi(x) {
    const u = await cagir('panel_kullanici', { p_id: x.id }), yenile = async (m) => { await yukle(); bildir(m); };
    const kisitla = (turu, baslik, metin) => () => { const n = gir({ maxLength: 300 }), g = h('select', {}, [['1', '1 gün'], ['7', '7 gün'], ['30', '30 gün'], ['', 'Süresiz']].map(([v, a]) => h('option', { value: v }, a))); g.value = turu === 'aski' ? '' : '7';
      sor(baslik, [p(metin, 'soluk'), alan('Süre', g), alan('Neden (kullanıcı da görür)', n)], 'Uygula', async () => { await cagir('panel_kisitla', { p_user: u.id, p_tur: turu, p_gun: g.value ? +g.value : null, p_neden: n.value || null }); await yenile('Hesap durumu güncellendi.'); }, turu === 'aski' ? 'bd' : 'bp'); };
    return [h('h2', {}, u.ad), p(`@${u.kullanici}, ${gun(u.uyelik)} tarihinden beri üye`, 'soluk'), u.hakkinda && p(u.hakkinda),
      liste([['Kitap', u.kitap], ['Paylaşım', u.paylasim], ['Aldığı şikayet', u.sicil.sikayet], ['Son görülme', u.son_gorulme ? once(u.son_gorulme) : 'Bilinmiyor']]),
      u.kisit && h('div', { class: 'uyari' }, `${DURUM[u.kisit.tur][0]}, ${u.kisit.until ? saatli(u.kisit.until) + ' tarihine kadar' : 'süresiz'}${u.kisit.neden ? '. Neden: ' + u.kisit.neden : ''}`),
      h('div', { class: 'dugmeler alt' }, u.yonetici ? p('Yönetici hesapları kısıtlanamaz.', 'soluk') : u.kisit ? dugme('Kısıtlamayı kaldır', async () => { await cagir('panel_kisit_kaldir', { p_user: u.id }); await yenile('Kısıtlama kaldırıldı.'); })
        : [dugme('Sustur', kisitla('susturma', 'Hesap susturulsun mu?', 'Okumaya devam eder ama paylaşım, yorum ve mesaj gönderemez.')), dugme('Askıya al', kisitla('aski', 'Hesap askıya alınsın mı?', 'Hiçbir şey paylaşamaz ve paylaşımları kimseye görünmez. 1.0.4 ve sonrasında uygulama bunu açıklayan bir ekran gösterir.'), 'bd')],
        dugme('Verisini indir', () => sor('Kişisel veri dosyası', p('Kullanıcının kendi verisinin kopyası iner. Yalnızca kendisi istediyse kullan; işlem geçmişe yazılır. Özel mesajların metni dosyada yer almaz.'), 'İndir', async () => { const v = await cagir('panel_kullanici_verisi', { p_id: u.id }); const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(v, null, 2)], { type: 'application/json' })), download: `kitaplik-${u.kullanici}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }))),
      h('h2', {}, 'Son paylaşımları'), u.son_paylasimlar.length ? u.son_paylasimlar.map((s) => h('div', { class: 'ayar' }, h('div', {}, h('span', { class: 'soluk' }, `${TUR[s.tur]}${s.kitap ? ' · ' + s.kitap : ''} · ${once(s.created_at)}`), h('div', { class: s.gizli ? 'silik' : '' }, s.metin || '(metin yok)')))) : p('Herkese açık paylaşımı yok.', 'soluk'),
      p('Özel mesajlar panelde görünmez. Yalnızca şikayet edilen mesaj Şikayetler bölümüne düşer.', 'soluk bosluk')];
  }
  ara.addEventListener('input', () => { clearTimeout(bekle); bekle = setTimeout(() => yukle().catch((x) => bildir(x, true)), 300); }); await yukle();
  return [alan('Ad veya kullanıcı adı', ara), kutu];
}

// ------------------------------------------------------------------ katalog
const isbnMi = (s) => { const d = s.replace(/\D/g, ''); return /^97[89]\d{10}$/.test(d) && [...d].reduce((t, c, i) => t + c * (i % 2 ? 3 : 1), 0) % 10 === 0 ? d : null; };
// Silme (SQL 193). Okurlarin kaydinda gecen kitap silinmiyor: raflari,
// incelemeleri ve alintilari da giderdi.
async function silSor(tur, id, bitti) {
  const o = await cagir('panel_silinecek', { p_tur: tur, p_id: id }), yazar = tur === 'yazar', n = o.kitaplar.length, B = { raf: 'raf kaydı', inceleme: 'inceleme', alinti: 'alıntı', not: 'not', tartisma: 'düşünce' };
  if (o.bagli_toplam > 0) return sor('Bu silinemiyor', [p([h('b', {}, o.ad), yazar ? ' adlı yazarın kitapları okurların kayıtlarında geçiyor: ' : ' okurların kayıtlarında geçiyor: ', Object.entries(o.bagli).filter(([, v]) => v > 0).map(([k, v]) => `${v} ${B[k] || k}`).join(', ') + '.']), p('Silinirse onların kayıtları da kaybolur. Bilgisini düzeltebilir ya da aynı kaydın doğrusuyla birleştirebilirsin.', 'soluk')], 'Tamam', async () => {});
  sor(yazar ? 'Yazar silinsin mi?' : 'Kitap silinsin mi?', [p(h('b', {}, o.ad)), yazar && n > 0 && [p(`Yalnızca bu yazara ait ${n} kitap da silinecek:`), p(o.kitaplar.slice(0, 12).join(', ') + (n > 12 ? ` ve ${n - 12} kitap daha` : '') + '.', 'soluk')], yazar && o.ortak > 0 && p(`Başka yazarlarla ortak ${o.ortak} kitap kalacak, bu yazarın adı o kitaplardan çıkarılacak.`, 'soluk'),
    !yazar && o.diger_baski > 0 && p(`Yalnızca bu baskı silinecek. Kitabın diğer ${o.diger_baski} baskısı kalacak.`, 'soluk'), p('Bu işlem geri alınamaz.', 'uyari')], 'Sil', async () => { await cagir('panel_sil', { p_tur: tur, p_id: id }); document.querySelectorAll('dialog').forEach((x) => x.close()); await bitti?.(); bildir(`“${o.ad}” silindi.`); }, 'bd');
}
const silYazisi = (ad, tur, id, bitti) => h('button', { type: 'button', class: 'yazi kirmizi', onclick: async (e) => { const b = e.currentTarget; b.disabled = true; try { await silSor(tur, id, bitti); } catch (x) { document.querySelectorAll('dialog').forEach((y) => y.close()); bildir(x, true); } finally { b.disabled = false; } } }, ad);
function kitapFormu(k, bitti) {
  const yeni = !k.id, A = { baslik: gir({ value: k.baslik || '', required: true }), yazar: gir({ value: (k.yazarlar || []).join(', '), disabled: !yeni }), yayinevi: gir({ value: k.yayinevi || '' }), yil: gir({ value: k.yil ?? '', inputMode: 'numeric' }), sayfa: gir({ value: k.sayfa ?? '', inputMode: 'numeric' }), isbn: gir({ value: k.isbn13 || '', inputMode: 'numeric' }), kapak: gir({ value: k.kapak || '', type: 'url' }), aciklama: cok({ value: k.aciklama || '' }) };
  const tam = (e, ad) => { const v = e.value.trim(); if (!v) return null; if (!/^\d+$/.test(v)) throw new Error(ad + ' yalnızca rakam olmalı.'); return +v; };
  // 1970 oncesi basimlarin ISBN'i yok; onlar icin acik bir isaret gerekiyor.
  const isbnsiz = h('input', { type: 'checkbox', onchange: () => { A.isbn.disabled = isbnsiz.checked; if (isbnsiz.checked) A.isbn.value = ''; } });
  const eksik = yeni ? [] : [[k.isbn13, 'ISBN'], [k.yayinevi, 'yayınevi'], [k.sayfa, 'sayfa sayısı']].filter(([v]) => !v).map(([, a]) => a);
  sor(yeni ? 'Kitap ekle' : 'Kitabı düzenle', [eksik.length > 0 && h('div', { class: 'uyari' }, 'Eksik: ' + eksik.join(', ')), k.kapak && h('div', { class: 'yan alt' }, h('img', { src: k.kapak, alt: 'Şu anki kapak' })), alan('Kitap adı', A.baslik), alan('Yazar (birden fazlaysa virgülle)', A.yazar), alan('Yayınevi', A.yayinevi), alan('Basım yılı', A.yil), alan('Sayfa sayısı', A.sayfa), alan('ISBN', A.isbn), yeni && h('label', { class: 'sec' }, isbnsiz, 'Bu baskının ISBN’i yok (eski basım)'), alan('Kapak adresi', A.kapak), alan('Açıklama', A.aciklama), !yeni && p(silYazisi('Bu kitabı sil', 'kitap', k.id, bitti))], yeni ? 'Ekle' : 'Kaydet', async () => {
    const yil = tam(A.yil, 'Basım yılı'), sayfa = tam(A.sayfa, 'Sayfa sayısı'), isbn = A.isbn.value.trim(); if (isbn && isbn !== k.isbn13 && !isbnMi(isbn)) throw new Error('ISBN geçerli değil.');
    if (A.kapak.value && !/^https:\/\//.test(A.kapak.value)) throw new Error('Kapak adresi https:// ile başlamalı.');
    if (yeni) { const yok = [[A.yayinevi.value.trim(), 'yayınevi'], [sayfa, 'sayfa sayısı'], [isbn || isbnsiz.checked, 'ISBN']].filter(([v]) => !v).map(([, a]) => a); if (yok.length) throw new Error('Zorunlu alan eksik: ' + yok.join(', ') + '.'); }
    if (yeni) await kitapEkle({ baslik: A.baslik.value, yazarlar: A.yazar.value, yayinevi: A.yayinevi.value, yil, sayfa, isbn, kapak: A.kapak.value, aciklama: A.aciklama.value });
    else { const d = { p_book_id: k.id }, ekle = (ad, v, e) => { if (String(v) !== String(e ?? '')) d[ad] = v; }; ekle('p_baslik', A.baslik.value, k.baslik); ekle('p_yayinevi', A.yayinevi.value, k.yayinevi); ekle('p_isbn13', isbn ? isbnMi(isbn) || isbn : '', k.isbn13); ekle('p_kapak', A.kapak.value, k.kapak); ekle('p_aciklama', A.aciklama.value, k.aciklama); if (yil !== (k.yil ?? null)) d.p_yil = yil ?? 0; if (sayfa !== (k.sayfa ?? null)) d.p_sayfa = sayfa ?? 0; if (Object.keys(d).length > 1) await cagir('kitabi_duzenle', d); }
    await bitti?.(); bildir(yeni ? 'Kitap eklendi.' : 'Kitap güncellendi.'); });
}
async function kitapEkle(k) {
  const isbn = k.isbn ? isbnMi(k.isbn) : null; if (k.isbn && !isbn) throw new Error('ISBN geçerli değil.');
  if (isbn && (await cagir('panel_kitap_ara', { p_arama: isbn })).some((x) => x.isbn13 === isbn)) throw new Error('Bu ISBN katalogda zaten var.');
  const yazarlar = k.yazarlar.split(/[,;]/).map((x) => x.trim()).filter(Boolean); if (!k.baslik.trim() || !yazarlar.length) throw new Error('Kitap adı ve yazar gerekli.');
  return cagir('kataloga_kitap_ekle', { p_book_id: null, p_baslik: k.baslik, p_yazarlar: yazarlar, p_kapak: k.kapak || null, p_yayinevi: k.yayinevi || null, p_yil: k.yil || null, p_isbn13: isbn, p_sayfa: k.sayfa || null, p_aciklama: k.aciklama || null });
}
// Uygulamadaki turler (lib/data/kategori_sozlugu.dart ile ayni).
const TURLER = ['Roman', 'Türk Edebiyatı', 'Dünya Edebiyatı', 'Klasikler', 'Öykü', 'Şiir', 'Deneme', 'Dram', 'Biyografi', 'Tarih', 'Felsefe', 'Psikoloji', 'Din', 'Politika', 'Bilim', 'Bilim Kurgu', 'Fantastik', 'Polisiye', 'Gerilim', 'Korku', 'Macera', 'Romantik', 'Kişisel Gelişim', 'Sanat', 'Mizah', 'Çocuk'];
function turFormu(id, ad, secili, bitti) { const s = new Set(secili);
  sor(ad, [p('Kitaba uyan türleri seç. En fazla altı tür seçilebilir.', 'soluk'), h('div', { class: 'haplar ince' }, TURLER.map((t) => h('button', { type: 'button', class: 'hap', 'aria-pressed': String(s.has(t)), onclick: (e) => { s.has(t) ? s.delete(t) : s.add(t); e.currentTarget.setAttribute('aria-pressed', String(s.has(t))); } }, t)))], 'Kaydet', async () => {
    if (!s.size) throw new Error('En az bir tür seç.'); if (s.size > 6) throw new Error('En fazla altı tür seçilebilir.');
    await cagir('panel_tur_yaz', { p_kitap: id, p_turler: TURLER.filter((t) => s.has(t)) }); await bitti?.(); bildir('Tür kaydedildi.'); }); }
async function yazarFormu(id, bitti) { const y = await cagir('panel_yazar', { p_id: id }); const a = gir({ value: y.ad, required: true, maxLength: 120 }), b = cok({ value: y.biyografi || '', rows: 7 }), g = gir({ type: 'url', value: y.gorsel || '' });
  sor(y.ad, [y.gorsel && h('div', { class: 'yan alt' }, h('img', { src: y.gorsel, alt: '' })), alan('Adı', a), p('Adı değişince bütün kitaplarında da değişir.', 'soluk'), alan('Tanıtım', b), alan('Fotoğraf adresi', g), p(silYazisi('Bu yazarı sil', 'yazar', id, bitti))], 'Kaydet', async () => { const ad = a.value.trim().replace(/\s+/g, ' '); if (!ad) throw new Error('Yazar adı gerekli.'); if (g.value && !/^https:\/\//.test(g.value)) throw new Error('Fotoğraf adresi https:// ile başlamalı.'); await cagir('panel_yazar_duzenle', { p_id: id, p_biyografi: b.value, p_gorsel: g.value, ...(ad !== y.ad && { p_ad: ad }) }); await bitti?.(); bildir('Yazar güncellendi.'); }); }
function yazarEkle() { const a = gir({ required: true }), b = cok(), g = gir({ type: 'url' }); sor('Yazar ekle', [alan('Adı', a), alan('Tanıtım', b), alan('Fotoğraf adresi', g)], 'Ekle', async () => { if (!a.value.trim()) throw new Error('Yazar adı gerekli.'); await cagir('yazar_ekle', { p_ad: a.value, p_biyografi: b.value || null, p_gorsel: g.value || null, p_dogum_yili: null, p_olum_yili: null }); bildir('Yazar eklendi.'); }); }
function csvOku(m) { m = m.replace(/^\uFEFF/, ''); const ilk = m.split('\n')[0], ay = ilk.split(';').length > ilk.split(',').length ? ';' : ','; const s = []; let r = [], v = '', t = false;
  for (let i = 0; i < m.length; i++) { const c = m[i]; if (t) { if (c === '"') { if (m[i + 1] === '"') { v += '"'; i++; } else t = false; } else v += c; } else if (c === '"') t = true; else if (c === ay) { r.push(v); v = ''; } else if (c === '\n') { r.push(v); s.push(r); r = []; v = ''; } else if (c !== '\r') v += c; } r.push(v); s.push(r); return s.filter((x) => x.some((y) => y.trim())); }
const sadeAd = (s) => s.toLocaleLowerCase('tr').replace(/ı/g, 'i').normalize('NFD').replace(/[^a-z0-9]/g, '');
function csvEkle() {
  const d = h('input', { type: 'file', accept: '.csv,text/csv' }), onizleme = h('div', {}); let kitaplar = [];
  const SUTUN = { baslik: ['kitapadi', 'baslik', 'kitap', 'title', 'ad'], yazarlar: ['yazar', 'yazarlar', 'author'], yayinevi: ['yayinevi', 'publisher'], yil: ['yil', 'basimyili', 'year'], sayfa: ['sayfa', 'sayfasayisi', 'pages'], isbn: ['isbn', 'isbn13'], kapak: ['kapak', 'kapakadresi', 'cover'] };
  d.addEventListener('change', async () => { kitaplar = []; onizleme.replaceChildren(); if (!d.files[0]) return; const s = csvOku(await d.files[0].text()), bas = s.shift().map(sadeAd), yer = Object.fromEntries(Object.entries(SUTUN).map(([k, l]) => [k, bas.findIndex((b) => l.includes(b))]));
    if (yer.baslik < 0 || yer.yazarlar < 0) return onizleme.replaceChildren(p('İlk satırda "Kitap adı" ve "Yazar" sütunları olmalı.', 'kirmizi'));
    if (s.length > 500) return onizleme.replaceChildren(p('Bir seferde en fazla 500 kitap eklenebilir.', 'kirmizi'));
    kitaplar = s.map((r) => Object.fromEntries(Object.entries(yer).map(([k, i]) => [k, i < 0 ? '' : (r[i] || '').trim()])));
    onizleme.replaceChildren(p(kitaplar.length + ' kitap bulundu. İlk beşi:'), h('div', { class: 'kutu' }, h('table', {}, kitaplar.slice(0, 5).map((k) => h('tr', {}, h('td', {}, k.baslik), h('td', {}, k.yazarlar), h('td', {}, k.isbn)))))); });
  sor('CSV ile toplu ekle', [p('Excel’de "CSV olarak kaydet" ile hazırla. Sütunlar: Kitap adı, Yazar, Yayınevi, Yıl, Sayfa, ISBN, Kapak. İlk ikisi zorunlu.', 'soluk'), alan('Dosya', d), onizleme], 'Kitapları ekle', async () => {
    if (!kitaplar.length) throw new Error('Önce bir dosya seç.'); let n = 0; const kalan = [], durum = p(''); onizleme.replaceChildren(durum);
    for (const [i, k] of kitaplar.entries()) { durum.textContent = `${i + 1} / ${kitaplar.length}`; try { const sayi = (v, ad) => { if (!v) return null; if (!/^\d+$/.test(v)) throw new Error(ad + ' sayı değil'); return +v; }; if (k.kapak && !/^https:\/\//.test(k.kapak)) throw new Error('Kapak adresi geçersiz'); await kitapEkle({ ...k, yil: sayi(k.yil, 'Yıl'), sayfa: sayi(k.sayfa, 'Sayfa') }); n++; } catch (x) { kalan.push([k, hataMetni(x)]); } }
    kitaplar = []; d.value = ''; if (!kalan.length) return bildir(n + ' kitap eklendi.');
    onizleme.replaceChildren(p(`${n} kitap eklendi, ${kalan.length} kitap eklenemedi:`), h('div', { class: 'kutu' }, h('table', {}, kalan.map(([k, x]) => h('tr', {}, h('td', {}, k.baslik), h('td', { class: 'kirmizi' }, x)))))); throw new Error('Eklenemeyenler yukarıda.'); });
}
async function birlestir(m, bitti) {
  const yazar = m.tur === 'yazar', o = await cagir(yazar ? 'yazar_birlestirme_onizleme' : 'eser_birlestirme_onizleme', { p_kaynak: m.kaynak, p_hedef: m.hedef });
  sor('Kayıtlar birleştirilsin mi?', [p(['Kalacak: ', h('b', {}, m.hedef_ad)]), p(['Silinecek: ', h('b', {}, m.kaynak_ad)]), liste(yazar ? [['Taşınacak eser', o.tasinan_eser], ['Etkilenecek kitap', o.etkilenen_kitap]] : [['Taşınacak baskı', o.kaynak.baskilar.length], ['Raftaki kayıt', o.kaynak.raf], ['İnceleme', o.kaynak.inceleme], ['Alıntı', o.kaynak.alinti]]), p('Bu işlem geri alınamaz.', 'uyari')], 'Birleştir', async () => { await cagir(yazar ? 'yazar_birlestir' : 'eser_birlestir', { p_kaynak: m.kaynak, p_hedef: m.hedef, ...(yazar ? {} : { p_jeton: o.jeton }) }); await bitti(); bildir('Kayıtlar birleştirildi.'); }, 'bd');
}
// Yazimi benzeyen yazar ve kitaplar (SQL 192). "Farkli" denen bir daha sorulmuyor.
const AYNI_NOT = 'Adı birbirine çok benzeyen kayıtlar. Birleştirmeden önce nelerin taşınacağını görürsün.';
const ayniKayitlar = (m, yenile) => m.length ? m.map((x) => h('div', { class: 'ayar' }, h('div', {}, h('div', { class: 'metin k' }, x.hedef_ad + '\n' + x.kaynak_ad), h('span', { class: 'soluk' }, x.tur === 'yazar' ? 'Yazar' : 'Eser')),
  h('div', { class: 'dugmeler' }, dugme('Birleştir', () => birlestir(x, yenile)), dugme('Farklı', async () => { await cagir('panel_birlestirme_reddet', { p_anahtar: x.anahtar }); await yenile(); })))) : bos('Öneri yok.');
// Asistanlar gun boyu kendiliginden calisiyor (SQL 191) ama HICBIRI sormadan
// yazmiyor: bulduklari "Onay bekleyenler" sekmesinde duruyor,
// onaylanan her sey geri alinabiliyor. Gunluk hakkin yarisi yeni
// kitaplara, yarisi eksiklere. Kitap asistaninin dort isi arka planda ayri
// calisiyor (kota ve gunluk ayri), burada tek kartin ayrintilarinda duruyor.
const ASISTAN = {
  kunye: ['ISBN ve yayınevi', 'ISBN’in o yayınevine ait olup olmadığını da kontrol eder.'],
  guncel: ['Güncel baskı', 'Yalnızca eski baskısı olan kitaba ISBN’li ve kapaklı yeni baskı bulur, eskisi silinmez.'],
  kapak: ['Kapak', 'Önce İş Bankası baskısına, yoksa kitabın kendi yayınevine bakar.'],
  bilgi: ['Sayfa sayısı, basım yılı ve tanıtım', ''], tur: ['Tür', 'Roman, şiir, tarih gibi türü belli olmayan kitaplara bakar.'],
  yazar: ['Yazar bilgileri', ''], istek: ['İstenen kitap', ''], denetim: ['Hata denetimi', ''], eser: ['Yeni kitap', ''] };
const GRUP = [['Yeni kitap asistanı', 'Katalogda olmayan kitapları bulur.', ['eser']], ['Kitap asistanı', 'Kitapların eksik bilgilerini ve kapaklarını tamamlar.', ['kunye', 'guncel', 'kapak', 'bilgi', 'tur']],
  ['Yazar asistanı', 'Eksik yazar fotoğrafını ve tanıtımını Vikipedi’den bulur.', ['yazar']], ['Hata asistanı', 'Bozuk kapakları ve yanlış sayfa sayılarını bulur.', ['denetim']],
  ['İstek asistanı', 'Kullanıcıların barkodunu okutup bulamadığı kitapları bulur.', ['istek']]];
// `populer_kitaplar` tablosundaki turler (SQL 180).
const KITAP_TUR = [['', 'Karışık'], ['coksatan', 'Çok satanlar ve sevilenler'], ['turk', 'Türk edebiyatı'], ['rus', 'Rus edebiyatı'], ['ingiliz', 'İngiliz ve Amerikan edebiyatı'], ['dunya', 'Dünya klasikleri'], ['kurgu', 'Bilim kurgu, fantastik, polisiye'], ['genc', 'Çocuk ve gençlik'], ['dusunce', 'Düşünce, tarih, kişisel gelişim']];
const KITAP_SOZU = [['rus', /^rus/], ['ingiliz', /^(ingiliz|amerikan)/], ['turk', /^(turk|yerli)/], ['dunya', /^(dunya|yabanci|klasik|fransiz|alman)/], ['coksatan', /^(satan|cok|sevilen|begenilen)/], ['kurgu', /^(kurgu|bilimkurgu|fantastik|polisiye)/], ['genc', /^(cocuk|genc)/], ['dusunce', /^(dusunce|felsefe|tarih|gelisim)/]];
const ALAN_ADI = { isbn_13: 'ISBN', publisher_id: 'yayınevi', cover_url: 'kapak', image_url: 'fotoğraf', page_count: 'sayfa sayısı', published_year: 'basım yılı', description: 'tanıtım yazısı', biography: 'tanıtım', book_id: 'yeni kitap', turler: 'tür' };
// Yazilan cumleden isi cikarir. Yapay zeka YOK: bilinen sozcukler is
// adini, geriye kalan sozcukler yazar ya da kitap adini veriyor.
const duzle = (m) => String(m).replace(/[ıİ]/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const IS_SOZU = [['guncel', /^(guncel|baski|yenibaski)/], ['kunye', /^(isbn|kunye|yayinev|yayinci)/], ['kapak', /^kapa[kg]/], ['yazar', /^(yazar|foto|resi?m|biyografi)/], ['bilgi', /^(sayfa|yil|basim|bilgi|aciklama)/], ['istek', /^(istek|istegi|istenen|barkod)/], ['tur', /^(turu?|turler|turleri|turlerini|kategori\w*)$/]];
const DOLGU = /^(eksik(ler|leri|lerini|lerin|ligi|i|ini)?|butun|tum|tumunu|hepsi|hepsini|her|sey|seyi|gorsel\w*|tanitim\w*|sayi\w*|kita[pb]\w*|bul|bulun|bulsana|tamamla|tamamlayin|doldur|ekle|yap|yapsana|getir|ara|duzelt|olan|olmayan\w*|adli|icin|ve|ile|bana|lutfen|sunu|bunu|sunlari|bunlari|su|bu|kontrol|et|edin|etsin|eder|misin|bak|incele|denetle|toplu\w*|son|yeni|en|\d{1,2}|100)$/;
function komut(metin) {
  const tirnak = /["“”«»]([^"“”«»]+)["“”«»]/.exec(metin), dis = tirnak ? metin.replace(tirnak[0], ' ') : metin;
  const soz = dis.trim().split(/\s+/).filter(Boolean), d = soz.map(duzle), isler = new Set();
  const isMi = (x) => IS_SOZU.find(([, r]) => r.test(x)), bosMu = (x) => !x || isMi(x) || DOLGU.test(x);
  for (const x of d) { const i = isMi(x); if (i) isler.add(i[0]); if (/^gorsel/.test(x)) isler.add('kapak').add('yazar'); }
  if (d.some((x) => /^tanitim/.test(x)) && !isler.has('yazar')) { isler.add('bilgi'); if (!d.some((x) => /^kita[pb]/.test(x))) isler.add('yazar'); }
  const yasak = !tirnak && d.some((x) => /^(sil|silin|kaldir|birlestir|degistir)$/.test(x));
  const adlar = []; const ekle_ = (a) => { a = a.trim(); for (const y of [a, a.replace(/['’][^\s'’]+$/, ''), a.replace(/(n[ıiuü]n|y[ıiuü]|[ıiuü]n|[ıiuü])$/i, '')]) if (duzle(y).length > 2 && !adlar.includes(y)) adlar.push(y); };
  if (tirnak) ekle_(tirnak[1]);
  else { let son = soz.length; while (son && bosMu(d[son - 1])) son--; let bas = 0; while (bas < son && bosMu(d[bas])) bas++;
    if (son) { ekle_(soz.slice(0, son).join(' ')); if (bas) ekle_(soz.slice(bas, son).join(' ')); } }
  return { isler: [...isler], adlar, yasak, kontrol: isler.has('kapak') && d.some((x) => /^(kontrol|incele|denetle|bak$)/.test(x)), ekle: d.some((x) => /^ekle/.test(x)) && d.some((x) => /^kita[pb]/.test(x)), hepsi: !isler.size && d.some((x) => /^(eksik|butun|tum|hepsi|her)/.test(x)) };
}
// Isi parca parca yaptirir: bir kosu 12 kayda (yazarda 4'e) bakiyor.
const SIRA = Object.keys(ASISTAN).filter((k) => k !== 'eser'), bekle_ = (ms) => new Promise((r) => setTimeout(r, ms));
const dokum = (t) => `${t.yapildi ? t.yapildi + ' tamamlandı, ' : ''}${t.oneri} öneri onayını bekliyor, ${t.bulunamadi} kayıt kaynaklarda yok.`;
async function yaptir(plan, yaz, surer) {
  const t = { yapildi: 0, oneri: 0, bulunamadi: 0 }; let sorun = null;
  for (const { ad, hedef, baslat, surdur } of plan) {
    const parca = ad === 'yazar' ? 4 : 12, grup = hedef ? Array.from({ length: Math.ceil(hedef.length / parca) }, (_, i) => hedef.slice(i * parca, (i + 1) * parca)) : [null, ...(surdur || [])];
    for (let g = 0; g < grup.length && surer(); g++) {
      const bul = (v) => v.asistanlar.find((x) => x.ad === ad); let a;
      try { const v = g ? surdur && await grup[g]() : baslat; if (v?.bitti) break; a = bul(v || await cagir('panel_asistan_calistir', { p_ad: ad, p_hedef: grup[g] })); } catch (x) { if (!/kalmadı/.test(hataMetni(x))) sorun = hataMetni(x); break; }
      const once_ = a.son, bas = Date.now();
      do { yaz(`${ASISTAN[ad][0]} aranıyor. Şu ana kadar ${dokum(t)}`); await bekle_(4000); a = bul(await cagir('panel_asistanlar')); }
      while ((a.son === once_ ? Date.now() - bas < 40000 : a.calisiyor && Date.now() - bas < 170000) && surer());
      if (a.son === once_) { if (surer()) sorun = ASISTAN[ad][0] + ': iş başlamadı. Biraz sonra yeniden dene.'; break; }
      const n = Object.values(a.tur).reduce((x, y) => x + y, 0); for (const k in t) t[k] += a.tur[k] || 0;
      if (a.hata) sorun = 'Bir kaynak cevap vermedi, kalanlar sonra yeniden denenecek.';
      if (!hedef && !baslat && a.sirada && n) grup.push(null); // siradakiler bitene kadar
    }
  }
  return { ...t, sorun };
}
function isKutusu(yenile, yalin) {
  const g = gir({ placeholder: 'Örneğin: Tezer Özlü’yü tamamla', autocomplete: 'off', maxLength: 200 }), durum = h('div', { role: 'status' }), kutu = h('form', { class: 'alt' }); let sur = false;
  const calis = async (plan, ne, ek = '') => {
    sur = true; const yazi = p('Başlıyor…'), dur = dugme('Durdur', () => { sur = false; yazi.textContent = 'Durduruluyor…'; }); koy(durum, yazi, dur);
    try { const r = await yaptir(plan, (m) => { if (sur) yazi.textContent = m; }, () => sur && kutu.isConnected); if (!kutu.isConnected) return;
      await yenile(); bildir(`${ne}: ${dokum(r)}${r.sorun ? ' ' + r.sorun : ''}${ek ? ' ' + ek : ''}`); } catch (x) { koy(durum); throw x; } finally { sur = false; }
  };
  const hedefle = async (x, isler) => { const plan = SIRA.filter((k) => x[k]?.length && (!isler.length || isler.includes(k))).map((ad) => ({ ad, hedef: x[ad] }));
    if (!plan.length) return koy(durum, p(`“${x.ad}” için bakılacak eksik yok. Daha önce reddettiğin ya da onay bekleyen işlere yeniden bakılmaz.`)); await calis(plan, x.ad); };
  // Yazarin katalogda olmayan kitaplari: hepsi oneri olarak geliyor.
  const eserAra = async (o) => {
    const v = await cagir('panel_eser_ara', o);
    if (v.secenek) return koy(durum, p('Hangi yazar?', 'kalin'), v.secenek.map((x) => h('button', { type: 'button', class: 'satir', onclick: () => eserAra({ p_ad: x.ad, p_yazar: x.id }).catch((e) => bildir(e, true)) }, uc(x.ad, 'Seç'))));
    if (v.yok) return koy(durum, p(`“${o.p_ad}” adında bir yazar katalogda yok. Bu bir kitap adı mı, yazar adı mı?`), h('div', { class: 'dugmeler' }, dugme('Kitap olarak ara', async () => (await adlaBul(o.p_ad))()), dugme('Yazar olarak ara', () => eserAra({ ...o, p_yeni: true }))));
    await calis([{ ad: 'eser', baslat: v }], v.yazar);
  };
  const mesgul = () => { if (sur) throw new Error('Önceki iş sürüyor, bitmesini bekle ya da durdur.'); };
  // Hazir listeden (SQL 180) katalogda olmayanlar; hepsi oneri olarak geliyor.
  const rastgele = async (tur, adet) => {
    // Sunucu bir kosuda en fazla 10 kitap ariyor; fazlasi onarli turlar halinde.
    const iste = (n) => cagir('panel_rastgele_kitap', { p_tur: tur || null, p_adet: Math.min(n, 10) });
    mesgul(); kutu.scrollIntoView({ block: 'start' }); const ad = KITAP_TUR.find(([k]) => k === (tur || ''))[1], v = await iste(adet);
    if (v.bitti) return koy(durum, p(`“${ad}” listesindeki kitapların hepsi katalogda var ya da sana daha önce soruldu. Başka bir tür seçebilirsin.`));
    await calis([{ ad: 'eser', baslat: v, surdur: Array.from({ length: Math.ceil(adet / 10) - 1 }, (_, i) => () => iste(adet - 10 * (i + 1))) }], ad);
  };
  const rastgeleSor = () => { mesgul(); const t = h('select', {}, KITAP_TUR.map(([k, a]) => h('option', { value: k }, a))), n = h('select', {}, [10, 25, 50, 100].map((x) => h('option', { value: x, selected: x === 50 }, x + ' kitap')));
    sor('Rastgele kitap ekle', [p('Tanınmış ve çok okunan kitaplardan, katalogda olmayanların Türkçe baskıları aranır. Sen onaylamadan hiçbiri eklenmez.', 'soluk'), p('Kitaplar onar onar aranır. Bitene kadar bu sayfayı açık tut. Günlük ücretsiz arama hakkı dolarsa kendiliğinden durur.', 'soluk'), alan('Tür', t), alan('Kaç kitap', n)], 'Kitapları bul', async () => { rastgele(t.value, +n.value).catch((e) => bildir(e, true)); }); };
  // Her satir bir kitap: "Ad", "Ad - Yazar" ya da "Ad, Yazar".
  const adlaBul = async (metin) => {
    mesgul(); const l = metin.split('\n').map((x) => x.trim()).filter(Boolean).map((x) => { const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(x) || /^(.+),\s*([^,]+)$/.exec(x); return m ? { baslik: m[1].trim(), yazar: m[2].trim() } : { baslik: x, yazar: '' }; });
    if (!l.length) throw new Error('En az bir kitap adı yaz.'); if (l.length > 10) throw new Error('Bir seferde en fazla 10 kitap yazabilirsin.');
    const v = await cagir('panel_kitap_bul', { p_kitaplar: l }), not_ = [v.zaten.length && `Katalogda zaten var: ${v.zaten.join(', ')}.`, v.bekleyen.length && `Onayını zaten bekliyor: ${v.bekleyen.join(', ')}.`].filter(Boolean).join(' ');
    return () => { kutu.scrollIntoView({ block: 'start' }); return v.aranan ? calis([{ ad: 'eser', baslat: v }], l.length === 1 ? l[0].baslik : 'Kitaplar', not_) : koy(durum, p(not_)); };
  };
  const adlaSor = () => { mesgul(); const a = cok({ rows: 5, placeholder: 'Tatar Çölü - Dino Buzzati\nOblomov' });
    sor('Kitap adıyla ekle', [p('Her satıra bir kitap yaz, en fazla 10 kitap. Yazarını da yazarsan daha doğru bulunur. Sen onaylamadan hiçbiri eklenmez.', 'soluk'), alan('Kitaplar', a)], 'Kitapları bul', async () => { const is = await adlaBul(a.value); Promise.resolve(is()).catch((e) => bildir(e, true)); }); };
  Object.assign(kutu, { rastgeleSor, adlaSor, eserSor: () => eserSor() });
  const eserSor = () => { if (sur) throw new Error('Önceki iş sürüyor, bitmesini bekle ya da durdur.'); const a = gir({ placeholder: 'Örneğin: İsmet Özel', autocomplete: 'off', maxLength: 80 }); sor('Yazarın kitaplarını ekle', [p('Katalogda olmayan kitapları aranır ve onayına sunulur. Sen onaylamadan hiçbiri eklenmez.', 'soluk'), alan('Yazarın adı', a)], 'Kitaplarını bul', async () => { if (duzle(a.value).length < 3) throw new Error('Yazarın adını yaz.'); eserAra({ p_ad: a.value.trim() }).catch((e) => bildir(e, true)); }); };
  // Yazarin butun kitaplari kapaklariyla: eksikler secili geliyor, tek
  // tusla hepsine araniyor. Dolu kapaga asistan dokunmaz, elle duzeltilir.
  const kapakKontrol = async (ad) => {
    const l = (await cagir('panel_asistan_hedef', { p_arama: ad })).filter((x) => x.tur === 'yazar'), tam = l.filter((x) => x.tam), y = tam.length === 1 ? tam[0] : l.length === 1 ? l[0] : null;
    if (!l.length) return koy(durum, p(`“${ad}” adında bir yazar katalogda yok.`));
    if (!y) return koy(durum, p('Hangi yazar?', 'kalin'), l.map((x) => h('button', { type: 'button', class: 'satir', onclick: () => kapakKontrol(x.ad).catch((e) => bildir(e, true)) }, uc(x.ad, 'Seç'))));
    const { data, error } = await db.from('books').select('id, title, cover_url').contains('authors', [y.ad]).order('title', { ascending: true }); if (error) throw error;
    if (!data.length) return koy(durum, p(`“${y.ad}” adına kayıtlı kitap yok.`));
    const kutular = [], yok = data.filter((b) => !b.cover_url).length, ara = dugme('', async () => { const s = kutular.filter((k) => k.checked).map((k) => k.value); if (!s.length) throw new Error('Önce en az bir kitap seç.'); await calis([{ ad: 'kapak', hedef: s }], y.ad); }, 'bp');
    const say = () => { ara.textContent = `Seçilenlere kapak ara (${kutular.filter((k) => k.checked).length})`; hepsi.checked = kutular.length > 0 && kutular.every((k) => k.checked); };
    const hepsi = h('input', { type: 'checkbox', onchange: () => { for (const k of kutular) k.checked = hepsi.checked; say(); } });
    const kart = (b) => { const not = h('div', { class: 'soluk' }), aranir = !b.cover_url && y.kapak.includes(b.id), kutu = aranir && h('input', { type: 'checkbox', value: b.id, checked: true, onchange: say, 'aria-label': b.title + ' için kapak ara' }); if (kutu) kutular.push(kutu);
      not.textContent = b.cover_url ? '' : aranir ? 'Kapak yok' : 'Kapak yok; önerisi bekliyor ya da reddedildi';
      const resim = /^https:\/\//.test(b.cover_url || '') ? h('img', { src: b.cover_url, alt: b.title + ' kapağı', loading: 'lazy', onerror: () => { resim.replaceWith(h('div', { class: 'bosk' })); not.textContent = 'Kapak açılmıyor'; } }) : h('div', { class: 'bosk' });
      return h('div', {}, kutu ? h('label', { class: 'sec' }, kutu, resim) : resim, h('div', {}, b.title), not, dugme('Düzenle', async () => { const [k] = await cagir('panel_kitap_ara', { p_arama: b.id }); if (!k) throw new Error('Kitap bulunamadı.'); kitapFormu(k, () => kapakKontrol(y.ad)); })); };
    const kartlar = data.map(kart); say();
    koy(durum, p(`${y.ad}: ${data.length} kitap, ${yok ? `${yok} tanesinin kapağı yok` : 'hepsinin kapağı var'}.`, 'kalin'), kutular.length > 0 && h('div', { class: 'toplu' }, h('label', { class: 'sec' }, hepsi, 'Hepsini seç'), ara), h('div', { class: 'kapaklar' }, kartlar), p('Yanlış duran bir kapağı Düzenle ile değiştirebilirsin.', 'soluk'));
  };
  const kapakSor = () => { if (sur) throw new Error('Önceki iş sürüyor, bitmesini bekle ya da durdur.'); const a = gir({ placeholder: 'Örneğin: İsmet Özel', autocomplete: 'off', maxLength: 80 }); sor('Yazarın kapaklarını kontrol et', [p('Yazarın bütün kitapları kapaklarıyla listelenir. Eksik olanlar için toplu arama yapabilirsin.', 'soluk'), alan('Yazarın adı', a)], 'Kapakları göster', async () => { if (duzle(a.value).length < 3) throw new Error('Yazarın adını yaz.'); kapakKontrol(a.value.trim()).catch((e) => bildir(e, true)); }); };
  const yap = async (metin) => {
    if (sur) throw new Error('Önceki iş sürüyor, bitmesini bekle ya da durdur.'); if (!metin.trim()) return g.focus();
    const k = komut(metin); if (k.yasak) return koy(durum, p('Asistan silme, birleştirme ve değiştirme yapmaz. Bunları Ara ve ekle sekmesinde kaydı açıp kendin yapabilirsin.'));
    // "Rastgele 5 rus klasigi ekle", "10 kitap ekle", "populer kitap ekle"
    const sz = metin.split(/\s+/).map(duzle), rast = sz.some((x) => /^(rast?gele|populer)/.test(x)) || (k.ekle && sz.some((x) => /^(edebiyat|klasik)/.test(x)));
    if (!/["“”«»]/.test(metin) && (rast || (k.ekle && !k.adlar.length))) { const t = KITAP_SOZU.find(([, r]) => sz.some((x) => r.test(x))), n = sz.map(Number).find((x) => x > 0); return n || t || rast ? rastgele(t?.[0], Math.min(n || 10, 100)) : rastgeleSor(); }
    if (!k.adlar.length) { const l = k.isler.length ? k.isler : k.hepsi ? SIRA : []; if (!l.length) return koy(durum, p('Ne yapılacağını anlayamadım. Hazır düğmelerden birini seç ya da bir yazar veya kitap adı yaz.')); return calis(SIRA.filter((x) => l.includes(x)).map((ad) => ({ ad })), 'İş bitti'); }
    // "İsmet Özel'in olmayan 5 kitabını ekle, varsa…": ad, ilk kesme isaretine kadar.
    if (k.ekle) { const kesme = /^\s*(?:yazar\s+)?([^'’]{3,60})['’]/i.exec(metin), l = [...(kesme ? [kesme[1].trim()] : []), ...k.adlar]; for (const a of l) if ((await cagir('panel_asistan_hedef', { p_arama: a })).some((x) => x.tur === 'yazar' && x.tam)) return eserAra({ p_ad: a }); if (l[0].split(/\s+/).length < 6) return eserAra({ p_ad: l[0] }); }
    if (k.kontrol) { for (const a of k.adlar) if ((await cagir('panel_asistan_hedef', { p_arama: a })).some((x) => x.tur === 'yazar')) return kapakKontrol(a); }
    let l = []; for (const a of k.adlar) { l = await cagir('panel_asistan_hedef', { p_arama: a }); if (l.length) break; }
    if (!l.length) return koy(durum, p(k.adlar[0].split(/\s+/).length > 6 ? 'Uzun cümleleri anlayamıyorum. Yalnızca adı ve işi yaz: “İsmet Özel’i tamamla” ya da “İsmet Özel’in kitaplarını ekle”.' : `“${k.adlar[0]}” adına uyan bir yazar ya da kitap bulunamadı.`));
    const tam = l.filter((x) => x.tam); if (l.length === 1 || tam.length === 1) return hedefle(tam[0] || l[0], k.isler);
    koy(durum, p('Hangisi?', 'kalin'), l.map((x) => h('button', { type: 'button', class: 'satir', onclick: () => hedefle(x, k.isler).catch((e) => bildir(e, true)) }, uc(x.ad, x.tur === 'yazar' ? 'Yazar' : 'Kitap'), x.alt && h('span', { class: 'soluk' }, x.alt))));
  };
  kutu.baslat = async (l) => { if (sur) throw new Error('Önceki iş sürüyor, bitmesini bekle ya da durdur.'); kutu.scrollIntoView({ block: 'start' }); await calis(l.map((ad) => ({ ad })), 'İş bitti'); };
  const git_ = dugme('Yap', () => yap(g.value), 'bp'); kutu.addEventListener('submit', (e) => { e.preventDefault(); git_.click(); });
  koy(kutu, !yalin && [alan('Ne yapılsın?', g), h('div', { class: 'dugmeler alt' }, git_, dugme('Hepsini yap', () => yap('Hepsini yap')), dugme('Yazarın kapaklarını kontrol et', kapakSor))], durum);
  return kutu;
}
// Oneri, yapilan ve bulunamayan listelerinin ortak parcalari.
// `dustu(n)`: n oneri karara baglandi. `yenile`: sayfa bastan.
function asistanListeleri(yenile, dustu) {
  const baglanti = (u) => /^https:\/\//.test(u || '') && h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, 'Kaynağı aç');
  // Onerinin kendi gorseli yoksa kitabin SU ANKI kapagi: hangi kitap oldugu
  // ISBN'den anlasilmiyor. Altinda yaziyor ki onerilen kapak sanilmasin.
  const kitapId = (x) => x.hedef.replace(/#[a-z]+$/, '');
  const kitapAc = async (id, bitti) => { const [k] = await cagir('panel_kitap_ara', { p_arama: id }); if (!k) throw new Error('Kitap bulunamadı, silinmiş olabilir.'); kitapFormu(k, bitti); };
  const suanki = (x) => { if (x.kapak === undefined) return null; const yok = (m) => h('div', { class: 'simdiki' }, h('div', { class: 'bosk' }), m);
    if (!/^https:\/\//.test(x.kapak || '')) return yok('Kapağı yok'); const k = h('div', { class: 'simdiki' }, h('img', { src: x.kapak, alt: x.hedef_ad + ', şu anki kapak', loading: 'lazy', onerror: () => k.replaceWith(yok('Kapağı açılmıyor')) }), 'Şu anki kapak'); return k; };
  const kapakEkle = async (l) => { const k = l.filter((x) => x.asistan === 'denetim' || (['kunye', 'bilgi', 'guncel', 'tur'].includes(x.asistan) && !x.yeni.cover_url)); if (!k.length) return l;
    const { data, error } = await db.from('books').select('id, cover_url').in('id', [...new Set(k.map(kitapId))]);
    // Kapaksiz da karar verilebiliyor; liste bu yuzden dusmesin.
    if (error) { console.warn('Kapaklar okunamadı', error); return l; }
    const m = new Map(data.map((b) => [b.id, b.cover_url])); for (const x of k) if (m.has(kitapId(x))) x.kapak = m.get(kitapId(x)); return l; };
  const icerik = (x, yapildi) => { const y = x.yeni, g = y.cover_url || y.image_url, m = y.description || y.biography, hata = x.asistan === 'denetim';
    return h('div', { class: 'yan' }, hata && g && !yapildi && suanki(x), /^https:\/\//.test(g || '') ? hata && !yapildi ? h('div', { class: 'simdiki' }, h('img', { src: g, alt: 'Önerilen kapak', loading: 'lazy' }), 'Önerilen kapak') : h('img', { src: g, alt: y.cover_url ? 'Kapak' : 'Fotoğraf', loading: 'lazy' }) : suanki(x), h('div', {}, h('b', {}, x.hedef_ad), h('div', { class: 'soluk' }, [yapildi && ASISTAN[x.asistan]?.[0], x.kaynak, once(x.created_at)].filter(Boolean).join(' · ')), x.neden && h('div', {}, x.neden),
      y.yazarlar && h('div', { class: 'soluk' }, [y.yazarlar.join(', '), y.yayinevi, y.published_year, y.page_count && y.page_count + ' sayfa', y.isbn13 && 'ISBN ' + y.isbn13].filter(Boolean).join(' · ')), !y.yazarlar && !hata && (y.page_count || y.published_year) && h('div', { class: 'soluk' }, [y.page_count && y.page_count + ' sayfa', y.published_year].filter(Boolean).join(' · ')),
      y.isbn13 && !y.yazarlar && h('div', { class: 'kalin' }, 'ISBN ' + y.isbn13), (y.isbn_13 || (y.yayinevi && !y.yazarlar)) && h('div', { class: 'kalin' }, [y.isbn_13 && 'ISBN ' + y.isbn_13, y.yayinevi && y.yayinevi + (y.yeni_yayinevi ? ' (yeni)' : '')].filter(Boolean).join(' · ')),
      y.turler && h('div', { class: 'kalin' }, y.turler.join(' · ')), m && uzunYazi(m), baglanti(y.source_url || y.image_source_url))); };
  // Onay listesi. `hazir`: sunucudan parca parca istenmeyen, eldeki liste.
  // Karar verilince yalniz o satirlar gidiyor, sayfa bastan
  // yuklenmiyor; tur bitince siradaki tur aciliyor.
  const onayListesi = async (p_ad, hazir) => { const ekler = p_ad === 'eser' || p_ad === 'istek', ADI = ekler ? 'Ekle' : 'Uygula', TOPLU = ekler ? 'Seçilenleri ekle' : 'Seçilenleri uygula';
    const secili = new Map(); let l_ = null; const kutular = () => [...(l_?.yer.querySelectorAll('input[type=checkbox]') || [])], hepsi = h('input', { type: 'checkbox', onchange: () => { const d = hepsi.checked; for (const k of kutular()) if (k.checked !== d) k.click(); } });
    const say = () => { uygulaD.textContent = secili.size ? `${TOPLU} (${secili.size})` : TOPLU; const t = kutular().length; hepsi.checked = t > 0 && secili.size === t; cubuk_.hidden = !t; };
    const cikar = async (l) => { for (const o of l) { secili.delete(o.x.id); if (hazir) hazir.splice(hazir.indexOf(o.x), 1); } dustu(l.length); await l_.cikar(l.map((o) => o.satir)); say(); if (!l_.yer.querySelector('.ayar')) await yenile(); };
    const kararVer = async (l, k) => {
      const giden = []; let sorun = null, zaten = 0;
      // Beserli: sunucuyu yormadan, tek tek beklemekten cok daha hizli.
      for (let i = 0; i < l.length; i += 5) await Promise.all(l.slice(i, i + 5).map(async (o) => { try { await cagir('panel_asistan_karar', { p_id: o.x.id, p_karar: k }); giden.push(o); } catch (e) { if (/bu kayıt için geçerli değil|Kayıt bulunamadı/.test(hataMetni(e))) { zaten++; giden.push(o); } else sorun = o.x.hedef_ad + ': ' + hataMetni(e); } }));
      const n = giden.length - zaten; await cikar(giden);
      const m = [n === 1 ? (k === 'uygula' ? 'Öneri uygulandı.' : 'Kapatıldı, bir daha sorulmayacak.') : n > 1 && `${n} öneri ${k === 'uygula' ? 'uygulandı' : 'reddedildi'}.`,
        zaten > 0 && `${zaten === 1 ? 'Bir' : zaten} öneri zaten işlenmişti, listeden kaldırıldı.`].filter(Boolean).join(' ');
      if (sorun) throw new Error(`${giden.length ? m + ' ' : ''}${l.length - giden.length} öneri yapılamadı. ${sorun}`); bildir(m);
    };
    const secilenler = () => { if (!secili.size) throw new Error('Önce en az bir öneri seç.'); return [...secili.values()]; };
    const uygulaD = dugme(TOPLU, () => kararVer(secilenler(), 'uygula'), 'bp');
    const SIRALA = { hazir: [ekler ? 'Önce kapaklılar' : 'Önce en yeniler', null], ad: ['Ada göre (A-Z)', (x) => x.hedef_ad], ...(ekler && { yazar: ['Yazara göre (A-Z)', (x) => x.yeni.yazarlar?.[0] || ''] }) }; if (!SIRALA[onaySira]) onaySira = 'hazir';
    const siralaS = h('select', { 'aria-label': 'Sıralama', class: 'f dar', onchange: async () => { onaySira = siralaS.value; siralaS.disabled = true; try { await l_.sirala(SIRALA[onaySira][1]); say(); } catch (e) { bildir(e, true); } finally { siralaS.disabled = false; } } }, Object.entries(SIRALA).map(([k, [a]]) => h('option', { value: k, selected: k === onaySira }, a)));
    const cubuk_ = h('div', { class: 'toplu' }, h('div', { class: 'dugmeler' }, h('label', { class: 'sec' }, hepsi, 'Hepsini seç'), siralaS), h('div', { class: 'dugmeler' }, uygulaD, dugme('Seçilenleri reddet', () => { const l = secilenler(); sor('Reddedilsin mi?', p(`${l.length} öneri reddedilecek ve bir daha sorulmayacak.`), 'Reddet', () => kararVer(l, 'reddet'), 'bd'); })));
    const satir = (x) => { const o = { x }, hata = x.asistan === 'denetim', cozum = !hata || cozumlu(x);
      // Birlestirme geri alinamiyor; toplu onaya girmiyor, kendi penceresi
      // var. Dogrusu bulunamayan hatanin da uygulanacak bir seyi yok.
      const kutu = !x.yeni.ikiz && cozum && h('label', { class: 'sec' }, h('input', { type: 'checkbox', 'aria-label': x.hedef_ad + ' önerisini seç', onchange: (e) => { e.target.checked ? secili.set(x.id, o) : secili.delete(x.id); say(); } }));
      const elle = hata && dugme('Kendin düzelt', () => kitapAc(kitapId(x), async () => { await cagir('panel_asistan_karar', { p_id: x.id, p_karar: 'reddet' }); await cikar([o]); }));
      const turSec = x.asistan === 'tur' && dugme('Türü değiştir', () => turFormu(x.hedef, x.hedef_ad, x.yeni.turler, () => cikar([o])));
      o.satir = h('div', { class: 'ayar' }, h('div', { class: 'secimli' }, kutu, icerik(x)), h('div', { class: 'dugmeler' }, x.yeni.ikiz ? dugme('Birleştir', () => birlestir({ tur: 'yazar', kaynak: x.hedef, kaynak_ad: x.hedef_ad, hedef: x.yeni.ikiz, hedef_ad: x.yeni.ikiz_ad }, async () => { await cagir('panel_asistan_karar', { p_id: x.id, p_karar: 'birlestirildi' }); await yenile(); }), 'bp') : cozum && dugme(ADI, () => kararVer([o], 'uygula'), 'bp'), elle, turSec, dugme(x.yeni.ikiz ? 'Farklı kişiler' : hata ? 'Sorun yok' : 'Reddet', () => kararVer([o], 'reddet')),
        !ekler && silYazisi('Sil', x.asistan === 'yazar' ? 'yazar' : 'kitap', x.asistan === 'yazar' ? x.hedef : kitapId(x), () => cikar([o]))));
      return o.satir; };
    l_ = await parcali(async (atla) => kapakEkle(hazir ? hazir.slice(atla, atla + 30) : await cagir('panel_asistan_isleri', { p_durum: 'oneri', p_ad, p_atla: atla })), satir, 'Bu bölümde bekleyen öneri kalmadı.', say); if (onaySira !== 'hazir') await l_.sirala(SIRALA[onaySira][1]); say();
    return [cubuk_, l_.el];
  };
  const yapilan = (x) => h('div', { class: 'ayar' }, icerik(x, true), h('div', { class: 'dugmeler' }, x.yeni.eklendi !== false && dugme('Geri al', () => sor('Geri alınsın mı?', [p([h('b', {}, x.hedef_ad), ': ', Object.keys(x.yeni).map((k) => ALAN_ADI[k]).filter(Boolean).join(', ')]), p('Asistan bu kayda bir daha dokunmaz.', 'soluk')], 'Geri al', async () => { await cagir('panel_asistan_karar', { p_id: x.id, p_karar: 'geri_al' }); await yenile(); bildir('Geri alındı.'); }, 'bd'))));
  // Uzun listeler 30'ar geliyor.
  const parcali = async (getir, satir, bosMetin, sonra = () => {}) => { const yer = h('div', {}), daha = h('div', { class: 'bosluk' }); let n = 0;
    const koyL = (l) => { yer.append(...l.map((x, i) => Object.assign(satir(x), { x_: x, n_: n + i }))); n += l.length; if (!yer.children.length) yer.append(bos(bosMetin)); daha.replaceChildren(...(l.length === 30 ? [h('div', { class: 'dugmeler' }, dugme('Daha fazla', yukle), dugme('Hepsini getir', hepsiniYukle))] : [])); };
    const yukle = async () => { const l = await getir(n); koyL(l); sonra(); return l.length === 30; };
    // Yuzlerce oneri bir kerede secilebilsin diye. Dugme bitene kadar kilitli.
    const kilit = (e) => { for (const b of daha.querySelectorAll('button')) b.disabled = e; };
    const hepsiniYukle = async () => { try { do kilit(true); while (await yukle()); } finally { kilit(false); } };
    koyL(await getir(0));
    // Siralama yarim listede yaniltir; once hepsi getiriliyor.
    const sirala = async (f) => { if (daha.children.length) await hepsiniYukle(); yer.append(...[...yer.children].filter((e) => e.x_).sort((a, b) => f ? f(a.x_).localeCompare(f(b.x_), 'tr') || a.n_ - b.n_ : a.n_ - b.n_)); };
    return { yer, sirala, el: [yer, daha], cikar: async (l) => { for (const e of l) { e.remove(); n--; } if (!yer.children.length) await yukle(); } }; };
  return { onayListesi, parcali, kapakEkle, yapilan, kitapAc };
}
// Uzun tanitim iki satir gorunuyor, istenirse aciliyor.
function uzunYazi(m) {
  if (m.length < 170) return h('div', { class: 'soluk' }, m);
  const y = h('div', { class: 'soluk kisa' }, m), b = h('button', { type: 'button', class: 'yazi', onclick: () => { b.textContent = y.classList.toggle('kisa') ? 'Tamamını oku' : 'Kısalt'; } }, 'Tamamını oku');
  return [y, b];
}
// Acilinca yuklenen bolum.
const acilir = (baslik, getir) => { let y = false; const ic = h('div', {}, p('Yükleniyor…', 'bekle')); return h('details', { class: 'acilir', ontoggle: async (e) => { if (!e.currentTarget.open || y) return; y = true; try { koy(ic, await getir()); } catch (x) { y = false; koy(ic, p(hataMetni(x), 'kirmizi')); } } }, h('summary', {}, baslik), ic); };

// --- Onay bekleyenler: her seferinde TEK tur, gosterilme sirasi asagidaki gibi.
const ONAY = [['eser', 'Yeni kitaplar', 'Katalogda olmayan kitaplar. Onayladığın kataloğa eklenir.'], ['istek', 'İstenen kitaplar', 'Kullanıcıların barkodunu okutup bulamadığı kitaplar. Onayladığın kataloğa eklenir.'],
  ['kapak', 'Kapaklar', 'Kapağı olmayan kitaplara bulunan kapaklar.'], ['kunye', 'ISBN ve yayınevi', 'ISBN’i ya da yayınevi eksik kitaplara bulunanlar.'], ['bilgi', 'Sayfa, yıl ve tanıtım', 'Kitapların eksik bilgilerine bulunanlar.'],
  ['tur', 'Türler', 'Türü belli olmayan kitaplara bulunan türler. Yanlışsa “Türü değiştir”e basarak kendin seçebilirsin.'],
  ['guncel', 'Yeni baskılar', 'Yalnızca eski baskısı olan kitaplara bulunan yeni baskılar. Eskisi silinmez.'], ['yazar', 'Yazarlar', 'Yazar fotoğrafları, tanıtımları ve iki kez kayıtlı görünen yazarlar.'],
  ['denetim', 'Hatalar', 'Bozuk görünen kapaklar ve diğer baskılarla tutmayan sayfa sayıları.'], ['cift', 'Aynı kayıtlar', AYNI_NOT]];
let onayTuru = null, onaySira = 'hazir';
// Hatalarin iki turu var: dogrusu bulunan onaya, bulunamayan "Eksikler"e.
// Karar verilecek bir sey olmayan kayit onay listesini kalabaliklastirmasin.
const cozumlu = (x) => !!(x.yeni.cover_url || x.yeni.page_count);
async function hataListesi() { const l = []; for (;;) { const y = await cagir('panel_asistan_isleri', { p_durum: 'oneri', p_ad: 'denetim', p_atla: l.length }); l.push(...y); if (y.length < 30) return l; } }
async function onaySayfasi(v, cift, hatalar, yenile, sayac) {
  const say = Object.fromEntries(v.asistanlar.map((a) => [a.ad, a.oneri])); say.cift = cift.length; say.denetim = hatalar.length;
  const turler = ONAY.filter(([k]) => say[k] > 0); if (!turler.length) return h('div', { class: 'bosluk' }, h('h2', {}, 'Hepsi tamam'), p('Onayını bekleyen bir şey yok. Asistanlar yeni bir şey bulunca burada görünür.', 'soluk'));
  if (!turler.some(([k]) => k === onayTuru)) onayTuru = turler[0][0];
  const [tur_, , not] = turler.find(([k]) => k === onayTuru), hap = haplar([], null); hap.classList.add('ince');
  const ciz = () => { hap.replaceChildren(...haplar(turler.map(([k, ad]) => [k, `${ad} (${say[k]})`]), onayTuru, (k) => { onayTuru = k; yenile(); }).children); sayac('onay', Object.values(say).reduce((a, b) => a + b, 0)); }; ciz();
  const L = asistanListeleri(yenile, (n) => { say[tur_] = Math.max(0, say[tur_] - n); ciz(); });
  return [hap, p(not, 'soluk'), tur_ === 'cift' ? ayniKayitlar(cift, yenile) : await L.onayListesi(tur_, tur_ === 'denetim' && hatalar)];
}

// --- Asistanlar
async function asistanSayfasi(v, hatalar, yenile) {
  for (const a of v.asistanlar) if (a.ad === 'denetim') a.oneri = hatalar.length;
  const kutu = isKutusu(yenile), bul = (k) => v.asistanlar.find((a) => a.ad === k), L = asistanListeleri(yenile, () => {}), acikN = v.asistanlar.filter((a) => a.acik).length;
  const top = (a, k) => a.reduce((t, x) => t + (x[k] || 0), 0), son = (a) => a.map((x) => x.son).filter(Boolean).sort().pop();
  const ayrinti = (x) => [`${x.sirada} sırada`, `${x.yapildi} tamamlandı`, x.bulunamadi && `${x.bulunamadi} bulunamadı`, x.son && 'son çalışma ' + once(x.son)].filter(Boolean).join(' · ');
  const kart = ([ad, is, l]) => { const a = l.map(bul).filter(Boolean); if (!a.length) return null; const acik = a.filter((x) => x.acik).length, tam = acik === a.length, yeni = l[0] === 'eser', bekleyen = top(a, 'oneri');
    const ayarla = async (e) => { const b = e.currentTarget; b.disabled = true; try { for (const x of a) if (x.acik === tam) await cagir('panel_asistan_ayar', { p_ad: x.ad, p_acik: !tam }); await yenile(); } catch (x) { bildir(x, true); b.disabled = false; } };
    const durum = [a.some((x) => x.calisiyor) ? 'Şu an çalışıyor' : son(a) && 'Son çalışma ' + once(son(a)), !yeni && (top(a, 'sirada') ? `${top(a, 'sirada')} kayıt sırada` : 'Sırada iş yok')].filter(Boolean).join(' · ');
    return h('section', { class: 'asistan' }, h('div', { class: 'ayar' }, h('div', {}, h('b', {}, ad), h('div', {}, is), h('div', { class: 'soluk' }, durum), a.some((x) => x.hata) && h('div', { class: 'sari' }, 'Bir kaynak cevap vermedi, kendisi yeniden deneyecek.')),
      h('div', { class: 'dugmeler' }, bekleyen > 0 && h('button', { type: 'button', class: 'yazi', onclick: () => { onayTuru = l.find((k) => bul(k)?.oneri); git('katalog', 'onay'); } }, `${bekleyen} onay bekliyor`), h('span', { class: 'soluk' }, tam ? 'Açık' : acik ? `${acik} / ${a.length} açık` : 'Kapalı'), h('button', { type: 'button', class: 'anahtar', role: 'switch', 'aria-checked': String(tam), 'aria-label': ad + ', kendiliğinden çalışsın', onclick: ayarla }, h('i')))),
      h('details', { class: 'acilir ince' }, h('summary', {}, 'Ayrıntılar'), yeni ? [p('Bakmadığın 500 kitap birikince bekler. ' + ayrinti(a[0]).replace(/^\d+ sırada · /, ''), 'soluk'), h('div', { class: 'dugmeler' }, dugme('Şimdi kitap ekle', () => git('katalog', 'ara')))]
        : [a.map((x) => h('div', { class: 'ayar' }, h('div', {}, a.length > 1 && h('b', {}, ASISTAN[x.ad][0]), ASISTAN[x.ad][1] && h('div', { class: 'soluk' }, ASISTAN[x.ad][1]), h('div', { class: 'soluk' }, ayrinti(x))), h('div', { class: 'dugmeler' }, dugme('Şimdi çalıştır', () => kutu.baslat([x.ad])))))])); };
  return [h('div', { class: 'kart alt' }, h('div', { class: 'iki esit' }, h('div', {}, h('b', {}, acikN ? 'Asistanlar gece gündüz çalışıyor' : 'Bütün asistanlar kapalı'), h('div', { class: 'soluk' }, acikN ? (v.dun_gece ? `Son 24 saatte ${v.dun_gece} eksik giderildi.` : 'Buldukları önce onayına gelir.') : 'Açtığın asistan kendiliğinden çalışmaya başlar.')),
      h('div', {}, uc('Bugünkü arama hakkı', `${v.google} / ${v.pay}`), cubuk(v.pay ? Math.min(1, v.google / v.pay) : 0), h('div', { class: 'soluk' }, 'Yarısı yeni kitaplara, yarısı eksiklere. Her gün 11.00 gibi yenilenir.')))),
    GRUP.map(kart), h('h2', { class: 'bosluk' }, 'Asistana iş ver'), kutu,
    acilir('Son yapılanlar', async () => (await L.parcali(async (atla) => L.kapakEkle(await cagir('panel_asistan_isleri', { p_durum: 'yapildi', p_ad: null, p_atla: atla })), L.yapilan, 'Henüz yapılan bir iş yok.')).el)];
}

// --- Eksikler: en cok eksigi olan en ustte; bos olanlar tek satirda.
async function eksikSayfasi(yenile, hatalar) {
  const [e, s] = await Promise.all([cagir('panel_eksikler'), cagir('katalog_sagligi')]), L = asistanListeleri(yenile, () => {});
  const EK = [['kapaksiz_kitap', 'Kapağı olmayan kitap', e.kapak, e.kitap], ['isbn', 'ISBN’i olmayan kitap', e.isbn, e.kitap], ['yayinevsiz_kitap', 'Yayınevi olmayan kitap', e.yayinevi, e.kitap], ['sayfasiz_kitap', 'Sayfa sayısı olmayan kitap', e.sayfa, e.kitap], ['yilsiz_kitap', 'Basım yılı olmayan kitap', e.yil, e.kitap], ['tanitim', 'Tanıtımı olmayan kitap', e.tanitim, e.kitap], ['tursuz', 'Türü olmayan kitap', e.tur, e.kitap], ['fotosuz_yazar', 'Fotoğrafı olmayan yazar', e.foto, e.yazar], ['biyografisiz_yazar', 'Tanıtımı olmayan yazar', e.biyografi, e.yazar]];
  const SUPHE = [['mukerrer_isbn', 'Aynı ISBN iki kitapta'], ['gecersiz_isbn', 'Geçersiz ISBN'], ['supheli_sayfa', 'Şüpheli sayfa sayısı'], ['supheli_yil', 'Şüpheli yayın yılı'], ['baslikta_yazar', 'Başlığında yazar adı olan'], ['esersiz_yazar', 'Eseri olmayan yazar']].map(([k, ad]) => [k, ad, s[k] || 0]);
  // ISBN ve tanitim eksikleri sunucudaki listede yok, dogrudan okunuyor.
  const getir = async (k) => { if (k === 'tursuz') return cagir('panel_tursuz'); const sutun = { isbn: 'isbn_13', tanitim: 'description' }[k]; if (!sutun) return cagir('katalog_sagligi_liste', { p_tur: k, p_limit: 200 });
    const { data, error } = await db.from('books').select('id, title').or(`${sutun}.is.null,${sutun}.eq.`).order('title', { ascending: true }).limit(200); if (error) throw error; return data.map((b) => ({ id: b.id, kitap_id: b.id, ad: b.title, tur: 'kitap' })); };
  const ac = async (k, ad) => { const l = await getir(k), tekrar = () => ac(k, ad); govde.replaceChildren(dugme('← Eksiklere dön', yenile), h('h2', { class: 'bosluk' }, `${ad} (${l.length}${l.length === 200 ? '+' : ''})`), ...l.map((x) => h('button', { type: 'button', class: 'satir', onclick: async () => { try { if (x.tur === 'yazar') return await yazarFormu(x.id, tekrar); if (k === 'tursuz') return turFormu(x.id, x.ad, [], tekrar); const [b] = await cagir('panel_kitap_ara', { p_arama: x.kitap_id || x.id }); b ? kitapFormu(b, tekrar) : bildir('Bu kayıt buradan düzenlenemiyor.', true); } catch (e) { bildir(e, true); } } }, uc(x.ad, 'Düzenle'), x.neden && h('span', { class: 'soluk' }, x.neden)))); };
  const bolum = (baslik, not, l, bosMetin) => { const var_ = l.filter((x) => x[2] > 0).sort((a, b) => b[2] - a[2]), yok = l.filter((x) => !x[2]);
    return h('div', {}, h('h2', {}, baslik), p(not, 'soluk'), var_.length ? var_.map(([k, ad, n, t]) => h('button', { type: 'button', class: 'satir', onclick: () => ac(k, ad).catch((x) => bildir(x, true)) }, uc(ad, t ? `${n} / ${t}` : String(n)), t && cubuk(n / t))) : bos(bosMetin), var_.length > 0 && yok.length > 0 && p('Sorun olmayanlar: ' + yok.map((x) => x[1].replace(/^(?!ISBN)./, (c) => c.toLocaleLowerCase('tr'))).join(', ') + '.', 'soluk bosluk')); };
  // Bulunamayan BILGI, kitap degil: kayit katalogda var. Ayni kitabin birden
  // fazla isi tek satirda; neyin eksik oldugu kaydin kendisinden okunuyor.
  const SUT = { kapak: [['cover_url', 'kapak']], bilgi: [['description', 'tanıtım yazısı'], ['page_count', 'sayfa sayısı'], ['published_year', 'basım yılı']], kunye: [['publisher_id', 'yayınevi'], ['isbn_13', 'ISBN']], yazar: [['image_url', 'fotoğraf'], ['biography', 'tanıtım yazısı']] };
  const eksikler = async () => { const say = Math.ceil(e.bulunamayan / 30), l = (await Promise.all(Array.from({ length: say }, (_, i) => cagir('panel_bulunamayanlar', { p_atla: i * 30 })))).flat();
    const m = new Map(), isler = new Set(); for (const x of l) { if (isler.has(x.id)) continue; isler.add(x.id); const k = (x.asistan === 'yazar' || x.asistan === 'istek' ? x.asistan : 'kitap') + x.hedef, v = m.get(k) || { ...x, is: [] }; v.is.push(x.asistan); if (x.tekrar_at < v.tekrar_at) v.tekrar_at = x.tekrar_at; m.set(k, v); }
    const hepsi = [...m.values()], oku = async (tablo, sut, ids) => { const r = []; for (let i = 0; i < ids.length; i += 60) r.push(db.from(tablo).select('id, ' + sut).in('id', ids.slice(i, i + 60))); return (await Promise.all(r)).flatMap(({ data, error }) => { if (error) throw error; return data; }); };
    const yazarMi = (x) => x.asistan === 'yazar', idler = (f) => hepsi.filter(f).map((x) => x.hedef);
    const [b, y] = await Promise.all([oku('books', 'cover_url, description, page_count, published_year, publisher_id, isbn_13', idler((x) => !yazarMi(x) && x.asistan !== 'istek')), oku('authors', 'image_url, biography', idler(yazarMi))]), kb = new Map(b.map((x) => [x.id, x])), ky = new Map(y.map((x) => [x.id, x]));
    for (const x of hepsi) { const r = (yazarMi(x) ? ky : kb).get(x.hedef); x.eksik = x.asistan === 'istek' ? [] : x.is.flatMap((a) => a === 'tur' ? ['tür'] : (SUT[a] || []).filter(([c]) => r && (r[c] == null || String(r[c]).trim() === '')).map((c) => c[1])); }
    return hepsi.sort((a, c) => a.hedef_ad.localeCompare(c.hedef_ad, 'tr')); };
  const yokSatiri = (x) => h('div', { class: 'ayar' }, h('div', {}, h('b', {}, x.hedef_ad), h('div', {}, x.asistan === 'istek' ? 'Kullanıcının istediği kitap bulunamadı' : x.eksik.length ? 'Eksik: ' + x.eksik.join(', ') : x.neden), h('div', { class: 'soluk' }, [x.asistan === 'yazar' ? 'Yazar' : x.asistan === 'istek' ? 'İstek' : 'Kitap', x.tekrar_at && 'yeniden bakılacak: ' + gun(x.tekrar_at)].filter(Boolean).join(' · '))),
    h('div', { class: 'dugmeler' }, x.asistan === 'istek' ? dugme('İsteklere git', () => git('katalog', 'istek')) : x.is.join() !== 'tur' && dugme('Kendin tamamla', () => x.asistan === 'yazar' ? yazarFormu(x.hedef, yenile) : L.kitapAc(x.hedef, yenile)), x.is.includes('tur') && dugme('Türü seç', () => turFormu(x.hedef, x.hedef_ad, [], yenile)), x.asistan !== 'istek' && silYazisi('Sil', x.asistan === 'yazar' ? 'yazar' : 'kitap', x.hedef, yenile)));
  return [h('div', { class: 'iki esit' }, bolum('Eksik bilgiler', 'Asistanlar bunları sırayla tamamlıyor. Üstüne basınca kayıtlar açılır.', EK, 'Eksik bilgi yok.'), bolum('Kontrol edilmesi gerekenler', `Son 30 günde ${e.denetlenen} kitabın kapağı ve sayfa sayısı da kontrol edildi.`, SUPHE, 'Şüpheli kayıt yok.')),
    hatalar.length > 0 && acilir(`Sorunlu görünen, doğrusu bulunamayan (${hatalar.length})`, async () => [p('Kapağı boş görünen ya da sayfa sayısı tutmayan kitaplar. Asistan doğrusunu bulursa onayına getirir. Sen de düzeltebilir ya da silebilirsin.', 'soluk'), await L.onayListesi('denetim', hatalar)]),
    acilir('Bilgisi tamamlanamayanlar', async () => { const l = await eksikler(), yz = l.filter((x) => x.asistan === 'yazar').length, is = l.filter((x) => x.asistan === 'istek').length;
      return [p([`${l.length - yz - is} kitap`, `${yz} yazar`, is > 0 && `${is} istek`].filter(Boolean).join(', ') + '. Kitaplar ve yazarlar uygulamada var, yalnızca yazan bilgileri eksik. Asistanlar 30 günde bir yeniden bakar. İstersen kendin tamamlayabilirsin.', 'soluk'), (await L.parcali(async (atla) => l.slice(atla, atla + 30), yokSatiri, 'Eksik kalan kayıt yok.')).el]; })];
}

// --- Ara ve ekle
function araSayfasi(git_) {
  const ara = gir({ type: 'search', placeholder: 'Kitap adı, yazar veya ISBN' }), sonuc = h('div', { class: 'alt' }); let bekle, istek = 0;
  const kutu = isKutusu(() => { onayTuru = 'eser'; return git('katalog', 'onay'); }, true);
  const kitapSatiri = (k, yenile) => h('button', { type: 'button', class: 'satir', onclick: () => kitapFormu(k, yenile) }, uc(k.baslik, k.yil || ''), h('span', { class: 'soluk' }, [k.yazarlar?.join(', '), k.yayinevi].filter(Boolean).join(' · ')));
  // Yazarlar da ayni kutudan bulunuyor; uygulamadaki akilli arama.
  const yazarAra = async (m) => { if (duzle(m).length < 2) return []; const { data, error } = await db.rpc('yazar_ara', { p_sorgu: m, p_adet: 8 }).select('id, name'); if (error) throw error; return data; };
  // Yalnizca benzeyen yazar, bulunan kitaplarin yazari degilse alakasizdir.
  const ilgili = (m, y, l) => y.filter((x) => m.split(/\s+/).every((w) => duzle(x.name).includes(duzle(w))) || !l.length || l.some((k) => k.yazarlar?.includes(x.name)));
  const bul = async () => { const bu = ++istek, m = ara.value.trim(), [benzer, l] = m ? await Promise.all([yazarAra(m), cagir('panel_kitap_ara', { p_arama: m })]) : [[], []], y = ilgili(m, benzer, l); if (bu !== istek) return;
    koy(sonuc, y.map((x) => h('button', { type: 'button', class: 'satir', onclick: () => yazarFormu(x.id, bul).catch((e) => bildir(e, true)) }, uc(x.name, 'Yazar'))), l.map((k) => kitapSatiri(k, bul)), m && !y.length && !l.length && bos('Buna uyan kitap ya da yazar yok.')); };
  ara.addEventListener('input', () => { clearTimeout(bekle); bekle = setTimeout(() => bul().catch((x) => bildir(x, true)), 300); });
  return [alan('Katalogda ara', ara), sonuc, h('div', { class: 'iki esit' },
    h('div', {}, h('h2', {}, 'Asistan bulsun'), p('Bulduğu kitaplar önce onayına gelir.', 'soluk'), h('div', { class: 'dugmeler' }, dugme('Rastgele kitap ekle', kutu.rastgeleSor, 'bp'), dugme('Kitap adıyla ekle', kutu.adlaSor), dugme('Yazarın kitaplarını ekle', kutu.eserSor))),
    h('div', {}, h('h2', {}, 'Kendin ekle'), p('Bilgileri sen yazarsın, hemen kataloğa eklenir.', 'soluk'), h('div', { class: 'dugmeler' }, dugme('Kitap ekle', () => kitapFormu({})), dugme('Yazar ekle', yazarEkle), dugme('CSV ile toplu ekle', csvEkle)))), h('div', { class: 'bosluk' }, kutu)];
}

// Bes sekme, karar bekleyen is en basta. Her bilgi TEK sekmede: ayni liste
// ikinci bir yerde tekrarlanmiyor.
const KATALOG = [['onay', 'Onay bekleyenler'], ['ara', 'Ara ve ekle'], ['eksik', 'Eksikler'], ['asistan', 'Asistanlar'], ['istek', 'Kullanıcı istekleri']];
async function katalog(ne = 'onay') {
  const git_ = () => git('katalog', ne), ust = haplar(KATALOG, ne, (k) => git('katalog', k)); ust.className = 'ust'; for (const b of ust.children) b.className = '';
  // Telefonda seritin disinda kalan secili sekme gorunsun.
  requestAnimationFrame(() => setTimeout(() => { const b = ust.querySelector('[aria-pressed=true]'); if (b) ust.scrollLeft = b.offsetLeft - ust.offsetLeft - 40; }, 400));
  const sayac = (k, n) => { const i = KATALOG.findIndex((x) => x[0] === k); koy(ust.children[i], KATALOG[i][1], n > 0 && h('span', { class: 'sayi' }, String(n))); };
  // Sekme sayilari sayfayi bekletmiyor; gelince yaziliyor.
  const v_ = cagir('panel_asistanlar'), cift_ = cagir('panel_birlestirme_onerileri').catch((x) => { console.warn('Aynı kayıtlar okunamadı', x); return []; });
  const hata_ = hataListesi(); hata_.catch(() => {});
  if (ne !== 'onay') Promise.all([v_, cift_, hata_]).then(([v, c, l]) => sayac('onay', v.oneri + l.filter(cozumlu).length + c.length)).catch(() => {});
  cagir('panel_ozet').then((o) => sayac('istek', o.kitap_istegi + o.katalog_bildirimi)).catch(() => {});
  const istekler = async () => { const { data, error } = await db.from('kitap_istekleri').select('*').eq('durum', 'acik').order('created_at', { ascending: false }).limit(200); if (error) throw error;
    const g = new Map(); for (const x of data) { const y = g.get(x.isbn13) || { ...x, n: 0, not: [] }; y.n++; for (const a of ['kitap_adi', 'yazar', 'yayinevi', 'sayfa']) y[a] ??= x[a]; if (x.aciklama) y.not.push(x.aciklama); g.set(x.isbn13, y); }
    const kapat = async (isbn, id) => { const { error: e } = await db.from('kitap_istekleri').update({ durum: id ? 'eklendi' : 'reddedildi', book_id: id || null, kapandi_at: new Date().toISOString() }).eq('isbn13', isbn).eq('durum', 'acik'); if (e) throw e; };
    return [h('h2', {}, `Kitap istekleri (${g.size})`), p('Barkodu okutulup katalogda bulunamayan kitaplar.', 'soluk'), g.size ? [...g.values()].map((x) => h('div', { class: 'ayar' }, h('div', {}, h('b', {}, x.kitap_adi ? [x.kitap_adi, x.yazar].filter(Boolean).join(' — ') : x.isbn13), h('div', { class: 'soluk' }, [x.yayinevi, x.sayfa && x.sayfa + ' sayfa', x.kitap_adi && 'ISBN ' + x.isbn13, `${x.n} kişi istedi`, once(x.created_at), ...x.not].filter(Boolean).join(' · ')),
      h('a', { href: 'https://www.google.com/search?q=' + encodeURIComponent([x.isbn13, x.kitap_adi].filter(Boolean).join(' ')), target: '_blank', rel: 'noopener noreferrer' }, 'İnternette ara')), h('div', { class: 'dugmeler' }, dugme('Kataloğa ekle', () => kitapFormu({ isbn13: x.isbn13, baslik: x.kitap_adi, yazarlar: x.yazar ? [x.yazar] : [], yayinevi: x.yayinevi, sayfa: x.sayfa }, async () => { const [k] = await cagir('panel_kitap_ara', { p_arama: x.isbn13 }); if (k) await kapat(x.isbn13, k.id); await git_(); }), 'bp'), dugme('Kapat', async () => { await kapat(x.isbn13); await git_(); bildir('İstek kapatıldı.'); })))) : bos('Bekleyen kitap isteği yok.')]; };
  const bildirimler = async () => { const { data, error } = await db.from('katalog_bildirimleri').select('id, tur, aciklama, hedef_baslik, book_id, author_id, created_at').eq('durum', 'acik').order('created_at', { ascending: false }); if (error) throw error;
    // Tabloda dis anahtar yok (110: katalog disi kitap da bildirilebiliyor),
    // o yuzden adlar ayri isteniyor.
    const adlar = async (t, s, k) => { const l = [...new Set(data.map((x) => x[k]).filter(Boolean))]; if (!l.length) return new Map(); const r = await db.from(t).select('id, ' + s).in('id', l); if (r.error) throw r.error; return new Map(r.data.map((x) => [x.id, x[s]])); };
    const [kitap, yazar] = await Promise.all([adlar('books', 'title', 'book_id'), adlar('authors', 'name', 'author_id')]);
    const T = { kapak_yanlis: 'Kapak yanlış', kapak_yok: 'Kapak yok', yayinevi_eksik: 'Yayınevi eksik', yazar_sorunu: 'Yazar sorunu', diger: 'Diğer' };
    return [h('h2', { class: 'bosluk' }, `Katalog bildirimleri (${data.length})`), p('Kullanıcıların kitap ve yazar sayfalarından bıraktığı notlar.', 'soluk'), data.length ? data.map((x) => h('div', { class: 'ayar' }, h('div', {}, h('b', {}, kitap.get(x.book_id) || yazar.get(x.author_id) || x.hedef_baslik || 'Kayıt'), h('div', { class: 'soluk' }, [T[x.tur], once(x.created_at)].join(' · ')), x.aciklama && h('div', {}, x.aciklama)), h('div', { class: 'dugmeler' }, kitap.has(x.book_id) && dugme('Düzenle', async () => { const [k] = await cagir('panel_kitap_ara', { p_arama: x.book_id }); if (k) kitapFormu(k); }), yazar.has(x.author_id) && dugme('Düzenle', () => yazarFormu(x.author_id)), dugme('Çözüldü', async () => { const { error: e } = await db.from('katalog_bildirimleri').update({ durum: 'cozuldu', cozuldu_at: new Date().toISOString() }).eq('id', x.id); if (e) throw e; await git_(); })))) : bos('Açık katalog bildirimi yok.')]; };
  if (ne === 'ara') return [ust, araSayfasi(git_)];
  if (ne === 'eksik') return [ust, await eksikSayfasi(git_, (await hata_).filter((x) => !cozumlu(x)))];
  if (ne === 'asistan') return [ust, await asistanSayfasi(await v_, (await hata_).filter(cozumlu), git_)];
  if (ne === 'istek') return [ust, await Promise.all([istekler(), bildirimler()])];
  return [ust, await onaySayfasi(await v_, await cift_, (await hata_).filter(cozumlu), git_, sayac)];
}

// ------------------------------------------------------------------ duyuru
async function duyurular() {
  const v = await cagir('panel_duyurular'), H = { herkes: 'Herkes', aktif: 'Son 30 günde girenler', hedefsiz: 'Hedefi olmayanlar' }; let hedef = 'herkes';
  const b = gir({ maxLength: 60 }), m = cok({ maxLength: 180, rows: 3 }), ob = h('div', { class: 'kalin' }, 'Başlık'), om = h('div', {}, 'Mesajın burada görünür.'), secim = h('div', {});
  b.addEventListener('input', () => { ob.textContent = b.value || 'Başlık'; }); m.addEventListener('input', () => { om.textContent = m.value || 'Mesajın burada görünür.'; });
  const ciz = () => secim.replaceChildren(haplar(Object.keys(H).map((k) => [k, `${H[k]} (${v.sayi[k]})`]), hedef, (k) => { hedef = k; ciz(); })); ciz();
  return h('div', { class: 'iki esit' }, h('div', {}, h('h2', { class: 'alt' }, 'Yeni duyuru'), alan('Başlık', b), alan('Mesaj', m), p('Kime gitsin', 'kalin'), secim, dugme('Duyuruyu gönder', () => { if (!b.value.trim() || !m.value.trim()) throw new Error('Başlık ve mesaj gerekli.'); sor('Duyuru gönderilsin mi?', [p([h('b', {}, b.value), h('br'), m.value]), p(`${v.sayi[hedef]} kişinin telefonuna bildirim gidecek ve geri alınamaz.`, 'uyari')], 'Gönder', async () => { const n = await cagir('panel_duyuru_gonder', { p_baslik: b.value, p_govde: m.value, p_hedef: hedef }); await git('duyuru'); bildir(n + ' kişiye gönderildi.'); }); }, 'bp'), p('Yalnızca bildirim izni verenlere gider. Günde en fazla 3 duyuru gönderilebilir.', 'soluk bosluk')),
    h('div', {}, h('h2', { class: 'alt' }, 'Telefonda böyle görünür'), h('div', { class: 'telefon' }, h('div', {}, h('div', { class: 'uc soluk' }, 'Kitaplık', h('span', {}, 'şimdi')), ob, om)), h('h2', { class: 'bosluk' }, 'Öncekiler'), v.gecmis.length ? v.gecmis.map((d) => h('div', { class: 'ayar' }, h('div', {}, d.baslik, h('div', { class: 'soluk' }, `${saatli(d.created_at)} · ${H[d.hedef]} · ${d.alici} kişi`)))) : p('Henüz duyuru gönderilmedi.', 'soluk')));
}

// ------------------------------------------------------------------ destek
const KONU = { hesap: 'Hesap ve giriş', kitap: 'Kitap veya yazar', hata: 'Hata bildirimi', oneri: 'Öneri', veri_kopya: 'Verimin kopyası', veri_silme: 'Verilerimin silinmesi', diger: 'Diğer' };
async function destek(bitmis) {
  const l = await cagir('panel_destek', { p_bekleyen: !bitmis });
  const isaretle = async (k, durum, cevap, m) => { await cagir('panel_destek_guncelle', { p_id: k.id, p_durum: durum, p_cevap: cevap || null }); await git('destek', bitmis); rozetler(); bildir(m); };
  return [haplar([[false, 'Bekleyen'], [true, 'Biten']], !!bitmis, (k) => git('destek', k)), ikili(l, (k) => [uc(KONU[k.konu], once(k.created_at)), h('div', { class: 'ozet1' }, k.metin), h('span', { class: 'soluk' }, k.eposta)], (k) => {
    const c = cok({ value: k.cevap || '', rows: 5 });
    return [h('h2', {}, 'Destek mesajı'), detay([['Konu', KONU[k.konu]], ['Gönderen', k.eposta], ['Tarih', saatli(k.created_at)]]), h('div', { class: 'kalin' }, 'Mesaj'), h('div', { class: 'mesaj' }, k.metin), k.son_gun && !bitmis && p('Yasal talep. En geç ' + gun(k.son_gun) + ' tarihine kadar cevaplanmalı.', 'uyari'), k.konu.startsWith('veri') && !bitmis && p('İşlem yapmadan önce talebin gerçekten hesabın sahibinden geldiğini doğrula; forma herkes herhangi bir adres yazabilir.', 'soluk'),
      k.hesap && h('div', { class: 'alt' }, dugme('Hesabına git: @' + k.hesap.kullanici, () => git('kullanici', k.hesap.kullanici))), alan('Cevabın', c),
      h('div', { class: 'dugmeler' }, bitmis ? dugme('Yeniden aç', () => isaretle(k, 'bekliyor', null, 'Mesaj yeniden bekleyenlere alındı.')) : [dugme('Postada aç', () => { if (!c.value.trim()) throw new Error('Önce cevabını yaz.'); location.href = `mailto:${encodeURIComponent(k.eposta)}?subject=${encodeURIComponent('Kitaplık: ' + KONU[k.konu])}&body=${encodeURIComponent(`${c.value.trim()}\n\n---\n${saatli(k.created_at)} tarihli mesajınız:\n${k.metin.length > 800 ? k.metin.slice(0, 800) + '…' : k.metin}`.replace(/\r?\n/g, '\r\n'))}`; }, 'bp'), dugme('Cevaplandı olarak işaretle', () => isaretle(k, 'cevaplandi', c.value, 'Cevaplandı olarak işaretlendi.')), dugme('Cevapsız kapat', () => isaretle(k, 'kapandi', null, 'Mesaj kapatıldı.')), dugme('Hazır cevap', () => { c.value = 'Merhaba,\n\nMesajınız için teşekkür ederiz. Konuyu inceliyoruz, en kısa sürede size dönüş yapacağız.\n\nKitaplık'; })]),
      p('Cevap kendi posta uygulamandan gider, panel e-posta göndermez.', 'soluk bosluk')];
  }, bitmis ? 'Henüz biten mesaj yok.' : 'Cevap bekleyen mesaj yok.')];
}

// ------------------------------------------------------------------ istatistik
async function istatistik() {
  const v = await cagir('panel_istatistik'), t = Object.values(v.dagilim || {}).reduce((a, b) => a + b, 0) || 1, k = v.kalicilik, G = { quote: 'Alıntı', review: 'İnceleme', discussion: 'Düşünce', yorum: 'Yorum' };
  const kis = (x) => { const d = new Date(x + 'T12:00'); return d.getDate() + '.' + (d.getMonth() + 1); }, oran = (a, b, m) => h('p', {}, h('b', { class: 'metin' }, b ? '%' + Math.round(a / b * 100) : '–'), h('br'), b ? `${m} (${b} kişiden ${a})` : m + ' (henüz ölçülecek kadar eski üye yok)');
  return [h('h2', {}, 'Haftalık etkin okur, son 12 hafta'), p('Paylaşan, yorum yapan, beğenen, takip eden veya rafına kitap ekleyen kişiler. Yalnızca açıp bakanlar sayılmaz.', 'soluk'), sutunlar(v.haftalar.map((x) => [kis(x.hafta), x.aktif]), 'Haftalık etkin okur'),
    h('h2', { class: 'bosluk alt' }, 'Haftalık yeni üye'), sutunlar(v.haftalar.map((x) => [kis(x.hafta), x.yeni]), 'Haftalık yeni üye'),
    h('div', { class: 'iki esit bosluk' }, h('div', {}, h('h2', {}, 'En çok rafa eklenenler'), v.kitaplar.length ? liste(v.kitaplar.map((x) => [x.ad, x.okur + ' okur'])) : bos('Veri yok.')), h('div', {}, h('h2', {}, 'Ne paylaşılıyor'), Object.entries(G).map(([a, ad]) => { const n = v.dagilim?.[a] || 0; return h('div', { class: 'alan' }, uc(ad, String(n)), cubuk(n / t)); }), h('h2', { class: 'bosluk' }, 'Kalıcılık'), oran(k.hafta_donen, k.hafta_taban, 'Üye olduktan bir hafta sonra da etkin'), oran(k.ay_donen, k.ay_taban, 'Bir ay sonra da etkin')))];
}

// ------------------------------------------------------------------ sistem
async function sistem() {
  const v = await cagir('panel_sistem'), a = v.ayarlar, yaz = async (k, d, m) => { await cagir('panel_ayar_yaz', { p_anahtar: k, p_deger: d }); await git('sistem'); bildir(m); };
  const mesaj = cok({ value: a.bakim.mesaj || '', rows: 2, maxLength: 300 }), surum = gir({ value: a.guncelleme.en_dusuk || '' }), kelime = cok({ value: (a.yasakli_kelimeler.liste || []).join('\n'), rows: 5 });
  const anahtar = (k, ad, not, tehlike) => { const acik = !!a[k].acik; return h('div', { class: 'ayar' }, h('span', {}, ad, h('span', { class: 'soluk' }, h('br'), not)), h('button', { type: 'button', role: 'switch', class: 'anahtar', 'aria-checked': String(acik), 'aria-label': ad, onclick: () => { const yeni = !acik; const d = { acik: yeni, ...(k === 'bakim' ? { mesaj: mesaj.value.trim() } : k === 'guncelleme' ? { en_dusuk: surum.value.trim() } : {}) };
    if (k === 'bakim' && yeni && !d.mesaj) return bildir(new Error('Önce gösterilecek mesajı yaz.'), true); if (k === 'guncelleme' && yeni && !/^\d+\.\d+\.\d+$/.test(d.en_dusuk)) return bildir(new Error('Sürümü 1.0.4 biçiminde yaz.'), true);
    sor(ad + (yeni ? ' açılsın mı?' : ' kapatılsın mı?'), p(tehlike(yeni), 'uyari'), yeni ? 'Aç' : 'Kapat', () => yaz(k, d, 'Ayar kaydedildi.')); } }, h('i'))); };
  return h('div', { class: 'iki esit' }, h('div', {}, h('h2', {}, 'Durum'), liste([['Veritabanı boyutu', (v.veritabani_bayt / 1048576).toFixed(0) + ' MB'], ['Bildirim alabilen cihaz', v.cihaz], ['Son 24 saatte bildirim', v.bildirim_gun], ['Son üyelik', v.son_kayit ? once(v.son_kayit) : '–']]), h('h2', {}, 'Diğer paneller'), h('ul', {}, [['Çökme raporları (Firebase)', 'https://console.firebase.google.com/'], ['İndirme ve yorumlar (App Store)', 'https://appstoreconnect.apple.com/apps/6819248583'], ['Veritabanı ve yedekler (Supabase)', 'https://supabase.com/dashboard/project/pwqyrqwwanlkzgavxoyi']].map(([ad, u]) => h('li', {}, h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, ad))))),
    h('div', {}, h('h2', {}, 'Uygulama ayarları'), anahtar('uyelik', 'Yeni üyelik', 'Kapatınca kimse yeni hesap açamaz', (y) => y ? 'Herkes yeniden üye olabilecek.' : 'Kimse yeni hesap açamayacak. Var olan üyeler etkilenmez.'), anahtar('mesajlasma', 'Mesajlaşma', 'Sorun olursa geçici olarak kapat', (y) => y ? 'Mesajlaşma yeniden açılacak.' : 'Kimse mesaj gönderemeyecek. Eski mesajlar okunabilir.'),
      anahtar('bakim', 'Bilgi mesajı', 'Uygulamanın üstünde kısa bir yazı gösterir (1.0.4 ve sonrası)', (y) => y ? 'Mesaj bütün kullanıcılara görünecek.' : 'Mesaj kaldırılacak.'), alan('Mesaj', mesaj), anahtar('guncelleme', 'Güncelleme uyarısı', 'Bu sürümden eskileri mağazaya yönlendirir (1.0.4 ve sonrası)', (y) => y ? surum.value + ' sürümünden eski uygulamalar mağazaya yönlendirilecek. Bu sürümün App Store’da yayında olduğundan emin ol.' : 'Uyarı kaldırılacak.'), alan('En düşük sürüm', surum),
      h('h2', { class: 'bosluk' }, 'Yasaklı kelimeler'), p('Bunları içeren paylaşımlar İçerikler bölümünde işaretlenir, kendiliğinden silinmez.', 'soluk'), alan('Her satıra bir kelime', kelime), dugme('Kelimeleri kaydet', () => yaz('yasakli_kelimeler', { liste: [...new Set(kelime.value.split('\n').map((x) => x.trim()).filter(Boolean))] }, 'Kelimeler kaydedildi.'), 'bp')));
}

// ------------------------------------------------------------------ gecmis
const ISLEM = { yazar_sil: 'Yazarı sildi', tur_yaz: 'Kitabın türünü yazdı', asistan_ayar: 'Asistanı açtı ya da kapattı', asistan_uygula: 'Asistan önerisini uyguladı', asistan_reddet: 'Asistan önerisini reddetti', asistan_geri_al: 'Asistanın işini geri aldı', kitap_duzenle: 'Kitabı düzenledi', kitap_ekle: 'Kitap ekledi', kitap_sil: 'Kitap sildi', yazar_adi: 'Yazarın adını değiştirdi', yazar_ekle: 'Yazar ekledi', yazar_duzenle: 'Yazarı düzenledi', yazar_birlestir: 'Yazarları birleştirdi', eser_birlestir: 'Eserleri birleştirdi', baski_sirasi: 'Baskı sırasını değiştirdi', baski_sirasi_sifirla: 'Baskı sırasını sıfırladı', icerik_kaldir: 'İçerik kaldırdı', icerik_geri_getir: 'İçeriği geri getirdi', hesap_kisitla: 'Hesabı kısıtladı', hesap_kisit_kaldir: 'Hesap kısıtlamasını kaldırdı', sikayet_kaldir: 'Şikayet üzerine içerik kaldırdı', sikayet_kaldir_sustur: 'Şikayet üzerine kaldırıp susturdu', sikayet_sustur: 'Şikayet üzerine susturdu', sikayet_kapat: 'Şikayeti sorun yok diye kapattı', sikayet_geri_al: 'Şikayet kararını geri aldı', duyuru_gonder: 'Duyuru gönderdi', ayar_degistir: 'Ayar değiştirdi', veri_disa_aktar: 'Kullanıcı verisini indirdi', destek_cevaplandi: 'Destek mesajını cevapladı', destek_kapandi: 'Destek mesajını kapattı', destek_bekliyor: 'Destek mesajını yeniden açtı', birlestirme_reddet: 'Birleştirme önerisini reddetti' };
async function gecmis() {
  const govde_ = h('tbody', {}), daha = h('div', { class: 'bosluk' }); let n = 0;
  const yukle = async () => { const l = await cagir('panel_gecmis', { p_atla: n }); n += l.length; govde_.append(...l.map((x) => h('tr', {}, h('td', {}, saatli(x.created_at)), h('td', {}, x.yapan || 'Silinmiş hesap'), h('td', {}, ISLEM[x.islem] || x.islem, x.hedef_ad && h('div', { class: 'soluk' }, x.hedef_ad), x.yeni?.neden && h('div', { class: 'soluk' }, 'Neden: ' + x.yeni.neden))))); daha.replaceChildren(...(l.length === 50 ? [dugme('Daha eski', yukle)] : [])); };
  const [, s] = await Promise.all([yukle(), cagir('panel_sistem')]);
  return [h('h2', {}, 'Son işlemler'), h('div', { class: 'kutu' }, h('table', {}, h('thead', {}, h('tr', {}, ['Zaman', 'Kim', 'Ne yaptı'].map((x) => h('th', { scope: 'col' }, x)))), govde_)), daha, h('h2', { class: 'bosluk' }, 'Yöneticiler'),
    h('div', { class: 'kutu' }, h('table', {}, h('thead', {}, h('tr', {}, ['Kişi', 'Eklendi', 'İki adımlı doğrulama'].map((x) => h('th', { scope: 'col' }, x)))), h('tbody', {}, s.yoneticiler.map((y) => h('tr', {}, h('td', {}, `${y.ad} (@${y.kullanici})`), h('td', {}, gun(y.eklendi)), h('td', { class: y.iki_adim ? 'yesil' : 'sari' }, y.iki_adim ? 'Kurulu' : 'Kurulmamış')))))), p('Yönetici ekleme ve çıkarma bilerek yalnızca Supabase’den yapılıyor. Böylece panel ele geçirilse bile yeni yönetici açılamaz.', 'soluk bosluk'),
    h('h2', { class: 'bosluk' }, 'Açık oturumlar'), p('Telefonun ya da bilgisayarın kaybolursa buradan diğer cihazlardaki oturumlarını kapat.', 'soluk'),
    dugme('Diğer cihazlardan çıkış yap', () => sor('Diğer cihazlardan çıkış yap', p('Bu cihaz dışındaki bütün oturumların kapanır, Kitaplık uygulamasından da çıkış yapılır. Diğer cihazların bağlantısı en geç bir saat içinde kesilir.'), 'Çıkış yap', async () => { const { error } = await db.auth.signOut({ scope: 'others' }); if (error) throw error; bildir('Diğer cihazlardaki oturumların kapatıldı.'); }))];
}

// Acik kalan oturumda baglanti hatasi sifre sordurmasin. Sayfa yenileniyor:
// kutuphane basarisiz yenilemeden sonra bir sure yeniden denemiyor.
basla().catch((x) => { if (acikKalsin() && localStorage.getItem(OTURUM)) kapi(dugme('Yeniden dene', () => location.reload(), 'bp')); else girisEkrani(); bildir(x, true); });
})();
