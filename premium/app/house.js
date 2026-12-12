'use strict';
(async()=>{
const access=club.get();
const shell=document.querySelector('#shell');
const status=document.querySelector('#club-check');
const home='/premium/';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
if(!access){location.replace(home);return;}
function expired(){club.set(null);location.replace(home);}
function showError(message){status.textContent=message+' ';const retry=document.createElement('button');retry.textContent='Tentar novamente';retry.onclick=()=>location.reload();status.append(retry);}
let panel,currentRoom='',currentView='home',notice='',busy=false;
const railSymbols={home:'⌂',rooms:'▦',refresh:'↻',settings:'⚙',logout:'⇥',scene:'◇'};
function rail(key,title,id=''){
 return '<button type="button" data-kind="'+key+'" data-id="'+esc(id)+'" aria-label="'+esc(title)+'" title="'+esc(title)+'" '+(currentView===key?'aria-current="true"':'')+'><span aria-hidden="true" style="font-size:16px">'+railSymbols[key]+'</span><span class="real-rail-title">'+esc(title)+'</span></button>';
}
function render(){
 const scroll=shell.querySelector('.nav')?.scrollTop||0;
 const main=panel||{};
 const sceneButtons=(main.cenas||[]).map(scene=>'<button type="button" data-kind="scene" data-id="'+esc(scene.id)+'">'+esc(scene.nome)+'</button>').join('');
 const rooms=['',...(main.ambientes||[])];
 const roomButtons=rooms.map(r=>'<button type="button" data-kind="room" data-id="'+esc(r)+'" aria-pressed="'+(r===currentRoom)+'">'+esc(r||'Todos')+'</button>').join('');
 const categories=(main.categorias||[]).map(cat=>{
  const items=(cat.itens||[]).filter(i=>!currentRoom||i.ambiente===currentRoom);
  if(!items.length)return '';
  const cards=items.map(i=>{
   const stateLabel=i.estado==='on'?'Ligado':i.estado==='off'?'Desligado':'Estado indisponível';
   const power=i.controles?.includes('ligar')?'<button type="button" data-kind="power" data-id="'+esc(i.id)+'" data-value="'+(i.estado==='on'?'off':'on')+'">'+(i.estado==='on'?'Desligar':'Ligar')+'</button>':'';
   const label=Number.isInteger(i.nivel)?i.nivel+'%':'Sem leitura';
   const text='<span>'+esc(i.nome)+'</span><span data-lvl>'+label+'</span>';
   const range=Number.isInteger(i.nivel)?'<label class="light" style="--level:'+i.nivel+'%"><span class="light-text" aria-hidden="true">'+text+'</span><span class="light-text filled" aria-hidden="true">'+text+'</span><input name="nivel" type="range" min="0" max="100" step="1" value="'+i.nivel+'" aria-label="Nível de '+esc(i.nome)+'"></label>':
     '<label>Nível <input name="nivel" type="number" inputmode="numeric" min="0" max="100" step="1" required placeholder="0–100"></label>';
   const level=i.controles?.includes('nivel')?'<form class="real-level" data-id="'+esc(i.id)+'">'+range+'<button>Aplicar</button></form>':'';
   return '<li><div class="real-item"><span><strong>'+esc(i.nome)+'</strong><small>'+esc([i.ambiente,stateLabel,Number.isFinite(i.alvo)?i.alvo+' °C':''].filter(Boolean).join(' · '))+'</small></span>'+power+'</div>'+level+'</li>';
  }).join('');
  return '<article class="card"><h2>'+esc(cat.rotulo)+'</h2><ul class="real-list">'+cards+'</ul></article>';
 }).join('');
 const content=currentView==='settings'?'<article class="card"><h2>Conectar sua casa</h2><p>'+esc(main.casa?'Casa vinculada pelo Felyx: '+main.casa:'Nenhuma casa vinculada a esta conta.')+'</p><p class="small">O pareamento pelo Hub Vinci ainda está indisponível.</p></article>':
 main.conectado?'<div class="pill-row real-rooms" id="real-rooms" role="group" aria-label="Ambientes">'+roomButtons+'</div><div class="real-layout">'+
 (sceneButtons?'<article class="card"><h2>Cenas</h2><div class="real-scenes">'+sceneButtons+'</div></article>':'')+
 categories+'</div>':'<article class="card"><h2>Casa desconectada</h2><p>'+esc(main.msg||'Nenhuma casa vinculada a esta conta.')+'</p></article>';
 shell.innerHTML='<header class="top"><div class="identity"><div><h1 class="private-wordmark">VinciPrivateOnes</h1><p class="real-greeting">'+esc(main.saudacao||'')+'</p><p class="small">'+esc([main.casa,main.resumo].filter(Boolean).join(' · '))+'</p></div></div></header>'+
 '<nav class="nav" aria-label="Painel da casa">'+rail('home','Casa')+rail('rooms','Ambientes')+rail('refresh','Atualizar')+rail('settings','Ajustes')+
 '<div class="rail-shortcuts" role="group" aria-label="Cenas favoritas">'+(main.atalhos||[]).map(s=>rail('scene',s.nome,s.id)).join('')+'</div>'+rail('logout','Sair')+'</nav>'+
 '<p class="real-status" role="status">'+esc(notice)+'</p><main>'+content+'</main>';
 shell.querySelector('.nav').scrollTop=scroll;
}
async function load(){
 const p=await club.call('painel',{sessao:access});
 if(p.http===401){expired();return false;}
 if(!p.ok)throw Error();
 panel=p;return true;
}
try{
 const s=await club.call('sessao',{sessao:access});
 if(s.http===401){expired();return;}
 if(!s.ok||!await load())return;
 status.remove();shell.hidden=false;render();
}catch{showError('Não consegui agora, tento de novo.');return;}
async function action(acao,extra={}){
 if(busy)return;
 busy=true;notice='Enviando…';render();
 try{
  const p=await club.call(acao,{sessao:access,...extra});
  if(p.http===401){expired();return;}
  notice=p.pendente?'Pedido enviado. A confirmação ainda está pendente.':p.ok?'Comando confirmado.':p.msg||'Não consegui confirmar.';
  if(p.ok&&!p.pendente&&['ligar','nivel'].includes(acao)){
   const item=(panel.categorias||[]).flatMap(c=>c.itens||[]).find(i=>i.id===extra.id);
   if(item){if(acao==='ligar')item.estado=extra.valor;else item.nivel=extra.nivel;}
  }
 }catch{notice='Não recebi confirmação. Confira antes de tentar de novo.';}
 finally{busy=false;render();}
}
shell.addEventListener('click',async e=>{
 const b=e.target.closest('[data-kind]');if(!b)return;const {kind,id,value}=b.dataset;
 if(kind==='scene'){navigator.vibrate?.(25);await action('cena',{id});return;}
 if(kind==='power'){await action('ligar',{id,valor:value});return;}
 if(kind==='room'){currentRoom=id;render();return;}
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
 currentView=kind==='settings'?'settings':'home';render();
 if(kind==='rooms')shell.querySelector('#real-rooms')?.scrollIntoView({block:'nearest'});
});
shell.addEventListener('input',e=>{
 const input=e.target;if(input.type!=='range'||!input.closest('.real-level'))return;
 const bar=input.closest('.light');bar.style.setProperty('--level',input.value+'%');
 bar.querySelectorAll('[data-lvl]').forEach(x=>x.textContent=input.value+'%');
});
shell.addEventListener('submit',e=>{
 const form=e.target.closest('.real-level');if(!form)return;e.preventDefault();
 action('nivel',{id:form.dataset.id,nivel:Number(new FormData(form).get('nivel'))});
});
})();
