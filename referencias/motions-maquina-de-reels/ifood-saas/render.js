const {chromium}=require('playwright');const fs=require('fs');
(async()=>{
 const mode=process.argv[2];const b=await chromium.launch();
 const p=await b.newPage({viewport:{width:540,height:960},deviceScaleFactor:mode==='audit'?1:2});
 const errs=[];p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')errs.push(m.text())});p.on('pageerror',e=>errs.push(String(e)));
 await p.goto('file://'+process.cwd()+'/index.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(400);
 fs.mkdirSync('frames',{recursive:true});
 if(mode==='test'){for(const t of JSON.parse(process.argv[3])){await p.evaluate(t=>seek(t),t);await p.screenshot({path:`frames/t_${t.toFixed(2)}.jpg`,type:'jpeg',quality:90});}}
 else if(mode==='audit'){
  const out={};
  for(let t=0;t<=31;t+=0.05){
   const r=await p.evaluate(t=>{seek(t);
     const eff=el=>{let o=1,e=el;while(e&&e!==document.body){const cs=getComputedStyle(e);if(cs.visibility==='hidden'||cs.display==='none')return 0;o*=parseFloat(cs.opacity);e=e.parentElement;}return o;};
     const res=[];
     // 1) efeitos (data-ok) visíveis: devem estar dentro dos limites do pai
     document.querySelectorAll('[data-ok]').forEach(el=>{
       const o=eff(el);if(o<0.06)return;
       const r=el.getBoundingClientRect(),pr=el.parentElement.getBoundingClientRect();
       const inside=r.left>=pr.left-2&&r.right<=pr.right+2&&r.top>=pr.top-2&&r.bottom<=pr.bottom+2;
       const name=(el.id?'#'+el.id:el.className)+(el.classList&&el.classList.contains('rip')?' (in '+(el.parentElement.id||el.parentElement.className)+')':'');
       const isRip=el.classList&&el.classList.contains('rip');
       res.push(name+(isRip&&o>0.06?'':'')); });
     // 2) qualquer coisa pequena FORA do app e fora de texto
     document.querySelectorAll('#stage *').forEach(el=>{
       if(el.closest('#app')||el.closest('.ch')||el.closest('svg')||el.closest('#texts'))return;
       const r=el.getBoundingClientRect();if(r.width<1||r.height<1||r.width>60||r.height>60)return;
       if(r.right<0||r.left>540||r.bottom<0||r.top>960)return;
       if(eff(el)>0.08)res.push('FORA:'+(el.id?'#'+el.id:el.className||el.tagName)+' '+Math.round(r.left)+','+Math.round(r.top)+' '+Math.round(r.width)+'x'+Math.round(r.height));});
     return res;},t);
   r.forEach(k=>{out[k]=out[k]||[];out[k].push(+t.toFixed(2));});
  }
  for(const k in out){const a=out[k];const segs=[];let s0=a[0],pv=a[0];for(let i=1;i<=a.length;i++){if(i===a.length||a[i]-pv>0.11){segs.push(s0+'–'+pv);s0=a[i];}pv=a[i];}console.log(k.padEnd(44),segs.join('  '));}
 }
 else if(mode==='range'){const FPS=30;for(let i=+process.argv[3];i<930;i++){await p.evaluate(t=>seek(t),i/FPS);await p.screenshot({path:`frames/f_${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92});}}
 else{const FPS=30,N=Math.round(31*FPS);fs.writeFileSync('cues.json',JSON.stringify(await p.evaluate(()=>window.CUES)));
  for(let i=0;i<N;i++){await p.evaluate(t=>seek(t),i/FPS);await p.screenshot({path:`frames/f_${String(i).padStart(4,'0')}.jpg`,type:'jpeg',quality:92});}}
 console.log('errs',errs.slice(0,8));await b.close();
})();
