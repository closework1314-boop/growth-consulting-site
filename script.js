const header=document.querySelector('.site-header');
const menuButton=document.querySelector('.menu-button');
const nav=document.querySelector('#site-nav');

/* 頁首：捲動後才出現底線 */
const onScroll=()=>header?.classList.toggle('is-scrolled',window.scrollY>8);
onScroll();
window.addEventListener('scroll',onScroll,{passive:true});

/* 手機選單 */
const setMenu=open=>{nav?.classList.toggle('open',open);menuButton?.setAttribute('aria-expanded',String(open));menuButton?.setAttribute('aria-label',open?'關閉選單':'開啟選單');};
menuButton?.addEventListener('click',()=>setMenu(!nav.classList.contains('open')));
nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setMenu(false)));
document.addEventListener('keydown',event=>{if(event.key==='Escape'&&nav?.classList.contains('open')){setMenu(false);menuButton?.focus();}});
document.addEventListener('click',event=>{if(nav?.classList.contains('open')&&!event.target.closest('.site-header'))setMenu(false);});

/* 導覽：標示目前區段 */
const navLinks=[...document.querySelectorAll('#site-nav a:not(.nav-cta)')];
const sectionObserver=new IntersectionObserver(entries=>{entries.forEach(entry=>{if(!entry.isIntersecting)return;navLinks.forEach(link=>{entry.target.id&&link.getAttribute('href')===`#${entry.target.id}`?link.setAttribute('aria-current','true'):link.removeAttribute('aria-current');});});},{rootMargin:'-45% 0px -50% 0px'});
document.querySelectorAll('main > section').forEach(section=>sectionObserver.observe(section));

/* 環節鏈：把斷點接起來 */
const chainFigure=document.querySelector('.chain-figure');
const chainToggle=document.querySelector('.chain-toggle');
chainToggle?.addEventListener('click',()=>{const on=chainToggle.getAttribute('aria-pressed')!=='true';chainToggle.setAttribute('aria-pressed',String(on));chainFigure.classList.toggle('is-repaired',on);chainToggle.querySelector('[data-label]').textContent=on?'回到斷開的樣子':'把斷點接起來';});

/* 自我檢查：勾選的卡點帶入初談申請 */
const form=document.querySelector('#consultation-form');
const problemField=form?.querySelector('[name="problem"]');
const tray=document.querySelector('.symptom-tray');
const countEl=tray?.querySelector('[data-count]');
const boxes=[...document.querySelectorAll('.symptom input')];
const problemsSection=document.querySelector('#problems');
const applySection=document.querySelector('#apply');
let inProblems=false,inApply=false;
const offers=[...document.querySelectorAll('.offers [data-symptoms]')];
const updateTray=()=>{const n=boxes.filter(b=>b.checked).length;const picked=boxes.filter(b=>b.checked).map(b=>b.value);offers.forEach(o=>o.classList.toggle('is-match',o.dataset.symptoms.split('|').some(v=>picked.includes(v))));if(countEl)countEl.textContent=n;if(tray)tray.hidden=!(n>0&&inProblems&&!inApply);};
boxes.forEach(b=>b.addEventListener('change',updateTray));
new IntersectionObserver(([e])=>{inProblems=e.isIntersecting;updateTray();},{threshold:0}).observe(problemsSection);
new IntersectionObserver(([e])=>{inApply=e.isIntersecting;updateTray();},{threshold:0}).observe(applySection);
tray?.querySelector('[data-carry]')?.addEventListener('click',()=>{
  const picked=boxes.filter(b=>b.checked).map(b=>b.value);
  if(!picked.length||!problemField)return;
  const existing=problemField.value.trim();
  const lines=picked.filter(v=>!existing.includes(v)).map(v=>`・${v}`);
  problemField.value=[existing,...lines].filter(Boolean).join('\n');
  const status=form.querySelector('.form-status');
  status.textContent=`已帶入你勾選的 ${picked.length} 項狀況，可以再補充細節。`;
  applySection.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  setTimeout(()=>problemField.focus({preventScroll:true}),600);
});

