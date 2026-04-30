// ═══════════════════════════════════════════════════════════════

// ── IMAGE HELPER ─────────────────────────────────────────────
function mdImg(item) {
  if (!item || !item.img) return '';
  return '<div style="margin-bottom:12px;max-width:200px;"><img src="img/' + item.img + '" style="width:100%;border-radius:4px;border:1px solid var(--border);" onerror="this.style.display=\'none\'"></div>';
}

// POPUP PICKERS: Species, Background, Trait, Feature popups
// ═══════════════════════════════════════════════════════════════


// Extra popup/overlay scripts


// ── Trait Picker (features page) ─────────────────────────────────
let _traitFilterCat = '';

function openTraitPicker() {
  _traitFilterCat = '';
  renderTraitCatFilters();
  renderTraitBrowseList();
  document.getElementById('trait-picker-overlay')?.classList.add('open');
}
function closeTraitPicker() {
  document.getElementById('trait-picker-overlay')?.classList.remove('open');
}

function renderTraitCatFilters() {
  const c = document.getElementById('trait-cat-filters');
  if (!c) return;
  c.innerHTML = '';
  const cats = ['','Virtue','Flaw','Temperament','Drive','Quirk','Physical','Aberration','Warped','AnimalPhysical'];
  cats.forEach(cat => {
    const b = document.createElement('button');
    b.className = 'filter-btn' + (_traitFilterCat === cat ? ' on' : '');
    b.textContent = cat || 'All';
    b.onclick = () => { _traitFilterCat = cat; renderTraitCatFilters(); renderTraitBrowseList(); };
    c.appendChild(b);
  });
}

function renderTraitBrowseList() {
  const c = document.getElementById('trait-browse-list');
  if (!c) return;
  c.innerHTML = '';

  const filtered = TRAIT_PRESETS.filter(t => !_traitFilterCat || t.cat === _traitFilterCat);
  if (!filtered.length) {
    c.innerHTML = '<div style="padding:14px;color:var(--text3);">No traits match.</div>';
    return;
  }

  // Check what's already on the sheet
  const existingNames = new Set();
  document.querySelectorAll('#traits-list .feat-card .feat-name-inp').forEach(inp => {
    if (inp.value.trim()) existingNames.add(inp.value.trim().toLowerCase());
  });

  const cats = ['Virtue','Flaw','Temperament','Drive','Quirk','Physical','Aberration','Warped','AnimalPhysical'];
  const grouped = {};
  filtered.forEach(t => { (grouped[t.cat] = grouped[t.cat] || []).push(t); });

  cats.forEach(cat => {
    if (!grouped[cat]) return;
    const hdr = document.createElement('div');
    hdr.style.cssText = 'font-family:Cinzel,serif;font-size:9px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--text3);padding:8px 4px 4px;border-bottom:1px solid #222;margin-bottom:4px;';
    hdr.textContent = cat;
    c.appendChild(hdr);

    grouped[cat].forEach(t => {
      const has = existingNames.has(t.name.toLowerCase());
      const div = document.createElement('div');
      div.className = 'eq-picker-item';
      div.style.alignItems = 'flex-start';
      div.innerHTML =
        '<div style="flex:1;min-width:0;">' +
          '<div style="display:flex;align-items:baseline;gap:8px;margin-bottom:3px;">' +
            '<span style="font-size:13px;font-weight:600;color:var(--text);">' + t.name + '</span>' +
            '<span style="font-size:10px;color:var(--text3);">' + t.cat + '</span>' +
          '</div>' +
          '<div style="font-size:11px;color:var(--text3);line-height:1.4;">' + t.desc + '</div>' +
        '</div>' +
        '<button class="' + (has ? 'eq-unequip-btn' : 'armour-equip-btn unequipped') + '" style="font-size:10px;padding:4px 12px;flex-shrink:0;margin-left:10px;margin-top:2px;">' +
          (has ? '✦ Added' : '+ Add') + '</button>';

      if (!has) {
        div.querySelector('button').onclick = () => {
          addTrait(t.name, t.desc, t.cat);
          renderTraitBrowseList();
        };
      }
      c.appendChild(div);
    });
  });
}


// ═══════════════════════════════════════════════════════════════
// POPUP PICKER FUNCTIONS
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// MASTER-DETAIL POPUP RENDERERS
// All popups: left column of buttons, right panel with detail
// ═══════════════════════════════════════════════════════════════

let _mdSpeciesActive = null;
let _mdBgActive = null;
let _mdTraitActive = null;
let _mdFeatActive = null;
let _mdSkillActive = null;
let _mdLangActive = null;

// ── SPECIES ──────────────────────────────────────────────────
function closeSpeciesPick() { document.getElementById('species-pick-overlay')?.classList.remove('open'); }

function updateSpeciesSelectedDisplay() {
  const el = document.getElementById('wz-species-selected');
  if (!el) return;
  if (!wzState.species) { el.innerHTML = ''; return; }
  const s = WZ_SPECIES.find(x => x.name === wzState.species);
  if (!s) return;
  let html = '<div style="display:flex;align-items:flex-start;gap:14px;padding:10px 14px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:6px;">';
  if (s.img) {
    html += '<img src="img/' + s.img + '" style="width:80px;height:80px;object-fit:cover;border-radius:4px;border:1px solid var(--border);flex-shrink:0;" onerror="this.style.display=\'none\'">';
  }
  html += '<div style="flex:1;min-width:0;">';
  html += '<div style="font-family:Cinzel,serif;font-size:16px;font-weight:700;color:var(--accent2);margin-bottom:4px;">' + s.name + '</div>';
  html += '<div style="font-size:11px;color:var(--text3);margin-bottom:6px;">' + (s.extra||'') + '</div>';
  html += '<div style="font-size:12px;color:var(--text2);line-height:1.5;">' + (s.lore||'').substring(0, 200) + ((s.lore||'').length > 200 ? '…' : '') + '</div>';
  html += '</div></div>';
  el.innerHTML = html;
}

