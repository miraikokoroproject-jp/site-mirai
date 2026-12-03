import {initials,findProfiles,contactUrl} from './facilitadores-domain.js?v=20261123-contato2';
// Read-only directory. No changes to profiles, consents, roles, or Firebase rules.
const city=document.getElementById('city-search');
const output=document.querySelector('.facilitator-results');
const status=document.querySelector('.directory-status');
let profiles = [];
function notice(text,error=false){status.textContent=text;status.classList.toggle('error',error);}
function el(tag,text,cls){const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;}
function displayCity(p){return /^\d+$/.test(p.city) ? (p.regions?.[0]?.replace(/\s*-\s*[A-Z]{2}$/, '') || '') : p.city;}
function render(){
 const matches=findProfiles(profiles,city.value);output.replaceChildren();
 for(const p of matches){
  const card=el('article',undefined,'facilitator-card');
  const avatar=el('div',initials(p.name),'facilitator-avatar');avatar.setAttribute('aria-label','Iniciais de '+p.name);card.append(avatar);
  const copy=el('div',undefined,'facilitator-card-copy');card.append(copy);
  copy.append(el('h3',p.name),el('p',p.profession,'facilitator-profession'),el('p','Facilitador(a) Mirai','facilitator-membership'));
  copy.append(el('p',[displayCity(p),p.state,p.country].filter(Boolean).join(' · '),'facilitator-location'));
  if(Array.isArray(p.regions)&&p.regions.length)copy.append(el('p','Também atende: '+p.regions.join(' · ')));
  copy.append(el('p',p.modality==='ambos'?'Presencial · Online':p.modality==='online'?'Online':'Presencial'));
  copy.append(el('p',p.ages==='ambas'?'6–10 anos · 11–14 anos':p.ages+' anos','facilitator-ages'),el('p',p.description,'facilitator-description'));
  const url=contactUrl(p);if(url){const link=el('a','Entrar em contato','button');link.href=url;if(url.startsWith('https:')){link.target='_blank';link.rel='noopener noreferrer';}copy.append(link);}
  output.append(card);
 }
 notice(matches.length?`${matches.length} ${matches.length===1?'facilitador encontrado':'facilitadores encontrados'}.`:profiles.length&&city.value.trim()?'Ainda não encontramos um facilitador nesta cidade. Consulte também os profissionais que oferecem atendimento online.':'Nenhum perfil ativo com autorização de publicação está disponível nesta consulta.');
}

city.addEventListener('input', render);
try {
  const base = 'https://www.gstatic.com/firebasejs/12.16.0/';
  const [appSdk, firestore] = await Promise.all([
    import(base + 'firebase-app.js'),
    import(base + 'firebase-firestore.js')
  ]);
  const app = appSdk.initializeApp({ projectId: 'mirai-kokoro' }, 'MiraiPublicDirectory');
  const db = firestore.getFirestore(app);
  const directory = firestore.query(firestore.collection(db, 'facilitadores/_controle/diretorio'), firestore.where('status', '==', 'Ativo'), firestore.where('publicConsent', '==', true), firestore.where('emailVerified', '==', true));
  firestore.onSnapshot(directory, snapshot => {
    profiles = snapshot.docs.map(doc => doc.data());
    city.disabled = false;
    render();
  }, () => {
    profiles = [];
    output.replaceChildren();
    city.disabled = true;
    notice('Não foi possível carregar os perfis agora. Atualize a página para tentar novamente.', true);
  });
} catch {
  notice('Não foi possível iniciar a consulta. Atualize a página para tentar novamente.', true);
}
