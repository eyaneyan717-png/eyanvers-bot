'use strict';
/* ============================================================================
 * KIT INTERAKSI — lapisan interaktif gaya kartu Meta AI yang dipakai SEMUA
 * halaman game (ular, ludo, tetris, dino, biliar, monopoli).
 *
 * Isinya: chip/tab, carousel bertingkat (Papan / Statistik / Cara main),
 * toast, getar (haptics), dan pembantu geser (drag) untuk kanvas.
 * Tidak butuh internet, tidak butuh library.
 * ========================================================================== */

const CSS_KIT = `
 /* ---------- KIT INTERAKSI (gaya kartu Meta AI) ---------- */
 .airi-tab{display:flex;gap:7px;overflow-x:auto;margin:12px -2px 10px;padding:2px;
   scrollbar-width:none;-webkit-overflow-scrolling:touch}
 .airi-tab::-webkit-scrollbar{display:none}
 .airi-chip{flex:0 0 auto;padding:7px 11px;border-radius:999px;border:1px solid var(--garis);
   background:rgba(20,29,51,.9);color:var(--redup);font-size:12px;font-weight:700;
   cursor:pointer;white-space:nowrap;transition:.15s}
 .airi-chip.on{background:linear-gradient(135deg,var(--aksen),var(--aksen2));color:#fff;
   border-color:transparent;box-shadow:0 6px 16px rgba(59,160,255,.3)}
 .airi-chip:active{transform:scale(.96)}
 .airi-slider{position:relative;display:block;margin:0 -2px;touch-action:pan-y}
 .airi-slide{display:none}
 .airi-slide.on{display:block;animation:masuk .2s ease-out}
 @keyframes masuk{from{opacity:0;transform:translateX(10px)}to{opacity:1;transform:none}}
 .airi-titik{display:flex;gap:6px;justify-content:center;margin-top:10px}
 .airi-titik i{width:7px;height:7px;border-radius:50%;background:#33415f;transition:.2s}
 .airi-titik i.on{background:var(--aksen);width:18px;border-radius:4px}
 .airi-toast{position:fixed;left:50%;bottom:26px;transform:translate(-50%,20px);z-index:9;
   background:rgba(15,22,38,.96);border:1px solid var(--garis);color:var(--teks);
   padding:10px 16px;border-radius:999px;font-size:12.5px;font-weight:600;opacity:0;
   transition:.22s;pointer-events:none;max-width:86vw;text-align:center}
 .airi-toast.on{opacity:1;transform:translate(-50%,0)}
 .airi-stat .baris{display:flex;justify-content:space-between;gap:10px;padding:9px 12px;
   border-radius:10px;background:rgba(20,29,51,.85);border:1px solid #23304d;
   margin-bottom:7px;font-size:13px}
 .airi-stat .baris b{color:var(--teks);text-align:right}
 .airi-stat h3,.airi-cara h3{margin:0 0 9px;font-size:12.5px;letter-spacing:.6px;
   color:var(--redup);text-transform:uppercase}
 .airi-cara ol{margin:0;padding-left:20px;font-size:13.2px;line-height:1.7;color:#cfd9ec}
 .airi-cara li{margin-bottom:6px}
`;

