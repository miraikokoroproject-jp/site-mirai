const ENDPOINT='https://mirai-gibis-protegidos.miraikokoroproject.workers.dev';
const $=id=>document.getElementById(id),frame=$('frame');
let auth,signOut,setPersistence,inMemoryPersistence,signInWithEmailAndPassword;
let timer=null,submitting=false;
function closeGame(message=''){
 clearTimeout(timer);timer=null;frame.src='about:blank';
 $('leitura').hidden=true;$('acesso').hidden=false;$('sair').hidden=true;$('status').textContent=message;
}
async function authorize(){
 const user=auth.currentUser;if(!user)throw Error('Entre novamente.');
 const token=await user.getIdToken();
 const response=await fetch(ENDPOINT+'/authorize',{headers:{Authorization:`Bearer ${token}`},cache:'no-store',credentials:'omit',redirect:'error'});
 if(!response.ok){const e=Error(response.status===401?'Sua sessão expirou. Entre novamente.':response.status===403?'Seu cadastro precisa estar ativo. Solicite a liberação à administração do Mirai.':'O acesso está indisponível. Tente novamente mais tarde.');e.status=response.status;throw e}
}
async function openGame(){
 await authorize();
 frame.src='transforme-a-forma/jogo.html';
 $('acesso').hidden=true;$('leitura').hidden=false;$('sair').hidden=false;$('status').textContent='';
 const check=async()=>{
  try{await authorize();timer=setTimeout(check,60000)}
  catch(e){if(e.status===401||e.status===403){closeGame(e.message);await signOut(auth)}else timer=setTimeout(check,60000)}
 };timer=setTimeout(check,60000);
}
$('login').addEventListener('submit',async event=>{
 event.preventDefault();if(submitting||!auth)return;submitting=true;$('entrar').disabled=true;$('status').textContent='Conferindo acesso…';
 try{
  await setPersistence(auth,inMemoryPersistence);
  await signInWithEmailAndPassword(auth,$('email').value.trim(),$('senha').value);$('senha').value='';
  await openGame();
 }catch(e){
  closeGame(e.code?.startsWith('auth/')?'Não foi possível entrar. Confira o e-mail e a senha da Biblioteca e tente novamente.':e instanceof TypeError?'Não foi possível conectar. Verifique a conexão e tente novamente.':e.message||'Não foi possível abrir o jogo agora.');
  await signOut(auth).catch(()=>{});
 }finally{submitting=false;$('entrar').disabled=false}
});
$('sair').addEventListener('click',async()=>{closeGame();if(auth)await signOut(auth)});
try{
 const [{initializeApp},firebaseAuth]=await Promise.all([
  import('https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js'),
  import('https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js')
 ]);
 ({signOut,setPersistence,inMemoryPersistence,signInWithEmailAndPassword}=firebaseAuth);
 const app=initializeApp({apiKey:'AIzaSyCuUQi_s4v0Iat3FkzEfY06lX1NIaDAJ3Y',authDomain:'mirai-kokoro.firebaseapp.com',projectId:'mirai-kokoro',storageBucket:'mirai-kokoro.firebasestorage.app',messagingSenderId:'601277675162',appId:'1:601277675162:web:b2ab41cbb4709b008a9123'},'mirai-jogo');
 auth=firebaseAuth.getAuth(app);$('entrar').disabled=false;$('entrar').textContent='Entrar para jogar';
}catch{
 $('entrar').textContent='Acesso indisponível';$('status').textContent='Não foi possível preparar o login. Verifique a conexão e recarregue a página.';
}