function updateBgSelectedDisplay() {
  const el = document.getElementById('wz-bg-selected');
  if (!el) return;
  if (!wzState.background) { el.innerHTML = ''; return; }
  const allBgs = typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined' ? [...WZ_BACKGROUNDS, ...WZ_ANIMAL_BACKGROUNDS] : WZ_BACKGROUNDS;
  const b = allBgs.find(x => x.name === wzState.background);
  if (!b) return;
  const skills = (b.skills || []).join(', ');
  let html = '<div style="display:flex;align-items:flex-start;gap:14px;padding:10px 14px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:6px;">';
  if (b.img) {
    html += '<img src="img/' + b.img + '" style="width:80px;height:80px;object-fit:cover;border-radius:4px;border:1px solid var(--border);flex-shrink:0;" onerror="this.style.display=\'none\'">';
  }
  html += '<div style="flex:1;min-width:0;">';
  html += '<div style="font-family:Cinzel,serif;font-size:16px;font-weight:700;color:var(--accent2);margin-bottom:4px;">' + b.name + '</div>';
  if (skills) html += '<div style="font-size:11px;color:var(--text3);margin-bottom:4px;">Skills: ' + skills + '</div>';
  html += '<div style="font-size:12px;color:var(--text2);line-height:1.5;">' + (b.feature||'').substring(0, 200) + ((b.feature||'').length > 200 ? '…' : '') + '</div>';
  html += '</div></div>';
  el.innerHTML = html;
}


function renderSpeciesMD() {
  const list = document.getElementById('species-md-list');
  if (!list) return;
  const q = (document.getElementById('species-pick-search')?.value || '').toLowerCase();
  list.innerHTML = '';
  WZ_SPECIES.forEach(s => {
    if (q && !s.name.toLowerCase().includes(q) && !(s.lore||'').toLowerCase().includes(q)) return;
    const item = document.createElement('div');
    item.className = 'md-item' + (wzState.species === s.name ? ' selected' : '') + (_mdSpeciesActive === s.name ? ' active' : '');
    item.innerHTML = '<span class="md-icon">' + (s.icon||'') + '</span>' + s.name +
      (wzState.species === s.name ? '<span class="md-check">✦</span>' : '');
    item.onclick = () => { _mdSpeciesActive = s.name; renderSpeciesMD(); showSpeciesDetail(s); };
    item.ondblclick = () => { wzSelectSpecies(s.name); updateSpeciesSelectedDisplay(); closeSpeciesPick(); };
    list.appendChild(item);
  });
}

