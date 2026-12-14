const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const [mode,out,...rest]=process.argv.slice(2);const b=await chromium.launch();
 const pg=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('file://'+path.resolve('scene.html'));await pg.evaluate(()=>document.fonts.ready);fs.mkdirSync(out,{recursive:true});
 let list;if(mode==='full'){list=[];for(let i=+rest[0];i<+rest[1];i++)list.push([i/30,`f${String(i).padStart(5,'0')}.png`]);}
 else list=rest.map((t,k)=>[+t,`p${String(k).padStart(3,'0')}.jpg`]);
 for(const [t,n] of list){await pg.evaluate(t=>render(t),t);await pg.screenshot({path:`${out}/${n}`,type:n.endsWith('png')?'png':'jpeg',quality:n.endsWith('png')?undefined:80});}
 if(errs.length)console.log('ERR',errs.slice(0,5));await b.close();})();
