const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials=n=>String(n||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const photoHTML=(src,name)=>src?`<img class="photo" src="${src}" alt="">`:`<div class="photo ini">${esc(initials(name))}</div>`;
const fmtM=v=>/^\d{4}-\d{2}$/.test(v||'')?v.slice(5)+'/'+v.slice(0,4):(v||'—');
const qrBox=(t,s=96)=>`<div class="qr" data-qr="${esc(t)}" data-size="${s}"></div>`;
const session=()=>{try{return JSON.parse(localStorage.getItem('idgen-session'))}catch(e){return null}};
const readFile=f=>new Promise(r=>{if(!f||!f.size)return r('');const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(f)});
function toast(m,t){const d=document.createElement('div');d.className='toast '+(t||'');d.textContent=m;document.body.appendChild(d);setTimeout(()=>d.remove(),3200)}
function makeQRs(root=document){$$('.qr[data-qr]',root).forEach(e=>{if(e.dataset.done)return;e.dataset.done=1;const s=+e.dataset.size||96;new QRCode(e,{text:e.dataset.qr,width:s,height:s,correctLevel:QRCode.CorrectLevel.L})})}
const shot=el=>html2canvas(el,{scale:3,backgroundColor:null,useCORS:true});
const toBlob=c=>new Promise(r=>c.toBlob(r,'image/png'));
function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1500)}
async function api(path,body,method){try{const t=localStorage.getItem('idgen-token');const r=await fetch('/api'+path,{method:method||(body?'POST':'GET'),headers:{'Content-Type':'application/json',...(t?{Authorization:'Bearer '+t}:{})},body:body?JSON.stringify(body):undefined});if(!(r.headers.get('content-type')||'').includes('json'))return null;return await r.json()}catch(e){return null}}
const nav=()=>{const s=session();return `<header class="nav"><a class="brand grad" href="index.html">IDGen Pro</a><nav><a href="home.html">Categories</a><a href="verify.html">Verify</a>${s?`<a href="#" id="out">Logout (${esc(s.name)})</a>`:''}</nav></header>`};

/* ---------- Login / Register ---------- */
function initAuth(c){
  document.body.classList.add(c.theme);
  const K='idgen-users-'+c.key,users=()=>{try{return JSON.parse(localStorage.getItem(K))||[]}catch(e){return[]}};
  const multi=c.roles.length>1;
  const roleSel=id=>multi?`<div><label>${c.roleLabel||'Role'}</label><select id="${id}" required><option value="">-- Select --</option>${c.roles.map(r=>`<option value="${r.v}">${r.l}</option>`).join('')}</select></div>`:`<input type="hidden" id="${id}" value="${c.roles[0].v}">`;
  $('#app').innerHTML=`<div class="auth"><a class="back" href="home.html">← Back</a><div class="auth-card">
  <div class="auth-hd"><div class="ico">${c.icon}</div><h1>${c.title}</h1><p>${c.sub}</p></div>
  <div class="tabs"><button class="on" data-t="login">Login</button><button data-t="reg">Register</button></div>
  <form id="login" class="auth-form">${roleSel('lr')}
    <div><label>Email / ID</label><input id="lu" required placeholder="Enter your email or ID"></div>
    <div><label>Password</label><input id="lp" type="password" required placeholder="Enter your password"></div>
    <button class="btn block">Login</button></form>
  <form id="reg" class="auth-form" hidden>${roleSel('rr')}
    <div><label>Full name</label><input id="rn" required placeholder="Enter your full name"></div>
    <div><label>Email / ID</label><input id="ru" required placeholder="Email or registration number"></div>
    <div><label>Create password</label><input id="rp" type="password" minlength="4" required placeholder="At least 4 characters"></div>
    <button class="btn block">Create account</button></form>
  <div class="msg" id="msg"></div></div></div>`;
  const msg=(t,k)=>{const m=$('#msg');m.textContent=t;m.className='msg '+k};
  const show=t=>{$$('.tabs button').forEach(x=>x.classList.toggle('on',x.dataset.t===t));$('#login').hidden=t!=='login';$('#reg').hidden=t!=='reg';$('#msg').className='msg'};
  $$('.tabs button').forEach(b=>b.onclick=()=>show(b.dataset.t));
  $('#login').onsubmit=async e=>{e.preventDefault();const r=$('#lr').value,u=$('#lu').value.trim().toLowerCase(),p=$('#lp').value,go=(name)=>{localStorage.setItem('idgen-session',JSON.stringify({name,role:r,key:c.key}));msg('Logged in. Opening your generator…','ok');setTimeout(()=>location.href=c.roles.find(x=>x.v===r).next,700)};
    const res=await api('/login',{key:c.key,role:r,id:u,pw:p});
    if(res){if(res.error)return msg(res.error,'err');localStorage.setItem('idgen-token',res.token);return go(res.name)}
    localStorage.removeItem('idgen-token');
    const f=users().find(x=>x.role===r&&x.id===u);
    if(!f)return msg('No account found for this ID. Register first.','err');
    if(f.pw!==p)return msg('Wrong password. Try again.','err');go(f.name)};
  $('#reg').onsubmit=async e=>{e.preventDefault();const r=$('#rr').value,u=$('#ru').value.trim().toLowerCase(),n=$('#rn').value.trim(),p=$('#rp').value;
    const res=await api('/register',{key:c.key,role:r,id:u,name:n,pw:p});
    if(res){if(res.error)return msg(res.error,'err')}
    else{const l=users();if(l.some(x=>x.role===r&&x.id===u))return msg('Account already exists. Please log in.','err');l.push({role:r,id:u,name:n,pw:p});localStorage.setItem(K,JSON.stringify(l))}
    show('login');$('#lr').value=r;$('#lu').value=u;msg('Account created. Log in to continue.','ok')};
}

