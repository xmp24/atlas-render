window.__R={};
var RAW='https://raw.githubusercontent.com/xmp24/atlas-render/';
window.__up1=async function(nn,n,fname,thumb){
const S=ms=>new Promise(x=>setTimeout(x,ms));
const meta=await (await fetch(RAW+'thumbrefs/meta2.json?x='+Date.now())).json();
const m=meta[nn].en;
const parts=[];for(let i=0;i<n;i++){const r=await fetch(RAW+`yu5/v.${i}?x=`+Date.now());parts.push(await r.blob());}
const f=new File(parts,fname,{type:'video/mp4'});
const inp=document.querySelector('ytcp-uploads-file-picker input[type=file]')||document.querySelector('input[type=file]');
const dt=new DataTransfer();dt.items.add(f);inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));
let d;for(let i=0;i<90;i++){await S(1000);d=document.querySelector('ytcp-uploads-dialog');if(d&&d.querySelectorAll('#textbox').length>=2)break;}
await S(2000);
const bx=[...d.querySelectorAll('#textbox')];
const setTxt=(el,t)=>{el.focus();document.execCommand('selectAll',false,null);document.execCommand('insertText',false,t);el.dispatchEvent(new Event('input',{bubbles:true}));};
setTxt(bx[0],m.t);setTxt(bx[1],m.d);
let tbs=0;
if(thumb){const tb=await (await fetch(RAW+'thumbrefs/'+thumb+'?x='+Date.now())).blob();tbs=tb.size;const ti=d.querySelector('#file-loader');const dt2=new DataTransfer();dt2.items.add(new File([tb],'thumb.jpg',{type:'image/jpeg'}));ti.files=dt2.files;ti.dispatchEvent(new Event('change',{bubbles:true}));await S(3000);}
d.querySelector('tp-yt-paper-radio-button[name="VIDEO_MADE_FOR_KIDS_NOT_MFK"]').click();await S(800);
return [f.size, bx[0].innerText, bx[1].innerText.length, tbs];};
window.__up2=async function(){
const S=ms=>new Promise(x=>setTimeout(x,ms));const d=document.querySelector('ytcp-uploads-dialog');const log=[];
d.querySelector('#next-button').click();await S(2500);
const sel=[...d.querySelectorAll('*')].find(x=>x.children.length===0&&x.textContent.trim()==='Seleccionar'&&x.getBoundingClientRect().width>0);
if(sel){sel.click();await S(1500);
const on=[...document.querySelectorAll('tp-yt-paper-radio-button')].find(r=>r.innerText.trim()==='Activada'&&r.getBoundingClientRect().width>0);on.click();await S(500);
const hecho=[...document.querySelectorAll('ytcp-button, button')].find(b=>b.innerText.trim()==='Hecho'&&b.getBoundingClientRect().width>0);hecho.click();await S(1500);log.push('monet on');}
d.querySelector('#next-button').click();await S(2500);
const nada=[...d.querySelectorAll('ytcp-checkbox-lit, tp-yt-paper-checkbox, [role=checkbox]')].find(c=>(c.innerText||c.getAttribute('aria-label')||'').includes('Nada de lo anterior')||c.parentElement.innerText.trim()==='Nada de lo anterior');
if(nada){nada.click();await S(800);const env=[...d.querySelectorAll('ytcp-button, button')].find(b=>b.innerText.trim()==='Enviar calificación');env.click();await S(2500);log.push('rated');}
for(let i=0;i<3;i++){d.querySelector('#next-button').click();await S(2500);}
return log;};
window.__fin=async function(){const S=ms=>new Promise(x=>setTimeout(x,ms));
document.querySelector('ytcp-uploads-dialog #done-button').click();await S(4000);
const ok=[...document.querySelectorAll('ytcp-button, button')].find(b=>b.innerText.trim()==='Entendido'&&b.getBoundingClientRect().width>0);if(ok){ok.click();await S(4000);}
const ids=[...document.querySelectorAll('a')].map(x=>x.href).filter(h=>/youtu\.be\//.test(h));
const sh=[...document.querySelectorAll('ytcp-video-share-dialog, ytcp-dialog, tp-yt-paper-dialog')].filter(x=>x.getBoundingClientRect().width>0).map(x=>x.innerText.replace(/\s+/g,' ').slice(0,300)).filter(Boolean);return [ids,sh];};
window.__bg=function(k,p){window.__R[k]='running';p.then(r=>window.__R[k]=r).catch(e=>window.__R[k]='ERR '+e);return 'started '+k;};
'ok'
