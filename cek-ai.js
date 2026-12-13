/* cek status tiap provider AI: ada key? menjawab? berapa lama? */
require('/home/user/eyanvers-bot/lib/ua').pasang();
const cfg=require('/home/user/eyanvers-bot/config');
const soal='Ibu kota Jepang? Satu kata.';
const cek=[
 ['groq','https://api.groq.com/openai/v1/chat/completions',cfg.ai.groq,'qwen/qwen3.8-27b'],
 ['openrouter','https://openrouter.ai/api/v1/chat/completions',cfg.ai.openrouter,'deepseek/deepseek-chat'],
 ['gemini',null,cfg.ai.gemini,null],
 ['cerebras','https://api.cerebras.ai/v1/chat/completions',cfg.ai.cerebras,'llama-3.3-70b'],
 ['mistral','https://api.mistral.ai/v1/chat/completions',cfg.ai.mistral,'mistral-small-latest'],
 ['pollinations','https://text.pollinations.ai/openai','TANPA KEY','openai'],
];
(async()=>{
 console.log('PROVIDER        KEY        STATUS');
 console.log('─'.repeat(62));
 for(const [nama,url,key,model] of cek){
  const adakey = (key==='TANPA KEY')?'tidak perlu':(key?'ADA':'TIDAK ADA');
  if(key===undefined||key===''){ console.log(nama.padEnd(15),adakey.padEnd(11),'dilewati (belum diisi)'); continue; }
  const t0=Date.now();
  try{
   let r,j;
   if(nama==='gemini'){
    r=await fetch('https://generativelanguage.googleapis.com/v1beta/models?key='+key,{signal:AbortSignal.timeout(15000)});
    j=await r.json().catch(()=>({}));
    console.log(nama.padEnd(15),adakey.padEnd(11),r.ok?('HIDUP ('+(j.models||[]).length+' model)'):('HTTP '+r.status));
    continue;
   }
   r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...(key==='TANPA KEY'?{}:{Authorization:'Bearer '+key})},
    body:JSON.stringify({model,messages:[{role:'user',content:soal}],max_tokens:50}),signal:AbortSignal.timeout(25000)});
   j=await r.json().catch(()=>({}));
   const out=(j.choices?.[0]?.message?.content||'').trim();
   console.log(nama.padEnd(15),adakey.padEnd(11),r.ok&&out?('OK -> "'+out.slice(0,18)+'" '+(Date.now()-t0)+'ms'):('HTTP '+r.status+(j.error?.message?' '+String(j.error.message).slice(0,30):'')));
  }catch(e){ console.log(nama.padEnd(15),adakey.padEnd(11),'GAGAL '+e.name); }
 }
})();
