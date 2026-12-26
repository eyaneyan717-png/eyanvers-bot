const fs=require('fs'), path=require('path');
function commit(){
  try{
    const g=path.join(__dirname,'..','.git');
    const head=fs.readFileSync(path.join(g,'HEAD'),'utf8').trim();
    if(head.startsWith('ref:')){
      return fs.readFileSync(path.join(g, head.slice(5).trim()),'utf8').trim().slice(0,7);
    }
    return head.slice(0,7);
  }catch(_){ return 'dev'; }
}
module.exports={commit};
