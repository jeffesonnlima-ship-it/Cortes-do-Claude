const {chromium}=require('playwright');const path=require('path');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1080,height:1920}});
 await pg.goto('file://'+path.resolve('scene.html'));const r=await pg.evaluate(()=>{render(47.6);return {ev:window.EV,F0,F1,T,CD,NY};});console.log(JSON.stringify(r));await b.close();})();
