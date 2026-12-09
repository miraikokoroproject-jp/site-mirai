const ENDPOINT='https://mirai-gibis-protegidos.miraikokoroproject.workers.dev';
const JOGO=new URL('transforme-a-forma/jogo.html',location.href).href;
const TITULOS=['O combinado','O caminho','O encontro','O plano','O imprevisto','O próximo passo','A ideia do meu amigo'];
const $=id=>document.getElementById(id),frame=$('frame');
let auth,fs,db,signOut,setPersistence,inMemoryPersistence,signInWithEmailAndPassword;
let timer=null,submitting=false,sala=null,unsub=null,kids=new Map();
const view=v=>{for(const id of ['acesso','painel','leitura'])$(id).hidden=id!==v;$('sair').hidden=v==='acesso';$('voltarPainel').hidden=v!=='leitura'};
function closeAll(message=''){
 clearTimeout(timer);timer=null;if(unsub){unsub();unsub=null}sala=null;kids.clear();
 frame.src='about:blank';$('zoom').hidden=true;view('acesso');$('status').textContent=message;
}
async function authorize(){
 const user=auth.currentUser;if(!user)throw Error('Entre novamente.');
 const token=await user.getIdToken();
 const response=await fetch(ENDPOINT+'/authorize',{headers:{Authorization:`Bearer ${token}`},cache:'no-store',credentials:'omit',redirect:'error'});
 if(!response.ok){const e=Error(response.status===401?'Sua sessão expirou. Entre novamente.':response.status===403?'Seu cadastro precisa estar ativo. Solicite a liberação à administração do Mirai.':'O acesso está indisponível. Tente novamente mais tarde.');e.status=response.status;throw e}
}
const hora=d=>d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
function mostrarSala(id,ate){
 sala=id;try{sessionStorage.setItem('tf-sala',id)}catch(e){}
 $('link').value=JOGO+'?sala='+id;$('ate').textContent=hora(ate);
 $('semSala').hidden=true;$('comSala').hidden=false;$('galeriaBox').hidden=false;
 if(unsub)unsub();
 unsub=fs.onSnapshot(fs.collection(db,'salasJogo',id,'criancas'),snap=>{
  kids.clear();snap.forEach(d=>kids.set(d.id,d.data()));desenhar();
 },()=>{$('vazio').textContent='Não foi possível ver os desenhos agora. Recarregue a página.'});
}
function desenhar(){
 const g=$('galeria');g.textContent='';
 const lista=[...kids.entries()].sort((a,b)=>(a[1].nome||'').localeCompare(b[1].nome||''));
 $('cont').textContent=lista.length?`(${lista.length})`:'';$('vazio').hidden=lista.length>0;
 for(const [id,k] of lista){
  const q=k.quadros||{},atual=Number.isInteger(k.atual)?k.atual:0;
  const src=q['q'+atual]||[6,5,4,3,2,1,0].map(i=>q['q'+i]).find(Boolean);
  const b=document.createElement('button');b.className='kid';b.type='button';
  const nome=document.createElement('b');nome.textContent=k.nome||'Sem nome';
  const ph=document.createElement('div');ph.className='ph';
  if(src&&src.startsWith('data:image/jpeg')){const im=document.createElement('img');im.src=src;im.alt='';ph.append(im)}else ph.textContent='Começando…';
  const info=document.createElement('span');info.textContent=atual===6?'Desenhando: a ideia do amigo':`Desenhando: quadro ${atual+1} de 6`;
  const dots=document.createElement('div');dots.className='dots';
  for(let i=0;i<6;i++){const d=document.createElement('i');if(q['q'+i])d.className='on';dots.append(d)}
  b.append(nome,ph,info,dots);b.onclick=()=>abrir(id);g.append(b);
 }
 if(!$('zoom').hidden&&$('zoom').dataset.id)abrir($('zoom').dataset.id);
}
function abrir(id){
 const k=kids.get(id);if(!k)return;const q=k.quadros||{};
 $('zoom').dataset.id=id;$('zNome').textContent=k.nome||'Sem nome';const z=$('zGrid');z.textContent='';
 TITULOS.forEach((t,i)=>{const src=q['q'+i];if(!src||!src.startsWith('data:image/jpeg'))return;
  const f=document.createElement('figure'),im=document.createElement('img'),c=document.createElement('figcaption');
  im.src=src;im.alt='';c.textContent=(i<6?(i+1)+'. ':'')+t;f.append(im,c);z.append(f)});
 if(!z.children.length){const p=document.createElement('p');p.textContent='Ainda não tem desenho.';z.append(p)}
 $('zoom').hidden=false;
}
$('zFechar').onclick=()=>{$('zoom').hidden=true;$('zoom').dataset.id=''};
$('zoom').addEventListener('click',e=>{if(e.target===$('zoom'))$('zFechar').onclick()});
async function retomar(){
 let id=null;try{id=sessionStorage.getItem('tf-sala')}catch(e){}
 if(!id)return;
 try{const s=await fs.getDoc(fs.doc(db,'salasJogo',id));const d=s.exists()&&s.data();
  if(d&&d.dono===auth.currentUser.uid&&d.expiraEm.toMillis()>Date.now())mostrarSala(id,d.expiraEm.toDate());}catch(e){}
}
$('criar').addEventListener('click',async()=>{
 $('criar').disabled=true;$('criar').textContent='Criando…';
 try{
  const id=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');
  const ate=new Date(Date.now()+3*60*60*1000);
  await fs.setDoc(fs.doc(db,'salasJogo',id),{dono:auth.currentUser.uid,jogo:'transforme-a-forma',criadaEm:fs.serverTimestamp(),expiraEm:fs.Timestamp.fromDate(ate)});
  mostrarSala(id,ate);
 }catch(e){$('criar').textContent='Não foi possível criar. Tente de novo.';$('criar').disabled=false;return}
 $('criar').textContent='Criar link para a turma';$('criar').disabled=false;
});
$('copiar').addEventListener('click',async()=>{
 try{await navigator.clipboard.writeText($('link').value);$('copiar').textContent='Copiado!'}
 catch(e){$('link').select();$('copiar').textContent='Selecionado: copie com Ctrl+C'}
 setTimeout(()=>$('copiar').textContent='Copiar link',2500);
});
$('encerrar').addEventListener('click',async()=>{
 if(!sala)return;
 try{await fs.updateDoc(fs.doc(db,'salasJogo',sala),{expiraEm:fs.serverTimestamp()})}catch(e){}
 if(unsub){unsub();unsub=null}sala=null;try{sessionStorage.removeItem('tf-sala')}catch(e){}
 $('comSala').hidden=true;$('galeriaBox').hidden=true;$('semSala').hidden=false;$('galeria').textContent='';
});
$('testar').addEventListener('click',()=>{frame.src=JOGO;view('leitura')});
$('voltarPainel').addEventListener('click',()=>{frame.src='about:blank';view('painel')});
async function openPanel(){
 await authorize();view('painel');$('status').textContent='';await retomar();
 const check=async()=>{
  try{await authorize();timer=setTimeout(check,60000)}
  catch(e){if(e.status===401||e.status===403){closeAll(e.message);await signOut(auth)}else timer=setTimeout(check,60000)}
 };timer=setTimeout(check,60000);
}
$('login').addEventListener('submit',async event=>{
 event.preventDefault();if(submitting||!auth)return;submitting=true;$('entrar').disabled=true;$('status').textContent='Conferindo acesso…';
 try{
  await setPersistence(auth,inMemoryPersistence);
  await signInWithEmailAndPassword(auth,$('email').value.trim(),$('senha').value);$('senha').value='';
  await openPanel();
 }catch(e){
  closeAll(e.code?.startsWith('auth/')?'Não foi possível entrar. Confira o e-mail e a senha da Biblioteca e tente novamente.':e instanceof TypeError?'Não foi possível conectar. Verifique a conexão e tente novamente.':e.message||'Não foi possível abrir o jogo agora.');
  await signOut(auth).catch(()=>{});
 }finally{submitting=false;$('entrar').disabled=false}
});
$('sair').addEventListener('click',async()=>{closeAll();if(auth)await signOut(auth)});
try{
 const [{initializeApp},firebaseAuth,firestore]=await Promise.all([
  import('https://www.gstatic.com/firebasejs/12.16.0/firebase-app.js'),
  import('https://www.gstatic.com/firebasejs/12.16.0/firebase-auth.js'),
  import('https://www.gstatic.com/firebasejs/12.16.0/firebase-firestore.js')
 ]);
 ({signOut,setPersistence,inMemoryPersistence,signInWithEmailAndPassword}=firebaseAuth);fs=firestore;
 const app=initializeApp({apiKey:'AIzaSyCuUQi_s4v0Iat3FkzEfY06lX1NIaDAJ3Y',authDomain:'mirai-kokoro.firebaseapp.com',projectId:'mirai-kokoro',storageBucket:'mirai-kokoro.firebasestorage.app',messagingSenderId:'601277675162',appId:'1:601277675162:web:b2ab41cbb4709b008a9123'},'mirai-jogo');
 auth=firebaseAuth.getAuth(app);db=fs.getFirestore(app);$('entrar').disabled=false;$('entrar').textContent='Entrar';
}catch{
 $('entrar').textContent='Acesso indisponível';$('status').textContent='Não foi possível preparar o login. Verifique a conexão e recarregue a página.';
}
