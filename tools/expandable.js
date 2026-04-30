

// ── Render a selected item as an expandable card ──────────────
function wzSelectedCard(id, name, meta, desc, onRemove, grantsHtml, startOpen, extraClass) {
  if (startOpen === undefined) startOpen = true;
  return '<div class="wz-selected-card' + (startOpen ? ' open' : '') + (extraClass ? ' ' + extraClass : '') + '" id="wz-sel-' + id + '">' +
    '<div class="wz-selected-head" onclick="this.parentElement.classList.toggle(\'open\')">' +
      '<span class="wz-selected-arrow">▼</span>' +
      '<span class="wz-selected-name">' + name + '</span>' +
      (meta ? '<span class="wz-selected-meta">' + meta + '</span>' : '') +
      (onRemove ? '<button class="wz-selected-remove" onclick="event.stopPropagation();' + onRemove + '">✕</button>' : '') +
    '</div>' +
    '<div class="wz-selected-body">' +
      (desc ? '<p>' + desc + '</p>' : '') +
      (grantsHtml || '') +
    '</div>' +
  '</div>';
}


function wzExpSelectKin(speciesName, kinName) {
  wzState.animalKin = kinName;
  if (typeof wzApplySpeciesGrants === 'function') wzApplySpeciesGrants(speciesName);
  // Re-render the card — panel closes automatically since it's inline
  if (typeof wzRenderSpeciesCard === 'function') wzRenderSpeciesCard();
  // Hide the kin panel after selection
  var panel = document.getElementById('kin-panel-inner');
  if (panel) panel.style.cssText = 'display:none!important;margin-top:4px;border:1px solid var(--border);border-radius:6px;overflow:hidden';
}