/* 健檢申請：有收件網址就送出，沒有就複製內容 */
const endpoint=(form?.dataset.endpoint||'').trim();
const submitBtn=form?.querySelector('[data-submit]');
const note=form?.querySelector('[data-note]');
const formStatus=form?.querySelector('.form-status');
const sendActions=form?.querySelector('.send-actions');
if(form){
  if(endpoint){note.textContent='送出後，資料會存進 CLOSE 私人的 Google 試算表，只用於這次申請。';}
  else{submitBtn.textContent='複製申請內容';note.textContent='線上收件還沒開通：按下按鈕會複製申請內容，請在 LINE 貼上傳送或用 Email 寄出。網站不會保存資料。';}
}
const setStatus=(msg,kind)=>{formStatus.textContent=msg;formStatus.dataset.kind=kind||'';};
const refCode=(()=>{try{const r=(new URLSearchParams(location.search).get('ref')||'').toLowerCase();return /^[a-z0-9]{1,12}$/.test(r)?r:'';}catch{return '';}})();
const collect=()=>{const fd=new FormData(form);return{ref:refCode,org:fd.get('org').trim(),name:fd.get('name').trim(),title:fd.get('title').trim(),contact:fd.get('contact').trim(),website:(fd.get('website')||'').trim(),problem:fd.get('problem').trim(),interest:fd.get('interest')||'',consent:fd.get('consent')==='on',marketing:fd.get('marketing')==='on',hp:fd.get('hp')||'',page:location.href.split('#')[0]};};
const asText=d=>`營收機會健檢申請\n\n諮商所：${d.org}\n聯絡人：${d.name}（${d.title}）\n聯絡方式：${d.contact}\n官方網站：${d.website||'未填'}\n\n目前最主要的經營問題：\n${d.problem}\n\n最想探索的收入機會：${d.interest}\n\n個資同意：已同意\n訂閱經營資訊：${d.marketing?'願意':'不需要'}`;
form?.addEventListener('submit',async event=>{
  event.preventDefault();
  form.classList.add('checked');
  if(!form.checkValidity()){
    const bad=form.querySelector(':invalid');
    const label=bad?.closest('fieldset')?.querySelector('legend')?.textContent||bad?.closest('label')?.childNodes[0]?.textContent?.trim()||'必填欄位';
    setStatus(bad?.name==='consent'?'請先勾選個資同意，才能送出申請。':`請填寫「${label}」。`,'error');
    bad?.focus();return;
  }
  const d=collect();
  if(sendActions)sendActions.hidden=true;
  if(!endpoint){
    const text=asText(d);
    const mail=sendActions?.querySelector('[data-mailto]');
    if(mail)mail.href=`mailto:closework1314@gmail.com?subject=${encodeURIComponent(`營收機會健檢申請｜${d.org}`)}&body=${encodeURIComponent(text)}`;
    try{await navigator.clipboard.writeText(text);setStatus('已複製申請內容。請開啟 LINE 貼上傳送，或用 Email 寄出；我收到後才算完成申請。','ok');}
    catch{setStatus('瀏覽器沒有允許自動複製。請按「用 Email 寄出」，內容會自動帶入郵件。','error');}
    if(sendActions)sendActions.hidden=false;return;
  }
  submitBtn.disabled=true;submitBtn.textContent='送出中…';setStatus('','');
  try{
    const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(d)});
    const json=await res.json().catch(()=>null);
    if(!res.ok||!json||json.ok!==true)throw new Error(json?.error||`HTTP ${res.status}`);
    form.reset();form.classList.remove('checked');
    setStatus('謝謝你，申請已經收到了。我會先看過內容，再用你留下的聯絡方式，和你約一個方便的時間。','ok');
    submitBtn.textContent='已送出';
  }catch(err){
    setStatus('申請沒有送出成功，資料尚未保存。請再按一次「送出申請」，或直接加 LINE 告訴我。','error');
    submitBtn.disabled=false;submitBtn.textContent='送出申請';
    const line=sendActions?.querySelector('a[href^="https://lin.ee"]');if(line)line.textContent='改用 LINE 聯絡';
    const mail=sendActions?.querySelector('[data-mailto]');if(mail)mail.href=`mailto:closework1314@gmail.com?subject=${encodeURIComponent(`營收機會健檢申請｜${d.org}`)}&body=${encodeURIComponent(asText(d))}`;
    if(sendActions)sendActions.hidden=false;
  }
});

