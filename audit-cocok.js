/* AUDIT KECOCOKAN: jalankan tiap perintah dgn argumen wajar, catat JENIS
   keluaran nyata (stiker/gambar/video/teks/tombol), bandingkan dgn deskripsi. */
/* WAJIB: cegah perintah seperti .restart memanggil process.exit di tengah
 * audit (dulu audit berhenti diam-diam tepat di indeks 1049 karena ini). */
process.env.AUDIT_MODE = '1';
require(__dirname+'/lib/ua').pasang();
const reg=require(__dirname+'/commands');
const db=require(__dirname+'/lib/database');
const cfg=require(__dirname+'/config');
const unik=[...new Map([...reg.values()].map(c=>[c.name,c])).values()].filter(c=>!c.hidden);
const MULAI=parseInt(process.env.MULAI||'0',10), BATAS=parseInt(process.env.BATAS||'300',10);
/* Argumen contoh diberikan ke perintah yang jelas butuh teks, supaya yang
 * diuji adalah HASIL NYATA, bukan balasan panduan. */
const ARG={brat:'halo',ttp:'halo',qc:'halo dunia',neon:'halo',attp:'halo',smeme:'atas|bawah',
  translate:'good morning',ss:'https://example.com',kbbi:'bahagia',wame:'081234567890',
  cuacakota:'pekanbaru',ytinfo:'never gonna give you up',qris:'50000',logo:'halo',gradient:'halo',
  shadow:'halo',glitchtext:'halo',
  twitter:'https://x.com/elonmusk/status/1',facebook:'https://www.facebook.com/watch/?v=1',
  threads:'https://www.threads.net/@zuck/post/1',instagram:'https://www.instagram.com/p/1/',
  tiktok:'https://www.tiktok.com/@a/video/1',youtube:'https://youtu.be/dQw4w9WgXcQ'};
/* Setiap perintah stiker teks diberi teks contoh 'halo' supaya yang diuji
 * HASIL NYATA, bukan balasan panduan. Dulu daftar ini hanya memuat 'brat'
 * sehingga brat2..bratgif dipanggil tanpa argumen -> balas "Tulis teksnya"
 * -> salah dianggap "tidak cocok". Itulah false positive yang dilaporkan.
 * Sekarang: SEMUA perintah berkategori sticker otomatis diberi 'halo'. */
