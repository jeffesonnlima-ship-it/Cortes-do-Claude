const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{
  const [mode,out,...rest]=process.argv.slice(2);
  const br=await chromium.launch();
  const pg=await br.newPage({viewport:{width:540,height:960},deviceScaleFactor:mode==='full'?2:1});
  const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await pg.goto('file://'+path.resolve(__dirname,process.env.SCENE||'scene.html'));await pg.evaluate(()=>document.fonts.ready);
  fs.mkdirSync(out,{recursive:true});
  let list;
  if(mode==='full'){const s=+rest[0],e=+rest[1];list=[];for(let i=s;i<e;i++)list.push([i/30,`f${String(i).padStart(5,'0')}.png`]);}
  else list=rest.map((t,k)=>[+t,`p${String(k).padStart(3,'0')}.jpg`]);
  for(const [t,name] of list){
    await pg.evaluate(t=>render(t),t);
    await pg.evaluate(()=>Promise.all([...document.images].map(i=>i.complete&&i.naturalWidth?null:new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,3000)}))));
    await pg.screenshot({path:`${out}/${name}`,type:name.endsWith('png')?'png':'jpeg'});}
  if(errs.length)console.log('ERR',errs.slice(0,5));
  await br.close();
})();
