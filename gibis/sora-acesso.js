const ENDPOINT='https://mirai-gibis-protegidos.miraikokoroproject.workers.dev';
const $=id=>document.getElementById(id),frame=$('frame');
let auth,signOut,setPersistence,inMemoryPersistence,signInWithEmailAndPassword;
let session=null,submitting=false;
function closeReader(message=''){
 const previous=session;session=null;
 if(previous){previous.abort.abort();clearTimeout(previous.timer);window.removeEventListener('message',previous.onMessage)}
 frame.removeAttribute('srcdoc');frame.src='about:blank';$('leitura').hidden=true;$('acesso').hidden=false;$('sair').hidden=true;$('status').textContent=message;
}
async function openReader(){
 const user=auth.currentUser;if(!user)throw Error('Entre novamente.');
 closeReader();
 const current={uid:user.uid,channel:crypto.randomUUID(),abort:new AbortController(),pending:new Set()};session=current;
 const active=()=>session===current&&auth.currentUser?.uid===current.uid;
 const request=async path=>{
  if(!active())throw Error('Sessão encerrada.');
  const token=await user.getIdToken();if(!active())throw Error('Sessão encerrada.');
  const response=await fetch(ENDPOINT+path,{headers:{Authorization:`Bearer ${token}`},cache:'no-store',credentials:'omit',redirect:'error',signal:current.abort.signal});
  if(!response.ok){const e=Error(response.status===401?'Sua sessão expirou. Entre novamente.':response.status===403?'Seu cadastro precisa estar ativo. Solicite a liberação à administração do Mirai.':'O leitor está indisponível. Tente novamente mais tarde.');e.status=response.status;throw e}
  if(!active())throw Error('Sessão encerrada.');return response;
 };
 current.onMessage=async event=>{
  const data=event.data;
  if(!active()||event.source!==frame.contentWindow||event.origin!=='null'||!data||data.channel!==current.channel||data.type!=='sora-page'||!Number.isInteger(data.page)||data.page<1||data.page>9||current.pending.has(data.page)||current.pending.size>=9)return;
  current.pending.add(data.page);
  try{
   const response=await request(`/pages/${data.page}.png`);
   if(!response.headers.get('Content-Type')?.startsWith('image/png'))throw Error('Página indisponível.');
   const buffer=await response.arrayBuffer();
   if(active())frame.contentWindow.postMessage({type:'sora-image',channel:current.channel,page:data.page,buffer},'*',[buffer]);
  }catch(error){if(active()){
   if(error.status===401||error.status===403){closeReader(error.message);await signOut(auth)}
   else frame.contentWindow.postMessage({type:'sora-error',channel:current.channel,page:data.page},'*');
  }}finally{current.pending.delete(data.page)}
 };
 const response=await request('/reader'),html=await response.text();if(!active())return;
 if(!response.headers.get('Content-Type')?.startsWith('text/html')||!html.includes('__MIRAI_CHANNEL__')||!html.includes('__MIRAI_PARENT_ORIGIN__'))throw Error('Leitor indisponível.');
 window.addEventListener('message',current.onMessage);
 frame.srcdoc=html.replaceAll('__MIRAI_CHANNEL__',current.channel).replaceAll('__MIRAI_PARENT_ORIGIN__',location.origin);
 $('acesso').hidden=true;$('leitura').hidden=false;$('sair').hidden=false;$('status').textContent='';
 const check=async()=>{
  if(!active())return;
  try{await request('/authorize');if(active())current.timer=setTimeout(check,30000)}
  catch(e){if(active()){closeReader(e.message);await signOut(auth)}}
 };current.timer=setTimeout(check,30000);
}
$('login').addEventListener('submit',async event=>{
 event.preventDefault();if(submitting||!auth)return;submitting=true;$('entrar').disabled=true;$('status').textContent='Conferindo acesso…';
 try{
  await setPersistence(auth,inMemoryPersistence);
  await signInWithEmailAndPassword(auth,$('email').value.trim(),$('senha').value);$('senha').value='';
  await openReader();
 }catch(e){
  closeReader(e.code?.startsWith('auth/')?'Não foi possível entrar. Confira o e-mail e a senha da Biblioteca e tente novamente.':e instanceof TypeError?'Não foi possível conectar ao leitor. Verifique a conexão e tente novamente.':e.message||'Não foi possível abrir o gibi agora.');
  await signOut(auth).catch(()=>{});
 }finally{submitting=false;$('entrar').disabled=false}
});
$('sair').addEventListener('click',async()=>{closeReader();if(auth)await signOut(auth)});
window.addEventListener('pagehide',()=>closeReader());
try{
 const [{initializeApp},firebaseAuth]=await Promise.all([
  import('https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js'),
  import('https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js')
 ]);
 ({signOut,setPersistence,inMemoryPersistence,signInWithEmailAndPassword}=firebaseAuth);
 const app=initializeApp({apiKey:'AIzaSyCuUQi_s4v0Iat3FkzEfY06lX1NIaDAJ3Y',authDomain:'mirai-kokoro.firebaseapp.com',projectId:'mirai-kokoro',storageBucket:'mirai-kokoro.firebasestorage.app',messagingSenderId:'601277675162',appId:'1:601277675162:web:b2ab41cbb4709b008a9123'},'mirai-gibi');
 auth=firebaseAuth.getAuth(app);$('entrar').disabled=false;$('entrar').textContent='Entrar para ler';
}catch{
 $('entrar').textContent='Acesso indisponível';$('status').textContent='Não foi possível preparar o login. Verifique a conexão e recarregue a página.';
}