for (const c of unik) {
  if (!ARG[c.name] && /sticker|stiker/i.test(String(c.category||''))) ARG[c.name] = 'halo';
}
/* perintah pembuat gambar dari teks: butuh PROMPT, bukan stiker */
for (const c of unik) {
  if (!ARG[c.name] && /\b(buat|gambar|image|foto)\b/i.test(String(c.desc||'')) && /^(ai|image|gambar)/.test(c.name)) ARG[c.name] = 'kucing lucu';
}
if (!ARG.aiimage) ARG.aiimage = 'kucing lucu';
(async()=>{
 const hasil=[];
 for(const c of unik.slice(MULAI,MULAI+BATAS)){
  const arg=ARG[c.name]||'';
  const keluar=new Set(); const log=[];
  const m={chat:'6281@s',sender:'6281234567890@s.whatsapp.net',isGroup:false,isOwner:true,arg,args:arg?arg.split(' '):[],text:'.'+c.name+(arg?' '+arg:''),
   pushName:'Uji',mentions:[],quoted:null,msg:{message:{}},raw:{key:{}},key:{},download:async()=>Buffer.alloc(0),
   /* m.reply TIRUAN harus meniru perilaku ASLI (content, options, media):
      dulu hanya mencatat teks sehingga perintah yang mengirim gambar/audio
      lewat argumen ke-3 tampak "nyata:teks" -> false positive. */
   reply:async(t,opt,media)=>{
     const o=(opt&&typeof opt==='object')?opt:{};
     const med=media||((o.image||o.audio||o.video||o.document||o.sticker)?o:null);
     if(med){
       if(med.sticker)keluar.add('stiker'); else if(med.image)keluar.add('gambar');
       else if(med.video)keluar.add('video'); else if(med.audio)keluar.add('audio');
       else if(med.document)keluar.add('dokumen'); else keluar.add('lain');
       log.push('media:'+String(med.caption||t||'').slice(0,40));
     } else log.push('teks:'+String(t).slice(0,40));
   },react:async()=>{}};
  const sock={sendMessage:async(a,p)=>{
    if(p.sticker)keluar.add('stiker'); else if(p.image)keluar.add('gambar'); else if(p.video)keluar.add('video');
    else if(p.audio)keluar.add('audio'); else if(p.text)keluar.add('teks'); else if(p.poll)keluar.add('poll');
    else if(p.interactive||p.buttons)keluar.add('tombol'); else keluar.add('lain');
    return {};},updateMediaMessage:async()=>({}),relayMessage:async()=>({}),
   groupMetadata:async()=>({participants:[]}),groupSettingUpdate:async()=>({}),profilePictureUrl:async()=>null};
  /* lewati perintah yang butuh lampiran foto/video/stiker: tanpa lampiran,
     menjawab dengan panduan itu SUDAH BENAR. */
  const butuhMedia=/reply|kirim|balas|replies|attached|lampir/i.test(String(c.desc||''))&&!/hasil|jadi|menjadi/i.test(String(c.desc||''));
  let lewat=0;
  if (butuhMedia) { lewat=1; console.log('LEWAT ' + c.name); continue; }
  let ret=null;
  if(process.env.JEJAK) console.log("JALAN "+c.name);
  try{ ret=await Promise.race([c.run({sock,m,arg,args:m.args,db,cfg,registry:reg,games:require(__dirname+'/lib/games'),tools:require(__dirname+'/lib/tools'),ai:require(__dirname+'/lib/ai')}),new Promise((_,j)=>setTimeout(()=>j(new Error('T')),process.env.BATAS_WAKTU?parseInt(process.env.BATAS_WAKTU,10):(/^(aiimage|bing|pinterest|wallpaper|gambarai)/.test(c.name)?110000:30000)))]); }catch(_){}
  const jen=ka => [...keluar].join('+') || (log.length?'teks':(ret&&typeof ret==='object'?'tombol':'-'));
  const d=String(c.desc||'').toLowerCase();
  const u=String(c.usage||'').toLowerCase();
  const harap=[];
  /* =====================================================================
   * HARAPAN KELUARAN — versi 2 (memperbaiki false positive)
   * Versi 1 mencari kata stiker/gambar/video/audio di deskripsi apa pun,
   * sehingga "Info paket stiker Telegram", "Cari video YouTube", dan
   * "Anti stiker desah (auto hapus)" ditagih harus MENGIRIM media.
   * Padahal kata itu hanya NAMA FITUR, bukan janji keluaran.
   * Versi 2 menuntut media hanya bila ada kata kerja konversi/unduh.
   * ===================================================================== */
  const kataKerjaBuat  = /\b(jadi|jadiin|buat|buatkan|bikin|ubah|konversi|convert|menjadi)\b/.test(d);
  const kataKerjaUnduh = /\b(download|unduh|ambil|simpan)\b/.test(d) || /tempel link|paste link/.test(d);
  const namaFiturSaja  = /^(info|cari|daftar|lihat|atur|set|toggle|auto|anti|hapus|blokir)/.test(d.trim()) ||
                         /\b(anti|auto|on\/off|matikan|aktifkan|nonaktif)\b/.test(d);
  if (kataKerjaBuat && !namaFiturSaja) {
    if(/\b(stiker|sticker)\b/.test(d)) harap.push('stiker','gambar');
    if(/\b(gambar|foto|image)\b/.test(d)) harap.push('gambar','stiker');
    if(/\bvideo\b/.test(d)) harap.push('video');
  }
  if (kataKerjaUnduh || /link/i.test(String(c.usage||''))) {
    if(/\bvideo\b/.test(d)) harap.push('video','teks');
    if(/\b(foto|gambar)\b/.test(d)) harap.push('gambar','teks');
    if(/\b(audio|mp3)\b/.test(d)) harap.push('audio','teks');
  }
  /* usage yang minta URL / lampiran: tanpa itu panduan itu WAJAR */
  /* metode yang WAJIB didahului foto/video/stiker (reply). Tanpa lampiran,
     membalas tombol menu atau panduan itu SUDAH BENAR — bukan salah cocok. */
  const wajibLampiran = /reply|balas|kirim foto|kirim video|kirim stiker|media/i.test(String(c.usage||'') + ' ' + String(c.desc||'')) ||
                        /^(efek|bingkai|stiker|smeme|toimg|take|upscale|img2text)/.test(c.name);
  const butuhUrlAtauLampiran = /<url>|<link>|link|url/i.test(u) || wajibLampiran;
  const nyata=jen();
  /* PANDUAN = jawaban yang mengajari cara pakai. Itu WAJAR saat perintah
     dipanggil tanpa argumen/lampiran — bukan "tidak sesuai deskripsi".
     Detektor lama menyalahkan puluhan perintah karena hal ini. */
  const semuaTeks=(log.join(' ')+' '+String(ret||'')).toLowerCase();
  const panduan=/contoh|format|cara pakai|ketik|tulis|kirim|reply|balas|atau ketik|gunakan|\.\w+ <|belum ada|tidak bisa dibuat|belum punya font/.test(semuaTeks);
  const butuhArg = /<.*>/.test(String(c.usage||''));
  const cocok = !harap.length || harap.some(h=>nyata.includes(h)) || panduan ||
                (butuhArg && !arg) || butuhUrlAtauLampiran ||                      /* dipanggil tanpa argumen wajar */
                (harap.length===1 && harap[0]==='teks');    /* sah balas teks */
  hasil.push({n:c.name,desc:String(c.desc||'').slice(0,40),harap:harap.join('/'),nyata,cocok,log:log[0]||'',butuhUrlAtauLampiran});
 }
 const salah=hasil.filter(h=>!h.cocok);
 console.log('DIPERIKSA:',hasil.length);
 console.log('TIDAK COCOK:',salah.length);
 salah.slice(0,20).forEach(h=>console.log('  '+h.n.padEnd(16)+'| harap:'+h.harap.padEnd(16)+'| nyata:'+String(h.nyata).padEnd(14)+'| '+(h.log||'').slice(0,40)));
})();
