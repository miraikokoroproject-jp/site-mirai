function normalize(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim();
}
function initials(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return parts.length ? (parts[0][0] + (parts.length > 1 ? parts.at(-1)[0] : '')).toLocaleUpperCase('pt-BR') : 'M';
}
function findProfiles(profiles, city) {
  const query = normalize(city);
  return profiles.filter(p => p.status === 'Ativo' && p.publicConsent === true && p.emailVerified === true && (!query || normalize([p.city, ...(p.regions || [])].join(' ')).includes(query)));
}
function contactUrl(profile) {
  let whatsapp = String(profile.whatsapp || '').replace(/\D/g, '');
  if (['brasil', 'brazil'].includes(normalize(profile.country)) && [10, 11].includes(whatsapp.length)) whatsapp = '55' + whatsapp;
  if (whatsapp.length >= 8 && whatsapp.length <= 15) {
    const message = 'Olá! Encontrei seu perfil no site do Mirai Kokoro Project e gostaria de saber mais sobre os encontros.';
    return 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(message);
  }
  const link = String(profile.contactLink || '').trim();
  if (link) {
    try { const url = new URL(link); if (url.protocol === 'https:') return url.href; } catch {}
  }
  const phone = String(profile.phone || '').replace(/[^+\d]/g, '');
  return phone ? 'tel:' + phone : '';
}

export {normalize, initials, findProfiles, contactUrl};
