// finding-seat.js
// - charge placement JSON
// - normalise (accent removal, lowercase) pour recherche robuste
// - utilise Fuse.js pour fuzzy search (via CDN)
// - met en évidence la table dans le SVG et affiche voisins

(async function(){
  const DATA_URL = '/data/placement.json'; // point to real data or Apps Script endpoint
  const input = document.getElementById('fs-input');
  const suggestions = document.getElementById('fs-suggestions');
  const resultPanel = document.getElementById('fs-result');
  const greeting = document.getElementById('fs-greeting');
  const placement = document.getElementById('fs-placement');
  const neighbors = document.getElementById('fs-neighbors');
  const gardenMap = document.getElementById('garden-map');

  // Normalisation utility: remove accents, multiple spaces
  function normalize(text){
    if(!text) return '';
    return text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // remove diacritics
      .replace(/[-_']/g,' ') // treat dashes/apostrophes as spaces
      .replace(/\s+/g,' ')
      .trim()
      .toLowerCase();
  }

  // Debounce
  function debounce(fn, wait=250){
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(()=>fn(...args), wait); };
  }

  // Load Fuse.js dynamically if not present
  async function ensureFuse(){
    if(window.Fuse) return;
    await new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.src='https://cdn.jsdelivr.net/npm/fuse.js@6.6.2/dist/fuse.min.js';
      s.onload=resolve; s.onerror=reject;
      document.head.appendChild(s);
    });
  }

  // Load placement data
  async function loadData(){
    try{
      const res = await fetch(DATA_URL, {cache:'no-cache'});
      if(!res.ok) throw new Error('no-data');
      return await res.json();
    }catch(e){
      // fallback: tiny sample embedded if fetch failed
      return [
        {"prenom":"Marie","nom":"Koné","table":"1","place":4,"tablemates":["Amadou Traoré","Aïssata Koné","Pierre Diallo"]},
        {"prenom":"Yves","nom":"Kouadio","table":"2","place":1,"tablemates":["Fatou B.","Kpéto Adjé"]},
        {"prenom":"Jean","nom":"Mbaye","table":"3","place":2,"tablemates":["Sita","Kouassi"]},
      ];
    }
  }

  const rawData = await loadData();

  // Prepare searchable list with normalized fields and combined keys (prenom+nom and nom+prenom)
  const list = rawData.map((row, idx) => {
    const prenom = row.prenom || row.firstName || '';
    const nom = row.nom || row.lastName || '';
    const full = `${prenom} ${nom}`.trim();
    const fullRev = `${nom} ${prenom}`.trim();
    return Object.assign({}, row, {
      _id: idx,
      _search: normalize(full),
      _search_rev: normalize(fullRev),
      _display: full
    });
  });

  // Try to initialize Fuse
  await ensureFuse();
  const options = {
    shouldSort: true,
    includeScore: true,
    threshold: 0.35,
    keys: [
      { name: '_search', weight: 0.7 },
      { name: '_search_rev', weight: 0.6 },
      { name: 'nom', weight: 0.5 },
      { name: 'prenom', weight: 0.5 }
    ],
    ignoreLocation: true,
  };
  const fuse = new Fuse(list, options);

  function renderSuggestions(results){
    suggestions.innerHTML = '';
    if(!results || results.length===0){
      const li = document.createElement('li');
      li.textContent = 'Aucun résultat';
      li.setAttribute('aria-disabled','true');
      suggestions.appendChild(li);
      return;
    }
    results.slice(0,8).forEach(r=>{
      const item = r.item || r; // if fuse result or raw
      const li = document.createElement('li');
      li.tabIndex = 0;
      li.textContent = item._display + (item.table ? ` — Table ${item.table}` : '');
      li.dataset.idx = item._id;
      li.addEventListener('click', ()=>selectGuest(item));
      li.addEventListener('keydown', (e)=>{ if(e.key === 'Enter') selectGuest(item); });
      suggestions.appendChild(li);
    });
  }

  function selectGuest(item){
    suggestions.innerHTML = '';
    input.value = item._display;
    showResult(item);
  }

  function showResult(item){
    greeting.textContent = `Bonjour ${item.prenom || ''},`;
    placement.innerHTML = `Votre emplacement : 🌿 Table : <strong>${item.table}</strong> — Place : <strong>${item.place || '—'}</strong>`;
    // neighbors
    neighbors.innerHTML = '';
    if(item.tablemates && item.tablemates.length){
      const h = document.createElement('div'); h.textContent = 'Vous serez installé(e) aux côtés de :';
      const ul = document.createElement('ul');
      item.tablemates.forEach(name=>{
        const li = document.createElement('li'); li.textContent = name;
        ul.appendChild(li);
      });
      neighbors.appendChild(h); neighbors.appendChild(ul);
    }
    highlightTable(item.table);
    resultPanel.classList.remove('hidden');
  }

  function clearHighlights(){
    const circles = gardenMap.querySelectorAll('.table');
    circles.forEach(c=>c.classList.remove('highlight'));
  }

  function highlightTable(tableId){
    clearHighlights();
    if(!tableId) return;
    const el = gardenMap.querySelector(`[data-table="${tableId}"]`);
    if(el){
      el.classList.add('highlight');
      el.animate([{transform:'scale(1)'},{transform:'scale(1.08)'}],{duration:400,iterations:1});
      el.scrollIntoView({behavior:'smooth',block:'center',inline:'center'});
    }
  }

  // on typing, perform normalized fuzzy search
  const onType = debounce(async function(e){
    const q = normalize(e.target.value);
    if(!q){ suggestions.innerHTML = ''; return; }
    const rawResults = fuse.search(q);
    renderSuggestions(rawResults);
  },150);

  input.addEventListener('input', onType);

  input.addEventListener('keydown', function(e){
    if(e.key === 'Enter'){
      const first = suggestions.querySelector('li[data-idx]');
      if(first){
        const idx = Number(first.dataset.idx);
        const item = list.find(x=>x._id===idx);
        if(item) selectGuest(item);
      }
    }
  });

})();
