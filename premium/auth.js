(() => {
const endpoint='https://felyx-local.uservinci.com/webhook/dashvinci-codex/app';
const key='dashvinci-club-session';
async function call(acao,data={}){
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({acao,...data}),cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(12000)});
 const value=await response.json().catch(()=>null);
 if(!value||typeof value!=='object')throw Error('Serviço indisponível. Tente novamente.');
 return {...value,http:response.status};
}
const get=()=>{try{return localStorage.getItem(key);}catch{return null;}};
const set=value=>value ? localStorage.setItem(key,value) : localStorage.removeItem(key);
window.club={call,get,set};
if(location.origin==='https://www.vinciautomacao.com'&&'serviceWorker' in navigator)navigator.serviceWorker.register('/premium/sw.js',{scope:'/premium/'}).catch(()=>{});
})();