// ── Render species selection as expandable card ───────────────
function wzRenderSpeciesCard() {
  const el = document.getElementById('wz-species-selected');
  if (!el) return;
  if (!wzState.species) { el.innerHTML = ''; return; }
  const s = WZ_SPECIES.find(x => x.name === wzState.species);
  if (!s) { el.innerHTML = ''; return; }
  
  let grants = '';
  if (s.forcedTraits && s.forcedTraits.length) {
    grants += '<div class="wz-selected-grants"><div class="wz-selected-grants-title">Racial Traits</div>';
    s.forcedTraits.forEach(t => {
      grants += '<div style="padding:4px 0;border-bottom:1px solid var(--border);">' +
        '<div style="font-size:12px;font-weight:700;color:var(--text);">' + t.name + '</div>' +
        '<div style="font-size:11px;color:var(--text3);">' + (t.desc||'') + '</div></div>';
    });
    grants += '</div>';
  }
  if (s.cpBonus) {
    grants += '<div style="margin-top:6px;font-size:11px;color:var(--green);">+' + s.cpBonus + ' bonus Character Points</div>';
  }
  
  // Build animalKin toggle button if species has kin
  if (s.animalKin && s.animalKin.length) {
    var kinSel = wzState.animalKin;
    grants += '<div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border);">';
    // Show selected kin or prompt to choose
    if (kinSel) {
      grants += '<div style="font-size:11px;color:var(--text3);margin-bottom:6px;">Animal Kin: <strong style="color:var(--text);">' + kinSel + '</strong></div>';
    }
    grants += '<button class="wz-toggle-btn" style="width:100%;" onclick="(function(btn){var panel=document.getElementById(\'kin-panel-inner\');var isOpen=panel.style.cssText.indexOf(\'display: block\')>=0||panel.style.display===\'block\';panel.style.cssText=isOpen?\'display:none!important;margin-top:4px;border:1px solid var(--border);border-radius:6px;overflow:hidden\':\'display:block;margin-top:4px;border:1px solid var(--border);border-radius:6px;overflow:hidden\';btn.classList.toggle(\'open\',!isOpen);})(this)"><span class="toggle-arrow">▼</span> ' + (kinSel ? 'Change Animal Kin' : 'Choose Animal Kin') + '</button>';
    grants += '<div id="kin-panel-inner" style="display:none!important;margin-top:4px;border:1px solid var(--border);border-radius:6px;overflow:hidden;">';
    s.animalKin.forEach(function(k) {
      var isKinSel = wzState.animalKin === k.name;
      grants += '<div style="display:flex;align-items:center;gap:8px;padding:9px 12px;cursor:pointer;border-bottom:1px solid var(--border);background:' + (isKinSel ? 'rgba(160,120,32,0.12)' : 'transparent') + ';" onclick="wzExpSelectKin(\'' + s.name.replace(/'/g,"\\'") + '\',\'' + k.name.replace(/'/g,"\\'") + '\')">';
      grants += '<div style="flex:1;font-size:13px;font-weight:700;color:var(--text);">' + k.name + '</div>';
      if (isKinSel) grants += '<span style="color:var(--accent);font-size:12px;">✦</span>';
      grants += '</div>';
    });
    grants += '</div>';
    grants += '</div>';
  }

  var kinLabel = wzState.animalKin ? ' \u2014 ' + wzState.animalKin : '';
  el.innerHTML = wzSelectedCard('species', s.name + kinLabel, s.extra || '', (s.lore||'').substring(0,400), 
    "wzExpSelectSpecies('')", grants);
}

// ── Render background selection as expandable card ────────────
function wzRenderBgCard() {
  const el = document.getElementById('wz-bg-selected');
  if (!el) return;
  if (!wzState.background) { el.innerHTML = ''; return; }
  const allBgs = typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined' ? [...WZ_BACKGROUNDS, ...WZ_ANIMAL_BACKGROUNDS] : [...WZ_BACKGROUNDS];
  const b = allBgs.find(x => x.name === wzState.background);
  if (!b) { el.innerHTML = ''; return; }
  
  let grants = '';
  const skills = (b.skills || []).join(', ');
  if (skills) grants += '<div style="margin-top:4px;font-size:11px;"><span style="color:var(--text3);">Skills:</span> <span style="color:var(--green);">' + skills + '</span></div>';
  if (b.grants) {
    if (b.grants.armourProfs && b.grants.armourProfs.length) {
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Armour:</span> <span style="color:var(--green);">' + b.grants.armourProfs.join(', ') + '</span></div>';
    }
    if (b.grants.armourChoices > 0) {
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Armour (free choice):</span> <span style="color:var(--green);">Choose ' + b.grants.armourChoices + ' proficiency in Combat tab</span></div>';
    }
    if (b.grants.freeWeaponSkills && b.grants.freeWeaponSkills.length) {
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Weapon skills:</span> <span style="color:var(--green);">' + b.grants.freeWeaponSkills.map(w=>w.name||w).join(', ') + '</span></div>';
    }
    if (b.grants.weaponChoices > 0) {
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Weapon (free choice):</span> <span style="color:var(--green);">Choose ' + b.grants.weaponChoices + ' in Combat tab</span></div>';
    }
    if (b.grants.languages && b.grants.languages.length) {
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Languages:</span> <span style="color:var(--blue,#4a9ac0);">' + b.grants.languages.join(', ') + '</span></div>';
    }
    if (b.grants.freeSpells && b.grants.freeSpells.length) {
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Spells:</span> <span style="color:var(--purple,#9b59b6);">' + b.grants.freeSpells.map(s=>s.name).join(', ') + '</span></div>';
    }
    if (b.grants.attrBonus && Object.keys(b.grants.attrBonus).length) {
      const attrStr = Object.entries(b.grants.attrBonus).map(([k,v])=>(v>0?'+':'')+v+' '+k.charAt(0).toUpperCase()+k.slice(1)).join(', ');
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Attribute:</span> <span style="color:var(--green);">' + attrStr + '</span></div>';
    }
    if (b.grants.combatBonus && Object.keys(b.grants.combatBonus).length) {
      const labels = {spellpower:'Spell Power',manaregen:'Mana Regen',initiative:'Initiative'};
      const cbStr = Object.entries(b.grants.combatBonus).map(([k,v])=>'+'+v+' '+(labels[k]||k)).join(', ');
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Combat:</span> <span style="color:var(--green);">' + cbStr + '</span></div>';
    }
    if (b.grants.percBonus && b.grants.percBonus.arcane > 0) {
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Arcane Sense:</span> <span style="color:var(--green);">+' + b.grants.percBonus.arcane + '</span></div>';
    }
    if (b.grants.totalManaBonus > 0) {
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Total Mana:</span> <span style="color:var(--green);">+' + b.grants.totalManaBonus + '</span></div>';
    }
    if (b.grants.startingWealth) {
      grants += '<div style="font-size:11px;"><span style="color:var(--text3);">Starting gold:</span> <span style="color:var(--text);">' + b.grants.startingWealth + ' gp</span></div>';
    }
  }
  
  // Pending free choices alert — shown prominently if there are unfilled picks
  const weaponPending = (wzState.bgWeaponChoices || 0) - (wzState.bgWeaponPicks || []).length;
  const armourPending = (wzState.bgArmourChoices || 0) - (wzState.bgArmourPicks || []).length;
  let pendingAlert = '';
  if (weaponPending > 0 || armourPending > 0) {
    const items = [];
    if (weaponPending > 0) items.push(weaponPending + ' weapon proficiencie' + (weaponPending > 1 ? 's' : 'y'));
    if (armourPending > 0) items.push(armourPending + ' armour proficiencie' + (armourPending > 1 ? 's' : 'y'));
    pendingAlert = '<div style="margin-top:8px;padding:8px 12px;border:1px solid var(--gold);border-radius:6px;' +
      'background:rgba(200,150,44,0.08);display:flex;align-items:center;gap:8px;">' +
      '<span style="font-size:16px;">✦</span>' +
      '<div style="flex:1;">' +
        '<div style="font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--gold);">Free choices pending</div>' +
        '<div style="font-size:11px;color:var(--ink-2);margin-top:2px;">Choose ' + items.join(' and ') + ' on the Combat & Weapons tab (tab 7).</div>' +
      '</div>' +
      '<button onclick="wzGoToStep(7)" style="padding:5px 12px;font-family:Cinzel,serif;font-size:10px;font-weight:700;border:1px solid var(--gold);border-radius:4px;background:rgba(200,150,44,0.1);color:var(--gold);cursor:pointer;">Go →</button>' +
    '</div>';
  }

  const subtitle = b._isCustom ? (b._isVocation ? '✦ Custom Vocation' : '✦ Custom Background') : (b.type || '');
  el.innerHTML = wzSelectedCard('bg', b.name, subtitle, (b.feature||'').substring(0,300), 
    "wzExpSelectBg('')", grants) + pendingAlert;
}

// js/expandable.js — Inline expandable panels for wizard (replaces popups)
// Each panel is rendered inline below the toggle button instead of as an overlay.

// ── Generic toggle system ─────────────────────────────────────
function wzToggleExpPanel(panelId) {
  const panel = document.getElementById(panelId);
  const btn = document.getElementById(panelId + '-btn');
  if (!panel) return;
  const isOpen = panel.classList.contains('open');
  // Close all other expandable panels first
  document.querySelectorAll('.wz-expandable.open').forEach(p => {
    if (p.id !== panelId) {
      p.classList.remove('open');
      const otherBtn = document.getElementById(p.id + '-btn');
      if (otherBtn) otherBtn.classList.remove('open');
    }
  });
  panel.classList.toggle('open', !isOpen);
  if (btn) btn.classList.toggle('open', !isOpen);
  // Scroll the panel into view on mobile
  if (!isOpen) setTimeout(() => panel.scrollIntoView({ behavior:'smooth', block:'nearest' }), 100);
}

function wzCloseExpPanel(panelId) {
  const panel = document.getElementById(panelId);
  const btn = document.getElementById(panelId + '-btn');
  if (panel) panel.classList.remove('open');
  if (btn) btn.classList.remove('open');
}

// ── Species picker (inline) ───────────────────────────────────
function wzBuildSpeciesExp(containerId) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const species = (typeof WZ_SPECIES !== 'undefined') ? WZ_SPECIES : [];
  let html = '';
  species.forEach(s => {
    const selected = wzState.species === s.name;
    const imgSrc = s.img ? 'img/' + s.img : '';
    html += '<div class="wz-exp-item-wrap">';
    html += '<div class="wz-exp-item' + (selected ? ' selected' : '') + '" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">';
    html += '<div class="wz-exp-item-check">' + (selected ? '✦' : '') + '</div>';
    html += '<div style="flex:1;">';
    html += '<div class="wz-exp-item-name">' + s.name + '</div>';
    html += '<div class="wz-exp-item-meta">' + (s.extra || '') + '</div>';
    html += '</div>';
    if (s.cpBonus) html += '<div class="wz-exp-item-meta" style="color:var(--green);">+' + s.cpBonus + ' CP</div>';
    html += '</div>';
    // Expandable detail section
    const detailDisplay = selected ? 'block' : 'none';
    html += '<div class="wz-exp-detail" style="display:' + detailDisplay + ';padding:12px 14px;border-bottom:1px solid var(--border);background:var(--vellum,#faf5eb);">';
    if (imgSrc) html += '<img src="' + imgSrc + '" style="max-width:160px;max-height:160px;border-radius:6px;margin-bottom:10px;float:right;margin-left:12px;" onerror="this.style.display=\'none\'">';
    html += '<p style="font-size:13px;color:var(--text2);line-height:1.6;margin-bottom:10px;">' + (s.lore || 'No description available.') + '</p>';
    if (s.forcedTraits && s.forcedTraits.length) {
      html += '<div style="margin-bottom:10px;"><div style="font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:4px;">Racial Traits</div>';
      s.forcedTraits.forEach(t => {
        html += '<div style="padding:4px 0;"><span style="font-weight:700;color:var(--text);">' + t.name + '</span> — <span style="color:var(--text3);">' + (t.desc||'') + '</span></div>';
      });
      html += '</div>';
    }
    html += '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpSelectSpecies(\'' + s.name.replace(/'/g,"\\'") + '\')">' + (selected ? '✦ Selected' : 'Select ' + s.name) + '</button>';
    // AnimalKin selection is handled inside the selected card (wzRenderSpeciesCard)
    html += '<div style="clear:both;"></div></div>';
    html += '</div>';
  });
  c.innerHTML = html;
}

function wzExpSelectSpecies(name) {
  if (!name) {
    // Deselect
    if (typeof wzRemoveSpeciesGrants === 'function') wzRemoveSpeciesGrants();
    wzState.species = '';
    wzState.animalKin = '';
    wzRenderSpeciesCard();
    wzBuildSpeciesExp('exp-species-panel');
    return;
  }
  if (typeof wzSelectSpecies === 'function') wzSelectSpecies(name, true);
  else { wzState.species = name; }
  // Rebuild the panel to update selection
  wzBuildSpeciesExp('exp-species-panel');
  // Update the selected display
  wzRenderSpeciesCard();
  // Close the panel — kin selection happens inside the selected card
  wzCloseExpPanel('exp-species');
}

// ── Background picker (inline) ────────────────────────────────
function wzBuildBgExp(containerId) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const allBgs = (typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined') ? [...WZ_BACKGROUNDS, ...WZ_ANIMAL_BACKGROUNDS] : [...WZ_BACKGROUNDS];
  const q = document.getElementById('exp-bg-search')?.value?.toLowerCase() || '';
  const filtered = q ? allBgs.filter(b => b.name.toLowerCase().includes(q) || (b.feature||'').toLowerCase().includes(q)) : allBgs;
  
  let html = '';
  filtered.forEach(b => {
    const selected = wzState.background === b.name;
    const skills = (b.skills || []).join(', ');
    html += '<div class="wz-exp-item-wrap">';
    html += '<div class="wz-exp-item' + (selected ? ' selected' : '') + '" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">';
    html += '<div class="wz-exp-item-check">' + (selected ? '✦' : '') + '</div>';
    html += '<div style="flex:1;">';
    html += '<div class="wz-exp-item-name">' + b.name + (b._isCustom ? ' <span style="font-size:9px;color:var(--accent);font-family:Cinzel,serif;letter-spacing:0.5px;">✦ CUSTOM</span>' : '') + '</div>';
    if (skills) html += '<div class="wz-exp-item-meta">' + skills + '</div>';
    html += '</div>';
    html += '</div>';
    // Detail section
    const bgDet = selected ? 'block' : 'none';
    html += '<div class="wz-exp-detail" style="display:' + bgDet + ';padding:12px 14px;border-bottom:1px solid var(--border);background:var(--vellum,#faf5eb);">';
    html += '<p style="font-size:13px;color:var(--text2);line-height:1.6;margin-bottom:10px;">' + (b.feature || 'No description.') + '</p>';
    if (skills) html += '<div style="font-size:12px;margin-bottom:6px;"><span style="color:var(--text3);">Skills:</span> <span style="color:var(--green);">' + skills + '</span></div>';
    if (b.grants) {
      if (b.grants.startingWealth) html += '<div style="font-size:12px;"><span style="color:var(--text3);">Starting Gold:</span> <span style="color:var(--text);">' + b.grants.startingWealth + ' gp</span></div>';
      if (b.grants.freeWeaponSkills && b.grants.freeWeaponSkills.length) html += '<div style="font-size:12px;"><span style="color:var(--text3);">Weapon Skills:</span> <span style="color:var(--green);">' + b.grants.freeWeaponSkills.map(w=>w.name||w).join(', ') + '</span></div>';
    }
    html += '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpSelectBg(\'' + b.name.replace(/'/g,"\\'") + '\')" style="margin-top:10px;">' + (selected ? '✦ Selected' : 'Select') + '</button>';
    html += '</div>';
    html += '</div>';
  });
  c.innerHTML = html;
}

function wzExpSelectBg(name) {
  if (!name) {
    if (typeof wzRemoveBackgroundGrants === 'function') wzRemoveBackgroundGrants();
    wzState.background = '';
    wzRenderBgCard();
    wzBuildBgExp('exp-bg-list');
    return;
  }
  // Remove any previously applied grants first
  if (typeof wzRemoveBackgroundGrants === 'function') wzRemoveBackgroundGrants();
  // Set the background name in state
  wzState.background = name;
  // Apply all grants (skills, armour, weapons, stats, languages)
  if (typeof wzApplyBackgroundGrants === 'function') wzApplyBackgroundGrants(name);
  // Sync starting wealth
  const _bgObj = (typeof WZ_BACKGROUNDS !== 'undefined' ? WZ_BACKGROUNDS : [])
    .concat(typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined' ? WZ_ANIMAL_BACKGROUNDS : [])
    .find(b => b.name === name);
  if (_bgObj && _bgObj.grants && _bgObj.grants.startingWealth != null) {
    wzState.startingWealth = _bgObj.grants.startingWealth;
  }
  wzBuildBgExp('exp-bg-list');
  wzRenderBgCard();
  wzCloseExpPanel('exp-bg');
  // Rebuild all affected wizard panels that are currently mounted
  const _s4p = document.getElementById('wz-step4-panels');
  if (_s4p && typeof buildWizardSkillsPanel === 'function') buildWizardSkillsPanel(_s4p);
  const _s3p = document.getElementById('wz-step3-panels');
  if (_s3p) {
    const _ap = document.getElementById('wz-s3-attr'); if (_ap && typeof buildAttrPanel === 'function') buildAttrPanel(_ap);
    const _pp = document.getElementById('wz-s3-perc'); if (_pp && typeof buildPercPanel === 'function') buildPercPanel(_pp);
    const _cp = document.getElementById('wz-s3-combat'); if (_cp && typeof buildCombatPanel === 'function') buildCombatPanel(_cp);
  }
  const _s7p = document.getElementById('wz-step7-panels');
  if (_s7p && typeof buildCombatAndArmourPage === 'function') buildCombatAndArmourPage(_s7p);
}

// ── Traits picker (inline) ────────────────────────────────────
function wzBuildTraitExp(containerId, type) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const traits = (typeof TRAIT_PRESETS !== 'undefined') ? TRAIT_PRESETS : [];
  const isPhysical = type === 'physical';
  const isAnimal = wzState.species === 'Animal Folk';
  const catFilter = isPhysical ? (isAnimal ? 'AnimalPhysical' : 'Physical') : null;
  const personalityCats = ['Virtue','Flaw','Temperament','Drive','Quirk'];
  
  const filtered = traits.filter(t => {
    if (isPhysical) return t.cat === catFilter || t.cat === 'Aberration' || t.cat === 'Warped';
    return personalityCats.includes(t.cat);
  });
  
  const selected = new Set((wzState.traits || []).map(t => t.name));
  
  const cats = {};
  filtered.forEach(t => { if (!cats[t.cat]) cats[t.cat] = []; cats[t.cat].push(t); });
  
  let html = '';
  Object.entries(cats).forEach(([cat, items]) => {
    html += '<div class="wz-exp-cat">' + cat + '</div>';
    items.forEach(t => {
      const isSel = selected.has(t.name);
      html += '<div class="wz-exp-item-wrap">';
      html += '<div class="wz-exp-item' + (isSel ? ' selected' : '') + '" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">';
      html += '<div class="wz-exp-item-check">' + (isSel ? '✦' : '') + '</div>';
      html += '<div style="flex:1;"><div class="wz-exp-item-name">' + t.name + '</div></div>';
      if (t.cost) html += '<div class="wz-exp-item-meta">' + (t.cost > 0 ? t.cost + ' CP' : '+' + Math.abs(t.cost) + ' CP') + '</div>';
      html += '</div>';
      html += '<div class="wz-exp-detail" style="display:none;padding:12px 14px;border-bottom:1px solid var(--border);background:var(--vellum,#faf5eb);">';
      html += '<p style="font-size:13px;color:var(--text2);line-height:1.6;margin-bottom:8px;">' + (t.desc || '') + '</p>';
      html += '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpToggleTrait(\'' + t.name.replace(/'/g,"\\'") + '\',\'' + type + '\')">' + (isSel ? '✦ Selected — Remove' : (t.cost && t.cost > 0 ? 'Purchase — ' + t.cost + ' CP' : 'Select')) + '</button>';
      html += '</div></div>';
    });
  });
  c.innerHTML = html;
}

function wzExpToggleTrait(name, type) {
  if (!wzState.traits) wzState.traits = [];
  const idx = wzState.traits.findIndex(t => t.name === name);
  if (idx >= 0) {
    const old = wzState.traits[idx];
    if (old.cost) { wzState.cpSpent -= old.cost; wzUpdateCPDisplay(); }
    wzState.traits.splice(idx, 1);
  } else {
    const t = TRAIT_PRESETS.find(x => x.name === name);
    if (!t) return;
    if (t.cost && t.cost > 0 && !wzSpend(t.cost)) {
      alert('Not enough Character Points! Need ' + t.cost + ' CP.');
      return;
    }
    if (t.cost && t.cost < 0) { wzState.cpSpent += t.cost; wzUpdateCPDisplay(); }
    wzState.traits.push({ name: t.name, cat: t.cat, cost: t.cost || 0, desc: t.desc, source: 'wizard' });
  }
  // Rebuild both the expandable list and the traits panel
  wzBuildTraitExp('exp-trait-' + type + '-list', type);
  const tp = document.getElementById('wz-traits-panel');
  if (tp) buildTraitsPanel(tp);
}


// ── Skills picker (inline) ────────────────────────────────────
function wzBuildSkillExp(containerId) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const skills = (typeof SKILL_PRESETS !== 'undefined') ? SKILL_PRESETS : [];
  const q = document.getElementById('exp-skill-search')?.value?.toLowerCase() || '';
  const filtered = q ? skills.filter(s => s.name.toLowerCase().includes(q) || (s.cat||'').toLowerCase().includes(q)) : skills;
  
  const selectedMap = {};
  (wzState.skills || []).forEach(s => { selectedMap[s.name] = s; });
  
  const cats = {};
  filtered.forEach(s => { const cat = s.cat || 'General'; if (!cats[cat]) cats[cat] = []; cats[cat].push(s); });
  
  let html = '';
  Object.entries(cats).forEach(([cat, items]) => {
    html += '<div class="wz-exp-cat">' + cat + '</div>';
    items.forEach(s => {
      const sk = selectedMap[s.name];
      const isSel = !!sk;
      html += '<div class="wz-exp-item-wrap">';
      html += '<div class="wz-exp-item' + (isSel ? ' selected' : '') + '" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">';
      html += '<div class="wz-exp-item-check">' + (isSel ? '✦' : '') + '</div>';
      html += '<div style="flex:1;"><div class="wz-exp-item-name">' + s.name + '</div>';
      html += '<div class="wz-exp-item-meta">' + (s.desc || '').substring(0, 60) + '</div></div>';
      if (isSel) html += '<div class="wz-exp-item-meta" style="color:var(--green);">' + (sk.prof||'basic') + '</div>';
      html += '</div>';
      html += '<div class="wz-exp-detail" style="display:none;padding:12px 14px;border-bottom:1px solid var(--border);background:var(--vellum,#faf5eb);">';
      html += '<p style="font-size:13px;color:var(--text2);line-height:1.6;margin-bottom:8px;">' + (s.desc || s.name) + '</p>';
      html += '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpQuickSkill(\'' + s.name.replace(/'/g,"\\'") + '\')">' + (isSel ? '✦ Purchased — Remove' : 'Purchase Basic — 2 CP') + '</button>';
      html += '</div></div>';
    });
  });
  c.innerHTML = html;
}

function wzExpToggleSkillDetail(name) {
  // no longer needed - detail toggle is in onclick
}

// Quick-add skill at basic level (or remove if already owned)
function wzExpQuickSkill(name) {
  if (!wzState.skills) wzState.skills = [];
  const idx = wzState.skills.findIndex(s => s.name === name);
  if (idx >= 0) {
    const old = wzState.skills[idx];
    if (old.source !== 'Background (free)') {
      const cost = old.prof === 'mastery' ? 10 : old.prof === 'proficient' ? 5 : 2;
      wzState.cpSpent -= cost; wzUpdateCPDisplay();
    }
    wzState.skills.splice(idx, 1);
  } else {
    if (!wzSpend(2)) { alert('Not enough Character Points! Need 2 CP.'); return; }
    wzState.skills.push({ name, prof: 'basic', source: 'Character Creation' });
  }
  wzBuildSkillExp('exp-skill-list');
  // Refresh the skills panel on the page
  const p = document.getElementById('wz-step4-panels');
  if (p && typeof buildWizardSkillsPanel === 'function') buildWizardSkillsPanel(p);
}

function wzExpSetSkillLevel(name, level) {
  if (!wzState.skills) wzState.skills = [];
  const idx = wzState.skills.findIndex(s => s.name === name);
  const costs = {basic:2, proficient:5, mastery:10};
  
  if (level === 'none') {
    if (idx >= 0) {
      const old = wzState.skills[idx];
      const isFreeBase = old.source === 'Background (free)' || old.source === 'Vocation (free)';
      if (isFreeBase) {
        // Can't remove a free skill — downgrade to basic and refund upgrade cost
        const paidAboveBasic = Math.max(0, (costs[old.prof] || 2) - costs['basic']);
        if (paidAboveBasic > 0) { wzState.cpSpent -= paidAboveBasic; wzUpdateCPDisplay(); }
        old.prof = 'basic';
      } else {
        wzState.cpSpent -= (costs[old.prof] || 2);
        wzUpdateCPDisplay();
        wzState.skills.splice(idx, 1);
      }
    }
  } else if (idx >= 0) {
    // Change level (up or down) — pay/refund only the difference from what was spent
    const old = wzState.skills[idx];
    const isFreeBase = old.source === 'Background (free)' || old.source === 'Vocation (free)';
    // What has been spent: free skills got basic free, so paid cost = current - basic
    const paidBase = isFreeBase ? costs['basic'] : 0;
    const oldPaid = Math.max(0, (costs[old.prof] || 2) - paidBase);
    const newPaid = Math.max(0, (costs[level] || 2) - paidBase);
    const diff = newPaid - oldPaid;
    if (diff > 0 && !wzSpend(diff)) {
      alert('Not enough CP! Need ' + diff + ' CP to upgrade.');
      return;
    }
    if (diff < 0) { wzState.cpSpent += diff; wzUpdateCPDisplay(); }
    old.prof = level;
  } else {
    // New purchase
    const cost = costs[level] || 2;
    if (!wzSpend(cost)) { alert('Not enough CP! Need ' + cost + '.'); return; }
    wzState.skills.push({ name, prof: level, source: 'Character Creation' });
  }
  // Refresh the skills panel
  const p = document.getElementById('wz-step4-panels');
  if (p && typeof buildWizardSkillsPanel === 'function') buildWizardSkillsPanel(p);
}


// ── Weapon Skills picker (inline, categorised) ────────────────
function wzBuildWeaponSkillExp(containerId) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const weapons = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY : [];
  const q = document.getElementById('exp-wpn-search')?.value?.toLowerCase() || '';
  
  const selectedMap = {};
  (wzState.weaponSkills || []).forEach(ws => { selectedMap[ws.name] = ws; });
  
  const catOrder = ['Swords','Axes','Maces & Hammers','Polearms','Daggers & Small','Ranged','Firearms','Unarmed'];
  const cats = {};
  weapons.forEach(w => {
    const cat = w.weaponCat || 'Other';
    if (!cats[cat]) cats[cat] = [];
    if (!q || w.name.toLowerCase().includes(q)) cats[cat].push(w);
  });
  
  let html = '';
  catOrder.forEach(cat => {
    const items = cats[cat];
    if (!items || !items.length) return;
    html += '<div class="wz-exp-cat">' + cat + '</div>';
    items.forEach(w => {
      const ws = selectedMap[w.name];
      const prof = ws ? ws.prof : null;
      const isFree = ws && ws.source === 'Background (free)';
      const safeName = w.name.replace(/'/g,"\\'");
      const wpnDesc = w.desc || (w.damage + ' damage · Speed ' + w.attackSpeed);
      const isSelected = !!prof;
      html += '<div class="wz-exp-item-wrap">';
      // Header row - click to open/close detail
      html += '<div class="wz-exp-item' + (isSelected ? ' selected' : '') + '" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">';
      html += '<div class="wz-exp-item-check">' + (isSelected ? '✦' : '') + '</div>';
      html += '<div style="flex:1;"><div class="wz-exp-item-name">' + w.name + (isFree ? ' <span style="font-size:9px;color:var(--green);">(free)</span>' : '') + '</div>';
      html += '<div class="wz-exp-item-meta">' + w.damage + ' · Speed ' + w.attackSpeed + '</div></div>';
      if (isSelected) html += '<div class="wz-exp-item-meta" style="color:var(--green);">' + prof.charAt(0).toUpperCase() + prof.slice(1) + '</div>';
      html += '</div>';
      // Detail panel - closed by default, open if selected
      html += '<div class="wz-exp-detail" style="display:' + (isSelected ? 'block' : 'none') + ';padding:12px 14px;border-bottom:1px solid var(--border);background:var(--vellum,#faf5eb);">';
      html += '<p style="font-size:13px;color:var(--text2);line-height:1.6;margin-bottom:8px;">' + wpnDesc + '</p>';
      if (!isSelected) {
        html += '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpSetWpnLevel(\'' + safeName + '\',\'basic\')">Purchase Basic — 3 CP</button>';
      } else if (isFree) {
        html += '<span style="font-size:11px;color:var(--green);">✦ Free background grant</span>';
      } else {
        html += '<button class="wz-exp-buy" style="background:var(--red,#c04040);border-color:var(--red,#c04040);" onclick="event.stopPropagation();wzExpSetWpnLevel(\'' + safeName + '\',\'none\')">Remove</button>';
      }
      html += '</div>';
      html += '</div>';
    });
  });
  c.innerHTML = html;
}

function wzExpToggleWpnDetail(name) {
  const lvlRow = document.getElementById('exp-wpn-lvl-' + name.replace(/\s/g,'_'));
  if (lvlRow) lvlRow.style.display = lvlRow.style.display === 'none' ? 'flex' : 'none';
}

function wzExpSetWpnLevel(name, level) {
  if (!wzState.weaponSkills) wzState.weaponSkills = [];
  const idx = wzState.weaponSkills.findIndex(ws => ws.name === name);
  const costs = {basic:3, proficient:5, mastery:15};
  
  if (level === 'none') {
    if (idx >= 0) {
      const old = wzState.weaponSkills[idx];
      const isFreeBase = old.source === 'Background (free)' || old.source === 'Vocation (free)' || old.source === 'Vocation (freeSkill)';
      if (isFreeBase) {
        // Can't remove a free weapon — downgrade to basic and refund upgrade cost
        const paidAboveBasic = Math.max(0, (costs[old.prof] || 3) - costs['basic']);
        if (paidAboveBasic > 0) { wzState.cpSpent -= paidAboveBasic; wzUpdateCPDisplay(); }
        old.prof = 'basic';
      } else {
        wzState.cpSpent -= (costs[old.prof] || 3);
        wzUpdateCPDisplay();
        wzState.weaponSkills.splice(idx, 1);
      }
    }
  } else if (idx >= 0) {
    // Change level — pay/refund difference from what was actually spent
    const old = wzState.weaponSkills[idx];
    const isFreeBase = old.source === 'Background (free)' || old.source === 'Vocation (free)' || old.source === 'Vocation (freeSkill)';
    const paidBase = isFreeBase ? costs['basic'] : 0;
    const oldPaid = Math.max(0, (costs[old.prof] || 3) - paidBase);
    const newPaid = Math.max(0, (costs[level] || 3) - paidBase);
    const diff = newPaid - oldPaid;
    if (diff > 0 && !wzSpend(diff)) {
      alert('Not enough CP! Need ' + diff + ' CP to upgrade.');
      return;
    }
    if (diff < 0) { wzState.cpSpent += diff; wzUpdateCPDisplay(); }
    old.prof = level;
  } else {
    // New purchase
    const cost = costs[level] || 3;
    if (!wzSpend(cost)) { alert('Not enough CP! Need ' + cost + '.'); return; }
    wzState.weaponSkills.push({ name, prof: level, source: 'Character Creation' });
  }
  // Refresh combat panel
  const p7 = document.getElementById('wz-step7-panels');
  if (p7 && typeof buildArmourPanel === 'function') buildArmourPanel(p7);
}


// ── Words of Power picker (inline) ────────────────────────────
function wzBuildWopExp(containerId) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const wops = (typeof WOP_LIBRARY !== 'undefined') ? WOP_LIBRARY : [];
  const WZ_WORD_COST = 15;
  const selected = new Set(wzState.wordsOfPower || []);
  
  let html = '';
  wops.forEach(w => {
    const isSel = selected.has(w.word);
    html += '<div class="wz-exp-item-wrap">';
    html += '<div class="wz-exp-item' + (isSel ? ' selected' : '') + '" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">';
    html += '<div class="wz-exp-item-check">' + (isSel ? '✦' : '') + '</div>';
    html += '<div style="flex:1;">';
    html += '<div class="wz-exp-item-name">' + (w.english || w.word) + '</div>';
    html += '<div class="wz-exp-item-meta">' + w.word + '</div>';
    html += '</div>';
    html += '<div class="wz-exp-item-meta">' + WZ_WORD_COST + ' CP</div>';
    html += '</div>';
    // Detail
    html += '<div class="wz-exp-detail" style="display:none;padding:12px 14px;border-bottom:1px solid var(--border);background:var(--vellum,#faf5eb);">';
    html += '<p style="font-size:13px;color:var(--text2);line-height:1.6;margin-bottom:10px;">' + (w.desc || 'A word of power that channels ' + (w.english||w.word).toLowerCase() + ' magic.') + '</p>';
    if (w.spells && w.spells.length) {
      html += '<div style="font-size:11px;color:var(--text3);margin-bottom:8px;">Enables spells: ' + w.spells.join(', ') + '</div>';
    }
    html += '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpToggleWop(\'' + w.word.replace(/'/g,"\\'") + '\')">' + (isSel ? '✦ Purchased' : 'Purchase — ' + WZ_WORD_COST + ' CP') + '</button>';
    html += '</div>';
    html += '</div>';
  });
  c.innerHTML = html;
}

function wzExpToggleWop(word) {
  const WZ_WORD_COST = 15;
  if (!wzState.wordsOfPower) wzState.wordsOfPower = [];
  const idx = wzState.wordsOfPower.indexOf(word);
  if (idx >= 0) {
    wzState.wordsOfPower.splice(idx, 1);
    wzState.cpSpent -= WZ_WORD_COST; wzUpdateCPDisplay();
  } else {
    if (!wzSpend(WZ_WORD_COST)) { alert('Not enough CP! Need ' + WZ_WORD_COST + '.'); return; }
    wzState.wordsOfPower.push(word);
  }
  wzBuildWopExp('exp-wop-list');
  const p6 = document.getElementById('wz-step6-panels');
  if (p6 && typeof wzStep6Tab === 'function') wzStep6Tab('magic');
}


// ── Spells picker (inline) ────────────────────────────────────
function wzBuildSpellExp(containerId) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const spells = (typeof SPELL_LIBRARY !== 'undefined') ? SPELL_LIBRARY : [];
  const q = document.getElementById('exp-spell-search')?.value?.toLowerCase() || '';
  const filtered = q ? spells.filter(s => s.name.toLowerCase().includes(q) || (s.school||'').toLowerCase().includes(q)) : spells;
  
  const SPELL_TIER_CP = { 'Tier 1':3, 'Tier 2':5, 'Tier 3':8, 'Tier 4':12, 'Tier 5':16 };
  const selected = new Set((wzState.spells || []).map(s => s.name));
  
  const tiers = {};
  filtered.forEach(s => {
    const tier = s.tier || 'Tier 1';
    if (!tiers[tier]) tiers[tier] = [];
    tiers[tier].push(s);
  });
  
  let html = '';
  ['Tier 1','Tier 2','Tier 3','Tier 4','Tier 5'].forEach(tier => {
    const items = tiers[tier];
    if (!items || !items.length) return;
    html += '<div class="wz-exp-cat">' + tier + ' (' + (SPELL_TIER_CP[tier]||3) + ' CP each)</div>';
    items.forEach(s => {
      const isSel = selected.has(s.name);
      html += '<div class="wz-exp-item-wrap">';
      html += '<div class="wz-exp-item' + (isSel ? ' selected' : '') + '" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">';
      html += '<div class="wz-exp-item-check">' + (isSel ? '✦' : '') + '</div>';
      html += '<div style="flex:1;">';
      html += '<div class="wz-exp-item-name">' + s.name + '</div>';
      html += '<div class="wz-exp-item-meta">' + (s.school||'') + ' · ' + s.manaCast + ' mana</div>';
      html += '</div>';
      html += '<div class="wz-exp-item-meta">' + (SPELL_TIER_CP[s.tier]||3) + ' CP</div>';
      html += '</div>';
      // Detail
      html += '<div class="wz-exp-detail" style="display:none;padding:12px 14px;border-bottom:1px solid var(--border);background:var(--vellum,#faf5eb);">';
      html += '<p style="font-size:13px;color:var(--text2);line-height:1.6;">' + (s.desc || s.name + ' spell.') + '</p>';
      if (s.ongoing) html += '<div style="font-size:11px;color:var(--amber);margin-top:4px;">Ongoing: ' + (s.manaPerTurn||0) + ' mana/turn</div>';
      const spFreeAllowance = wzState.vocationFreeSpells || 0;
      const spFreeUsed = (wzState.spells || []).filter(sp => sp.source === 'Vocation (free)').length;
      const spFreeRemaining = Math.max(0, spFreeAllowance - spFreeUsed);
      const spIsFree = isSel && (wzState.spells||[]).find(sp => sp.name === s.name)?.source === 'Vocation (free)';
      const spBtnText = isSel
        ? (spIsFree ? '✦ Free from Vocation' : '✦ Purchased')
        : (spFreeRemaining > 0 ? '✦ Learn Free (' + spFreeRemaining + ' remaining)' : 'Purchase — ' + (SPELL_TIER_CP[s.tier]||3) + ' CP');
      const spBtnStyle = isSel
        ? 'background:var(--rubric);border-color:var(--rubric);'
        : (spFreeRemaining > 0 ? 'background:linear-gradient(135deg,var(--viridian),#2a5035);border-color:var(--viridian);' : '');
      html += '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpToggleSpell(\'' + s.name.replace(/'/g,"\\'") + '\')" style="margin-top:8px;' + spBtnStyle + '">' + (isSel ? '✕ Remove' : spBtnText) + '</button>';
      html += '</div>';
      html += '</div>';
    });
  });
  c.innerHTML = html;
}

function wzExpToggleSpell(name) {
  const SPELL_TIER_CP = { 'Tier 1':3, 'Tier 2':5, 'Tier 3':8, 'Tier 4':12, 'Tier 5':16 };
  if (!wzState.spells) wzState.spells = [];
  const idx = wzState.spells.findIndex(s => s.name === name);
  if (idx >= 0) {
    const old = wzState.spells[idx];
    // Only refund CP if it wasn't a free vocation spell
    if (old.source !== 'Vocation (free)') {
      const cost = SPELL_TIER_CP[old.level] || 3;
      wzState.cpSpent -= cost; wzUpdateCPDisplay();
    }
    wzState.spells.splice(idx, 1);
  } else {
    const s = (typeof SPELL_LIBRARY !== 'undefined') ? SPELL_LIBRARY.find(x => x.name === name) : null;
    if (!s) return;
    // Check if free spell allowance remains
    const freeAllowance = wzState.vocationFreeSpells || 0;
    const freeUsed = wzState.spells.filter(sp => sp.source === 'Vocation (free)').length;
    const hasFreeSlot = freeUsed < freeAllowance;
    if (hasFreeSlot) {
      wzState.spells.push({ name:s.name, level:s.tier, school:s.school, manaCast:s.manaCast, manaPerTurn:s.manaPerTurn, ongoing:s.ongoing, source:'Vocation (free)' });
    } else {
      const cost = SPELL_TIER_CP[s.tier] || 3;
      if (!wzSpend(cost)) { alert('Not enough CP! Need ' + cost + '.'); return; }
      wzState.spells.push({ name:s.name, level:s.tier, school:s.school, manaCast:s.manaCast, manaPerTurn:s.manaPerTurn, ongoing:s.ongoing });
    }
  }
  wzBuildSpellExp('exp-spell-list');
  const p6 = document.getElementById('wz-step6-panels');
  if (p6 && typeof wzStep6Tab === 'function') wzStep6Tab('magic');
}


// ── Languages picker (inline) ─────────────────────────────────
function wzBuildLangExp(containerId) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const langs = ['Elvish','Dwarvish','Orcish','Halfling','Gnomish','Draconic','Infernal',
    'Celestial','Sylvan','Abyssal','Primordial','Undercommon','Giant','Goblin',
    'Thieves Cant','Sign Language','Ancient Elvish','Old Imperial'];
  const _normL  = l => typeof l === 'object' ? l.name : l;
  const _isFree = l => typeof l === 'object' && l._free;
  const langMap  = {};
  (wzState.wzLanguages || []).forEach(l => { langMap[_normL(l)] = l; });

  const LANG_COST       = 3;
  const freeAllowance   = wzState.vocationFreeLanguages || 0;
  const freeUsed        = Object.values(langMap).filter(_isFree).length;
  const freeRemaining   = Math.max(0, freeAllowance - freeUsed);

  let html = '';
  langs.forEach(l => {
    const entry  = langMap[l];
    const isSel  = !!entry;
    const isFree = isSel && _isFree(entry);
    const canFree = !isSel && freeRemaining > 0;

    const metaLabel = isSel
      ? (isFree ? '✦ Free' : '✦ Learned')
      : (canFree ? 'Free' : LANG_COST + ' CP');
    const metaColour = isSel
      ? (isFree ? 'var(--viridian)' : 'var(--gold)')
      : (canFree ? 'var(--viridian)' : 'var(--ink-3)');

    html += '<div class="wz-exp-item-wrap">';
    // Header row
    html += '<div class="wz-exp-item' + (isSel ? ' selected' : '') + '" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">';
    html += '<div class="wz-exp-item-check">' + (isSel ? '✦' : '') + '</div>';
    html += '<div style="flex:1;"><div class="wz-exp-item-name">' + l + '</div></div>';
    html += '<div class="wz-exp-item-meta" style="color:' + metaColour + ';">' + metaLabel + '</div>';
    html += '</div>';
    // Detail panel
    html += '<div class="wz-exp-detail" style="display:' + (isSel ? 'block' : 'none') + ';padding:10px 14px;border-bottom:1px solid var(--parch-shadow);background:var(--parch-0);">';
    if (isSel) {
      const tagText = isFree ? '✦ Free from vocation' : 'Learned — ' + LANG_COST + ' CP';
      const tagCol  = isFree ? 'var(--viridian)' : 'var(--gold)';
      html += '<div style="font-size:11px;color:' + tagCol + ';margin-bottom:8px;">' + tagText + '</div>';
      html += '<button class="wz-exp-buy" style="background:var(--rubric);border-color:var(--rubric);" onclick="event.stopPropagation();wzExpToggleLang(\'' + l + '\');">✕ Remove</button>';
    } else if (canFree) {
      html += '<div style="font-size:12px;color:var(--ink-2);margin-bottom:8px;">' + freeRemaining + ' free language' + (freeRemaining > 1 ? 's' : '') + ' remaining from vocation.</div>';
      html += '<button class="wz-exp-buy" style="background:linear-gradient(135deg,var(--viridian),#2a5035);border-color:var(--viridian);" onclick="event.stopPropagation();wzExpToggleLang(\'' + l + '\');">✦ Learn Free</button>';
    } else {
      html += '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpToggleLang(\'' + l + '\');">Purchase — ' + LANG_COST + ' CP</button>';
    }
    html += '</div>';
    html += '</div>';
  });
  c.innerHTML = html;
}

function wzExpToggleLang(lang) {
  const LANG_COST = 3;
  if (!wzState.wzLanguages) wzState.wzLanguages = [];
  // Normalise: wzLanguages can be strings OR {name, _free} objects
  const normName = l => typeof l === 'object' ? l.name : l;
  const idx = wzState.wzLanguages.findIndex(l => normName(l) === lang);
  if (idx >= 0) {
    const entry = wzState.wzLanguages[idx];
    if (!(typeof entry === 'object' && entry._free)) {
      wzState.cpSpent -= LANG_COST; wzUpdateCPDisplay();
    }
    wzState.wzLanguages.splice(idx, 1);
  } else {
    // Check free vocation allowance first
    const freeAllowance = wzState.vocationFreeLanguages || 0;
    const freeUsed = wzState.wzLanguages.filter(l => typeof l === 'object' && l._free).length;
    if (freeUsed < freeAllowance) {
      wzState.wzLanguages.push({ name: lang, _free: true });
    } else {
      if (!wzSpend(LANG_COST)) { alert('Not enough CP! Need ' + LANG_COST + '.'); return; }
      wzState.wzLanguages.push(lang);
    }
  }
  wzBuildLangExp('exp-lang-list');
  wzBuildLangExp('exp-lang2-list');
  // Rebuild the whole skills panel (languages live inside it)
  const p4 = document.getElementById('wz-step4-panels');
  if (p4 && typeof buildWizardSkillsPanel === 'function') buildWizardSkillsPanel(p4);
}


// ── Features picker (inline) ──────────────────────────────────
function wzBuildFeatExp(containerId) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const feats = (typeof WZ_FEATURE_PRESETS !== 'undefined') ? WZ_FEATURE_PRESETS : [];
  const q = document.getElementById('exp-feat-search')?.value?.toLowerCase() || '';
  const filtered = q ? feats.filter(f => f.name.toLowerCase().includes(q)) : feats;
  const selected = new Set((wzState.features || []).map(f => f.name));
  
  let html = '';
  filtered.forEach(f => {
    const isSel = selected.has(f.name);
    html += '<div class="wz-exp-item' + (isSel ? ' selected' : '') + '" onclick="wzExpToggleFeat(\'' + f.name.replace(/'/g,"\\'") + '\')">';
    html += '<div class="wz-exp-item-check">' + (isSel ? '✦' : '') + '</div>';
    html += '<div style="flex:1;">';
    html += '<div class="wz-exp-item-name">' + f.name + '</div>';
    html += '<div class="wz-exp-item-meta">' + (f.desc || '').substring(0, 80) + '</div>';
    html += '</div>';
    if (f.cost) html += '<div class="wz-exp-item-meta">' + f.cost + ' CP</div>';
    html += '</div>';
  });
  c.innerHTML = html;
}

function wzExpToggleFeat(name) {
  if (!wzState.features) wzState.features = [];
  const idx = wzState.features.findIndex(f => f.name === name);
  if (idx >= 0) {
    const old = wzState.features[idx];
    if (old.cost) { wzState.cpSpent -= old.cost; wzUpdateCPDisplay(); }
    wzState.features.splice(idx, 1);
  } else {
    const f = WZ_FEATURE_PRESETS.find(x => x.name === name);
    if (!f) return;
    if (f.cost && !wzSpend(f.cost)) return;
    wzState.features.push({ name: f.name, cost: f.cost || 0, desc: f.desc, source: 'wizard' });
  }
  wzBuildFeatExp('exp-feat-list');
}


// ═══════════════════════════════════════════════════════════════════
// ── Custom Background Builder ─────────────────────────────────────
// ═══════════════════════════════════════════════════════════════════

let _cbDraft = null;

function wzOpenBuildBackground() {
  _cbDraft = wzState.customBackground ? JSON.parse(JSON.stringify(wzState.customBackground)) : {
    name: '',
    startingWealth: 0,
    skills: [],
    languages: [],
    weaponMode: 'none',
    weaponGrants: [],
    weaponChooseCount: 1,
    armourMode: 'none',
    armourGrants: [],
    armourChooseCount: 1,
    spells: [],
    attrKey: '',
    spellpower: 0,
    manaregen: 0,
    arcane: 0,
    totalMana: 0,
  };
  _cbRenderModal();
}

function _cbRenderModal() {
  const existing = document.getElementById('cb-modal-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'cb-modal-overlay';
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.72);z-index:9000;display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow-y:auto;';

  const magicTotal = (_cbDraft.spellpower || 0) + (_cbDraft.manaregen || 0);
  const attrLabel = _cbDraft.attrKey
    ? (WZ_ATTR_DEFS.find(a => a.key === _cbDraft.attrKey)?.label || _cbDraft.attrKey)
    : 'None';

  // Skills — from SKILL_PRESETS, searchable, grouped by category
  const allSkills = (typeof SKILL_PRESETS !== 'undefined') ? SKILL_PRESETS : [];
  const selectedSkillSet = new Set(_cbDraft.skills || []);
  const skillSearchId = 'cb-skill-search';

  const skillChips = [...selectedSkillSet].map((s, i) =>
    '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid var(--green);border-radius:20px;font-size:11px;color:var(--green);background:rgba(85,192,112,0.08);">' +
    s + ' <span onclick="_cbRemoveSkill(' + i + ')" style="cursor:pointer;color:var(--red);margin-left:2px;font-size:13px;line-height:1;">&times;</span></span>'
  ).join('');

  // Skill picker — categorised, searchable inline
  const skillCats = {};
  allSkills.forEach(s => { const c = s.cat || 'General'; if (!skillCats[c]) skillCats[c] = []; skillCats[c].push(s); });
  let skillPickerHtml = '';
  Object.entries(skillCats).forEach(([cat, items]) => {
    skillPickerHtml += '<div style="font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);padding:6px 0 3px;">' + cat + '</div>';
    items.forEach(s => {
      const isSel = selectedSkillSet.has(s.name);
      skillPickerHtml += '<div onclick="_cbToggleSkill(\'' + s.name.replace(/'/g,"\\'") + '\')" style="display:flex;align-items:center;gap:8px;padding:6px 8px;cursor:pointer;border-radius:4px;background:' + (isSel ? 'rgba(85,192,112,0.1)' : 'transparent') + ';border:1px solid ' + (isSel ? 'var(--green)' : 'transparent') + ';margin-bottom:2px;">';
      skillPickerHtml += '<span style="color:var(--green);font-size:12px;width:14px;">' + (isSel ? '✦' : '') + '</span>';
      skillPickerHtml += '<div style="flex:1;"><div style="font-size:12px;color:var(--text);">' + s.name + '</div>';
      skillPickerHtml += '<div style="font-size:10px;color:var(--text3);">' + (s.desc||'').substring(0,70) + '</div></div>';
      skillPickerHtml += '<span style="font-size:10px;color:' + (isSel ? 'var(--green)' : 'var(--text3)') + ';">Basic</span>';
      skillPickerHtml += '</div>';
    });
  });

  // Languages
  const LANG_LIST = ['Common','Elvish','Dwarvish','Orcish','Halfling','Gnomish','Draconic','Infernal','Celestial','Sylvan','Abyssal','Primordial','Undercommon','Giant','Goblin','Thieves Cant','Sign Language','Ancient Elvish','Old Imperial'];
  const selectedLangs = new Set(_cbDraft.languages || []);
  const langChips = [...selectedLangs].map((l, i) =>
    '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid var(--blue,#4a9ac0);border-radius:20px;font-size:11px;color:var(--blue,#4a9ac0);background:rgba(74,154,192,0.08);">' +
    l + ' <span onclick="_cbRemoveLang(' + i + ')" style="cursor:pointer;color:var(--red);margin-left:2px;font-size:13px;line-height:1;">&times;</span></span>'
  ).join('');

  // Weapon mode
  const WEAPON_NAMES = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY.map(w => w.name) : [];
  let weaponHtml = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' +
    ['none','grant','choose'].map(m =>
      '<button onclick="_cbDraft.weaponMode=\'' + m + '\';_cbRenderModal();" style="padding:5px 12px;font-size:11px;border-radius:4px;border:1px solid ' + (_cbDraft.weaponMode===m?'var(--accent)':'var(--border)') + ';background:' + (_cbDraft.weaponMode===m?'rgba(160,120,32,0.15)':'transparent') + ';color:' + (_cbDraft.weaponMode===m?'var(--accent)':'var(--text2)') + ';cursor:pointer;">' + (m==='none'?'None':m==='grant'?'Grant Specific':'Free Choice') + '</button>'
    ).join('') + '</div>';

  if (_cbDraft.weaponMode === 'grant') {
    const grantedChips = (_cbDraft.weaponGrants||[]).map((w,i) =>
      '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid var(--accent);border-radius:20px;font-size:11px;color:var(--accent);background:rgba(160,120,32,0.08);">' +
      w + ' <span onclick="_cbRemoveWeaponGrant(' + i + ')" style="cursor:pointer;color:var(--red);font-size:13px;">&times;</span></span>'
    ).join('');
    weaponHtml += '<div style="margin-bottom:8px;display:flex;flex-wrap:wrap;gap:5px;">' + (grantedChips || '<span style="font-size:11px;color:var(--text3);">None added</span>') + '</div>';
    weaponHtml += '<select onchange="if(this.value){_cbAddWeaponGrant(this.value);this.value=\'\';}" style="width:100%;padding:7px;border:1px solid var(--border);border-radius:4px;background:var(--parch-0);color:var(--ink);font-size:12px;"><option value="">+ Add weapon skill…</option>' +
      WEAPON_NAMES.map(n => '<option value="' + n + '">' + n + ' (Basic)</option>').join('') + '</select>';
    weaponHtml += '<div style="margin-top:6px;font-size:10px;color:var(--text3);">All granted weapon skills are at Basic proficiency.</div>';
  } else if (_cbDraft.weaponMode === 'choose') {
    weaponHtml += '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
      '<span style="font-size:12px;color:var(--text2);">Free weapon picks (Basic) in Combat tab:</span>' +
      '<div style="display:flex;gap:4px;">' +
      [1,2].map(n => '<button onclick="_cbDraft.weaponChooseCount=' + n + ';_cbRenderModal();" style="width:32px;height:32px;border:1px solid ' + (_cbDraft.weaponChooseCount===n?'var(--accent)':'var(--border)') + ';border-radius:4px;background:' + (_cbDraft.weaponChooseCount===n?'rgba(160,120,32,0.15)':'transparent') + ';color:' + (_cbDraft.weaponChooseCount===n?'var(--accent)':'var(--text2)') + ';cursor:pointer;font-weight:700;">' + n + '</button>').join('') +
      '</div><span style="font-size:11px;color:var(--text3);">Player selects in Combat tab</span></div>';
  }

  // Armour mode
  const ARMOUR_OPTS = [{key:'light',label:'Light Armour'},{key:'medium',label:'Medium Armour'},{key:'heavy',label:'Heavy Armour'},{key:'shield',label:'Shields'}];
  let armourHtml = '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">' +
    ['none','grant','choose'].map(m =>
      '<button onclick="_cbDraft.armourMode=\'' + m + '\';_cbRenderModal();" style="padding:5px 12px;font-size:11px;border-radius:4px;border:1px solid ' + (_cbDraft.armourMode===m?'var(--accent)':'var(--border)') + ';background:' + (_cbDraft.armourMode===m?'rgba(160,120,32,0.15)':'transparent') + ';color:' + (_cbDraft.armourMode===m?'var(--accent)':'var(--text2)') + ';cursor:pointer;">' + (m==='none'?'None':m==='grant'?'Grant Specific':'Free Choice') + '</button>'
    ).join('') + '</div>';

  if (_cbDraft.armourMode === 'grant') {
    const grantedArmourChips = (_cbDraft.armourGrants||[]).map((k,i) => {
      const lbl = ARMOUR_OPTS.find(a=>a.key===k)?.label || k;
      return '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid var(--blue,#4a9ac0);border-radius:20px;font-size:11px;color:var(--blue,#4a9ac0);background:rgba(74,154,192,0.08);">' + lbl + ' <span onclick="_cbRemoveArmourGrant(' + i + ')" style="cursor:pointer;color:var(--red);font-size:13px;">&times;</span></span>';
    }).join('');
    armourHtml += '<div style="margin-bottom:8px;display:flex;flex-wrap:wrap;gap:5px;">' + (grantedArmourChips || '<span style="font-size:11px;color:var(--text3);">None selected</span>') + '</div>';
    armourHtml += '<div style="display:flex;gap:5px;flex-wrap:wrap;">' +
      ARMOUR_OPTS.filter(a => !(_cbDraft.armourGrants||[]).includes(a.key)).map(a =>
        '<button onclick="_cbAddArmourGrant(\'' + a.key + '\')" style="padding:5px 10px;font-size:11px;border:1px solid var(--border);border-radius:4px;background:transparent;color:var(--text2);cursor:pointer;">+ ' + a.label + '</button>'
      ).join('') + '</div>';
    armourHtml += '<div style="margin-top:6px;font-size:10px;color:var(--text3);">All granted armour proficiencies are at Basic level.</div>';
  } else if (_cbDraft.armourMode === 'choose') {
    armourHtml += '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">' +
      '<span style="font-size:12px;color:var(--text2);">Free armour picks (Basic) in Combat tab:</span>' +
      '<div style="display:flex;gap:4px;">' +
      [1,2].map(n => '<button onclick="_cbDraft.armourChooseCount=' + n + ';_cbRenderModal();" style="width:32px;height:32px;border:1px solid ' + (_cbDraft.armourChooseCount===n?'var(--accent)':'var(--border)') + ';border-radius:4px;background:' + (_cbDraft.armourChooseCount===n?'rgba(160,120,32,0.15)':'transparent') + ';color:' + (_cbDraft.armourChooseCount===n?'var(--accent)':'var(--text2)') + ';cursor:pointer;font-weight:700;">' + n + '</button>').join('') +
      '</div><span style="font-size:11px;color:var(--text3);">Player selects in Combat tab</span></div>';
  }

  // Spells
  const spellChips = (_cbDraft.spells||[]).map((s,i) =>
    '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid var(--purple,#9b59b6);border-radius:20px;font-size:11px;color:var(--purple,#9b59b6);background:rgba(155,89,182,0.08);">' +
    s.name + ' <span style="font-size:10px;opacity:0.65;">(' + (s.level||'') + ')</span> <span onclick="_cbRemoveSpell(' + i + ')" style="cursor:pointer;color:var(--red);font-size:13px;">&times;</span></span>'
  ).join('');
  const spellGroups = {};
  if (typeof SPELL_LIBRARY !== 'undefined') SPELL_LIBRARY.forEach(s => { if (!spellGroups[s.tier]) spellGroups[s.tier]=[]; spellGroups[s.tier].push(s); });
  const spellOptions = Object.entries(spellGroups).map(([tier,spells]) =>
    '<optgroup label="' + tier + '">' + spells.map(s => '<option value="' + s.name + '">' + s.name + ' (' + s.school + ')</option>').join('') + '</optgroup>'
  ).join('');

  // Attributes
  const attrOptions = WZ_ATTR_DEFS.map(a =>
    '<option value="' + a.key + '"' + (_cbDraft.attrKey===a.key?' selected':'') + '>' + a.label + '</option>'
  ).join('');

  overlay.innerHTML =
    '<div style="background:var(--parch-0,#fdf8ee);border:2px solid var(--border);border-radius:8px;width:100%;max-width:580px;margin:auto;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.5);">' +

    // Header
    '<div style="display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid var(--border);background:var(--parch-1,#f5eed8);">' +
      '<div><div style="font-family:Cinzel,serif;font-size:15px;font-weight:700;color:var(--ink);">✦ Build Your Background</div>' +
      '<div style="font-size:11px;color:var(--text3);margin-top:2px;">Craft a custom background with hand-picked grants</div></div>' +
      '<button onclick="document.getElementById(\'cb-modal-overlay\').remove();" style="background:none;border:none;font-size:20px;cursor:pointer;color:var(--text3);padding:4px 8px;">&times;</button>' +
    '</div>' +

    // Body
    '<div style="padding:18px;overflow-y:auto;max-height:calc(100vh - 160px);">' +

      // Name
      '<div style="margin-bottom:16px;">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:5px;">Background Name</label>' +
        '<input id="cb-name" type="text" value="' + (_cbDraft.name||'').replace(/"/g,'&quot;') + '" placeholder="e.g. Wandering Scholar…" oninput="_cbDraft.name=this.value" style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--border);border-radius:4px;background:var(--parch-0);color:var(--ink);font-size:13px;">' +
      '</div>' +

      // Starting Wealth
      '<div style="margin-bottom:16px;">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:5px;">Starting Wealth (gp)</label>' +
        '<div style="display:flex;align-items:center;gap:8px;">' +
          '<input type="number" min="0" max="500" value="' + (_cbDraft.startingWealth||0) + '" oninput="_cbDraft.startingWealth=Math.max(0,parseInt(this.value)||0)" style="width:90px;padding:7px 10px;border:1px solid var(--border);border-radius:4px;background:var(--parch-0);color:var(--ink);font-size:13px;">' +
          '<span style="font-size:12px;color:var(--text3);">gold pieces</span>' +
        '</div>' +
      '</div>' +

      // Skills
      '<div style="margin-bottom:16px;">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:5px;">📜 Skills <span style="font-weight:400;text-transform:none;letter-spacing:0;">(granted at Basic)</span></label>' +
        (selectedSkillSet.size > 0
          ? '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:10px;">' + skillChips + '</div>'
          : '<div style="font-size:11px;color:var(--text3);margin-bottom:10px);">No skills selected yet</div>') +
        '<button onclick="_cbToggleSkillPicker()" id="cb-skill-picker-btn" style="padding:7px 14px;border:1px solid var(--border);border-radius:4px;background:transparent;color:var(--text2);font-size:12px;cursor:pointer;margin-bottom:6px;"><span id="cb-skill-picker-arrow">▼</span> Browse Skills</button>' +
        '<div id="cb-skill-picker" style="display:none;border:1px solid var(--border);border-radius:6px;overflow:hidden;">' +
          '<div style="padding:8px;border-bottom:1px solid var(--border);background:var(--parch-1,#f5eed8);">' +
            '<input id="cb-skill-search" type="text" placeholder="Search skills…" oninput="_cbFilterSkills(this.value)" style="width:100%;box-sizing:border-box;padding:6px 8px;border:1px solid var(--border);border-radius:4px;background:var(--parch-0);color:var(--ink);font-size:12px;">' +
          '</div>' +
          '<div id="cb-skill-list" style="max-height:260px;overflow-y:auto;padding:8px 10px;background:var(--parch-0);">' + skillPickerHtml + '</div>' +
        '</div>' +
      '</div>' +

      // Languages
      '<div style="margin-bottom:16px;">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:5px;">🗣 Languages <span style="font-weight:400;text-transform:none;letter-spacing:0;">(granted free)</span></label>' +
        '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;min-height:20px;">' + (langChips || '<span style="font-size:11px;color:var(--text3);">None selected</span>') + '</div>' +
        '<select onchange="if(this.value){_cbAddLang(this.value);this.value=\'\';}" style="width:100%;padding:7px;border:1px solid var(--border);border-radius:4px;background:var(--parch-0);color:var(--ink);font-size:12px;">' +
          '<option value="">+ Add language…</option>' +
          LANG_LIST.filter(l => !selectedLangs.has(l)).map(l => '<option value="' + l + '">' + l + '</option>').join('') +
        '</select>' +
      '</div>' +

      // Weapon Skills
      '<div style="margin-bottom:16px;padding:12px;border:1px solid var(--border);border-radius:6px;background:rgba(255,255,255,0.03);">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:8px;">⚔ Weapon Skills</label>' +
        weaponHtml +
      '</div>' +

      // Armour
      '<div style="margin-bottom:16px;padding:12px;border:1px solid var(--border);border-radius:6px;background:rgba(255,255,255,0.03);">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:8px;">🛡 Armour Proficiency</label>' +
        armourHtml +
      '</div>' +

      // Spells
      '<div style="margin-bottom:16px;">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:5px;">📖 Spells <span style="font-weight:400;text-transform:none;letter-spacing:0;">(granted free)</span></label>' +
        '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:8px;min-height:20px;">' + (spellChips || '<span style="font-size:11px;color:var(--text3);">No spells granted</span>') + '</div>' +
        '<select onchange="if(this.value){_cbAddSpell(this.value);this.value=\'\';}" style="width:100%;padding:7px;border:1px solid var(--border);border-radius:4px;background:var(--parch-0);color:var(--ink);font-size:12px;">' +
          '<option value="">+ Add spell…</option>' + spellOptions +
        '</select>' +
      '</div>' +

      // Attribute Bonus
      '<div style="margin-bottom:16px;padding:12px;border:1px solid var(--border);border-radius:6px;background:rgba(255,255,255,0.03);">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:6px;">💪 Attribute Bonus <span style="font-weight:400;text-transform:none;letter-spacing:0;">(max +1 to one attribute)</span></label>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">' +
          '<select onchange="_cbDraft.attrKey=this.value;" style="padding:7px;border:1px solid var(--border);border-radius:4px;background:var(--parch-0);color:var(--ink);font-size:12px;min-width:150px;">' +
            '<option value=""' + (!_cbDraft.attrKey?' selected':'') + '>None</option>' + attrOptions +
          '</select>' +
          (_cbDraft.attrKey
            ? '<span style="font-size:12px;color:var(--green);">+1 ' + attrLabel + ' will be granted</span>'
            : '<span style="font-size:12px;color:var(--text3);">No attribute bonus</span>') +
        '</div>' +
      '</div>' +

      // Spell Power + Mana Regen
      '<div style="margin-bottom:16px;padding:12px;border:1px solid var(--border);border-radius:6px;background:rgba(255,255,255,0.03);">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:4px;">✨ Spell Power &amp; Mana Regen <span style="font-weight:400;text-transform:none;letter-spacing:0;">(combined max +2)</span></label>' +
        '<div style="font-size:11px;color:var(--text3);margin-bottom:10px;">Remaining: <strong style="color:' + (magicTotal>=2?'var(--red)':'var(--green)') + ';">' + (2-magicTotal) + '</strong> of 2</div>' +
        '<div style="display:flex;gap:20px;flex-wrap:wrap;">' +
          '<div><div style="font-size:11px;color:var(--text2);margin-bottom:5px;">Spell Power: <strong>' + (_cbDraft.spellpower||0) + '</strong></div>' +
            '<div style="display:flex;gap:4px;">' +
            [0,1,2].map(v => {
              const wouldTotal = v + (_cbDraft.manaregen||0);
              const disabled = wouldTotal > 2;
              return '<button onclick="if(' + wouldTotal + '<=2){_cbDraft.spellpower=' + v + ';_cbRenderModal();}" style="width:32px;height:32px;border:1px solid ' + ((_cbDraft.spellpower||0)===v?'var(--accent)':'var(--border)') + ';border-radius:4px;background:' + ((_cbDraft.spellpower||0)===v?'rgba(160,120,32,0.15)':'transparent') + ';color:' + ((_cbDraft.spellpower||0)===v?'var(--accent)':'var(--text2)') + ';cursor:pointer;font-size:12px;font-weight:700;opacity:' + (disabled?'0.35':'1') + ';">' + v + '</button>';
            }).join('') +
          '</div></div>' +
          '<div><div style="font-size:11px;color:var(--text2);margin-bottom:5px;">Mana Regen: <strong>' + (_cbDraft.manaregen||0) + '</strong></div>' +
            '<div style="display:flex;gap:4px;">' +
            [0,1,2].map(v => {
              const wouldTotal = (_cbDraft.spellpower||0) + v;
              const disabled = wouldTotal > 2;
              return '<button onclick="if(' + wouldTotal + '<=2){_cbDraft.manaregen=' + v + ';_cbRenderModal();}" style="width:32px;height:32px;border:1px solid ' + ((_cbDraft.manaregen||0)===v?'var(--accent)':'var(--border)') + ';border-radius:4px;background:' + ((_cbDraft.manaregen||0)===v?'rgba(160,120,32,0.15)':'transparent') + ';color:' + ((_cbDraft.manaregen||0)===v?'var(--accent)':'var(--text2)') + ';cursor:pointer;font-size:12px;font-weight:700;opacity:' + (disabled?'0.35':'1') + ';">' + v + '</button>';
            }).join('') +
          '</div></div>' +
        '</div>' +
      '</div>' +

      // Arcane Sense
      '<div style="margin-bottom:16px;padding:12px;border:1px solid var(--border);border-radius:6px;background:rgba(255,255,255,0.03);">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:6px;">👁 Arcane Sense <span style="font-weight:400;text-transform:none;letter-spacing:0;">(max +2)</span></label>' +
        '<div style="display:flex;gap:4px;">' +
        [0,1,2].map(v => '<button onclick="_cbDraft.arcane=' + v + ';_cbRenderModal();" style="width:36px;height:36px;border:1px solid ' + ((_cbDraft.arcane||0)===v?'var(--accent)':'var(--border)') + ';border-radius:4px;background:' + ((_cbDraft.arcane||0)===v?'rgba(160,120,32,0.15)':'transparent') + ';color:' + ((_cbDraft.arcane||0)===v?'var(--accent)':'var(--text2)') + ';cursor:pointer;font-size:13px;font-weight:700;">' + (v>0?'+'+v:v) + '</button>').join('') +
        '</div>' +
      '</div>' +

      // Total Mana
      '<div style="margin-bottom:24px;padding:12px;border:1px solid var(--border);border-radius:6px;background:rgba(255,255,255,0.03);">' +
        '<label style="display:block;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);margin-bottom:6px;">💧 Total Mana Bonus <span style="font-weight:400;text-transform:none;letter-spacing:0;">(max +5)</span></label>' +
        '<div style="display:flex;gap:4px;flex-wrap:wrap;">' +
        [0,1,2,3,4,5].map(v => '<button onclick="_cbDraft.totalMana=' + v + ';_cbRenderModal();" style="width:36px;height:36px;border:1px solid ' + ((_cbDraft.totalMana||0)===v?'var(--accent)':'var(--border)') + ';border-radius:4px;background:' + ((_cbDraft.totalMana||0)===v?'rgba(160,120,32,0.15)':'transparent') + ';color:' + ((_cbDraft.totalMana||0)===v?'var(--accent)':'var(--text2)') + ';cursor:pointer;font-size:13px;font-weight:700;">' + (v>0?'+'+v:v) + '</button>').join('') +
        '</div>' +
      '</div>' +

      // Summary
      '<div style="padding:12px;border:1px dashed var(--border);border-radius:6px;background:rgba(255,255,255,0.02);margin-bottom:4px;">' +
        _cbBuildSummaryHtml() +
      '</div>' +

    '</div>' + // end body

    // Footer
    '<div style="display:flex;justify-content:flex-end;gap:10px;padding:14px 18px;border-top:1px solid var(--border);background:var(--parch-1,#f5eed8);">' +
      '<button onclick="document.getElementById(\'cb-modal-overlay\').remove();" style="padding:8px 18px;border:1px solid var(--border);border-radius:4px;background:transparent;color:var(--text2);cursor:pointer;font-size:13px;">Cancel</button>' +
      '<button onclick="_cbSaveBackground();" style="padding:8px 22px;border:none;border-radius:4px;background:var(--gold,#b8922a);color:#fff;cursor:pointer;font-size:13px;font-weight:700;font-family:Cinzel,serif;">✦ Save Background</button>' +
    '</div>' +

  '</div>';

  document.body.appendChild(overlay);
  overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
}

// ── Skill picker toggle & filter ──────────────────────────────
function _cbToggleSkillPicker() {
  const picker = document.getElementById('cb-skill-picker');
  const arrow = document.getElementById('cb-skill-picker-arrow');
  if (!picker) return;
  const open = picker.style.display !== 'none';
  picker.style.display = open ? 'none' : 'block';
  if (arrow) arrow.textContent = open ? '▼' : '▲';
}

function _cbFilterSkills(query) {
  const q = (query || '').toLowerCase();
  const allSkills = (typeof SKILL_PRESETS !== 'undefined') ? SKILL_PRESETS : [];
  const filtered = q ? allSkills.filter(s => s.name.toLowerCase().includes(q) || (s.cat||'').toLowerCase().includes(q)) : allSkills;
  const selectedSkillSet = new Set(_cbDraft.skills || []);

  const skillCats = {};
  filtered.forEach(s => { const c = s.cat || 'General'; if (!skillCats[c]) skillCats[c] = []; skillCats[c].push(s); });

  let html = '';
  Object.entries(skillCats).forEach(([cat, items]) => {
    html += '<div style="font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--text3);padding:6px 0 3px;">' + cat + '</div>';
    items.forEach(s => {
      const isSel = selectedSkillSet.has(s.name);
      html += '<div onclick="_cbToggleSkill(\'' + s.name.replace(/'/g,"\\'") + '\')" style="display:flex;align-items:center;gap:8px;padding:6px 8px;cursor:pointer;border-radius:4px;background:' + (isSel?'rgba(85,192,112,0.1)':'transparent') + ';border:1px solid ' + (isSel?'var(--green)':'transparent') + ';margin-bottom:2px;">';
      html += '<span style="color:var(--green);font-size:12px;width:14px;">' + (isSel?'✦':'') + '</span>';
      html += '<div style="flex:1;"><div style="font-size:12px;color:var(--text);">' + s.name + '</div>';
      html += '<div style="font-size:10px;color:var(--text3);">' + (s.desc||'').substring(0,70) + '</div></div>';
      html += '<span style="font-size:10px;color:' + (isSel?'var(--green)':'var(--text3)') + ';">Basic</span>';
      html += '</div>';
    });
  });

  const list = document.getElementById('cb-skill-list');
  if (list) list.innerHTML = html;
}

function _cbToggleSkill(name) {
  if (!_cbDraft.skills) _cbDraft.skills = [];
  const idx = _cbDraft.skills.indexOf(name);
  if (idx >= 0) {
    _cbDraft.skills.splice(idx, 1);
  } else {
    _cbDraft.skills.push(name);
  }
  // Re-render picker in place (keep it open) and update chips at top
  const q = document.getElementById('cb-skill-search')?.value || '';
  _cbFilterSkills(q);
  // Update chips without closing modal
  const chips = [...new Set(_cbDraft.skills)].map((s, i) =>
    '<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid var(--green);border-radius:20px;font-size:11px;color:var(--green);background:rgba(85,192,112,0.08);">' +
    s + ' <span onclick="_cbRemoveSkill(' + i + ')" style="cursor:pointer;color:var(--red);margin-left:2px;font-size:13px;line-height:1;">&times;</span></span>'
  ).join('');
  // Find the chip container and update it
  const modal = document.getElementById('cb-modal-overlay');
  if (modal) {
    const skillSection = modal.querySelector('#cb-skill-search')?.closest('div[style*="border"]')?.previousElementSibling;
    // simpler: just re-render the whole modal to stay consistent
    const wasOpen = document.getElementById('cb-skill-picker')?.style.display !== 'none';
    _cbRenderModal();
    if (wasOpen) {
      const picker = document.getElementById('cb-skill-picker');
      const arrow  = document.getElementById('cb-skill-picker-arrow');
      if (picker) picker.style.display = 'block';
      if (arrow)  arrow.textContent = '▲';
      _cbFilterSkills(q);
      // Restore focus to search
      const search = document.getElementById('cb-skill-search');
      if (search) { search.value = q; search.focus(); }
    }
  }
}

function _cbRemoveSkill(i) { _cbDraft.skills.splice(i,1); _cbRenderModal(); }

function _cbBuildSummaryHtml() {
  const d = _cbDraft;
  const lines = [];
  if (d.name) lines.push('<strong>' + d.name + '</strong>');
  if (d.startingWealth > 0) lines.push('💰 ' + d.startingWealth + ' gp starting wealth');
  if (d.skills && d.skills.length) lines.push('📜 Skills (Basic): ' + d.skills.join(', '));
  if (d.languages && d.languages.length) lines.push('🗣 Languages: ' + d.languages.join(', '));
  if (d.weaponMode === 'grant' && d.weaponGrants && d.weaponGrants.length) lines.push('⚔ Weapon grants (Basic): ' + d.weaponGrants.join(', '));
  if (d.weaponMode === 'choose') lines.push('⚔ ' + d.weaponChooseCount + ' free weapon pick' + (d.weaponChooseCount>1?'s':'') + ' (Basic, player chooses)');
  if (d.armourMode === 'grant' && d.armourGrants && d.armourGrants.length) lines.push('🛡 Armour grants (Basic): ' + d.armourGrants.join(', '));
  if (d.armourMode === 'choose') lines.push('🛡 ' + d.armourChooseCount + ' free armour pick' + (d.armourChooseCount>1?'s':'') + ' (Basic, player chooses)');
  if (d.spells && d.spells.length) lines.push('📖 Spells: ' + d.spells.map(s=>s.name).join(', '));
  if (d.attrKey) {
    const lbl = WZ_ATTR_DEFS.find(a=>a.key===d.attrKey)?.label || d.attrKey;
    lines.push('💪 +1 ' + lbl);
  }
  if (d.spellpower > 0) lines.push('✨ +' + d.spellpower + ' Spell Power');
  if (d.manaregen > 0) lines.push('✨ +' + d.manaregen + ' Mana Regen');
  if (d.arcane > 0) lines.push('👁 +' + d.arcane + ' Arcane Sense');
  if (d.totalMana > 0) lines.push('💧 +' + d.totalMana + ' Total Mana');
  if (!lines.length) return '<span style="font-size:11px;color:var(--text3);">Fill in the fields above to preview your background.</span>';
  return '<div style="font-size:11px;color:var(--text2);line-height:1.9;">' + lines.join('<br>') + '</div>';
}

// ── Mutation helpers ──────────────────────────────────────────
function _cbAddLang(l) { if(!_cbDraft.languages) _cbDraft.languages=[]; if(!_cbDraft.languages.includes(l)) _cbDraft.languages.push(l); _cbRenderModal(); }
function _cbRemoveLang(i) { _cbDraft.languages.splice(i,1); _cbRenderModal(); }
function _cbAddWeaponGrant(name) { if(!_cbDraft.weaponGrants) _cbDraft.weaponGrants=[]; if(!_cbDraft.weaponGrants.includes(name)) _cbDraft.weaponGrants.push(name); _cbRenderModal(); }
function _cbRemoveWeaponGrant(i) { _cbDraft.weaponGrants.splice(i,1); _cbRenderModal(); }
function _cbAddArmourGrant(key) { if(!_cbDraft.armourGrants) _cbDraft.armourGrants=[]; if(!_cbDraft.armourGrants.includes(key)) _cbDraft.armourGrants.push(key); _cbRenderModal(); }
function _cbRemoveArmourGrant(i) { _cbDraft.armourGrants.splice(i,1); _cbRenderModal(); }
function _cbAddSpell(name) {
  if (!_cbDraft.spells) _cbDraft.spells = [];
  if (_cbDraft.spells.find(s=>s.name===name)) return;
  const sp = (typeof SPELL_LIBRARY !== 'undefined') ? SPELL_LIBRARY.find(x=>x.name===name) : null;
  _cbDraft.spells.push(sp ? {name:sp.name,level:sp.tier,school:sp.school} : {name,level:'',school:''});
  _cbRenderModal();
}
function _cbRemoveSpell(i) { _cbDraft.spells.splice(i,1); _cbRenderModal(); }

// ── Save & fully apply to wizard state ───────────────────────
function _cbSaveBackground() {
  const d = _cbDraft;
  if (!d.name || !d.name.trim()) {
    alert('Please give your background a name.');
    document.getElementById('cb-name')?.focus();
    return;
  }
  d.name = d.name.trim();

  // Build a WZ_BACKGROUNDS-compatible object
  const bgObj = {
    name: d.name,
    icon: '✦',
    skills: [...(d.skills || [])],
    feature: 'Custom background: ' + d.name,
    lore: 'A custom background crafted for this character.',
    _isCustom: true,
    _raw: d,
    grants: {
      armourProfs: d.armourMode === 'grant' ? (d.armourGrants||[]).map(k => k) : [],
      freeWeaponSkills: d.weaponMode === 'grant' ? (d.weaponGrants||[]).map(n => ({name:n, prof:'basic'})) : [],
      weaponChoices: d.weaponMode === 'choose' ? (d.weaponChooseCount||0) : 0,
      armourChoices: d.armourMode === 'choose' ? (d.armourChooseCount||0) : 0,
      languages: [...(d.languages||[])],
      freeSpells: [...(d.spells||[])],
      attrBonus: d.attrKey ? {[d.attrKey]: 1} : {},
      combatBonus: Object.fromEntries([['spellpower', d.spellpower||0],['manaregen', d.manaregen||0]].filter(([,v])=>v>0)),
      percBonus: d.arcane > 0 ? {arcane: d.arcane} : {},
      totalManaBonus: d.totalMana || 0,
      startingWealth: d.startingWealth || 0,
      features: [],
    },
  };

  // Remove any previous custom bg from WZ_BACKGROUNDS
  const prevIdx = WZ_BACKGROUNDS.findIndex(b => b._isCustom);
  if (prevIdx >= 0) WZ_BACKGROUNDS.splice(prevIdx, 1);
  WZ_BACKGROUNDS.unshift(bgObj);

  // Store draft for re-editing
  wzState.customBackground = d;

  // If a custom bg was previously applied, clean it up first
  if (wzAppliedBackground && (wzAppliedBackground === d.name || WZ_BACKGROUNDS.find(b=>b.name===wzAppliedBackground&&b._isCustom))) {
    wzRemoveBackgroundGrants();
  }

  // Close modal first
  document.getElementById('cb-modal-overlay')?.remove();

  // Select & apply the background — this calls wzApplyBackgroundGrants which we patched
  wzExpSelectBg(bgObj.name);

  // Now push all grants directly into wzState so they show up immediately everywhere
  _cbPushGrantsToWizard(bgObj);

  // Refresh all relevant panels
  wzBuildBgExp('exp-bg-list');
  wzRenderBgCard();

  // Refresh skills panel if on step 4
  const p4 = document.getElementById('wz-step4-panels');
  if (p4 && typeof buildWizardSkillsPanel === 'function') buildWizardSkillsPanel(p4);

  // Refresh armour/weapon panels if on step 7
  const p7armour = document.getElementById('wz-panel-armour');
  if (p7armour && typeof buildArmourPanel === 'function') buildArmourPanel(p7armour);
}

// ── Push all grants into wizard state immediately ─────────────
// Note: wzExpSelectBg → wzApplyBackgroundGrants already handles:
//   armourProfs (string keys), weaponChoices, attrBonus, combatBonus, percBonus, bg.skills
// This function handles the EXTRA fields that the base function does not, plus
// ensures armourProfs are stored as objects for the wizard UI to render correctly.
function _cbPushGrantsToWizard(bgObj) {
  const g = bgObj.grants;

  // Normalise armourProfs to objects (base function may have pushed strings)
  if (!wzState.armourProfs) wzState.armourProfs = [];
  wzState.armourProfs = wzState.armourProfs.map(a =>
    typeof a === 'string' ? { key: a, level: 'basic', source: 'Background (free)' } : a
  );
  // Ensure granted armour profs are in object form
  (g.armourProfs || []).forEach(key => {
    if (!wzState.armourProfs.find(a => a.key === key)) {
      wzState.armourProfs.push({ key, level: 'basic', source: 'Background (free)' });
    }
  });

  // Armour free-choice count
  if ((g.armourChoices || 0) > 0) {
    wzState.bgArmourChoices = g.armourChoices;
    wzState.bgArmourPicks = wzState.bgArmourPicks || [];
  }

  // Weapon skills (specific grants — base function handles weaponChoices count only)
  if (!wzState.weaponSkills) wzState.weaponSkills = [];
  (g.freeWeaponSkills || []).forEach(ws => {
    if (!wzState.weaponSkills.find(w => w.name === ws.name)) {
      wzState.weaponSkills.push({ name: ws.name, prof: 'basic', source: 'Background (free)' });
    }
  });

  // Languages (base function does not handle these)
  if (!wzState.wzLanguages) wzState.wzLanguages = [];
  (g.languages || []).forEach(l => {
    if (!wzState.wzLanguages.includes(l)) wzState.wzLanguages.push(l);
  });

  // Spells (base function does not handle these)
  if (!wzState.spells) wzState.spells = [];
  (g.freeSpells || []).forEach(sp => {
    if (!wzState.spells.find(s => s.name === sp.name)) {
      wzState.spells.push({ ...sp, source: 'Background (free)' });
    }
  });

  // Total mana bonus (base function does not handle this)
  if ((g.totalManaBonus || 0) > 0) {
    wzState.bgTotalManaBonus = g.totalManaBonus;
  }

  // Starting wealth
  if ((g.startingWealth || 0) > 0) {
    wzState.startingWealth = g.startingWealth;
  }

  wzUpdateCPDisplay();
}

// ── Patch wzApplyBackgroundGrants to handle custom extra grants ──
const _origApplyBg = wzApplyBackgroundGrants;
window.wzApplyBackgroundGrants = function(bgName) {
  _origApplyBg(bgName);
  const allBgs = typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined' ? [...WZ_BACKGROUNDS, ...WZ_ANIMAL_BACKGROUNDS] : [...WZ_BACKGROUNDS];
  const bg = allBgs.find(b => b.name === bgName);
  if (!bg || !bg._isCustom) return;
  const g = bg.grants;
  if (g.languages && g.languages.length) {
    if (!wzState.wzLanguages) wzState.wzLanguages = [];
    g.languages.forEach(l => { if (!wzState.wzLanguages.includes(l)) wzState.wzLanguages.push(l); });
  }
  if (g.freeSpells && g.freeSpells.length) {
    if (!wzState.spells) wzState.spells = [];
    g.freeSpells.forEach(sp => {
      if (!wzState.spells.find(s => s.name === sp.name)) wzState.spells.push({...sp, source:'Background (free)'});
    });
  }
  if (g.totalManaBonus > 0) wzState.bgTotalManaBonus = g.totalManaBonus;
  if (g.armourChoices > 0) { wzState.bgArmourChoices = g.armourChoices; wzState.bgArmourPicks = wzState.bgArmourPicks || []; }
};

const _origRemoveBg = wzRemoveBackgroundGrants;
window.wzRemoveBackgroundGrants = function() {
  const prevName = wzAppliedBackground;
  const allBgs = typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined' ? [...WZ_BACKGROUNDS, ...WZ_ANIMAL_BACKGROUNDS] : [...WZ_BACKGROUNDS];
  const prev = allBgs.find(b => b.name === prevName);
  if (prev && prev._isCustom) {
    const g = prev.grants;
    if (g.languages && wzState.wzLanguages) {
      g.languages.forEach(l => { const i = wzState.wzLanguages.indexOf(l); if (i>=0) wzState.wzLanguages.splice(i,1); });
    }
    if (g.freeSpells && wzState.spells) {
      wzState.spells = wzState.spells.filter(s => s.source !== 'Background (free)');
    }
    if (g.percBonus && wzState.perc) {
      Object.entries(g.percBonus).forEach(([k,v]) => { wzState.perc[k] = (wzState.perc[k]||0) - v; });
    }
    wzState.bgTotalManaBonus = 0;
    wzState.bgArmourChoices = 0;
    wzState.bgArmourPicks = [];
  }
  _origRemoveBg();
};
