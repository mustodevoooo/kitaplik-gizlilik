'use strict';
// Destek formu -> Supabase `destek_gonder` (kitap_uygulama deposu, 169).
// Anahtar gizli degil; tabloya erisim vermiyor, yalnizca bu fonksiyonu
// cagirabiliyor.
(() => {
  const form = document.getElementById('destek-formu');
  const durum = document.getElementById('form-durum');
  const dugme = form.querySelector('button');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    dugme.disabled = true;
    durum.textContent = 'Gönderiliyor…';
    let mesaj = 'Mesaj gönderilemedi. Dilerseniz info@kitaplikapp.com adresine yazabilirsiniz.';
    try {
      const v = form.elements;
      const y = await fetch('https://pwqyrqwwanlkzgavxoyi.supabase.co/rest/v1/rpc/destek_gonder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_sKx03JUuibxckBTPvc2eJg_cZrpMz3f' },
        body: JSON.stringify({ p_eposta: v.eposta.value, p_konu: v.konu.value, p_metin: v.metin.value, p_tuzak: v.site.value }),
      });
      if (y.ok) {
        form.reset();
        mesaj = 'Mesajınız iletildi. Yanıtımızı e-posta adresinize göndereceğiz.';
      } else {
        // 23514: sunucunun kullaniciya gosterilmek uzere yazdigi metin.
        const h = await y.json();
        if (h.code === '23514' && !/violates/.test(h.message)) mesaj = h.message;
      }
    } catch { /* baglanti yok: yukaridaki metin */ }
    durum.textContent = mesaj;
    dugme.disabled = false;
  });
})();
