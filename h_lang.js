window.__R=window.__R||{};
var RAW='https://raw.githubusercontent.com/xmp24/atlas-render/';
window.__bg=function(k,p){window.__R[k]='running';p.then(r=>window.__R[k]=r).catch(e=>window.__R[k]='ERR '+e);return 'started '+k;};
window.__addLang=async function(lang,title,desc,thumbUrl,audioUrl){
const S=ms=>new Promise(x=>setTimeout(x,ms));
const vis=x=>x.getBoundingClientRect().width>0;
[...document.querySelectorAll('ytcp-button, button')].find(b=>b.innerText.trim()==='Añadir idioma').click();await S(1500);
const e=[...document.querySelectorAll('yt-formatted-string.item-text')].find(x=>x.textContent.trim()===lang);
if(!e) return 'NOLANG '+lang;
const item=e.closest('tp-yt-paper-item');item.scrollIntoView({block:'center'});
for(const t of ['pointerdown','mousedown','pointerup','mouseup','click'])item.dispatchEvent(new MouseEvent(t,{bubbles:true,cancelable:true}));
await S(4000);
const d=[...document.querySelectorAll('tp-yt-paper-dialog')].find(x=>vis(x)&&x.innerText.includes('Controles del cuadro'))||[...document.querySelectorAll('tp-yt-paper-dialog')].find(x=>x.innerText.includes('Controles del cuadro'));
if(!d) return 'NODIALOG '+lang;
const bx=[...d.querySelectorAll('#textbox')];
const setTxt=(el,t)=>{el.focus();document.execCommand('selectAll',false,null);document.execCommand('insertText',false,t);el.dispatchEvent(new Event('input',{bubbles:true}));};
setTxt(bx[0],title);setTxt(bx[1],desc);
const log=[lang];
if(thumbUrl){[...d.querySelectorAll('ytcp-button, button')].filter(b=>/^Añadir$/.test(b.innerText.trim()))[0].click();await S(1500);
const b=await (await fetch(thumbUrl+'?x='+Date.now())).blob();const inp=document.querySelector('input[type=file]#file-loader');const dt=new DataTransfer();dt.items.add(new File([b],'thumb.jpg',{type:'image/jpeg'}));inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));await S(5000);log.push('thumb '+b.size);}
if(audioUrl){const ab=[...d.querySelectorAll('ytcp-button, button')].filter(b=>/^Añadir$/.test(b.innerText.trim()));
const audBtn=ab.find(b=>{let p=b;for(let i=0;i<6;i++)p=p.parentElement;return p.innerText.trim().startsWith('Audio')});audBtn.click();await S(2500);
const b=await (await fetch(audioUrl+'?x='+Date.now())).blob();const inp=document.querySelector('input#audio-file-loader');const dt=new DataTransfer();dt.items.add(new File([b],audioUrl.split('/').pop(),{type:'audio/mp4'}));inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}));await S(8000);
const dl=[...document.querySelectorAll('tp-yt-paper-dialog')].find(x=>vis(x)&&x.innerText.includes('Añadir pista de audio'));
[...dl.querySelectorAll('ytcp-button, button')].find(b=>b.innerText.trim()==='Publicar').click();await S(8000);log.push('audio '+b.size);}
log.push(d.innerText.replace(/\s+/g,' ').match(/Acciones(.*)$/)?.[1].slice(0,200));
[...d.querySelectorAll('ytcp-button, button')].find(b=>b.innerText.trim()==='Actualizar').click();await S(5000);
return log;};
window.__langs=async function(nn,list){ // list: [[ytLang,code,thumbFile|null,audioFile|null]]
const meta=await (await fetch(RAW+'thumbrefs/meta2.json?x='+Date.now())).json();const out=[];
for(const [L,c,th,au] of list){const m=meta[nn][c];if(!m){out.push('nometa '+c);continue;}
try{out.push(await window.__addLang(L,m.t,m.d,th?RAW+'thumbrefs/'+th:null,au?RAW+'yu5/'+au:null));}catch(e){out.push('ERR '+L+' '+e);}
await new Promise(x=>setTimeout(x,3000));}
return out;};
'ok'
