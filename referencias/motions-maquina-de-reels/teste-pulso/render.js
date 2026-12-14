const {chromium}=require('playwright');
const fs=require('fs');
(async()=>{
 const times=process.argv[2]==='test'?JSON.parse(process.argv[3]):null;
 const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:2});
 const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+process.cwd()+'/index.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
 fs.mkdirSync('frames',{recursive:true});
 if(times){for(const t of times){await p.evaluate(t=>seek(t),t);await p.screenshot({path:`frames/t_${t}.jpg`,type:'jpeg',quality:90});}}
 else{const FPS=30,N=Math.round(28.5*FPS);
  for(let i=0;i<N;i++){await p.evaluate(t=>seek(t),i/FPS);await p.screenshot({path:`frames/f_${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92});}}
 console.log('errs',errs.slice(0,5));await b.close();
})();
