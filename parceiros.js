/* Read-only presentation. No administrative permissions or browser-only storage. */
(() => {
  const container = document.getElementById('partner-logos');
  if (!container) return;
  function officialLink(value) {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : null;
    } catch { return null; }
  }
  function localLogo(value) {
    if (typeof value !== 'string' || !value.startsWith('images/') || value.includes('..')) return null;
    const url = new URL(value, document.baseURI);
    return url.origin === location.origin ? url.href : null;
  }
  fetch('parceiros.json')
    .then(response => {
      if (!response.ok) throw new Error('Partners unavailable');
      return response.json();
    })
    .then(data => {
      const records = Array.isArray(data.partners) ? data.partners : [];
      const approved = records.filter(p => p.authorized === true && typeof p.name === 'string' &&
        p.name.trim() && (!p.url || officialLink(p.url)) && localLogo(p.logo))
        .sort((a, b) => (Number(a.order) || 0) - (Number(b.order) || 0))
      const links = approved.map(p => new Promise(resolve => {
          const link = document.createElement(p.url ? 'a' : 'div');
          link.className = 'partner-link';
          if (p.url) link.href = officialLink(p.url);
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.setAttribute('aria-label', p.name + (p.url ? ' — abrir página oficial em nova aba' : ''));
          if (p.id === 'aimei-garage') link.classList.add('partner-aimei');
          const logo = document.createElement('img');
          logo.src = localLogo(p.logo);
          logo.alt = p.name;
          logo.loading = 'eager';
          logo.addEventListener('load', () => resolve(link), {once: true});
          logo.addEventListener('error', () => resolve(null), {once: true});
          const imageBox = document.createElement('span');
          imageBox.className = 'partner-image-box';
          imageBox.append(logo);
          link.append(imageBox);
          if (p.name) {
            const name = document.createElement('span');
            name.className = 'partner-wordmark';
            name.textContent = p.name;
            link.classList.add('partner-with-wordmark');
            link.append(name);
          }
        }));
      return Promise.all(links).then(loaded => {
        const visible = loaded.filter(Boolean);
        container.replaceChildren(...visible);
        container.hidden = visible.length === 0;
      });
    })
    .catch(() => { container.hidden = true; });
})();