/* ---------- ID generator (single + bulk) ---------- */
function initGenerator(c){
  if(!session()){location.href=c.login;return}
  document.body.classList.add(c.theme);
  const fields=c.fields.filter(f=>f.type!=='photo'),norm=s=>String(s).toLowerCase().replace(/[^a-z0-9]/g,'');
  const fld=f=>{const req=f.req===false?'':' required';let h;
    if(f.type==='select')h=`<select name="${f.id}"${req}><option value="">Select ${f.label.toLowerCase()}</option>${f.opts.map(o=>`<option>${o}</option>`).join('')}</select>`;
    else if(f.type==='chips')h=`<div class="chips">${f.opts.map((o,i)=>`<button type="button" class="chip${i?'':' on'}">${o}</button>`).join('')}</div><input type="hidden" name="${f.id}" value="${f.opts[0]}">`;
    else if(f.type==='photo')h=`<input type="file" name="photo" accept="image/*">`;
    else h=`<input type="${f.type||'text'}" name="${f.id}" placeholder="${f.ph||'Enter '+f.label.toLowerCase()}"${req}>`;
    return `<div class="${f.full?'full':''}"><label>${f.label}</label>${h}</div>`};
  $('#app').innerHTML=nav()+`<main class="wrap">
  <section id="formView" class="glass"><h1 class="grad">${c.title}</h1><p class="sub">${c.sub}</p>
    <form id="f" class="grid2">${c.fields.map(fld).join('')}<div class="full"><button class="btn block">Generate ID card</button></div></form>
    <div class="or"><span>or create many at once</span></div>
    <div class="bulk"><input type="file" id="xl" accept=".xlsx,.xls,.csv"><button class="btn ghost" id="tpl" type="button">Get sample template</button><button class="btn dark" id="bulk" type="button">Generate bulk IDs</button></div>
  </section>
  <section id="resView" hidden><div class="toolbar" id="tb"></div><div id="outc" class="out"></div></section></main>`;
  $('#out')&&($('#out').onclick=e=>{e.preventDefault();localStorage.removeItem('idgen-session');localStorage.removeItem('idgen-token');location.href='home.html'});
  $$('.chips').forEach(g=>g.onclick=e=>{const b=e.target.closest('.chip');if(!b)return;$$('.chip',g).forEach(x=>x.classList.toggle('on',x===b));g.nextElementSibling.value=b.textContent});
  $('#tpl').onclick=()=>{const ws=XLSX.utils.json_to_sheet(c.sample.map(r=>{const o={};fields.forEach(f=>o[f.label]=r[f.id]??'');return o}));const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'IDs');XLSX.writeFile(wb,c.key+'_template.xlsx')};
  const qd=d=>JSON.stringify(Object.fromEntries([['type',c.key],...Object.entries(d).filter(([k])=>k!=='photo')]));
  function showCards(list,bulk){
    $('#formView').hidden=true;$('#resView').hidden=false;window.scrollTo(0,0);
    list.forEach((d,i)=>d.ref=(c.key[0]+Date.now().toString(36)+i).toUpperCase());
    const out=$('#outc');
    if(localStorage.getItem('idgen-token'))api('/cards',{cards:list.map(d=>({ref:d.ref,type:c.key,data:Object.fromEntries(Object.entries(d).filter(([k])=>k!=='photo'))}))});
    out.innerHTML=list.map(d=>`<div class="idcard ${c.cls||''}" style="${c.style(d)}">${c.card(d,qd(d))}</div>`).join('');makeQRs(out);
    $('#tb').innerHTML=(bulk?`<button class="btn" id="dz">Download all (ZIP)</button>`:`<button class="btn" id="dl">Download PNG</button>`+(c.flip?`<button class="btn ghost" id="fl">Flip card</button>`:''))+`<button class="btn ghost" id="pr">Print</button><button class="btn dark" id="bk">Back to form</button>`;
    $('#bk').onclick=()=>{$('#resView').hidden=true;$('#formView').hidden=false};
    $('#pr').onclick=()=>window.print();
    if($('#fl'))$('#fl').onclick=()=>$('.idcard',out).classList.toggle('flipped');
    if($('#dl'))$('#dl').onclick=async()=>{const el=$('.idcard',out);save(await toBlob(await shot(el)),(list[0].name||'id').replace(/\s+/g,'_')+'_ID.png')};
    if($('#dz'))$('#dz').onclick=async()=>{const z=new JSZip(),els=$$('.idcard',out);toast('Preparing '+els.length+' cards…');
      for(let i=0;i<els.length;i++)z.file((i+1)+'_'+(list[i].name||'id').replace(/[^\w]+/g,'_')+'.png',await toBlob(await shot(els[i])));
      save(await z.generateAsync({type:'blob'}),c.key+'_ID_cards.zip')};
  }
  $('#f').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),d={};fd.forEach((v,k)=>{if(k!=='photo')d[k]=v});d.photo=await readFile(fd.get('photo'));showCards([d],false)};
  $('#bulk').onclick=async()=>{const f=$('#xl').files[0];if(!f)return toast('Choose an Excel or CSV file first','err');
    try{const wb=XLSX.read(await f.arrayBuffer()),rows=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{defval:''});
      const list=rows.map(r=>{const o={};Object.entries(r).forEach(([k,v])=>{const m=fields.find(x=>norm(x.id)===norm(k)||norm(x.label)===norm(k));if(m)o[m.id]=String(v).trim()});return o}).filter(o=>o.name);
      if(!list.length)return toast('No rows found. Use the sample template columns.','err');showCards(list,true)}
    catch(e){toast('Could not read that file','err')}};
}
