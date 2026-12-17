// Shows an order's rent agreement in the same format customers see (rent-doc.js is a copy of the site's rent.js).
(async () => {
  const $ = s => document.querySelector(s);
  const id = new URLSearchParams(location.search).get('id') || '';
  const token = sessionStorage.getItem('bs_tok') || localStorage.getItem('bs_tok') || '';
  const note = msg => { $('#agnote').hidden = false; $('#agnote').textContent = msg; $('#agsub').textContent = ''; };
  if (!token) { location.replace('./'); return; }
  if (!id) return note('No order selected.');
  let o;
  try {
    const r = await fetch('/api/admin/orders/' + encodeURIComponent(id), { headers: { Authorization: 'Bearer ' + token } });
    if (r.status === 401) { location.replace('./'); return; }
    o = (await r.json()).order;
  } catch (e) { return note('Could not load the order. Check your connection and refresh.'); }
  if (!o) return note('Order not found.');
  if (o.service !== 'rent-agreement' || !o.draft || !window.BSRent) return note('This order has no rent agreement draft.');
  const c = o.contact || {};
  document.title = `Rent agreement ${o.id} · BharatScheme admin`;
  $('#agtitle').textContent = `${o.draft.kind || 'Residential'} Rent Agreement · ${[o.draft.city, o.draft.state].filter(Boolean).join(', ')}`;
  const host = $('#aghost'), wrap = $('#agwrap');
  const pages = window.BSRent.render(host, o.draft, `Order #${o.id}`);
  $('#agsub').textContent = `Order #${o.id} · ${c.name || ''}${c.phone ? ' · +91 ' + c.phone : ''} · ${pages} page${pages > 1 ? 's' : ''}`;
  // fit the A4 pages to the screen width
  let fit = true;
  const size = () => {
    const avail = Math.min(wrap.parentElement.clientWidth - 24, 820), sc = fit ? Math.min(1, avail / 794) : 1;
    host.style.transform = `scale(${sc})`; wrap.style.width = Math.round(794 * sc) + 'px'; wrap.style.height = Math.round(host.scrollHeight * sc) + 'px';
  };
  size(); addEventListener('resize', size);
  $('#agzoom').addEventListener('click', () => { fit = !fit; $('#agzoom').textContent = fit ? 'Fit' : '100%'; size(); });
  $('#agprint').addEventListener('click', () => { document.body.classList.add('printing'); setTimeout(() => { print(); document.body.classList.remove('printing'); }, 50); });
})();