function showSpeciesDetail(s) {
  const detail = document.getElementById('species-md-detail');
  if (!detail) return;
  let html = mdImg(s);
  html += '<div class="md-detail-icon">' + (s.icon||'') + '</div>';
  html += '<div class="md-detail-title">' + s.name + '</div>';
  html += '<div class="md-detail-subtitle">' + (s.extra||'') + '</div>';
  html += '<div class="md-detail-body"><p>' + (s.lore||'No description available.') + '</p></div>';
  if (s.racialTraits && s.racialTraits.length) {
    html += '<div class="md-detail-traits">';
    s.racialTraits.forEach(t => {
      html += '<div class="md-trait-card"><div class="md-trait-name">' + t.name + '</div><div class="md-trait-desc">' + t.desc + '</div></div>';
    });
    html += '</div>';
  }
  html += '<div class="md-action-row">';
  html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;" onclick="wzSelectSpecies(\'' + s.name.replace(/'/g,"\\'") + '\');updateSpeciesSelectedDisplay();renderKinSection();closeSpeciesPick();">' + (wzState.species === s.name ? '✦ Selected' : 'Select') + '</button>';
  html += '</div>';

  // Animal Kin selector shown inside the popup detail for Animal Folk (or any species with kin)
  if (s.animalKin && s.animalKin.length) {
    html += '<div id="popup-kin-section" style="margin-top:16px;border-top:1px solid var(--border);padding-top:14px;">';
    html += '<div style="font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--accent2);margin-bottom:8px;">Choose your Animal Kin</div>';
    html += '<select class="screen-input" id="popup-kin-sel" style="font-size:13px;padding:8px 10px;width:100%;margin-bottom:10px;" onchange="popupKinChanged(\'' + s.name.replace(/'/g,"\\'") + '\',this.value)">';
    html += '<option value="">— Select your animal —</option>';
    s.animalKin.forEach(k => {
      html += '<option value="' + k.name + '"' + (wzState.animalKin === k.name ? ' selected' : '') + '>' + k.name + '</option>';
    });
    html += '</select>';
    html += '<div id="popup-kin-detail"></div>';
    html += '</div>';
  }

  detail.innerHTML = html;

  // If a kin is already chosen, render its traits immediately
  if (s.animalKin && s.animalKin.length && wzState.animalKin) {
    const kinSection = detail.querySelector('#popup-kin-section');
    if (kinSection) wzRenderAnimalKinDetail(s, wzState.animalKin, kinSection);
  }
}

function popupKinChanged(speciesName, kinName) {
  const s = WZ_SPECIES.find(x => x.name === speciesName);
  if (!s) return;
  // Remove skills from old kin
  if (wzState.animalKin && wzState.skills) {
    wzState.skills = wzState.skills.filter(sk => sk.source !== 'Animal Kin');
  }
  wzState.animalKin = kinName;
  // Grant skills from new kin
  if (kinName && s.animalKin) {
    const kin = s.animalKin.find(k => k.name === kinName);
    if (kin && kin.traits) {
      kin.traits.forEach(t => {
        const skillMatch = t.desc.match(/[Gg]ain (?:proficiency in |the )(\w[\w\s]*?)(?:\.|,|$)/);
        if (skillMatch) {
          const skillName = skillMatch[1].trim();
          if (!wzState.skills.find(sk => sk.name.toLowerCase() === skillName.toLowerCase())) {
            wzState.skills.push({ name: skillName, prof: 'proficient', source: 'Animal Kin' });
          }
        }
      });
    }
  }
  // Render kin traits in popup
  const kinSection = document.getElementById('popup-kin-section');
  if (kinSection) wzRenderAnimalKinDetail(s, kinName, kinSection);
  // Also update the step 1 kin section
  renderKinSection();
}

// ── BACKGROUND ───────────────────────────────────────────────
function closeBgPick() { document.getElementById('bg-pick-overlay')?.classList.remove('open'); }

function renderBgMD() {
  const list = document.getElementById('bg-md-list');
  if (!list) return;
  const q = (document.getElementById('bg-pick-search')?.value || '').toLowerCase();
  const isAnimal = wzState.species === 'Animal Folk';
  list.innerHTML = '';

  const humanoidBgs = WZ_BACKGROUNDS;
  const animalBgs = (typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined') ? WZ_ANIMAL_BACKGROUNDS : [];
  const allBgs = isAnimal ? [...humanoidBgs, ...animalBgs] : humanoidBgs;

  let lastType = '';
  allBgs.forEach(b => {
    if (q && !b.name.toLowerCase().includes(q) && !(b.feature||'').toLowerCase().includes(q)) return;
    const type = humanoidBgs.includes(b) ? 'Humanoid' : 'Animal Folk';
    if (type !== lastType) {
      const hdr = document.createElement('div');
      hdr.className = 'md-cat-header';
      hdr.textContent = type;
      list.appendChild(hdr);
      lastType = type;
    }
    const item = document.createElement('div');
    item.className = 'md-item' + (wzState.background === b.name ? ' selected' : '') + (_mdBgActive === b.name ? ' active' : '');
    item.innerHTML = '<span class="md-icon">' + (b.icon||'') + '</span>' + b.name +
      (wzState.background === b.name ? '<span class="md-check">✦</span>' : '');
    item.onclick = () => { _mdBgActive = b.name; renderBgMD(); showBgDetail(b); };
    item.ondblclick = () => { wzSelectBackground(b.name); updateBgSelectedDisplay(); closeBgPick(); };
    list.appendChild(item);
  });
}

function showBgDetail(b) {
  const detail = document.getElementById('bg-md-detail');
  if (!detail) return;
  const skills = (b.skills || []).join(', ');
  let html = mdImg(b);
  html += '<div class="md-detail-icon">' + (b.icon||'') + '</div>';
  html += '<div class="md-detail-title">' + b.name + '</div>';
  if (skills) html += '<div class="md-detail-subtitle">Skills: ' + skills + '</div>';
  html += '<div class="md-detail-body"><p>' + (b.feature||'No description available.') + '</p></div>';
  html += '<div class="md-action-row">';
  html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;" onclick="wzSelectBackground(\'' + b.name.replace(/'/g,"\\'") + '\');updateBgSelectedDisplay();closeBgPick();">' + (wzState.background === b.name ? '✦ Selected' : 'Select') + '</button>';
  html += '</div>';
  detail.innerHTML = html;
}

// ── TRAITS ───────────────────────────────────────────────────
let _traitPickType = 'personality';
let _traitTempSelections = []; // temporary selections before accept
function closeTraitPick() { document.getElementById('trait-pick-overlay')?.classList.remove('open'); }

function renderTraitMD() {
  const list = document.getElementById('trait-md-list');
  if (!list) return;
  const q = (document.getElementById('trait-pick-search')?.value || '').toLowerCase();
  const isAnimalFolk = wzState.species === 'Animal Folk';
  const personalityCats = ['Virtue','Flaw','Temperament','Drive','Quirk','Warped'];
  const physicalCats = isAnimalFolk ? ['AnimalPhysical'] : ['Physical','Aberration'];
  const cats = _traitPickType === 'personality' ? personalityCats : physicalCats;
  const catColors = {
    'Virtue':'var(--green,#55c070)','Flaw':'var(--red)','Temperament':'var(--amber)',
    'Drive':'var(--blue)','Quirk':'#a070d0','Warped':'#d050a0',
    'Physical':'#c08850','Aberration':'#40c8a0','AnimalPhysical':'#c08850',
  };

  const excl = new Set();
  wzState.traits.forEach(s => { const p = TRAIT_PRESETS.find(x=>x.name===s.name); if(p&&p.excludes) p.excludes.forEach(e=>excl.add(e)); });
  _traitTempSelections.forEach(s => { const p = TRAIT_PRESETS.find(x=>x.name===s); if(p&&p.excludes) p.excludes.forEach(e=>excl.add(e)); });
  const alreadyHave = new Set(wzState.traits.map(t=>t.name));
  const tempSet = new Set(_traitTempSelections);
  const existingCount = wzState.traits.filter(t => {
    const cats2 = _traitPickType === 'personality' ? personalityCats : physicalCats;
    return cats2.includes(t.cat) && t.source !== 'species';
  }).length;
  const maxPicks = 3 - existingCount;
  _traitMaxPicks = maxPicks;

  list.innerHTML = '';
  cats.forEach(cat => {
    const traits = TRAIT_PRESETS.filter(t => t.cat === cat && !alreadyHave.has(t.name) && !excl.has(t.name));
    const filtered = traits.filter(t => !q || t.name.toLowerCase().includes(q) || (t.desc||'').toLowerCase().includes(q));
    if (!filtered.length) return;
    const hdr = document.createElement('div');
    hdr.className = 'md-cat-header';
    hdr.style.color = catColors[cat] || 'var(--text3)';
    hdr.textContent = cat === 'AnimalPhysical' ? 'Animal Physical' : cat;
    list.appendChild(hdr);
    filtered.forEach(t => {
      const isTemp = tempSet.has(t.name);
      const item = document.createElement('div');
      item.className = 'md-item' + (isTemp ? ' selected' : '') + (_mdTraitActive === t.name ? ' active' : '');
      if (!isTemp && _traitTempSelections.length >= maxPicks) item.style.opacity = '0.35';
      item.innerHTML = t.name + (isTemp ? '<span class="md-check">✦</span>' : '');
      item.onclick = () => {
        _mdTraitActive = t.name;
        renderTraitMD();
        showTraitDetail(t, catColors[cat]);
      };
      list.appendChild(item);
    });
  });

  // Update accept count in header
  const traitCountEl = document.getElementById('trait-accept-count');
  if (traitCountEl) traitCountEl.textContent = _traitTempSelections.length + ' selected';
}

function showTraitDetail(t, color) {
  const detail = document.getElementById('trait-md-detail');
  if (!detail) return;
  const isTemp = _traitTempSelections.includes(t.name);
  let html = mdImg(t);
  html += '<div class="md-detail-title">' + t.name + '</div>';
  html += '<div class="md-detail-subtitle" style="color:' + (color||'var(--accent2)') + ';">' + t.cat + (t.cost ? ' \u00b7 ' + (t.cost > 0 ? t.cost + ' CP' : '+' + Math.abs(t.cost) + ' CP refund') : ' \u00b7 Free') + '</div>';
  html += '<div class="md-detail-body"><p>' + (t.desc||'') + '</p></div>';
  if (t.excludes) {
    html += '<div style="margin-top:10px;font-size:11px;color:var(--red);opacity:0.7;">Excludes: ' + t.excludes + '</div>';
  }
  html += '<div class="md-action-row">';
  if (isTemp) {
    html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;background:var(--red);" onclick="traitToggleTemp(\'' + t.name.replace(/'/g,"\\'") + '\')">Deselect</button>';
    html += '<span style="font-size:11px;color:var(--green,#55c070);margin-left:8px;">\u2714 Selected</span>';
  } else {
    html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;" onclick="traitToggleTemp(\'' + t.name.replace(/'/g,"\\'") + '\')" ' + (_traitTempSelections.length >= _traitMaxPicks ? 'disabled title="Maximum reached"' : '') + '>Select</button>';
  }
  html += '</div>';
  detail.innerHTML = html;
}

function traitToggleTemp(name) {
  if (_traitTempSelections.includes(name)) {
    _traitTempSelections = _traitTempSelections.filter(x => x !== name);
  } else {
    _traitTempSelections.push(name);
  }
  renderTraitMD();
  const t = TRAIT_PRESETS.find(x => x.name === name);
  const catColors = {'Virtue':'var(--green,#55c070)','Flaw':'var(--red)','Temperament':'var(--amber)','Drive':'var(--blue)','Quirk':'#a070d0','Warped':'#d050a0','Physical':'#c08850','Aberration':'#40c8a0','AnimalPhysical':'#c08850'};
  if (t) showTraitDetail(t, catColors[t.cat]);
}

// maxPicks needs to be accessible
var _traitMaxPicks = 3;

function acceptTraitSelections() {
  _traitTempSelections.forEach(name => {
    wzAddTraitCard(name);
  });
  _traitTempSelections = [];
  closeTraitPick();
}

// ── FEATURES ─────────────────────────────────────────────────
function closeFeatPick() { document.getElementById('feat-pick-overlay')?.classList.remove('open'); }

function renderFeatMD() {
  const list = document.getElementById('feat-md-list');
  if (!list) return;
  const q = (document.getElementById('feat-pick-search')?.value || '').toLowerCase();
  list.innerHTML = '';
  WZ_FEATURE_PRESETS.forEach(f => {
    if (q && !f.name.toLowerCase().includes(q) && !f.desc.toLowerCase().includes(q)) return;
    const has = wzState.features.find(x=>x.name===f.name);
    const item = document.createElement('div');
    item.className = 'md-item' + (has ? ' selected' : '') + (_mdFeatActive === f.name ? ' active' : '');
    item.innerHTML = f.name + '<span style="font-size:9px;color:var(--text3);margin-left:auto;">' + f.cost + '</span>' +
      (has ? '<span class="md-check">✦</span>' : '');
    item.onclick = () => { _mdFeatActive = f.name; renderFeatMD(); showFeatDetail(f); };
    item.ondblclick = () => { toggleFeat(f); };
    list.appendChild(item);
  });
}

function showFeatDetail(f) {
  const detail = document.getElementById('feat-md-detail');
  if (!detail) return;
  const has = wzState.features.find(x=>x.name===f.name);
  let html = mdImg(f);
  html += '<div class="md-detail-title">' + f.name + '</div>';
  html += '<div class="md-detail-subtitle">' + f.cost + ' Character Points</div>';
  html += '<div class="md-detail-body"><p>' + f.desc + '</p></div>';
  html += '<div class="md-action-row">';
  if (has) {
    html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;background:var(--red);" onclick="toggleFeat(WZ_FEATURE_PRESETS.find(x=>x.name===\'' + f.name.replace(/'/g,"\\'") + '\'))">Remove</button>';
  } else {
    html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;" onclick="toggleFeat(WZ_FEATURE_PRESETS.find(x=>x.name===\'' + f.name.replace(/'/g,"\\'") + '\'))">Take Feature (' + f.cost + ' CP)</button>';
  }
  html += '</div>';
  detail.innerHTML = html;
}

function toggleFeat(f) {
  const has = wzState.features.find(x=>x.name===f.name);
  if (has) {
    wzState.features = wzState.features.filter(x=>x.name!==f.name);
    wzState.cpSpent -= f.cost;
    wzUpdateCPDisplay();
  } else {
    if (!wzSpend(f.cost)) return;
    wzState.features.push({name:f.name, cost:f.cost, desc:f.desc});
  }
  closeFeatPick();
  buildSpendPanel('features');
}

// ── SKILLS ───────────────────────────────────────────────────
let _skillTempChanges = {}; // name → level (basic/proficient/mastery/none)
function closeSkillPick() { document.getElementById('skill-pick-overlay')?.classList.remove('open'); }

function renderSkillMD() {
  const list = document.getElementById('skill-md-list');
  if (!list) return;
  const q = (document.getElementById('skill-pick-search')?.value || '').toLowerCase();
  list.innerHTML = '';

  const cats = {};
  SKILL_PRESETS.forEach(s => { const c = s.cat||'General'; if(!cats[c]) cats[c]=[]; cats[c].push(s); });

  Object.keys(cats).forEach(cat => {
    const skills = cats[cat].filter(s => !q || s.name.toLowerCase().includes(q) || (s.desc||'').toLowerCase().includes(q));
    if (!skills.length) return;
    const hdr = document.createElement('div');
    hdr.className = 'md-cat-header';
    hdr.textContent = cat;
    list.appendChild(hdr);
    skills.forEach(s => {
      const level = _skillTempChanges[s.name] || 'none';
      const item = document.createElement('div');
      item.className = 'md-item' + (level !== 'none' ? ' selected' : '') + (_mdSkillActive === s.name ? ' active' : '');
      const levelLabel = level === 'mastery' ? '\u2726\u2726\u2726' : level === 'proficient' ? '\u2726\u2726' : level === 'basic' ? '\u2726' : '';
      item.innerHTML = s.name + (levelLabel ? '<span class="md-check">' + levelLabel + '</span>' : '');
      item.onclick = () => { _mdSkillActive = s.name; renderSkillMD(); showSkillDetail(s); };
      list.appendChild(item);
    });
  });

  // Update accept count in header
  const changedCount = Object.values(_skillTempChanges).filter(v => v !== 'none').length;
  const skillCountEl = document.getElementById('skill-accept-count');
  if (skillCountEl) skillCountEl.textContent = changedCount + ' skill' + (changedCount !== 1 ? 's' : '');
}

function showSkillDetail(s) {
  const detail = document.getElementById('skill-md-detail');
  if (!detail) return;
  const level = _skillTempChanges[s.name] || 'none';
  const isFree = wzState.skills.find(sk => sk.name === s.name && sk.source === 'Background (free)');

  let html = mdImg(s);
  html += '<div class="md-detail-title">' + s.name + '</div>';
  html += '<div class="md-detail-subtitle">' + (s.cat||'General') + '</div>';
  html += '<div class="md-detail-body"><p>' + (s.desc||'') + '</p></div>';
  if (isFree) html += '<div style="margin-top:8px;font-size:11px;color:var(--green,#55c070);">\u2726 Granted by background</div>';
  html += '<div class="md-action-row" style="flex-direction:column;align-items:stretch;gap:6px;">';
  html += '<div class="skill-levels" style="width:100%;">';
  const levels = [
    {key:'none', label:'\u2014 None', cls:'active-none', cost:0},
    {key:'basic', label:'\u2726 Basic (2 CP)', cls:'active-prof', cost:2},
    {key:'proficient', label:'\u2726\u2726 Proficient (5 CP)', cls:'active-prof', cost:5},
    {key:'mastery', label:'\u2726\u2726\u2726 Mastery (10 CP)', cls:'active-mastery', cost:10},
  ];
  levels.forEach(l => {
    const isActive = level === l.key;
    html += '<button class="skill-lvl-btn' + (isActive ? ' ' + l.cls : '') + '" onclick="setSkillTemp(\'' + s.name.replace(/'/g,"\\'") + '\',\'' + l.key + '\')" ' + (isFree && l.key === 'none' ? 'disabled' : '') + '>' + l.label + '</button>';
  });
  html += '</div></div>';
  detail.innerHTML = html;
}

function setSkillTemp(name, level) {
  if (level === 'none') {
    delete _skillTempChanges[name];
  } else {
    _skillTempChanges[name] = level;
  }
  renderSkillMD();
  const s = SKILL_PRESETS.find(x => x.name === name);
  if (s) showSkillDetail(s);
}

function acceptSkillSelections() {
  // Refund all existing non-free skills
  wzState.skills = wzState.skills.filter(sk => {
    if (sk.source === 'Background (free)') return true;
    const cost = sk.prof === 'mastery' ? 10 : sk.prof === 'proficient' ? 5 : 2;
    wzState.cpSpent -= cost;
    return false;
  });
  wzUpdateCPDisplay();

  // Add new selections
  Object.entries(_skillTempChanges).forEach(([name, level]) => {
    if (level === 'none') return;
    const existing = wzState.skills.find(sk => sk.name === name && sk.source === 'Background (free)');
    if (existing) return; // don't duplicate free skills
    const cost = level === 'mastery' ? 10 : level === 'proficient' ? 5 : 2;
    if (!wzSpend(cost)) return;
    wzState.skills.push({ name, prof: level, source: 'Character Creation' });
  });

  closeSkillPick();
  refreshSkillWzPanel();
}

function refreshSkillWzPanel() {
  const lp = document.getElementById('wz-step4-panels');
  if (lp) buildWizardSkillsPanel(lp);
  else {
    const sp = document.getElementById('wz-panel-skills');
    if (sp) buildWizardSkillsPanel(sp);
  }
}

// ── LANGUAGES ────────────────────────────────────────────────
let _langTempSelections = new Set();
function closeLangPick() { document.getElementById('lang-pick-overlay')?.classList.remove('open'); }

function renderLangMD() {
  const list = document.getElementById('lang-md-list');
  if (!list) return;
  const q = (document.getElementById('lang-pick-search')?.value || '').toLowerCase();
  list.innerHTML = '';
  LANGUAGE_LIST.forEach(lang => {
    if (q && !lang.toLowerCase().includes(q)) return;
    const has = _langTempSelections.has(lang);
    const item = document.createElement('div');
    item.className = 'md-item' + (has ? ' selected' : '') + (_mdLangActive === lang ? ' active' : '');
    if (has) item.style.opacity = '0.5';
    item.innerHTML = lang + (has ? '<span class="md-check">\u2726</span>' : '');
    item.onclick = () => {
      _mdLangActive = lang;
      renderLangMD();
      showLangDetail(lang);
    };
    list.appendChild(item);
  });

  // Update accept count in header
  const langCountEl = document.getElementById('lang-accept-count');
  if (langCountEl) langCountEl.textContent = _langTempSelections.size + ' language' + (_langTempSelections.size !== 1 ? 's' : '');
}

function showLangDetail(lang) {
  const detail = document.getElementById('lang-md-detail');
  if (!detail) return;
  const has = _langTempSelections.has(lang);
  let html = '<div class="md-detail-title">' + lang + '</div>';
  html += '<div class="md-detail-subtitle">Language \u00b7 3 CP</div>';
  html += '<div class="md-detail-body"><p>Learn to speak and understand ' + lang + '.</p></div>';
  html += '<div class="md-action-row">';
  if (has) {
    html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;background:var(--red);" onclick="langToggle(\'' + lang.replace(/'/g,"\\'") + '\')">Remove</button>';
    html += '<span style="font-size:11px;color:var(--green,#55c070);margin-left:8px;">\u2714 Selected</span>';
  } else {
    html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;" onclick="langToggle(\'' + lang.replace(/'/g,"\\'") + '\')">Learn (3 CP)</button>';
  }
  html += '</div>';
  detail.innerHTML = html;
}

function langToggle(lang) {
  if (_langTempSelections.has(lang)) _langTempSelections.delete(lang);
  else _langTempSelections.add(lang);
  renderLangMD();
  showLangDetail(lang);
}

function acceptLangSelections() {
  // Refund all existing languages
  if (wzState.wzLanguages) {
    wzState.cpSpent -= wzState.wzLanguages.length * LANGUAGE_CP;
  }
  wzUpdateCPDisplay();
  // Apply new selections
  wzState.wzLanguages = [..._langTempSelections];
  wzState.wzLanguages.forEach(() => {
    wzState.cpSpent += LANGUAGE_CP;
  });
  wzUpdateCPDisplay();
  closeLangPick();
  refreshSkillWzPanel();
}

// ── WORDS OF POWER ───────────────────────────────────────────
let _mdWopActive = null;
let _wopTempSelections = new Set();
function closeWopPick() { document.getElementById('wop-pick-overlay')?.classList.remove('open'); }

function renderWopMD() {
  const list = document.getElementById('wop-md-list');
  if (!list) return;
  list.innerHTML = '';
  const wopLib = (typeof WOP_LIBRARY !== 'undefined') ? WOP_LIBRARY : [];
  wopLib.forEach(w => {
    const has = _wopTempSelections.has(w.word);
    const item = document.createElement('div');
    item.className = 'md-item' + (has ? ' selected' : '') + (_mdWopActive === w.word ? ' active' : '');
    if (has) item.style.opacity = '0.5';
    item.innerHTML = w.english + (has ? '<span class="md-check">\u2726</span>' : '');
    item.onclick = () => {
      _mdWopActive = w.word;
      renderWopMD();
      showWopDetail(w);
    };
    list.appendChild(item);
  });

  // Update accept count in header
  const wopCountEl = document.getElementById('wop-accept-count');
  if (wopCountEl) wopCountEl.textContent = _wopTempSelections.size + ' Word' + (_wopTempSelections.size !== 1 ? 's' : '');
}

function showWopDetail(w) {
  const detail = document.getElementById('wop-md-detail');
  if (!detail) return;
  const has = _wopTempSelections.has(w.word);
  let html = mdImg(w);
  html += '<div class="md-detail-title">' + w.english + '</div>';
  html += '<div class="md-detail-subtitle">' + w.word + ' \u00b7 ' + WZ_WORD_COST + ' CP</div>';
  html += '<div class="md-detail-body"><p>' + (w.domain || w.desc || '') + '</p></div>';
  html += '<div class="md-action-row">';
  if (has) {
    html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;background:var(--red);" onclick="wopToggle(\'' + w.word.replace(/'/g,"\\'") + '\')">Remove</button>';
    html += '<span style="font-size:11px;color:var(--green,#55c070);margin-left:8px;">\u2714 Selected</span>';
  } else {
    html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;" onclick="wopToggle(\'' + w.word.replace(/'/g,"\\'") + '\')">Learn (' + WZ_WORD_COST + ' CP)</button>';
  }
  html += '</div>';
  detail.innerHTML = html;
}

function wopToggle(word) {
  if (_wopTempSelections.has(word)) _wopTempSelections.delete(word);
  else _wopTempSelections.add(word);
  renderWopMD();
  const w = (typeof WOP_LIBRARY !== 'undefined') ? WOP_LIBRARY.find(x => x.word === word) : null;
  if (w) showWopDetail(w);
}

function acceptWopSelections() {
  // Refund existing WoP
  if (wzState.wordsOfPower) {
    wzState.cpSpent -= wzState.wordsOfPower.length * WZ_WORD_COST;
  }
  wzUpdateCPDisplay();
  wzState.wordsOfPower = [..._wopTempSelections];
  // Spend for new ones
  const needed = wzState.wordsOfPower.length * WZ_WORD_COST;
  wzState.cpSpent += needed;
  wzUpdateCPDisplay();
  closeWopPick();
  const p6 = document.getElementById('wz-step6-panels');
  if (p6) buildMagicPanel(p6);
  else { const sp = document.getElementById('wz-panel-magic'); if(sp) buildMagicPanel(sp); }
}

// ── WEAPON SKILLS (categorised by weapon type) ──────────────
let _mdWpnActive = null;
let _wpnTempChanges = {}; // weaponName → { prof: 'basic'|'proficient'|'mastery' }

function closeWeaponSkillPick() { document.getElementById('wpnskill-pick-overlay')?.classList.remove('open'); }

function renderWeaponSkillMD() {
  const list = document.getElementById('wpnskill-md-list');
  if (!list) return;
  const q = (document.getElementById('wpnskill-pick-search')?.value || '').toLowerCase();
  list.innerHTML = '';

  const weapons = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY : [];
  
  // Group by category
  const cats = {};
  const catOrder = ['Swords','Axes','Maces & Hammers','Polearms','Daggers & Small','Ranged','Firearms','Unarmed','Other'];
  weapons.forEach(w => {
    const cat = w.weaponCat || 'Other';
    if (!cats[cat]) cats[cat] = [];
    cats[cat].push(w);
  });

  catOrder.forEach(cat => {
    const items = (cats[cat] || []).filter(w => !q || w.name.toLowerCase().includes(q));
    if (!items.length) return;
    const hdr = document.createElement('div');
    hdr.className = 'md-cat-header';
    hdr.textContent = cat;
    list.appendChild(hdr);
    items.forEach(w => {
      const level = _wpnTempChanges[w.name] || 'none';
      const item = document.createElement('div');
      item.className = 'md-item' + (level !== 'none' ? ' selected' : '') + (_mdWpnActive === w.name ? ' active' : '');
      const isFree = wzState.weaponSkills && wzState.weaponSkills.find(ws => ws.name === w.name && ws.source === 'Background (free)');
      const levelIcon = level === 'mastery' ? '\u2726\u2726\u2726' : level === 'proficient' ? '\u2726\u2726' : level === 'basic' ? '\u2726' : '';
      item.innerHTML = '<span style="flex:1;">' + w.name + '</span>' +
        '<span style="font-size:9px;color:var(--text3);margin:0 4px;">' + w.damage + '</span>' +
        (isFree ? '<span style="font-size:8px;color:var(--green);">BG</span>' : '') +
        (levelIcon ? '<span class="md-check">' + levelIcon + '</span>' : '');
      item.onclick = () => { _mdWpnActive = w.name; renderWeaponSkillMD(); showWpnDetail(w); };
      list.appendChild(item);
    });
  });

  // Update count in header
  const count = Object.values(_wpnTempChanges).filter(v => v && v !== 'none').length;
  const countEl = document.getElementById('wpn-accept-count');
  if (countEl) countEl.textContent = count + ' weapon' + (count !== 1 ? 's' : '');
}

function showWpnDetail(w) {
  const detail = document.getElementById('wpnskill-md-detail');
  if (!detail) return;
  const level = _wpnTempChanges[w.name] || 'none';
  const isFree = wzState.weaponSkills && wzState.weaponSkills.find(ws => ws.name === w.name && ws.source === 'Background (free)');

  let html = mdImg(w);
  html += '<div class="md-detail-title">' + w.name + '</div>';
  html += '<div class="md-detail-subtitle">' + (w.weaponCat||'Weapon') + ' \u00b7 ' + w.damage + ' \u00b7 Speed ' + w.attackSpeed + '</div>';
  html += '<div class="md-detail-body">';
  html += '<p>' + (w.desc||'') + '</p>';
  // Traits
  if (w.traits && w.traits.length) {
    html += '<div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:4px;">';
    w.traits.forEach(t => {
      const desc = (typeof TRAIT_LOOKUP !== 'undefined' && TRAIT_LOOKUP[t]) ? TRAIT_LOOKUP[t] : '';
      html += '<span title="' + desc.replace(/"/g,'&quot;') + '" style="font-size:10px;padding:2px 6px;border:1px solid var(--border);border-radius:3px;color:var(--text3);">' + t + '</span>';
    });
    html += '</div>';
  }
  // Proficiency & Mastery abilities
  if (w.proficiency) html += '<div style="margin-top:8px;font-size:11px;"><span style="color:var(--green);">\u2726 Proficiency:</span> ' + w.proficiency + '</div>';
  if (w.mastery) html += '<div style="font-size:11px;"><span style="color:var(--red);">\u2726\u2726 Mastery:</span> ' + w.mastery + '</div>';
  html += '</div>';

  if (isFree) html += '<div style="margin-top:8px;font-size:11px;color:var(--green);">\u2726 Granted by background</div>';

  // Proficiency level buttons
  html += '<div class="md-action-row" style="flex-direction:column;align-items:stretch;gap:6px;">';
  html += '<div class="skill-levels" style="width:100%;">';
  const levels = [
    {key:'none', label:'\u2014 None', cls:'active-none', cost:0},
    {key:'basic', label:'\u2726 Basic (3 CP)', cls:'active-prof', cost:3},
    {key:'proficient', label:'\u2726\u2726 Proficient (5 CP)', cls:'active-prof', cost:5},
    {key:'mastery', label:'\u2726\u2726\u2726 Mastery (15 CP)', cls:'active-mastery', cost:15},
  ];
  levels.forEach(l => {
    const isActive = level === l.key;
    html += '<button class="skill-lvl-btn' + (isActive ? ' ' + l.cls : '') + '" onclick="setWpnTemp(\'' + w.name.replace(/'/g,"\\'") + '\',\'' + l.key + '\')" ' + (isFree && l.key === 'none' ? 'disabled' : '') + '>' + l.label + '</button>';
  });
  html += '</div></div>';
  detail.innerHTML = html;
}

function setWpnTemp(name, level) {
  if (level === 'none') delete _wpnTempChanges[name];
  else _wpnTempChanges[name] = level;
  renderWeaponSkillMD();
  const w = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY.find(x => x.name === name) : null;
  if (w) showWpnDetail(w);
}

function acceptWpnSelections() {
  // Refund existing non-free weapon skills
  (wzState.weaponSkills || []).forEach(ws => {
    if (ws.source === 'Background (free)') return;
    const cost = ws.prof === 'mastery' ? 15 : ws.prof === 'proficient' ? 5 : 3;
    wzState.cpSpent -= cost;
  });
  wzUpdateCPDisplay();

  // Keep background free skills, replace the rest
  wzState.weaponSkills = wzState.weaponSkills.filter(ws => ws.source === 'Background (free)');

  Object.entries(_wpnTempChanges).forEach(([name, level]) => {
    if (!level || level === 'none') return;
    const existing = wzState.weaponSkills.find(ws => ws.name === name && ws.source === 'Background (free)');
    if (existing) return;
    const cost = level === 'mastery' ? 15 : level === 'proficient' ? 5 : 3;
    if (!wzSpend(cost)) return;
    wzState.weaponSkills.push({ name, prof: level, source: 'Character Creation' });
  });

  closeWeaponSkillPick();
  const p7 = document.getElementById('wz-step7-panels');
  if (p7) buildArmourPanel(p7);
  else buildSpendPanel('armour');
}

// ── SPELLS (Master-Detail) ───────────────────────────────────

const SPELL_TIER_CP = { 'Tier 1':3, 'Tier 2':5, 'Tier 3':8, 'Tier 4':12, 'Tier 5':16 };
let _mdSpellActive = null;
let _spellTempSelections = new Set();

function closeSpellMD() { document.getElementById('spell-md-overlay')?.classList.remove('open'); }

function renderSpellMD() {
  const list = document.getElementById('spell-md-list');
  if (!list) return;
  const q = (document.getElementById('spell-md-search')?.value || '').toLowerCase();
  list.innerHTML = '';

  const tiers = ['Tier 1','Tier 2','Tier 3','Tier 4','Tier 5'];
  tiers.forEach(tier => {
    const spells = SPELL_LIBRARY.filter(s => s.tier === tier &&
      (!q || s.name.toLowerCase().includes(q) || (s.desc||'').toLowerCase().includes(q) || s.school.toLowerCase().includes(q)));
    if (!spells.length) return;
    const hdr = document.createElement('div');
    hdr.className = 'md-cat-header';
    hdr.textContent = tier;
    list.appendChild(hdr);
    spells.forEach(s => {
      const has = _spellTempSelections.has(s.name);
      const item = document.createElement('div');
      item.className = 'md-item' + (has ? ' selected' : '') + (_mdSpellActive === s.name ? ' active' : '');
      item.innerHTML = s.name + '<span class="li-sub" style="margin-left:auto;font-size:9px;">' + s.manaCast + 'm</span>' +
        (has ? '<span class="md-check">\u2726</span>' : '');
      item.onclick = () => { _mdSpellActive = s.name; renderSpellMD(); showSpellMDDetail(s); };
      list.appendChild(item);
    });
  });

  // Update count
  const countEl = document.getElementById('spell-md-count');
  if (countEl) countEl.textContent = _spellTempSelections.size + ' spell' + (_spellTempSelections.size !== 1 ? 's' : '');
}

function showSpellMDDetail(s) {
  const detail = document.getElementById('spell-md-detail');
  if (!detail) return;
  const has = _spellTempSelections.has(s.name);
  let html = mdImg(s);
  html += '<div class="md-detail-title">' + s.name + '</div>';
  html += '<div class="md-detail-subtitle">' + s.tier + ' \u00b7 ' + s.school + ' \u00b7 ' + s.cast + '</div>';
  html += '<div class="md-detail-body">';
  html += '<p>' + (s.desc||'') + '</p>';
  html += '<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:8px;font-size:11px;">';
  html += '<span style="color:var(--accent2);font-weight:700;">' + (SPELL_TIER_CP[s.tier]||3) + ' CP</span>';
  html += '<span style="color:var(--blue);">' + s.manaCast + ' mana</span>';
  if (s.ongoing) html += '<span style="color:var(--amber);">+' + s.manaPerTurn + '/turn</span>';
  if (s.power) html += '<span style="color:var(--red);">Power: ' + s.power + '</span>';
  if (s.rangem) html += '<span>Range: ' + s.rangem + 'm</span>';
  html += '</div>';
  if (s.words && s.words.length) html += '<div style="margin-top:6px;font-size:11px;color:#5577aa;">Words: ' + s.words.join(', ') + '</div>';
  if (s.reagents) html += '<div style="margin-top:3px;font-size:11px;color:#557755;">Reagent: ' + s.reagents + '</div>';
  html += '</div>';
  html += '<div class="md-action-row">';
  if (has) {
    html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;background:var(--red);" onclick="spellToggle(\'' + s.name.replace(/'/g,"\\'") + '\')">Remove</button>';
    html += '<span style="font-size:11px;color:var(--green,#55c070);margin-left:8px;">\u2714 Learned</span>';
  } else {
    html += '<button class="screen-btn" style="width:auto;padding:8px 20px;font-size:11px;" onclick="spellToggle(\'' + s.name.replace(/'/g,"\\'") + '\')">Learn Spell (' + (SPELL_TIER_CP[s.tier]||3) + ' CP)</button>';
  }
  html += '</div>';
  detail.innerHTML = html;
}

function spellToggle(name) {
  if (_spellTempSelections.has(name)) _spellTempSelections.delete(name);
  else _spellTempSelections.add(name);
  renderSpellMD();
  const s = SPELL_LIBRARY.find(x => x.name === name);
  if (s) showSpellMDDetail(s);
}

function acceptSpellSelections() {
  // Refund existing spell CP
  (wzState.spells || []).forEach(sp => {
    const cost = SPELL_TIER_CP[sp.level] || 3;
    wzState.cpSpent -= cost;
  });
  wzUpdateCPDisplay();

  // Build new spell list and spend CP
  wzState.spells = [];
  _spellTempSelections.forEach(name => {
    const s = SPELL_LIBRARY.find(x => x.name === name);
    if (!s) return;
    const cost = SPELL_TIER_CP[s.tier] || 3;
    if (!wzSpend(cost)) return;
    wzState.spells.push({
      name: s.name, level: s.tier, school: s.school, manaCast: s.manaCast,
      manaPerTurn: s.manaPerTurn, ongoing: s.ongoing
    });
  });
  closeSpellMD();
  const p6 = document.getElementById('wz-step6-panels');
  if (p6) buildMagicPanel(p6);
  else { const sp6 = document.getElementById('wz-panel-magic'); if(sp6) buildMagicPanel(sp6); }
}
