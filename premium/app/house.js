'use strict';
(async()=>{
const access=club.get(), shell=document.querySelector('#shell'), status=document.querySelector('#club-check'), home='/premium/';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const glyph={home:'⌂',rooms:'▦',refresh:'↻',settings:'⚙',logout:'⇥',moon:'☾',light:'♧',tv:'▣',audio:'♫',cold:'❄',curtain:'▥',power:'⏻',food:'♨',scene:'✦',lock:'▤'};
function icon(name){
 const paths={light:'M9 18h6m-5 3h4m-5-6c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7z',tv:'M3 5h18v12H3zm5 16h8m-4-4v4',audio:'M4 9h4l5-4v14l-5-4H4zm13-1a6 6 0 0 1 0 8m2-11a10 10 0 0 1 0 14',cold:'M12 2v20M3 7l18 10M3 17 21 7m-9-2-3-2m3 2 3-2m-3 16-3 2m3-2 3 2',curtain:'M3 4h18M5 4v16l5-2V4m4 0v14l5 2V4',food:'M5 3v6c0 2 6 2 6 0V3M8 3v18m11-18c-4 1-4 7 0 8v10',moon:'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11',lock:'M5 10h14v11H5zm3 0V7a4 4 0 0 1 8 0v3',scene:'m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z',power:'M12 2v10m5-7a8 8 0 1 1-10 0'};
 return paths[name]?'<svg class="layout-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>':'<span class="layout-icon" aria-hidden="true">'+glyph[name]+'</span>';
}
const security=name=>/\b(porta|portao|fechadura|alarme)(s)?\b/.test(norm(name));
const protectedItem=x=>security(x.nome)||security(String(x.id).split(':').at(-1));
function sceneIcon(name){
 const n=norm(name);
 if(security(n))return 'lock';
 if(/\b(off|desliga|apagar)\b/.test(n))return 'power';
 if(/noite|dormir/.test(n))return 'moon';
 if(/luz|ilumin/.test(n))return 'light';
 if(/\btv\b|globo|playstation/.test(n))return 'tv';
 if(/musica|\bvol\b|volume|mudo|som/.test(n))return 'audio';
 if(/\bac\b|ar condicionado|\bac(?=[a-z])/.test(n))return 'cold';
 if(/cort|persiana/.test(n))return 'curtain';
 if(/cozinha|bancada|mesa/.test(n))return 'food';
 return 'scene';
}
if(!access){location.replace(home);return;}
function expired(){club.set(null);location.replace(home);}
function showError(message){status.textContent=message+' ';const retry=document.createElement('button');retry.textContent='Tentar novamente';retry.onclick=()=>location.reload();status.append(retry);}
let panel,room='',view='home',notice='',busy=false,selectedAir='',selectedScene='',drag;
const last=new Map();
const hour=when=>new Intl.DateTimeFormat('pt-BR',{hour:'2-digit',minute:'2-digit',timeZone:'America/Sao_Paulo'}).format(when);
const labelState=x=>x.estado==='on'?'Ligado':x.estado==='off'?'Desligado':'';
const current=x=>({...x,...last.get(x.id)?.value});
const itemList=()=>panel.categorias.flatMap(c=>c.itens);
const isMedia=x=>['tv','audio'].includes(sceneIcon(x.nome));
const can=(x,op)=>x.controles?.includes(op);
function favorites(xs,limit){
 const fav=xs.filter(x=>x.favorito);
 return (fav.length?fav:xs).slice(0,limit);
}
function forRoom(xs,limit){return room?xs.filter(x=>norm(x.ambiente)===norm(room)):favorites(xs,limit);}
function btn(text,kind,id='',options={}){
 const {glyph,selected,css='',value='',name=text}=options;
 return '<button type="button" class="'+css+'" data-kind="'+kind+'" data-id="'+esc(id)+'" data-value="'+esc(value)+'" aria-label="'+esc(name)+'" title="'+esc(name)+'"'+(selected==null?'':' aria-pressed="'+selected+'"')+'>'+(glyph?icon(glyph):'')+'<span>'+esc(text)+'</span></button>';
}
const sceneButton=x=>btn(x.nome,'scene',x.id,{glyph:sceneIcon(x.nome),selected:selectedScene===x.id,css:'scene-tile'});
function card(title,content,css=''){return content?'<section class="card '+css+'"><h2>'+title+'</h2>'+content+'</section>':'';}
function lastText(id){
 const command=last.get(id);
 return command?'<small class="device-last">Último comando: '+esc(command.label)+' · '+hour(command.at)+(command.pending?' · aguardando':'')+'</small>':'';
}
function power(x){
 if(!can(x,'ligar'))return '';
 const state=current(x).estado, val=state==='on'?'off':'on';
 return btn(x.nome,'power',x.id,{value:val,name:(val==='off'?'Desligar ':'Ligar ')+x.nome,selected:state==='on',css:'device-pill'});
}
function dimmer(x){
 const y=current(x), level=Number.isFinite(y.nivel)?Math.max(0,Math.min(100,y.nivel)):null;
 const fill=y.estado==='off'?0:level??0, text=fill+'%';
 const layer='<span>'+esc(x.nome)+'</span><span data-lvl>'+esc(text)+'</span>';
 return '<div class="dimmer"><div class="light" style="--level:'+fill+'%"><span class="light-text" aria-hidden="true">'+layer+'</span><span class="light-text filled" aria-hidden="true">'+layer+'</span><input data-dim="'+esc(x.id)+'" type="range" min="0" max="100" value="'+fill+'" aria-label="'+esc('Nível de '+x.nome)+'" '+(level==null?'aria-valuetext="0%, posição inicial neutra"':'')+'></div>'+lastText(x.id)+'</div>';
}
function lightControls(xs){
 return xs.map(x=>{
  if(can(x,'nivel')&&!protectedItem(x))return dimmer(x);
  if(!can(x,'ligar'))return '';
  const state=current(x).estado, active=state==='on';
  const label=active?'Ligada':state==='off'?'Desligada':'';
  return '<div><button type="button" class="light-switch" data-kind="power" data-id="'+esc(x.id)+'" data-value="'+(active?'off':'on')+'" aria-pressed="'+active+'" aria-label="'+esc((active?'Desligar ':'Ligar ')+x.nome)+'"><span>'+esc(x.nome)+'</span><span>'+label+'</span></button>'+lastText(x.id)+'</div>';
 }).join('');
}
function deviceTile(x){
 const state=current(x).estado, value=state==='on'?'off':'on';
 return '<div class="device-cell">'+btn(x.nome,'power',x.id,{glyph:sceneIcon(x.nome),value,
  name:(value==='on'?'Ligar ':'Desligar ')+x.nome,selected:state==='on',css:'scene-tile device-tile'})+lastText(x.id)+'</div>';
}
function cooling(xs){
 if(!xs.length)return '';
 const x=xs.find(i=>i.id===selectedAir)||xs[0], y=current(x), known=Number.isFinite(y.alvo);
 const tabs='<div class="pill-row air-tabs">'+xs.map(i=>btn(i.nome,'air',i.id,{selected:i.id===x.id})).join('')+'</div>';
 const steps=can(x,'clima')&&known?btn('−','climate',x.id,{value:-1,name:'Diminuir temperatura'})+btn('+','climate',x.id,{value:1,name:'Aumentar temperatura'}):'';
 const value=y.estado==='on'?'off':'on', text=value==='on'?'Ligar':'Desligar';
 const toggle=can(x,'ligar')?btn(text,'power',x.id,{value,selected:y.estado==='on',css:known?'air-power':'air-power air-center'}):'';
 return tabs+'<article class="air-unit"><div class="air-display"><svg viewBox="0 0 128 80" aria-hidden="true"><defs><linearGradient id="air-blue"><stop stop-color="#22C3E6"/><stop offset="1" stop-color="#3B82F6"/></linearGradient></defs><path d="M13 73a52 52 0 1 1 102 0" fill="none" stroke="url(#air-blue)" stroke-width="6" stroke-linecap="round"/></svg>'+
 (known?'<strong>'+esc(y.alvo+' °C')+'</strong>':toggle||'<strong>—</strong>')+'</div>'+
 (steps||known&&toggle?'<div class="pill-row">'+steps+(known?toggle:'')+'</div>':'')+lastText(x.id)+'</article>';
}
function render(){
 const scroll=shell.querySelector('.nav')?.scrollTop||0;
 const lists=[...shell.querySelectorAll('[data-preserve-scroll]')].map(e=>[e.dataset.preserveScroll,e.scrollTop]);
 const cats=panel.categorias||[], all=panel.cenas||[], items=itemList();
 const allowed=g=>cats.find(x=>x.id===g)?.itens.filter(i=>can(i,'ligar')||can(i,'nivel')||can(i,'clima'))||[];
 const isLight=x=>x.tipo==='luz'||(!protectedItem(x)&&/\b(luz(?:es)?|luminaria|led|iluminacao|lampada|spot|arandela|lustre)\b/.test(norm(x.nome)));
 const otherGroups=['energia','outros','portas'].flatMap(allowed);
 const lights=forRoom([...allowed('luzes'),...otherGroups.filter(isLight)],Infinity), air=forRoom(allowed('clima').filter(x=>x.tipo==='ar'),12), media=forRoom(allowed('midia'),12);
 const others=forRoom(otherGroups.filter(x=>!isLight(x)&&can(x,'ligar')),Infinity);
 const currentScenes=forRoom(all,all.length), mediaScenes=media.length?currentScenes.filter(isMedia):[];
 const displayScenes=currentScenes.filter(x=>!mediaScenes.includes(x)).slice(0,12);
 const top=(room?currentScenes:panel.atalhos||[]).slice(0,4);
 const rail=(key,title)=>btn(title,key,'',{glyph:key,css:'rail-item',selected:key===view});
 const nowItems=items.filter(x=>!room||norm(x.ambiente)===norm(room)).map(current);
 const on=nowItems.filter(x=>x.estado==='on').length;
 const summary=[panel.casa,room||'',on?on+' ligado'+(on>1?'s':''):'',nowItems.length+' aparelho'+(nowItems.length!==1?'s':'')].filter(Boolean).join(' · ');
 const now=card('Agora','<p class="now-greeting">'+esc(panel.saudacao||'')+'</p><p class="small">'+esc(summary)+'</p>'+(top.length?'<div class="scene-grid now-grid">'+top.map(sceneButton).join('')+'</div>':''),'overview');
 const scenes=card('Cenas',all.length?'<div class="scene-grid">'+displayScenes.map(sceneButton).join('')+'</div>'+btn('Todas as cenas ('+all.length+')','all-scenes','',{css:'all-scenes'}):'','featured-scenes');
 const lighting=card('Luzes',lights.length?'<div class="device-stack light-stack" data-preserve-scroll="luzes">'+lightControls(lights)+'</div>':'','lighting-card');
 const climate=card('Ar-condicionado',cooling(air));
 const playback=card('Mídia',media.length?'<div class="device-stack">'+media.map(x=>power(x)+lastText(x.id)).join('')+'</div>'+(mediaScenes.length?'<div class="scene-grid">'+mediaScenes.slice(0,8).map(sceneButton).join('')+'</div>':''):'');
 const extras=card('Aparelhos',others.length?'<div class="device-grid light-stack" data-preserve-scroll="aparelhos">'+others.map(deviceTile).join('')+'</div>':'');
 const rooms=['',...(panel.ambientes||[])].map(r=>btn(r? r.toLocaleLowerCase('pt-BR').replace(/^./u,x=>x.toLocaleUpperCase('pt-BR')):'Todos','room',r,{selected:r===room})).join('');
 const content=view==='settings'?card('Conectar sua casa','<p>'+esc(panel.casa?'Casa vinculada pelo Felyx: '+panel.casa:'Nenhuma casa vinculada a esta conta.')+'</p>'):
 panel.conectado?'<div class="pill-row real-rooms" id="real-rooms" aria-label="Ambientes">'+rooms+'</div><div class="dashboard-grid">'+
 [[now+scenes,'overview'],[lighting,'lights'],[climate+extras+playback,'devices']].filter(([cards])=>cards).map(([cards,key])=>'<div class="dash-column dash-column-'+key+'">'+cards+'</div>').join('')+'</div>':
 card('Casa desconectada','<p>'+esc(panel.msg||'Nenhuma casa vinculada a esta conta.')+'</p>');
 shell.innerHTML='<header class="top"><h1 class="private-wordmark">VinciPrivateOnes</h1></header><nav class="nav" aria-label="Painel da casa">'+
 rail('home','Casa')+rail('rooms','Salas')+rail('refresh','Atualizar')+rail('settings','Ajustes')+
 '<div class="rail-shortcuts" role="group" aria-label="Cenas favoritas">'+(panel.atalhos||[]).map(x=>btn(x.nome,'scene',x.id,{glyph:sceneIcon(x.nome),selected:selectedScene===x.id,css:'rail-item'})).join('')+'</div>'+rail('logout','Sair')+'</nav>'+
 '<p class="real-status" role="status">'+esc(notice)+'</p><main>'+content+'</main>';
 shell.querySelector('.nav').scrollTop=scroll;
 for(const [key,top] of lists){const el=shell.querySelector('[data-preserve-scroll="'+key+'"]');if(el)el.scrollTop=top;}
}
async function load(){
 const p=await club.call('painel',{sessao:access});
 if(p.http===401){expired();return false;}
 if(!p.ok)throw Error();
 p.categorias??=[];p.cenas??=[];
 for(const x of p.categorias.flatMap(c=>c.itens)){
  const record=last.get(x.id);
  if(!record)continue;
  for(const key of Object.keys(record.value))if(x[key]===record.value[key])delete record.value[key];
  if(!Object.keys(record.value).length)record.pending=false;
 }
 panel=p;return true;
}
try{
 const s=await club.call('sessao',{sessao:access});
 if(s.http===401){expired();return;}
 if(!s.ok||!await load())return;
 status.remove();shell.hidden=false;render();
}catch{showError('Não consegui agora, tento de novo.');return;}
function modal(id,title,html){
 const d=document.createElement('dialog');d.id=id;d.className='card layout-dialog';
 d.innerHTML='<div class="dialog-title"><h2>'+esc(title)+'</h2><form method="dialog"><button type="submit" aria-label="Fechar" value="cancel">×</button></form></div>'+html;
 d.addEventListener('close',()=>d.remove(),{once:true});
 document.body.append(d);d.showModal();return d;
}
function confirmIfNeeded(x){
 const name=x.nome;
 if(!protectedItem(x))return Promise.resolve(true);
 const d=modal('confirm-action','Confirmar comando','<p>Executar o comando para <strong>'+esc(name)+'</strong>?</p><form method="dialog" class="dialog-actions"><button value="cancel" autofocus>Cancelar</button><button class="primary" value="yes">Confirmar</button></form>');
 d.querySelector('[autofocus]').focus();
 return new Promise(resolve=>d.addEventListener('close',()=>resolve(d.returnValue==='yes'),{once:true}));
}
function allScenes(){
 const d=modal('all-scenes','Todas as cenas ('+panel.cenas.length+')','<label class="scene-search">Buscar cena<input type="search" autocomplete="off"></label><div class="all-scene-groups"></div>');
 const search=d.querySelector('input'), list=d.querySelector('.all-scene-groups');
 function update(){
  const groups=new Map();
  for(const s of panel.cenas.filter(x=>norm(x.nome).includes(norm(search.value)))){
   const section=s.ambiente||'Sem ambiente';if(!groups.has(section))groups.set(section,[]);groups.get(section).push(s);
  }
  list.innerHTML=[...groups].map(([name,x])=>'<section><h3>'+esc(name)+'</h3><div class="scene-grid">'+x.map(sceneButton).join('')+'</div></section>').join('')||'<p>Nenhuma cena encontrada.</p>';
 }
 search.addEventListener('input',update);update();search.focus();
 d.addEventListener('click',e=>{const b=e.target.closest('[data-kind="scene"]');if(b){d.close();void action('cena',{id:b.dataset.id});}});
}
async function action(acao,extra){
 if(busy)return;
 const x=(acao==='cena'?panel.cenas:itemList()).find(i=>i.id===extra.id);
 if(!x||acao==='nivel'&&protectedItem(x))return;
 busy=true;
 if(!await confirmIfNeeded(x)){busy=false;render();return;}
 const prior=last.get(x.id), oldScene=selectedScene;
 if(acao==='cena'){selectedScene=x.id;navigator.vibrate?.(25);}
 else {
  const value=acao==='ligar'?{estado:extra.valor}:acao==='nivel'?{nivel:extra.nivel,estado:extra.nivel?'on':'off'}:{alvo:current(x).alvo+extra.delta};
  const label=acao==='ligar'?(extra.valor==='on'?'ligado':'desligado'):acao==='nivel'?extra.nivel+'%':value.alvo+' °C';
  last.set(x.id,{value,label,at:new Date(),pending:true});
 }
 notice='Enviando…';render();
 try{
  const p=await club.call(acao,{sessao:access,...extra});
  if(p.http===401){expired();return;}
  if(p.ok){
   const rec=last.get(x.id);if(rec)rec.pending=!!p.pendente;
   notice=p.pendente?'Comando enviado. Aguardando confirmação.':'Comando confirmado.';
  }else{
   if(prior)last.set(x.id,prior);else last.delete(x.id);
   selectedScene=oldScene;notice=p.msg||'Não consegui confirmar.';
  }
 }catch{notice='Não recebi confirmação. Confira antes de tentar de novo.';}
 finally{busy=false;render();}
}
shell.addEventListener('click',async e=>{
 const b=e.target.closest('[data-kind]');if(!b)return;const {kind,id,value}=b.dataset;
 if(kind==='scene'){await action('cena',{id});return;}
 if(kind==='power'){await action('ligar',{id,valor:value});return;}
 if(kind==='climate'){await action('clima',{id,delta:Number(value)});return;}
 if(kind==='all-scenes'){allScenes();return;}
 if(kind==='room'){room=id;selectedAir='';render();return;}
 if(kind==='air'){selectedAir=id;render();return;}
 if(kind==='refresh'){
   if(busy)return;busy=true;notice='Carregando a casa…';render();
   try{if(await load())notice='Casa atualizada.';}catch{notice='Não consegui agora, tento de novo.';}finally{busy=false;render();}
   return;
 }
 if(kind==='logout'){
   if(busy)return;busy=true;
   try{const r=await club.call('sair',{sessao:access});if(r.ok||r.http===401){expired();return;}throw Error();}
   catch{notice='Não foi possível sair. Tente novamente.';}finally{busy=false;render();}
   return;
 }
 view=kind==='settings'?'settings':'home';render();
 if(kind==='rooms')shell.querySelector('#real-rooms')?.scrollIntoView({block:'nearest'});
});
function liveSlider(input,value){
 const bar=input.closest('.light');bar.style.setProperty('--level',value+'%');
 bar.querySelectorAll('[data-lvl]').forEach(x=>x.textContent=value+'%');
}
shell.addEventListener('pointerdown',e=>{
 const input=e.target;if(!input.matches('[data-dim]')||busy||e.button!==0)return;
 e.preventDefault();input.focus({preventScroll:true});input.setPointerCapture(e.pointerId);
 drag={input,pointer:e.pointerId,x:e.clientX,moved:false};
});
shell.addEventListener('pointermove',e=>{
 if(!drag||drag.pointer!==e.pointerId)return;
 const {input}=drag;
 if(!drag.moved&&Math.abs(e.clientX-drag.x)<6)return;
 drag.moved=true;
 const bounds=input.getBoundingClientRect();
 input.value=Math.min(100,Math.max(0,Math.round(100*(e.clientX-bounds.left)/bounds.width)));
 liveSlider(input,Number(input.value));
});
shell.addEventListener('pointercancel',()=>{if(drag){drag=null;render();}});
shell.addEventListener('pointerup',e=>{
 if(!drag||drag.pointer!==e.pointerId)return;
 const {input,moved}=drag;drag=null;
 const id=input.dataset.dim,x=itemList().find(v=>v.id===id);
 if(moved)void action('nivel',{id,nivel:Number(input.value)});
 else if(x&&can(x,'ligar'))void action('ligar',{id,valor:current(x).estado==='on'?'off':'on'});
});
shell.addEventListener('input',e=>{if(e.target.matches('[data-dim]'))liveSlider(e.target,Number(e.target.value));});
shell.addEventListener('change',e=>{if(e.target.matches('[data-dim]'))void action('nivel',{id:e.target.dataset.dim,nivel:Number(e.target.value)});});
})();