const SKRIP_KIT = `
/* ---------- KIT INTERAKSI: chip, carousel, toast, getar, geser ---------- */
(function(){
  'use strict';
  if (!document || typeof document.querySelector !== 'function') return;
  var bar = document.querySelector('.airi-tab');
  var geser = document.querySelector('.airi-slider');
  var titik = document.querySelectorAll('.airi-titik i');
  var toastEl = document.querySelector('.airi-toast');
  var jumlah = document.querySelectorAll('.airi-slide').length;
  var slideAktif = 0;
  var getarHidup = true;

  function getar(ms){ try { if (getarHidup && navigator.vibrate) navigator.vibrate(ms || 12); } catch (_) {} }
  function toast(teks){
    if (!toastEl) return;
    toastEl.textContent = teks;
    toastEl.classList.add('on');
    clearTimeout(toast.t);
    toast.t = setTimeout(function(){ toastEl.classList.remove('on'); }, 1900);
  }
  function ke(i, tanpa){
    if (!geser) return;
    slideAktif = Math.max(0, Math.min(jumlah - 1, i));
    var semua = geser.querySelectorAll('.airi-slide');
    for (var n = 0; n < semua.length; n++) semua[n].classList.toggle('on', n === slideAktif);
    if (!tanpa) window.scrollTo({ top: 0, behavior: 'smooth' });
    tandai();
  }
  function tandai(){
    var semua = bar ? bar.querySelectorAll('.airi-chip') : [];
    for (var i = 0; i < semua.length; i++){
      if (semua[i].dataset.ke != null) semua[i].classList.toggle('on', semua[i].dataset.ke === String(slideAktif));
    }
    for (var k = 0; k < titik.length; k++) titik[k].classList.toggle('on', k === slideAktif);
  }
  if (bar){
    bar.addEventListener('click', function(e){
      var c = e.target.closest ? e.target.closest('.airi-chip') : null;
      if (!c) return;
      getar(10);
      if (c.dataset.ke != null) return ke(Number(c.dataset.ke));
      var aksi = c.dataset.aksi;
      if (aksi === 'ulang'){
        var b = document.getElementById('baru');
        if (b){ b.click(); toast('Game baru dimulai'); }
        else toast('Game ini tidak punya tombol ulang');
      } else if (aksi === 'getar'){
        getarHidup = !getarHidup;
        toast(getarHidup ? 'Getar aktif' : 'Getar mati');
        c.textContent = getarHidup ? '🔔 Getar' : '🔕 Getar';
      } else if (aksi === 'salin'){
        var st = document.querySelector('.status');
        var teks = st ? st.textContent.trim() : '';
        try { navigator.clipboard.writeText(teks); toast('Hasil disalin'); }
        catch (_) { toast(teks.slice(0, 58)); }
      }
    });
  }
  if (geser){
    var xMulai = null, yMulai = 0;
    geser.addEventListener('pointerdown', function(e){ xMulai = e.clientX; yMulai = e.clientY; }, { passive: true });
    geser.addEventListener('pointerup', function(e){
      if (xMulai === null) return;
      var dx = e.clientX - xMulai, dy = e.clientY - yMulai;
      xMulai = null;
      if (Math.abs(dx) < 55 || Math.abs(dy) > Math.abs(dx)) return;
      getar(10);
      ke(dx < 0 ? slideAktif + 1 : slideAktif - 1);
    }, { passive: true });
  }
  tandai();
  ke(0, true);
  try {
    if (location.hash === '#statistik') ke(1, true);
    else if (location.hash === '#cara') ke(2, true);
  } catch (_) {}

  /* panel statistik menyedot isi .info + .log supaya tidak pernah kosong */
  var target = document.querySelector('.airi-stat');
  function segarkan(){
    if (!target) return;
    var info = document.querySelector('.info');
    var isi = [];
    if (info){
      var anak = info.querySelectorAll('span');
      for (var i = 0; i < anak.length; i++){
        var t = String(anak[i].textContent).trim();
        if (t) isi.push(t);
      }
    }
    var log = document.querySelector('.log');
    var html = '<h3>Statistik</h3>';
    html += '<div class="baris"><span>Ringkasan</span><b>' + (isi.join(' · ') || '-') + '</b></div>';
    html += '<h3 style="margin-top:12px">Riwayat langkah</h3>';
    html += (log && log.innerHTML.trim())
      ? log.innerHTML
      : '<div class="baris"><span>Belum ada langkah</span><b>-</b></div>';
    target.innerHTML = html;
  }
  segarkan();
  setInterval(segarkan, 900);

  /* pembantu geser untuk kanvas (dipakai biliar untuk membidik) */
  window.__drag = function(el, o){
    o = o || {};
    var aktif = false;
    function titikDari(e){
      var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
      var r = el.getBoundingClientRect();
      return { x: (t.clientX - r.left) * (el.width / r.width),
               y: (t.clientY - r.top) * (el.height / r.height) };
    }
    function m(e){ aktif = true; getar(8); if (o.onMulai) o.onMulai(titikDari(e), e); }
    function g(e){ if (!aktif) return; if (o.onGeser) o.onGeser(titikDari(e), e); }
    function s(e){ if (!aktif) return; aktif = false; if (o.onSelesai) o.onSelesai(titikDari(e), e); }
    el.addEventListener('pointerdown', m);
    el.addEventListener('pointermove', g);
    el.addEventListener('pointerup', s);
    el.addEventListener('pointercancel', s);
  };
  window.__toast = toast;
  window.__getar = getar;
})();
`;

module.exports = { CSS_KIT, SKRIP_KIT };
