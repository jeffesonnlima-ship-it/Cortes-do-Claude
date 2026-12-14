const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const [html,out,n]=process.argv.slice(2);const b=await chromium.launch();
 const pg=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.goto('file://'+path.resolve(html));await pg.evaluate(()=>document.fonts.ready);fs.mkdirSync(out,{recursive:true});
 for(let i=0;i<+n;i++){await pg.evaluate(t=>render(t),i/30);await pg.screenshot({path:`${out}/f${String(i).padStart(4,'0')}.png`});}
 if(errs.length)console.log(errs);await b.close();})();
