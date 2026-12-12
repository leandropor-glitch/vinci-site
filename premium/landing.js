const form=document.querySelector('#login');
const status=document.querySelector('#status');
const field=document.querySelector('#campo');
const send=document.querySelector('#whatsapp');
const next=document.querySelector('#continuar');
const phone=()=>form.elements.telefone.value.replace(/\D/g,'');
let phase='intro',ticket='',ticketPhone='';
const go=()=>location.replace('/premium/app/');
if(club.get())club.call('sessao',{sessao:club.get()}).then(result=>{
 if(result.ok)go();
 else if(result.http===401)club.set(null);
}).catch(()=>{status.textContent='Não foi possível verificar a sessão. Tente novamente.';});
function show(kind){
 phase=kind;field.hidden=false;
 const inputs={
  senha:'<label>Senha<input name="valor" type="password" autocomplete="current-password" required></label>',
  codigo:'<label>Código do WhatsApp<input name="valor" type="text" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" required></label>',
  criar:'<label>Crie uma senha<input name="valor" type="password" autocomplete="new-password" minlength="6" required></label>'
 };
 field.innerHTML=inputs[kind];
 next.textContent={senha:'Entrar',codigo:'Validar código',criar:'Criar senha e entrar'}[kind];
 field.querySelector('input').focus();
}
async function perform(action){
 next.disabled=send.disabled=true;status.textContent='';
 try{await action();}
 catch{status.textContent='Não foi possível continuar agora. Tente novamente.';}
 finally{next.disabled=send.disabled=false;}
}
send.addEventListener('click',()=>{if(!form.elements.telefone.reportValidity())return;
 perform(async()=>{
  const r=await club.call('codigo',{telefone:phone()});
  if(r.ok){show('codigo');status.textContent='Confira o código no WhatsApp.';}
  else status.textContent=r.msg||'Não foi possível enviar o código.';
 });
});
form.addEventListener('submit',event=>{
 event.preventDefault();
 if(phase==='intro'){show('senha');return;}
 perform(async()=>{
  const telefone=phone(), valor=form.elements.valor.value;
  if(phase==='criar' && telefone!==ticketPhone){ticket='';show('senha');status.textContent='Valide o código do telefone atual.';return;}
  const r=await (phase==='senha'?club.call('entrar',{telefone,senha:valor,aparelho:'PrivateClients'}):phase==='codigo'?club.call('verificar',{telefone,codigo:valor}):club.call('senha',{telefone,ticket,senha:valor,aparelho:'PrivateClients'}));
  if(!r.ok){status.textContent=r.msg||'Não foi possível entrar.';return;}
  if(r.token){club.set(r.token);go();return;}
  if(r.ticket){ticket=r.ticket;ticketPhone=telefone;show('criar');}
 });
});