/* 這些年的現場：進入畫面時接起時間線；左右按鈕 */
const journey=document.querySelector('.journey');
const jTrack=journey?.querySelector('.journey-track');
if(journey&&jTrack){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)journey.classList.add('is-in');
  else new IntersectionObserver((es,ob)=>{es.forEach(e=>{if(e.isIntersecting){journey.classList.add('is-in');ob.disconnect();}});},{threshold:.3}).observe(jTrack);
  const prev=journey.querySelector('.j-prev'),next=journey.querySelector('.j-next');
  const step=()=>{const li=jTrack.querySelector('li');return li?li.getBoundingClientRect().width+24:300;};
  const sync=()=>{prev.disabled=jTrack.scrollLeft<4;next.disabled=jTrack.scrollLeft+jTrack.clientWidth>=jTrack.scrollWidth-4;};
  prev?.addEventListener('click',()=>jTrack.scrollBy({left:-step(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  next?.addEventListener('click',()=>jTrack.scrollBy({left:step(),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  jTrack.addEventListener('scroll',sync,{passive:true});addEventListener('resize',sync);sync();
}

/* 斷點鏈：進入畫面才開始畫 */
const chainFig=document.querySelector('.chain-figure');
if(chainFig){
  if(!('IntersectionObserver' in window))chainFig.classList.add('is-visible');
  else new IntersectionObserver((es,ob)=>{es.forEach(e=>{if(e.isIntersecting){chainFig.classList.add('is-visible');ob.disconnect();}});},{threshold:.35}).observe(chainFig);
}

/* 斷點鏈捲動敘事：隨捲動逐段點亮 */
(()=>{
  const band=document.querySelector('.chain-band');
  if(!band||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  band.classList.add('is-scrolly');
  const fig=band.querySelector('.chain-figure');fig&&fig.classList.add('is-visible');
  const lis=[...band.querySelectorAll('.chain li')],steps=[...band.querySelectorAll('.chain-steps p')];
  const bar=document.createElement('span');bar.className='chain-progress';bar.setAttribute('aria-hidden','true');band.querySelector('.chain-sticky').appendChild(bar);
  const cnt=document.createElement('span');cnt.className='chain-count';cnt.setAttribute('aria-hidden','true');band.querySelector('.chain-sticky').appendChild(cnt);
  let last=-1;
  const upd=()=>{
    const r=band.getBoundingClientRect(),total=Math.max(1,band.offsetHeight-innerHeight);
    const prog=Math.min(1,Math.max(0,-r.top/total));
    const idx=Math.min(5,Math.floor(prog*6));
    bar.style.width=(prog*100)+'%';
    if(idx===last)return;last=idx;
    lis.forEach((li,i)=>{li.classList.toggle('lit',i<=idx);li.classList.toggle('cur',i===idx);});
    steps.forEach((p,i)=>p.classList.toggle('on',i===idx));
    cnt.innerHTML='0'+(idx+1)+'<small> / 06</small>';cnt.classList.toggle('is-break',idx===2);
  };
  addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();
})();
/* 全幅照片：輕微視差 */
(()=>{
  const img=document.querySelector('.band-bg img');
  if(!img||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const band=img.closest('.photo-band');
  const upd=()=>{const r=band.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const p=(r.top+r.height/2-innerHeight/2)/innerHeight;img.style.transform=`translateY(${(p*-6).toFixed(2)}%)`;};
  addEventListener('scroll',upd,{passive:true});upd();
})();

/* 頁首：往下捲時收起、往上捲時出現（選單開啟或鍵盤聚焦時不收） */
(()=>{
  const h=document.querySelector('.site-header');if(!h)return;
  let lastY=scrollY,ticking=false;
  const upd=()=>{
    const y=scrollY,menuOpen=document.querySelector('#site-nav.open'),focusIn=h.contains(document.activeElement)&&document.activeElement!==document.body;
    if(y<120||y<lastY-4||menuOpen||focusIn)h.classList.remove('is-hidden');
    else if(y>lastY+4)h.classList.add('is-hidden');
    lastY=y;ticking=false;
  };
  addEventListener('scroll',()=>{if(!ticking){ticking=true;requestAnimationFrame(upd);}},{passive:true});
  h.addEventListener('focusin',()=>h.classList.remove('is-hidden'));
  document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a)setTimeout(()=>h.classList.remove('is-hidden'),700);});
})();
