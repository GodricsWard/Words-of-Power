// ═══════════════════════════════════════════════════════════════
// WIZARD: Character Creation Wizard State & Step Logic
// ═══════════════════════════════════════════════════════════════

const WZ_WORD_COST = 15;

// ── SPECIES DATA ─────────────────────────────────────────────────
// WZ_SPECIES — moved to data/wz_species.js

// Track which species grants are currently applied to wzState
let wzAppliedSpecies = null;


// Refresh character sheet stat displays immediately after wizard changes
function wzRefreshSheetStats() {
  // Rebuild the stats cards in the wizard review step if open
  const reviewEl = document.getElementById('wz-review');
  if (reviewEl && wzState.step === wzState.totalSteps && typeof buildWzReview === 'function') {
    buildWzReview(reviewEl);
  }
  // Also rebuild step 3 panels (attributes) if mounted, to update cost badges
  const s3 = document.getElementById('wz-step3-panels');
  if (s3) {
    const ap = document.getElementById('wz-s3-attr'); if (ap && typeof buildAttrPanel === 'function') buildAttrPanel(ap);
    const cp = document.getElementById('wz-s3-combat'); if (cp && typeof buildCombatPanel === 'function') buildCombatPanel(cp);
    const pp = document.getElementById('wz-s3-perc'); if (pp && typeof buildPercPanel === 'function') buildPercPanel(pp);
  }
}

function wzApplySpeciesGrants(speciesName) {
  // First, remove any previously applied species grants
  wzRemoveSpeciesGrants();

  const s = WZ_SPECIES.find(x => x.name === speciesName);
  if (!s) return;

  // Apply perception grants (free, not costing CP)
  Object.entries(s.percGrants || {}).forEach(([k, v]) => {
    wzState.perc[k] = (wzState.perc[k] || 0) + v;
  });

  // Apply attribute grants (free)
  Object.entries(s.attrGrants || {}).forEach(([k, v]) => {
    wzState.attrs[k] = (wzState.attrs[k] || 0) + v;
  });

  // Apply CP bonus (add to total, not spent)
  if (s.cpBonus) {
    wzState.cpTotal += s.cpBonus;
    wzUpdateCPDisplay();
  }

  wzAppliedSpecies = speciesName;

  // Apply forced traits from species (e.g. Nephilim grants Towering)
  if (s.forcedTraits && s.forcedTraits.length) {
    if (!wzState.traits) wzState.traits = [];
    s.forcedTraits.forEach(ft => {
      if (!wzState.traits.find(t => t.name === ft.name && t.source === 'species')) {
        wzState.traits.push({ name: ft.name, cat: ft.cat, cost: 0, desc: ft.desc, customDesc: '', source: 'species' });
      }
    });
  }

  // Refresh open panel if it's perc or attrs
  if (wzState.activeSpendTab === 'perception') buildSpendPanel('perception');
  if (wzState.activeSpendTab === 'attributes') buildSpendPanel('attributes');
}

function wzRemoveSpeciesGrants() {
  if (!wzAppliedSpecies) return;
  const prev = WZ_SPECIES.find(x => x.name === wzAppliedSpecies);
  if (!prev) { wzAppliedSpecies = null; return; }

  Object.entries(prev.percGrants || {}).forEach(([k, v]) => {
    wzState.perc[k] = (wzState.perc[k] || 0) - v;
  });
  Object.entries(prev.attrGrants || {}).forEach(([k, v]) => {
    wzState.attrs[k] = (wzState.attrs[k] || 0) - v;
  });
  if (prev.cpBonus) {
    wzState.cpTotal -= prev.cpBonus;
    wzUpdateCPDisplay();
  }

  // Remove forced traits from previous species
  if (prev.forcedTraits && prev.forcedTraits.length && wzState.traits) {
    const forcedNames = new Set(prev.forcedTraits.map(ft => ft.name));
    wzState.traits = wzState.traits.filter(t => !(t.source === 'species' && forcedNames.has(t.name)));
  }

  wzAppliedSpecies = null;
}

// ── BACKGROUND DATA ───────────────────────────────────────────────
// WZ_BACKGROUNDS — moved to data/wz_backgrounds.js

// WZ_ANIMAL_BACKGROUNDS — moved to data/wz_animal_backgrounds.js
let wzAppliedBackground = null;

// Weapon choices state: background may give free proficient weapon slots
// stored as wzState.bgWeaponChoices = [{name, chosen}]

function wzApplyBackgroundGrants(bgName) {
  wzRemoveBackgroundGrants();
  const bg = WZ_BACKGROUNDS.find(b => b.name === bgName) || (typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined' ? WZ_ANIMAL_BACKGROUNDS.find(b => b.name === bgName) : null);
  if (!bg) return;
  // Free armour profs — normalise array to objects first, then add granted types
  // (no implies chain — shield is separate and must be explicitly granted)
  if (!wzState.armourProfs) wzState.armourProfs = [];
  if (wzState.armourProfs.length && typeof wzState.armourProfs[0] === 'string') {
    wzState.armourProfs = wzState.armourProfs.map(k => ({key:k, level:'basic', source:'legacy'}));
  }
  (bg.grants.armourProfs || []).forEach(key => {
    if (!wzState.armourProfs.find(a => a.key === key)) {
      wzState.armourProfs.push({key, level:'basic', source:'Background (free)'});
    }
  });
  // Free weapon choices
  wzState.bgWeaponChoices = bg.grants.weaponChoices || 0;
  wzState.bgWeaponPicks   = wzState.bgWeaponPicks || [];
  wzState.bgWeaponPicks   = wzState.bgWeaponPicks.slice(0, wzState.bgWeaponChoices);
  // Attribute bonuses
  if (bg.grants.attrBonus) {
    Object.entries(bg.grants.attrBonus).forEach(([k, v]) => {
      wzState.attrs[k] = (wzState.attrs[k] || 0) + v;
    });
  }
  // Combat stat bonuses
  if (bg.grants.combatBonus) {
    Object.entries(bg.grants.combatBonus).forEach(([k, v]) => {
      wzState.combat[k] = (wzState.combat[k] || 0) + v;
    });
  }
  // Perception bonuses
  if (bg.grants.percBonus) {
    Object.entries(bg.grants.percBonus).forEach(([k, v]) => {
      wzState.perc[k] = (wzState.perc[k] || 0) + v;
    });
  }
  // Free skills from background
  if (bg.grants.freeSkills) {
    bg.grants.freeSkills.forEach(sk => {
      const name = typeof sk === 'string' ? sk : sk.name;
      const prof = typeof sk === 'string' ? 'proficient' : (sk.prof || 'proficient');
      if (!wzState.skills.find(s => s.name === name)) {
        wzState.skills.push({ name, prof, source: 'Background (free)' });
      }
    });
  }

  // bg.skills array — always basic level
  if (bg.skills && bg.skills.length) {
    bg.skills.forEach(skillName => {
      if (!wzState.skills.find(s => s.name === skillName)) {
        wzState.skills.push({ name: skillName, prof: 'basic', source: 'Background (free)' });
      }
    });
  }

  // Free weapon skills — always basic
  if (bg.grants && bg.grants.freeWeaponSkills) {
    bg.grants.freeWeaponSkills.forEach(ws => {
      const name = typeof ws === 'string' ? ws : ws.name;
      if (!wzState.weaponSkills.find(w => w.name === name)) {
        wzState.weaponSkills.push({ name, prof: 'basic', source: 'Background (free)' });
      }
    });
  }

  // Languages
  if (bg.grants && bg.grants.languages) {
    if (!wzState.wzLanguages) wzState.wzLanguages = [];
    bg.grants.languages.forEach(l => { if (!wzState.wzLanguages.includes(l)) wzState.wzLanguages.push(l); });
  }

  // Spells
  if (bg.grants && bg.grants.freeSpells && bg.grants.freeSpells.length) {
    if (!wzState.spells) wzState.spells = [];
    bg.grants.freeSpells.forEach(sp => {
      const name = typeof sp === 'string' ? sp : (sp.name || '');
      if (!name) return;
      if (!wzState.spells.find(s => s.name === name)) {
        const spData = (typeof SPELL_LIBRARY !== 'undefined') ? SPELL_LIBRARY.find(x => x.name === name) : null;
        wzState.spells.push(spData
          ? { name: spData.name, level: spData.tier || sp.tier || '', school: spData.school || sp.school || '', manaCost: spData.manaCost || 0, source: 'Background (free)' }
          : { name, level: sp.tier || '', school: sp.school || '', source: 'Background (free)' });
      }
    });
  }

  // Free spell choice allowance (player picks on step 6)
  if (bg.grants && (bg.grants.freeSpellCount || 0) > 0) {
    wzState.vocationFreeSpells = (wzState.vocationFreeSpells || 0) + bg.grants.freeSpellCount;
  }

  // Free weapon choice allowance (player picks on step 7)
  if (bg.grants && (bg.grants.freeWeaponCount || 0) > 0) {
    wzState.vocationFreeWeapons = (wzState.vocationFreeWeapons || 0) + bg.grants.freeWeaponCount;
  }

  // Free language choice allowance (player picks on step 4)
  if (bg.grants && (bg.grants.freeLanguageCount || 0) > 0) {
    wzState.vocationFreeLanguages = (wzState.vocationFreeLanguages || 0) + bg.grants.freeLanguageCount;
  }

  // Total mana bonus from background
  if (bg.grants && (bg.grants.totalManaBonus || 0) > 0) {
    wzState.bgTotalManaBonus = (wzState.bgTotalManaBonus || 0) + bg.grants.totalManaBonus;
  }

  // Apply background features (from premade vocation data)
  if (bg.grants && bg.grants.features && bg.grants.features.length) {
    if (!wzState.features) wzState.features = [];
    bg.grants.features.forEach(f => {
      if (!wzState.features.find(x => x.name === f.name)) {
        wzState.features.push({ name: f.name, src: bgName, desc: f.desc || '' });
      }
    });
  }

  wzAppliedBackground = bgName;

  // ── Refresh all mounted wizard panels ───────────────────────
  // Step 3: Attributes / Perception / Combat (bonuses may have changed)
  const _s3 = document.getElementById('wz-step3-panels');
  if (_s3) {
    const _ap = document.getElementById('wz-s3-attr');   if (_ap && typeof buildAttrPanel   === 'function') buildAttrPanel(_ap);
    const _pp = document.getElementById('wz-s3-perc');   if (_pp && typeof buildPercPanel   === 'function') buildPercPanel(_pp);
    const _cp = document.getElementById('wz-s3-combat'); if (_cp && typeof buildCombatPanel === 'function') buildCombatPanel(_cp);
  }
  // Step 4: Skills + Languages
  const _p4 = document.getElementById('wz-step4-panels');
  if (_p4 && typeof buildWizardSkillsPanel === 'function') buildWizardSkillsPanel(_p4);
  // Step 6: Magic / Spells
  const _p6 = document.getElementById('wz-step6-panels');
  if (_p6 && typeof buildMagicPanel === 'function') buildMagicPanel(_p6);
  // Step 7: Weapons + Armour
  const _p7 = document.getElementById('wz-step7-panels');
  if (_p7 && typeof buildCombatAndArmourPage === 'function') buildCombatAndArmourPage(_p7);
  // Legacy spend tabs
  if (wzState.activeSpendTab === 'armour')     buildSpendPanel('armour');
  if (wzState.activeSpendTab === 'weapons')    buildSpendPanel('weapons');
  if (wzState.activeSpendTab === 'attributes') buildSpendPanel('attributes');
  if (wzState.activeSpendTab === 'perception') buildSpendPanel('perception');
  if (wzState.activeSpendTab === 'combat')     buildSpendPanel('combat');
  if (wzState.activeSpendTab === 'skills')     buildSpendPanel('skills');

  wzUpdateCPDisplay();
  wzRecalcCP();
}

function wzRemoveBackgroundGrants() {
  if (!wzAppliedBackground) return;
  const allBgs = typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined'
    ? [...WZ_BACKGROUNDS, ...WZ_ANIMAL_BACKGROUNDS]
    : [...WZ_BACKGROUNDS];
  const prev = allBgs.find(b => b.name === wzAppliedBackground);
  if (!prev) { wzAppliedBackground = null; return; }

  // Remove armour profs (object or string form)
  wzState.armourProfs = (wzState.armourProfs || []).filter(a => {
    const k = typeof a === 'string' ? a : a.key;
    const src = typeof a === 'object' ? a.source : '';
    return src !== 'Background (free)';
  });

  wzState.bgWeaponChoices = 0;
  wzState.bgWeaponPicks   = [];
  wzState.bgArmourChoices = 0;
  wzState.bgArmourPicks   = [];

  // Remove stat bonuses
  if (prev.grants) {
    if (prev.grants.attrBonus) Object.entries(prev.grants.attrBonus).forEach(([k,v]) => { wzState.attrs[k] = (wzState.attrs[k]||0) - v; });
    if (prev.grants.combatBonus) Object.entries(prev.grants.combatBonus).forEach(([k,v]) => { wzState.combat[k] = (wzState.combat[k]||0) - v; });
    if (prev.grants.percBonus) Object.entries(prev.grants.percBonus).forEach(([k,v]) => { wzState.perc[k] = (wzState.perc[k]||0) - v; });
    // Remove languages granted by this background
    if (prev.grants.languages) {
      wzState.wzLanguages = (wzState.wzLanguages||[]).filter(l => {
        const name = typeof l === 'object' ? l.name : l;
        return !(prev.grants.languages||[]).includes(name);
      });
    }
    // Remove free choice allowances from vocation
    if ((prev.grants.freeWeaponCount || 0) > 0) {
      wzState.vocationFreeWeapons = Math.max(0, (wzState.vocationFreeWeapons || 0) - prev.grants.freeWeaponCount);
      // Remove any vocation-free weapon picks
      wzState.weaponSkills = (wzState.weaponSkills || []).filter(w => w.source !== 'Vocation (free)');
    }
    if ((prev.grants.freeLanguageCount || 0) > 0) {
      wzState.vocationFreeLanguages = Math.max(0, (wzState.vocationFreeLanguages || 0) - prev.grants.freeLanguageCount);
      // Remove free language picks
      wzState.wzLanguages = (wzState.wzLanguages || []).filter(l => !(typeof l === 'object' && l._free));
    }
    // Remove spells granted by this background
    wzState.spells = (wzState.spells||[]).filter(s => s.source !== 'Background (free)');
    // Remove free spell allowance
    if ((prev.grants.freeSpellCount || 0) > 0) {
      wzState.vocationFreeSpells = Math.max(0, (wzState.vocationFreeSpells || 0) - prev.grants.freeSpellCount);
    }
    // Remove total mana bonus
    if ((prev.grants.totalManaBonus || 0) > 0) {
      wzState.bgTotalManaBonus = Math.max(0, (wzState.bgTotalManaBonus || 0) - prev.grants.totalManaBonus);
    }
    // Remove features granted by this background
    if (prev.grants && prev.grants.features && prev.grants.features.length) {
      const fNames = new Set(prev.grants.features.map(f => f.name));
      wzState.features = (wzState.features||[]).filter(f => !(fNames.has(f.name) && f.src === wzAppliedBackground));
    }
    // Remove weapon skills granted directly (freeWeaponSkills)
    if (prev.grants.freeWeaponSkills && prev.grants.freeWeaponSkills.length) {
      const freeNames = new Set(prev.grants.freeWeaponSkills.map(w => typeof w === 'string' ? w : w.name));
      wzState.weaponSkills = (wzState.weaponSkills||[]).filter(w => !(freeNames.has(w.name) && w.source === 'Background (free)'));
    }
    // Remove skills granted directly (bg.skills)
    if (prev.skills && prev.skills.length) {
      const bgSkillNames = new Set(prev.skills);
      wzState.skills = (wzState.skills||[]).filter(s => !(bgSkillNames.has(s.name) && s.source === 'Background (free)'));
    }
    // Remove starting wealth
    if (prev.grants.startingWealth) {
      wzState.startingWealth = Math.max(0, (wzState.startingWealth||0) - prev.grants.startingWealth);
    }
  }

  // Remove all background-sourced skills and weapon skills
  wzState.skills       = (wzState.skills||[]).filter(s => s.source !== 'Background (free)');
  wzState.weaponSkills = (wzState.weaponSkills||[]).filter(w => w.source !== 'Background (free)');

  wzAppliedBackground = null;
}

// Portrait data URL stored in state
let wzPortraitData = null;

function wzLoadPortrait(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    wzPortraitData = e.target.result;
    const img = document.getElementById('wz-portrait-img');
    const ph  = document.getElementById('wz-portrait-ph');
    if (img) { img.src = wzPortraitData; img.style.display = 'block'; }
    if (ph)  ph.style.display = 'none';
  };
  reader.readAsDataURL(file);
}

function wzBuildSpeciesGrid() {
  // Species is now selected via popup — just update the display
  if (typeof updateSpeciesSelectedDisplay === 'function') updateSpeciesSelectedDisplay();
  if (wzState.species) wzSelectSpecies(wzState.species, true);
  renderKinSection();
}

// Renders the Animal Kin picker on Step 1 (outside the popup), visible after species is chosen
function renderKinSection() {
  const sec = document.getElementById('wz-kin-section');
  if (!sec) return;
  const s = WZ_SPECIES.find(x => x.name === wzState.species);
  if (!s || !s.animalKin || !s.animalKin.length) {
    sec.style.display = 'none';
    sec.innerHTML = '';
    return;
  }
  sec.style.display = '';
  let html = '<div style="font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--accent2);margin-bottom:6px;">Animal Kin</div>';
  html += '<select class="screen-input" id="wz-kin-sel" style="font-size:13px;padding:8px 10px;width:100%;margin-bottom:10px;">';
  html += '<option value="">— Select your animal —</option>';
  s.animalKin.forEach(k => {
    html += '<option value="' + k.name + '"' + (wzState.animalKin === k.name ? ' selected' : '') + '>' + k.name + '</option>';
  });
  html += '</select>';
  html += '<div id="wz-kin-section-detail"></div>';
  sec.innerHTML = html;

  document.getElementById('wz-kin-sel').onchange = function() {
    if (wzState.animalKin && wzState.skills) {
      wzState.skills = wzState.skills.filter(sk => sk.source !== 'Animal Kin');
    }
    wzState.animalKin = this.value;
    if (this.value && s.animalKin) {
      const kin = s.animalKin.find(k => k.name === this.value);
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
    wzRenderAnimalKinDetail(s, this.value, sec);
  };

  // Render detail for currently selected kin
  if (wzState.animalKin) wzRenderAnimalKinDetail(s, wzState.animalKin, sec);
}

function wzRenderAnimalKinDetail(species, kinName, container) {
  let detailEl = container.querySelector('#wz-kin-detail');
  if (!detailEl) { detailEl = document.createElement('div'); detailEl.id = 'wz-kin-detail'; container.appendChild(detailEl); }
  detailEl.innerHTML = '';

  if (!kinName) return;
  const kin = (species.animalKin || []).find(k => k.name === kinName);
  if (!kin) return;

  let html = '<div style="padding:10px 12px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:4px;">' +
    '<div style="font-family:Cinzel,serif;font-size:14px;font-weight:700;color:var(--accent2);margin-bottom:8px;">' + kin.name + '</div>' +
    '<div class="sc-ability-chips">';
  (kin.traits || []).forEach(t => {
    html += '<span class="sc-ability-chip">' + t.name + '<span class="chip-tip">' + t.desc + '</span></span>';
  });
  html += '</div></div>';
  detailEl.innerHTML = html;
}


// ── CARD GRID RENDERERS ─────────────────────────────────────────
// wzRenderSpeciesCards removed — using popup

// wzRenderBgCards removed — using popup

function wzSelectSpecies(name, skipGrants) {
  const s = WZ_SPECIES.find(x => x.name === name);
  const detail = null; // old detail panel removed
  const sel = document.getElementById('wz-species-select');
  if (sel) sel.value = name || '';

  if (!s || !name) {
    if (detail) detail.style.display = 'none';
    if (!skipGrants) { wzRemoveSpeciesGrants(); wzState.species = ''; wzState.animalKin = ''; }
    if (typeof renderKinSection === 'function') renderKinSection();
    return;
  }

  // Clear kin if switching away from a species that has kin
  if (!skipGrants && wzState.animalKin && !(s.animalKin && s.animalKin.length)) {
    wzState.animalKin = '';
  }

  wzState.species = name;
  if (!skipGrants) wzApplySpeciesGrants(name);
  if (!skipGrants && typeof renderKinSection === 'function') renderKinSection();

  // Rebuild background dropdown (Animal Folk has different backgrounds)
  // Clear current background if it's from the wrong list
  if (!skipGrants && wzState.background) {
    const isAnimal = name === 'Animal Folk';
    const inStandard = WZ_BACKGROUNDS.find(b => b.name === wzState.background);
    const inAnimal = (typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined') ? WZ_ANIMAL_BACKGROUNDS.find(b => b.name === wzState.background) : null;
    if ((isAnimal && !inAnimal) || (!isAnimal && !inStandard)) {
      wzState.background = '';
      if (typeof wzRemoveBackgroundGrants === 'function') wzRemoveBackgroundGrants();
    }
  }
  wzBuildBackgroundGrid();

  if (detail) {
    detail.style.display = '';
    const iconEl = null /* wz-species-icon removed */;
    const nameEl = null /* wz-species-name removed */;
    const loreEl = null /* wz-species-lore removed */;
    const bonusEl = null /* wz-species-bonus removed */;

    if (iconEl) iconEl.textContent = s.icon;
    if (nameEl) nameEl.textContent = s.name;
    if (loreEl) loreEl.textContent = s.lore || '';

    if (bonusEl) {
      bonusEl.innerHTML = '';
      const traits = s.racialTraits || [];
      if (traits.length) {
        const chipContainer = document.createElement('div');
        chipContainer.className = 'sc-ability-chips';
        traits.forEach(t => {
          const chip = document.createElement('span');
          chip.className = 'sc-ability-chip';
          chip.innerHTML = t.name + '<span class="chip-tip">' + t.desc + '</span>';
          chipContainer.appendChild(chip);
        });
        bonusEl.appendChild(chipContainer);
      }

      // Animal Kin selector (only for Animal Folk)
      if (s.animalKin && s.animalKin.length) {
        const kinSection = document.createElement('div');
        kinSection.style.cssText = 'margin-top:10px;';

        const kinLabel = document.createElement('div');
        kinLabel.style.cssText = 'font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--accent2);margin-bottom:6px;';
        kinLabel.textContent = 'Choose your Animal Kin';
        kinSection.appendChild(kinLabel);

        const kinSel = document.createElement('select');
        kinSel.className = 'screen-input';
        kinSel.style.cssText = 'font-size:13px;padding:8px 10px;width:100%;margin-bottom:8px;';
        kinSel.innerHTML = '<option value="">\u2014 Select your animal \u2014</option>';
        s.animalKin.forEach(k => {
          const opt = document.createElement('option');
          opt.value = k.name;
          opt.textContent = k.name;
          if (wzState.animalKin === k.name) opt.selected = true;
          kinSel.appendChild(opt);
        });
        kinSel.onchange = () => {
          // Remove skills from previous kin
          if (wzState.animalKin && wzState.skills) {
            wzState.skills = wzState.skills.filter(sk => sk.source !== 'Animal Kin');
          }
          wzState.animalKin = kinSel.value;
          // Grant skills from new kin
          if (kinSel.value && s.animalKin) {
            const kin = s.animalKin.find(k => k.name === kinSel.value);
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
          wzRenderAnimalKinDetail(s, kinSel.value, kinSection);
        };
        kinSection.appendChild(kinSel);

        // Detail container
        const kinDetail = document.createElement('div');
        kinDetail.id = 'wz-kin-detail';
        kinSection.appendChild(kinDetail);

        bonusEl.appendChild(kinSection);

        // Restore selection
        if (wzState.animalKin) wzRenderAnimalKinDetail(s, wzState.animalKin, kinSection);
      }
    }
  }
}

function wzBuildBackgroundGrid() {
  // Background is now selected via popup — just update the display
  if (typeof updateBgSelectedDisplay === 'function') updateBgSelectedDisplay();
  if (wzState.background) wzSelectBackground(wzState.background);
}

function wzSelectBackground(name, skipGrants) {
  const b = WZ_BACKGROUNDS.find(x => x.name === name) || (typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined' ? WZ_ANIMAL_BACKGROUNDS.find(x => x.name === name) : null);
  const detail = null /* wz-background-detail removed */;
  const sel = document.getElementById('wz-background-select');
  if (sel) sel.value = name || '';

  if (!b || !name) {
    if (detail) detail.style.display = 'none';
    if (!skipGrants) { if (typeof wzRemoveBackgroundGrants === 'function') wzRemoveBackgroundGrants(); wzState.background = ''; }
    return;
  }

  wzState.background = name;
  if (!skipGrants) wzApplyBackgroundGrants(name);
  wzState.startingWealth = (b.grants && b.grants.startingWealth) || 10;

  if (detail) {
    detail.style.display = '';
    const iconEl = null /* wz-bg-icon removed */;
    const nameEl = null /* wz-bg-name removed */;
    const loreEl = null /* wz-bg-lore removed */;
    const grantsEl = null /* wz-bg-grants removed */;
    const featureEl = null /* wz-bg-feature removed */;

    if (iconEl) iconEl.textContent = b.icon;
    if (nameEl) nameEl.textContent = b.name;
    if (loreEl) loreEl.textContent = b.lore || '';

    if (grantsEl) {
      grantsEl.innerHTML = '';
      const chipContainer = document.createElement('div');
      chipContainer.className = 'sc-ability-chips';

      // Skills chip
      if (b.skills && b.skills.length) {
        const chip = document.createElement('span');
        chip.className = 'sc-ability-chip';
        chip.innerHTML = 'Skills' + '<span class="chip-tip">Grants proficiency in: ' + b.skills.join(', ') + '</span>';
        chipContainer.appendChild(chip);
      }

      // Armour profs chip
      if (b.grants.armourProfs && b.grants.armourProfs.length) {
        const chip = document.createElement('span');
        chip.className = 'sc-ability-chip';
        chip.style.color = 'var(--green,#55c070)';
        chip.style.borderColor = 'rgba(85,192,112,0.3)';
        chip.style.background = 'rgba(85,192,112,0.08)';
        chip.innerHTML = 'Armour Training' + '<span class="chip-tip">Free armour proficiency: ' + b.grants.armourProfs.join(', ') + '</span>';
        chipContainer.appendChild(chip);
      }

      // Weapon choices chip
      if (b.grants.weaponChoices) {
        const chip = document.createElement('span');
        chip.className = 'sc-ability-chip';
        chip.style.color = 'var(--green,#55c070)';
        chip.style.borderColor = 'rgba(85,192,112,0.3)';
        chip.style.background = 'rgba(85,192,112,0.08)';
        chip.innerHTML = b.grants.weaponChoices + ' Free Weapon' + (b.grants.weaponChoices>1?'s':'') + '<span class="chip-tip">Choose ' + b.grants.weaponChoices + ' weapon proficienc' + (b.grants.weaponChoices>1?'ies':'y') + ' at no CP cost.</span>';
        chipContainer.appendChild(chip);
      }

      // Starting wealth chip
      if (b.grants.startingWealth) {
        const chip = document.createElement('span');
        chip.className = 'sc-ability-chip';
        chip.style.color = 'var(--accent2)';
        chip.style.borderColor = 'rgba(160,120,32,0.3)';
        chip.style.background = 'rgba(160,120,32,0.08)';
        chip.innerHTML = b.grants.startingWealth + ' gp' + '<span class="chip-tip">Starting gold from background: ' + b.grants.startingWealth + ' gold pieces.</span>';
        chipContainer.appendChild(chip);
      }

      // Combat bonus chips
      const cb = b.grants.combatBonus || {};
      Object.entries(cb).forEach(([k,v]) => {
        const labels = {initiative:'Initiative',spellpower:'Spell Power',manaregen:'Mana Regen',reaction:'Reaction',action:'Action'};
        const chip = document.createElement('span');
        chip.className = 'sc-ability-chip';
        chip.style.color = '#50c8c8';
        chip.style.borderColor = 'rgba(80,200,200,0.3)';
        chip.style.background = 'rgba(80,200,200,0.08)';
        chip.innerHTML = '+' + v + ' ' + (labels[k]||k) + '<span class="chip-tip">Background grants +' + v + ' to ' + (labels[k]||k) + '.</span>';
        chipContainer.appendChild(chip);
      });

      // Perception bonus chips
      const pb = b.grants.percBonus || {};
      Object.entries(pb).forEach(([k,v]) => {
        const chip = document.createElement('span');
        chip.className = 'sc-ability-chip';
        chip.style.color = '#50c8c8';
        chip.style.borderColor = 'rgba(80,200,200,0.3)';
        chip.style.background = 'rgba(80,200,200,0.08)';
        chip.innerHTML = '+' + v + ' ' + k[0].toUpperCase()+k.slice(1) + '<span class="chip-tip">Background grants +' + v + ' to ' + k[0].toUpperCase()+k.slice(1) + ' perception.</span>';
        chipContainer.appendChild(chip);
      });

      // Feature chips (from grants.features)
      const feats = b.grants.features || [];
      feats.forEach(f => {
        const chip = document.createElement('span');
        chip.className = 'sc-ability-chip';
        chip.style.color = '#a070d0';
        chip.style.borderColor = 'rgba(160,112,208,0.3)';
        chip.style.background = 'rgba(160,112,208,0.08)';
        chip.innerHTML = f.name + '<span class="chip-tip">' + f.desc + '</span>';
        chipContainer.appendChild(chip);
      });

      grantsEl.appendChild(chipContainer);
    }

    if (featureEl) featureEl.textContent = '';
  }
}


// ── State ────────────────────────────────────────────────────────
let wzState = {
  step: 1, totalSteps: 9,
  name:'', species:'', background:'', gender:'male', level:1,
  cpTotal: 40, cpSpent: 0, startingWealth: 0,
  attrs:    { str:0, agi:0, con:0, int:0, wil:0 },
  perc:     { hearing:0, sight:0, smell:0, arcane:0 },
  combat:   { action:1, reaction:1, initiative:0, spellpower:0, manaregen:0 },
  features: [],        // [{name, cost, desc}]
  traits: [],          // [{name, cost, desc, cat}]
  // Questionnaire answers
  biography: {
    // About the Character
    looks: '',
    homeland: '',
    deity: '',
    // About the Character's Beginnings
    family: '',
    importantEvent: '',
    occupation: '',
  },
  armourProfs: [],     // ['light','medium','heavy','shield']
  weaponSkills: [],    // [{name, prof}]
  bgWeaponChoices: 0,  // free proficient weapons from background
  bgWeaponPicks: [],   // weapon names chosen as free picks
  bgWeaponUpgrades: [], // weapon names upgraded from prof to mastery
  skills: [],          // [{name, prof, source}]
  wordsOfPower: [],    // [string]
  spells: [],          // [{name, level, school, cost}]
  activeSpendTab: 'attributes',
  animalKin: '',
  randomised: false,
};

// ── Helpers ──────────────────────────────────────────────────────
function wzCPRemaining() { return wzState.cpTotal - wzState.cpSpent; }

function wzUpdateCPDisplay() {
  const el = document.getElementById('wz-cp-remaining');
  if (el) el.textContent = wzCPRemaining();
  const cl = el?.parentElement;
  if (cl) cl.style.borderColor = wzCPRemaining() < 0 ? 'var(--red)' : 'rgba(160,120,32,0.3)';
  if (el) el.style.color = wzCPRemaining() < 0 ? 'var(--red)' : 'var(--accent2)';
}

function wzSpend(amount) {
  if (amount > 0 && wzState.cpSpent + amount > wzState.cpTotal) return false;
  wzState.cpSpent += amount;
  wzUpdateCPDisplay();
  return true;
}

function wzUpdateWealth() {
  const sel = document.getElementById('wz-wealth');
  wzState.startingWealth = parseInt(sel?.value) || 15;
}

function wzRecalcCP() {
  const lvl = parseInt(document.getElementById('wz-level')?.value) || 1;
  wzState.level = lvl;
  let base = wzCPForLevel(lvl);
  // Add species CP bonus
  const sp = wzAppliedSpecies ? WZ_SPECIES.find(x => x.name === wzAppliedSpecies) : null;
  if (sp && sp.cpBonus) base += sp.cpBonus;
  wzState.cpTotal = base;
  const explainer = document.getElementById('wz-cp-explainer');
  if (explainer) {
    explainer.textContent = 'Level ' + lvl + ' character starts with ' + wzState.cpTotal + ' character points to spend freely across attributes, skills, features, and abilities.' + (lvl > 1 ? ' (40 base + ' + (lvl-1)*15 + ' from ' + (lvl-1) + ' additional level' + (lvl>2?'s':'') + ')' : '');
  }
  wzUpdateCPDisplay();
}


// ── Wizard open / nav ────────────────────────────────────────────
function openWizard() {
  wzState = {
    step:1, totalSteps:9,
    name:'', species:'', background:'', gender:'male', level:1,
    cpTotal:40, cpSpent:0, startingWealth:0,
    attrs:{str:0,agi:0,con:0,int:0,wil:0},
    perc:{hearing:0,sight:0,smell:0,arcane:0},
    combat:{action:1,reaction:1,initiative:0,spellpower:0,manaregen:0},
    features:[], traits:[], armourProfs:[], weaponSkills:[], wordsOfPower:[], spells:[],
    bgWeaponChoices:0, bgWeaponPicks:[], bgWeaponUpgrades:[],
    vocationFreeWeapons:0, vocationFreeLanguages:0,
    skills:[],
    activeSpendTab:'attributes',
    animalKin: '',
    randomised: false,
  };
  // Reset form fields
  ['wz-name','wz-species','wz-background'].forEach(id => {
    const el = document.getElementById(id); if (el) el.value='';
  });
  document.getElementById('wz-level').value = 1;
  wzPortraitData = null;
  wzCart = [];
  wzState.startingWealth = 15;
  wzState._finished = false; // default: Common
  wzAppliedSpecies = null;
  wzAppliedBackground = null;
  // reset portrait display
  const pi=document.getElementById('wz-portrait-img'); if(pi){pi.style.display='none';pi.src='';}
  const pp=document.getElementById('wz-portrait-ph'); if(pp) pp.style.display='flex';
  // reset species/background display cards
  const spSel = document.getElementById('wz-species-selected'); if(spSel) spSel.innerHTML = '';
  const bgSel = document.getElementById('wz-bg-selected'); if(bgSel) bgSel.innerHTML = '';
  const spDet = document.getElementById('wz-species-detail'); if(spDet) spDet.style.display = 'none';
  const bgDet = null /* wz-background-detail removed */; if(bgDet) bgDet.style.display = 'none';
  // Reset all wizard steps — deactivate all, activate step 1
  document.querySelectorAll('.wizard-step').forEach(s => s.classList.remove('active'));
  const firstStep = document.getElementById('wz-step-1');
  if (firstStep) firstStep.classList.add('active');
  wzRecalcCP();
  updateWzProgress();
  wzUpdateEdgeNav();
  buildSpendTabs();
  buildSpendPanel('attributes');
  updateWzNav();
  showScreen('wizard');
  setTimeout(() => { 
    document.getElementById('wz-name')?.focus(); 
    wzBuildSpeciesGrid(); wzBuildBackgroundGrid();
    if (typeof wzBuildSpeciesExp === 'function') wzBuildSpeciesExp('exp-species-panel');
    if (typeof wzBuildBgExp === 'function') wzBuildBgExp('exp-bg-list');
  }, 120);
}

const WZ_STEP_LABELS = {1:'Identity',2:'Background',3:'Attributes',4:'Skills',5:'Traits & Abilities',6:'Magic',7:'Weapons',8:'Shop',9:'Review'};
function updateWzProgress() {
  const c = document.getElementById('wizard-progress');
  if (!c) return;
  c.innerHTML = '';
  c.className = 'wz-tab-bar';
  // Check which required steps are incomplete for indicator dots
  const _reqMissing = wzValidateRequired();
  const _missingSteps = new Set(_reqMissing.map(m => m.step));

  for (let i=1; i<=wzState.totalSteps; i++) {
    const active = i === wzState.step;
    const hasMissing = _missingSteps.has(i);
    const tab = document.createElement('button');
    tab.className = 'wz-tab' + (active ? ' active' : '') + (hasMissing ? ' wz-tab-required' : '');
    const label = WZ_STEP_LABELS[i] || 'Step '+i;
    tab.textContent = hasMissing ? label + ' ●' : label;
    tab.onclick = () => {
      wzState.step = i;
      wzBuildCurrentStep();
      document.querySelectorAll('.wizard-step').forEach(s=>s.classList.remove('active'));
      document.getElementById('wz-step-' + i)?.classList.add('active');
      updateWzProgress();
      wzUpdateEdgeNav();
      // Scroll tab into view
      tab.scrollIntoView({ behavior:'smooth', block:'nearest', inline:'center' });
    };
    c.appendChild(tab);
  }
}


function updateWzNav() {
  const c = document.getElementById('wizard-nav');
  if (!c) return;
  c.innerHTML = '';

  if (wzState.step === wzState.totalSteps) {
    const finish = document.createElement('button');
    finish.className = 'wz-nav-next wz-nav-finish';
    finish.innerHTML = 'Begin Adventure ⚔';
    finish.onclick = () => wzFinish();
    c.appendChild(finish);
  }

  wzUpdateEdgeNav();
}


// Build panels for current step


function buildMagicPanel(panel) {
  const freeAllowance = wzState.vocationFreeSpells || 0;
  const freeUsed = (wzState.spells || []).filter(s => s.source === 'Vocation (free)').length;
  const freeRemaining = Math.max(0, freeAllowance - freeUsed);

  let html = '';

  // Words of Power — selected as cards
  html += '<div class="wz-section-title">Words of Power (15 CP each)</div>';
  (wzState.wordsOfPower || []).forEach(w => {
    const wopData = (typeof WOP_LIBRARY !== 'undefined') ? WOP_LIBRARY.find(x => x.word === w) : null;
    html += wzSelectedCard('wop-' + w.replace(/\s/g,''), (wopData ? wopData.english : w), w,
      wopData ? (wopData.desc || '') : '', "wzExpToggleWop(\'" + w.replace(/'/g,"\\'") + "\')", '');
  });
  html += '<button class="wz-toggle-btn" id="exp-wop-btn" onclick="wzToggleExpPanel(\'exp-wop\')"><span class="toggle-arrow">▼</span> Learn Word of Power</button>';
  html += '<div class="wz-expandable" id="exp-wop"><div class="wz-exp-body" id="exp-wop-list"></div></div>';

  // Spells — show free allowance banner if vocation granted free spells
  html += '<div class="wz-section-title" style="margin-top:20px;">Spells';
  if (freeAllowance > 0) {
    html += '<span style="margin-left:10px;font-family:Cinzel,serif;font-size:10px;font-weight:700;padding:3px 10px;border-radius:12px;background:rgba(200,150,44,0.12);border:1px solid var(--gold);color:var(--gold);">✦ ' + freeRemaining + ' free spell' + (freeRemaining !== 1 ? 's' : '') + ' remaining from vocation</span>';
  }
  html += '</div>';
  if (freeAllowance > 0) {
    html += '<div style="font-size:12px;color:var(--ink-3);font-style:italic;margin-bottom:10px;">Your vocation grants ' + freeAllowance + ' free spell' + (freeAllowance !== 1 ? 's' : '') + '. The first ' + freeAllowance + ' spell' + (freeAllowance !== 1 ? 's' : '') + ' you choose will cost no CP.</div>';
  }
  (wzState.spells || []).forEach(sp => {
    const spellPreset = (typeof SPELL_LIBRARY !== 'undefined') ? SPELL_LIBRARY.find(x => x.name === sp.name) : null;
    const spellDesc = spellPreset ? (spellPreset.desc || '') : '';
    const isFree = sp.source === 'Vocation (free)';
    const metaLabel = (sp.level||'') + ' · ' + (sp.school||'') + (isFree ? ' · ✦ Free' : '');
    html += wzSelectedCard('spell-' + sp.name.replace(/\s/g,''), sp.name, metaLabel,
      spellDesc, "wzExpToggleSpell(\'" + sp.name.replace(/'/g,"\\'") + "\')", '');
  });

  const btnLabel = freeRemaining > 0
    ? '▼ Choose Free Spell (' + freeRemaining + ' remaining)'
    : '▼ Learn Spell (CP cost)';
  html += '<button class="wz-toggle-btn" id="exp-spells-btn" onclick="wzToggleExpPanel(\'exp-spells\')"><span class="toggle-arrow"></span> ' + btnLabel + '</button>';
  html += '<div class="wz-expandable" id="exp-spells"><input class="wz-exp-search" id="exp-spell-search" placeholder="Search spells..." oninput="wzBuildSpellExp(\'exp-spell-list\')"><div class="wz-exp-body" id="exp-spell-list"></div></div>';

  panel.innerHTML = html;
  setTimeout(() => {
    if (typeof wzBuildWopExp === 'function') wzBuildWopExp('exp-wop-list');
    if (typeof wzBuildSpellExp === 'function') wzBuildSpellExp('exp-spell-list');
  }, 50);
}

function wzStep6Tab(key, btn) {
  const panel = document.getElementById('wz-step6-panels');
  if (!panel) return;
  buildMagicPanel(panel);
}

function wzStep7Tab(key, btn) {
  const panel = document.getElementById('wz-step7-panels');
  if (!panel) return;
  buildCombatAndArmourPage(panel);
}

function buildCombatAndArmourPage(panel) {
  // Build weapon free picks section (if any) then armour in one scrollable view
  const weaponChoices = wzState.bgWeaponChoices || 0;
  const picksLeft = weaponChoices - (wzState.bgWeaponPicks || []).length;

  // Create a wrapper with two sections
  let html = '';

  // ── Free weapon picks from vocation ────────────────────────
  const vocFreeWpnAllowance  = wzState.vocationFreeWeapons || 0;
  const vocFreeWpnUsed       = (wzState.weaponSkills || []).filter(w => w.source === 'Vocation (free)').length;
  const vocFreeWpnRemaining  = Math.max(0, vocFreeWpnAllowance - vocFreeWpnUsed);

  if (vocFreeWpnAllowance > 0) {
    html += '<div style="margin-bottom:20px;padding:14px;border:2px solid var(--gold);border-radius:8px;background:rgba(200,150,44,0.04);">';
    html += '<div style="font-family:Cinzel,serif;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--gold);margin-bottom:6px;">✦ Free Weapon Proficiencies from Vocation</div>';
    html += '<div style="font-size:12px;color:var(--ink-3);margin-bottom:10px;">Your vocation grants ' + vocFreeWpnAllowance + ' free weapon proficiencie' + (vocFreeWpnAllowance > 1 ? 's' : 'y') + ' at Basic level.</div>';

    // Chosen vocation weapon picks as wzSelectedCard entries
    const vocWpns = (wzState.weaponSkills || []).filter(w => w.source === 'Vocation (free)');
    vocWpns.forEach((ws, i) => {
      const wpnData = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY.find(x => x.name === ws.name) : null;
      const wpnDesc = wpnData ? (wpnData.desc || (wpnData.damage + ' damage · Speed ' + wpnData.attackSpeed)) : '';
      html += wzSelectedCard(
        'vocwpn-' + ws.name.replace(/\s/g,''),
        ws.name,
        '✦ Free (vocation) · Basic',
        wpnDesc,
        'wzRemoveVocWeaponPick(' + i + ');buildCombatAndArmourPage(document.getElementById(\'wz-step7-panels\'))',
        ''
      );
    });

    if (vocFreeWpnRemaining > 0) {
      html += '<div style="font-size:12px;color:var(--gold);margin-bottom:8px;">' + vocFreeWpnRemaining + ' choice' + (vocFreeWpnRemaining > 1 ? 's' : '') + ' remaining</div>';
      html += '<button class="wz-toggle-btn" id="exp-voc-wpn-btn" onclick="wzToggleExpPanel(\'exp-voc-wpn\')">' +
        '<span class="toggle-arrow">▼</span> Choose Free Weapon (Vocation)</button>';
      html += '<div class="wz-expandable" id="exp-voc-wpn">' +
        '<input class="wz-exp-search" id="exp-voc-wpn-search" placeholder="Search weapons..." ' +
        'oninput="wzBuildVocWeaponPicker(\'exp-voc-wpn-list\',this.value)">' +
        '<div class="wz-exp-body" id="exp-voc-wpn-list"></div>' +
        '</div>';
    } else {
      html += '<div style="font-size:12px;color:var(--gold);font-weight:700;">✓ All vocation weapon choices made</div>';
    }
    html += '</div>';
  }

  // ── Free weapon picks from background ────────────────────────
  if (weaponChoices > 0) {
    const alreadyPicked = wzState.bgWeaponPicks || [];
    html += '<div style="margin-bottom:20px;padding:14px;border:2px solid var(--viridian);border-radius:8px;background:rgba(61,106,72,0.05);">';
    html += '<div style="font-family:Cinzel,serif;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--viridian);margin-bottom:6px;">✦ Free Weapon Proficiences from Background</div>';
    html += '<div style="font-size:12px;color:var(--ink-3);margin-bottom:10px;">Your background grants ' + weaponChoices + ' free weapon proficiencie' + (weaponChoices > 1 ? 's' : 'y') + ' at Basic level.</div>';

    // Show chosen background weapon picks as wzSelectedCard entries
    alreadyPicked.forEach((name, i) => {
      const wpnData2 = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY.find(x => x.name === name) : null;
      const wpnDesc2 = wpnData2 ? (wpnData2.desc || (wpnData2.damage + ' damage · Speed ' + wpnData2.attackSpeed)) : '';
      html += wzSelectedCard(
        'bgwpn-' + name.replace(/\s/g,''),
        name,
        '✦ Free (background) · Basic',
        wpnDesc2,
        'wzRemoveBgWeaponPick(' + i + ');buildCombatAndArmourPage(document.getElementById(\'wz-step7-panels\'))',
        ''
      );
    });

    if (picksLeft > 0) {
      html += '<div style="font-size:12px;color:var(--viridian);margin-bottom:8px;">' + picksLeft + ' pick' + (picksLeft > 1 ? 's' : '') + ' remaining</div>';
      html += '<button class="wz-toggle-btn" id="exp-bg-wpn-btn" onclick="wzToggleExpPanel(\'exp-bg-wpn\')">' +
        '<span class="toggle-arrow">▼</span> Choose Free Weapon Proficiency</button>';
      html += '<div class="wz-expandable" id="exp-bg-wpn">' +
        '<input class="wz-exp-search" id="exp-bg-wpn-search" placeholder="Search weapons..." ' +
        'oninput="wzBuildBgWeaponPicker(\'exp-bg-wpn-list\',this.value)">' +
        '<div class="wz-exp-body" id="exp-bg-wpn-list"></div>' +
        '</div>';
    } else {
      html += '<div style="font-size:12px;color:var(--viridian);font-weight:700;">✓ All free picks made</div>';
    }
    html += '</div>';
  }

  // ── Armour panel (render into a div we inject, not directly into panel) ─
  html += '<div id="wz-step7-armour-inner"></div>';

  panel.innerHTML = html;

  // Populate armour section
  const armourInner = document.getElementById('wz-step7-armour-inner');
  if (armourInner) buildArmourPanel(armourInner);

  // Populate weapon picker if visible
  setTimeout(() => {
    if ((wzState.bgWeaponChoices || 0) > 0 && typeof wzBuildBgWeaponPicker === 'function') {
      wzBuildBgWeaponPicker('exp-bg-wpn-list', '');
    }
    if ((wzState.vocationFreeWeapons || 0) > 0 && typeof wzBuildVocWeaponPicker === 'function') {
      wzBuildVocWeaponPicker('exp-voc-wpn-list', '');
    }
  }, 50);
}


// Edge navigation arrows for wizard tabs

// Edge arrows — one arrow follows the mouse, appears on whichever side the mouse is on
(function() {
  let _arrowRaf = 0;
  let _lastX = 0, _lastY = 0;
  
  document.addEventListener('mousemove', (e) => {
    _lastX = e.clientX;
    _lastY = e.clientY;
    if (_arrowRaf) return; // already queued
    _arrowRaf = requestAnimationFrame(() => {
      _arrowRaf = 0;
      const left = document.getElementById('wz-edge-left');
      const right = document.getElementById('wz-edge-right');
      if (!left || !right) return;
      
      const card = left.closest('.screen-card');
      if (!card) return;
      
      const wizScreen = document.getElementById('screen-wizard');
      if (!wizScreen || wizScreen.classList.contains('hidden')) return;
      
      const rect = card.getBoundingClientRect();
      const relX = _lastX - rect.left;
      const relY = _lastY - rect.top;

      // Hide if mouse is well outside the card (wider tolerance to include arrow zones)
      if (relX < -50 || relX > rect.width + 50 || relY < -20 || relY > rect.height + 20) {
        left.style.display = 'none';
        right.style.display = 'none';
        return;
      }

      // Clamp arrow vertical position within card
      const minY = 80;
      const maxY = rect.height - 80;
      const clampedY = Math.max(minY, Math.min(maxY, relY));

      // Show left arrow on left half (if not on first step)
      // Show right arrow on right half (if not on last step)
      const isLeftZone  = relX < rect.width / 2;
      const canGoLeft   = wzState.step > 1;
      const canGoRight  = wzState.step < wzState.totalSteps;

      if (isLeftZone && canGoLeft) {
        left.style.display = 'flex';
        left.style.top = clampedY + 'px';
        right.style.display = 'none';
      } else if (!isLeftZone && canGoRight) {
        right.style.display = 'flex';
        right.style.top = clampedY + 'px';
        left.style.display = 'none';
      } else {
        left.style.display = 'none';
        right.style.display = 'none';
      }
    });
  });
})();


// Navigate the wizard to a specific step number

// ── Required field validation ────────────────────────────────────
function wzValidateRequired() {
  const missing = [];
  const name = (document.getElementById('wz-name')?.value.trim() || wzState.name || '').trim();
  if (!name) missing.push({ field: 'name', label: 'Character Name', step: 1 });
  if (!wzState.species) missing.push({ field: 'species', label: 'Species', step: 1 });
  if (!wzState.background) missing.push({ field: 'background', label: 'Background / Vocation', step: 2 });
  return missing;
}

function wzShowValidationError(missing) {
  // Remove any existing error banner
  document.getElementById('wz-validation-banner')?.remove();
  const banner = document.createElement('div');
  banner.id = 'wz-validation-banner';
  banner.style.cssText = 'position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:9999;' +
    'background:var(--rubric);color:#fff;padding:10px 20px;border-radius:8px;' +
    'font-family:Cinzel,serif;font-size:12px;font-weight:700;letter-spacing:0.5px;' +
    'box-shadow:0 4px 20px rgba(0,0,0,0.35);display:flex;align-items:center;gap:12px;max-width:480px;';
  const fields = missing.map(m => m.label).join(', ');
  banner.innerHTML = '<span style="font-size:16px;">⚠</span>' +
    '<span>Required before beginning: <strong>' + fields + '</strong></span>' +
    '<button onclick="document.getElementById(\'wz-validation-banner\')?.remove()" ' +
    'style="background:none;border:none;color:#fff;cursor:pointer;font-size:16px;padding:0 0 0 8px;opacity:0.7;">✕</button>';
  document.body.appendChild(banner);
  // Auto-dismiss after 4 seconds
  setTimeout(() => banner?.remove(), 4000);
  // Navigate to the first missing step
  if (missing[0]) wzGoToStep(missing[0].step);
}

function wzGoToStep(step) {
  if (step < 1 || step > (wzState.totalSteps || 9)) return;
  wzState.step = step;
  wzBuildCurrentStep();
  // Scroll to top of wizard
  const sc = document.getElementById('screen-wizard');
  if (sc) sc.scrollTop = 0;
}
function wzEdgeNav(dir) {
  const newStep = wzState.step + dir;
  if (newStep < 1 || newStep > wzState.totalSteps) return;
  wzState.step = newStep;
  wzBuildCurrentStep();
  document.querySelectorAll('.wizard-step').forEach(s => s.classList.remove('active'));
  document.getElementById('wz-step-' + newStep)?.classList.add('active');
  updateWzProgress();
  updateWzNav();
  // Scroll to top
  const card = document.querySelector('.screen-card');
  if (card) card.scrollTop = 0;
}

function wzUpdateEdgeNav() {
  // Arrows are now controlled by mousemove listener
  // Just ensure they start hidden
  const left = document.getElementById('wz-edge-left');
  const right = document.getElementById('wz-edge-right');
  if (left) left.style.display = 'none';
  if (right) right.style.display = 'none';
}

function wzBuildCurrentStep() {
  const step = wzState.step;
  if (step === 1) {
    // Rebuild species/bg expandables when returning to identity
    if (typeof wzBuildSpeciesExp === 'function') wzBuildSpeciesExp('exp-species-panel');
    if (typeof wzBuildBgExp === 'function') wzBuildBgExp('exp-bg-list');
    if (typeof wzRenderSpeciesCard === 'function') wzRenderSpeciesCard();
  }
  if (step === 2) {
    buildWzStoryCards();
    if (typeof wzRenderBgCard === 'function') wzRenderBgCard();
    const _bsBox = document.getElementById('wz-backstory-box');
    if (_bsBox && typeof wzBuildBackstoryBox === 'function') wzBuildBackstoryBox(_bsBox);
  }
  if (step === 3) { wzStep3Tab(); }
  if (step === 4) { wzStep4Tab('skills'); }
  if (step === 5) {
    const tp = document.getElementById('wz-traits-panel');
    if (tp) buildTraitsPanel(tp);
  }
  if (step === 6) { wzStep6Tab('magic'); }
  if (step === 7) { wzStep7Tab('armour'); }
  if (step === 8) { buildWzShop(); }
  if (step === 9) { buildWzReview(); }
}

// ── Custom Background Narrative Questionnaire (Step 2) ───────────
// Branching questionnaire: Family, Working Life, Persona
// Each section has conditional questions based on prior answers.
// Answers accumulate into a background object with real mechanical grants.

// ── Name generation helpers ──────────────────────────────────────
const WZ_MALE_NAMES   = ['Aldric','Bram','Caspian','Dorian','Edric','Falon','Gareth','Hadwin','Idris','Jorin','Kael','Lorcan','Maren','Niall','Oswin','Peren','Ren','Seren','Tavi','Uric','Vael','Wren','Xander','Yoric','Zaran'];
const WZ_FEMALE_NAMES = ['Aelith','Brynn','Cira','Danya','Elara','Faren','Gwynn','Haila','Iona','Jessa','Kira','Lira','Mera','Nala','Orla','Petra','Riva','Sable','Tara','Ula','Vira','Wren','Xara','Yara','Zora'];
const WZ_SURNAMES     = ['Ashford','Blackwood','Croft','Dawnmere','Edgewood','Fairholm','Greywood','Halloway','Ironfield','Kettlebrook','Lorne','Merrow','Nighthollow','Oakenshield','Pendry','Quill','Ravenscar','Stonecroft','Tallow','Underhill','Vane','Whitmore','Yarrow'];

function wzRandomName(gender) {
  const pool = gender === 'female' ? WZ_FEMALE_NAMES : WZ_MALE_NAMES;
  return pool[Math.floor(Math.random() * pool.length)];
}

function wzGetSurname() {
  const full = (document.getElementById('wz-name')?.value || wzState.name || '').trim();
  const parts = full.split(' ');
  if (parts.length > 1) return parts[parts.length - 1];
  return WZ_SURNAMES[Math.floor(Math.random() * WZ_SURNAMES.length)];
}

function wzRandomFullName(gender) {
  return wzRandomName(gender) + ' ' + wzGetSurname();
}

function wzRandomSiblingNames(count, familySurname) {
  const out = [];
  const surname = familySurname || wzGetSurname();
  for (let i = 0; i < count; i++) {
    const g = Math.random() > 0.5 ? 'male' : 'female';
    out.push({ name: wzRandomName(g) + ' ' + surname, alive: true });
  }
  return out;
}

// ── Questionnaire state helpers ──────────────────────────────────
function wzBgQ(field, val) {
  if (!wzState.bgQ) wzState.bgQ = {};
  if (val !== undefined) {
    wzState.bgQ[field] = val;
    // Refresh modal if one is open, otherwise rebuild the panel
    const modal = document.getElementById('wz-story-modal');
    const modalSection = modal && wzState._storyModalSection;
    if (modal && modalSection) {
      wzRenderStoryModal(modalSection);
    } else {
      buildWzCustomBgPanel();
    }
    // Also refresh backstory box if visible
    const _bsRefresh = document.getElementById('wz-backstory-box');
    if (_bsRefresh && typeof wzBuildBackstoryBox === 'function') wzBuildBackstoryBox(_bsRefresh);
  }
  return wzState.bgQ[field];
}
function wzBgQToggle(field) { wzBgQ(field, !wzState.bgQ?.[field]); }

// ── Section renderers ────────────────────────────────────────────

function _wzBgSection(title, subtitle, bodyHtml, open) {
  const id = 'bgsec-' + title.replace(/\s/g,'');
  const isOpen = open !== false;
  return `<div style="margin-bottom:10px;border:1px solid var(--parch-shadow);border-radius:8px;overflow:hidden;">
    <div onclick="this.nextElementSibling.style.display=this.nextElementSibling.style.display==='none'?'block':'none';this.querySelector('.bga').style.transform=this.nextElementSibling.style.display==='none'?'':'rotate(180deg)';"
      style="display:flex;align-items:center;gap:10px;padding:11px 14px;cursor:pointer;background:linear-gradient(180deg,var(--parch-1),var(--parch-0));border-bottom:1px solid var(--parch-shadow);">
      <div style="flex:1;">
        <div style="font-family:Cinzel,serif;font-size:12px;font-weight:700;color:var(--ink);">${title}</div>
        ${subtitle ? `<div style="font-size:11px;color:var(--ink-3);margin-top:1px;">${subtitle}</div>` : ''}
      </div>
      <span class="bga" style="font-size:11px;color:var(--ink-3);transition:transform 0.2s;${isOpen?'transform:rotate(180deg)':''}">▼</span>
    </div>
    <div style="padding:14px;display:${isOpen?'block':'none'};">${bodyHtml}</div>
  </div>`;
}

function _wzField(label, html, hint) {
  return `<div style="margin-bottom:13px;">
    <label style="display:block;font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--ink-3);margin-bottom:5px;">${label}</label>
    ${hint ? `<div style="font-size:11px;color:var(--ink-3);font-style:italic;margin-bottom:4px;">${hint}</div>` : ''}
    ${html}
  </div>`;
}

function _wzYesNo(qkey, label, hint) {
  const val = wzState.bgQ?.[qkey];
  return _wzField(label,
    `<div style="display:flex;gap:8px;">
      ${['yes','no'].map(v =>
        `<button onclick="wzBgQ('${qkey}','${v}')"
          style="flex:1;padding:7px;font-family:Cinzel,serif;font-size:11px;font-weight:700;border-radius:5px;cursor:pointer;border:1px solid ${val===v?'var(--gold)':'var(--parch-shadow)'};background:${val===v?'rgba(200,150,44,0.15)':'transparent'};color:${val===v?'var(--gold)':'var(--ink-2)'};">
          ${v.charAt(0).toUpperCase()+v.slice(1)}
        </button>`
      ).join('')}
    </div>`, hint
  );
}

function _wzSelect(qkey, label, opts, hint) {
  const val = wzState.bgQ?.[qkey] || '';
  const renderedOpts = opts.map(o => {
    let v, l;
    if (typeof o === 'object') { v = o.v; l = o.l; }
    else if (typeof o === 'string' && o.includes('||')) { const p=o.split('||'); v=p[0]; l=p[1]; }
    else { v = o; l = o; }
    return `<option value="${v.replace(/"/g,'&quot;')}" ${val===v?'selected':''}>${l}</option>`;
  }).join('');
  return _wzField(label,
    `<select onchange="wzBgQ('${qkey}',this.value)"
      style="width:100%;padding:8px 10px;border:1px solid ${val?'var(--gold)':'var(--parch-shadow)'};border-radius:6px;background:var(--parch-0);color:${val?'var(--gold)':'var(--ink)'};font-size:13px;">
      <option value="">— Choose —</option>
      ${renderedOpts}
    </select>`, hint
  );
}

function _wzText(qkey, label, placeholder, hint) {
  const val = wzState.bgQ?.[qkey] || '';
  return _wzField(label,
    `<input type="text" value="${val.replace(/"/g,'&quot;')}" placeholder="${placeholder}"
      oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ['${qkey}']=this.value;"
      onblur="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ['${qkey}']=this.value;"
      style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">`, hint
  );
}

function _wzPersonCard(nameKey, aliveKey, label, genderHint) {
  const q = wzState.bgQ || {};
  const nameVal = q[nameKey] || '';
  const aliveVal = q[aliveKey] !== undefined ? q[aliveKey] : true;
  return `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
    <div style="flex:1;font-size:11px;color:var(--ink-3);font-family:Cinzel,serif;min-width:60px;">${label}</div>
    <input type="text" value="${nameVal.replace(/"/g,'&quot;')}" placeholder="Name…"
      oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ['${nameKey}']=this.value;"
      onblur="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ['${nameKey}']=this.value;"
      style="flex:2;padding:6px 8px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);color:var(--ink);font-size:12px;">
    <button onclick="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ['${nameKey}']=wzRandomFullName('${genderHint||''}');const _sm=document.getElementById('wz-story-modal');if(_sm&&wzState._storyModalSection){wzRenderStoryModal(wzState._storyModalSection);}else{buildWzCustomBgPanel();}"
      style="padding:5px 8px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);cursor:pointer;font-size:11px;color:var(--ink-3);" title="Randomise">⚄</button>
    <label style="display:flex;align-items:center;gap:4px;font-size:11px;color:var(--ink-3);white-space:nowrap;cursor:pointer;">
      <input type="checkbox" ${aliveVal?'checked':''} onchange="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ['${aliveKey}']=this.checked;"> Alive
    </label>
  </div>`;
}

// ── Section 1: Family & Upbringing ──────────────────────────────
function _wzBgFamilySection() {
  const q = wzState.bgQ || {};
  let html = '';
  const inp = 'width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;';

  // Known parents
  html += _wzYesNo('knewParents', 'Did you know your parents?');

  if (q.knewParents === 'no') {
    html += _wzYesNo('hadGuardian', 'Did you have a guardian?');
    if (q.hadGuardian === 'yes') {
      html += _wzField('Guardian',
        _wzPersonCard('guardianName','guardianAlive','Guardian','')
      );
    }
  }

  if (q.knewParents === 'yes') {
    html += _wzField('Parents',
      _wzPersonCard('fatherName','fatherAlive','Father','male') +
      _wzPersonCard('motherName','motherAlive','Mother','female')
    );

    // If at least one parent is alive, ask about their work
    if (q.fatherAlive || q.motherAlive) {
      const OCCUPATIONS = ['Farmer','Blacksmith','Merchant','Soldier','Sailor','Priest','Scribe','Physician','Innkeeper','Hunter','Miner','Noble Lord/Lady','Craftsperson','Fisherman','Beggar','Thief','Scholar','Guard','Midwife','Apothecary'];
      if (q.fatherAlive) html += _wzSelect('fatherJob', 'What did your father do?', OCCUPATIONS);
      if (q.motherAlive) html += _wzSelect('motherJob', 'What did your mother do?', OCCUPATIONS);
    }
  }

  // Family status & wealth (shown if parents or guardian known)
  if (q.knewParents === 'yes' || q.hadGuardian === 'yes') {
    const STATUSES = [
      {v:'destitute',    l:'Destitute — starving, on the streets'},
      {v:'poor',         l:'Poor — barely getting by, hand to mouth'},
      {v:'working',      l:'Working Class — stable but never comfortable'},
      {v:'middling',     l:'Middling — respectable, small property or trade'},
      {v:'comfortable',  l:'Comfortable — prosperous, servants or staff'},
      {v:'wealthy',      l:'Wealthy — influential, substantial property'},
      {v:'noble',        l:'Noble — land, title, significant power'},
      {v:'oligarch',     l:'Oligarch — immense wealth, control over regions'},
    ];
    html += _wzSelect('familyStatus', 'Family Status & Wealth', STATUSES,
      'This determines your starting wealth range.');

    // Atmosphere
    const ATMOSPHERES = [
      'Warm and loving','Strict but fair','Rigidly disciplined','Cold and distant',
      'Chaotic and unpredictable','Neglectful','Abusive','Devoutly religious','Secretive',
      'Cheerful and boisterous','Melancholic','Isolated from others'
    ];
    html += _wzSelect('homeAtmo', 'Atmosphere at Home', ATMOSPHERES);

    // Inheritance
    html += _wzYesNo('inherited', 'Did you inherit the family fortune?',
      'Yes, split between siblings, or nothing.');
    if (q.inherited === 'yes' || q.inherited === 'split') {
      if (q.inherited === 'split') {
        html += _wzField('Your share (%)',
          `<input type="number" min="1" max="100" value="${q.inheritShare||50}"
            oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ.inheritShare=parseInt(this.value)||50;"
            style="${inp}width:100px;">`,
          'This percentage of the family wealth is added to your starting gold.'
        );
      }
      html += _wzYesNo('heirlooms', 'Did you inherit any family heirlooms?');
      if (q.heirlooms === 'yes') {
        const items = q.heirloomItems || [];
        const itemChips = items.map((item, i) =>
          `<div style="display:flex;align-items:center;gap:6px;padding:5px 8px;margin-bottom:4px;background:rgba(160,120,32,0.08);border:1px solid var(--parch-shadow);border-radius:5px;">
            <span style="flex:1;font-size:12px;color:var(--ink);">${item.name}${item.desc ? ' — '+item.desc : ''}</span>
            <button onclick="wzState.bgQ.heirloomItems.splice(${i},1);buildWzCustomBgPanel();" style="background:none;border:none;color:var(--ink-3);cursor:pointer;font-size:12px;">✕</button>
          </div>`
        ).join('');
        html += _wzField('Heirlooms', itemChips +
          `<div style="display:flex;gap:6px;margin-top:6px;">
            <input type="text" id="wz-heir-name" placeholder="Item name…"
              style="flex:2;padding:6px 8px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);color:var(--ink);font-size:12px;">
            <input type="text" id="wz-heir-desc" placeholder="Brief description (optional)…"
              style="flex:3;padding:6px 8px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);color:var(--ink);font-size:12px;">
            <button onclick="(function(){const n=document.getElementById('wz-heir-name').value.trim();if(!n)return;if(!wzState.bgQ.heirloomItems)wzState.bgQ.heirloomItems=[];wzState.bgQ.heirloomItems.push({name:n,desc:document.getElementById('wz-heir-desc').value.trim()});buildWzCustomBgPanel();})()"
              style="padding:6px 12px;border:1px solid var(--gold);border-radius:5px;background:rgba(200,150,44,0.1);color:var(--gold);cursor:pointer;font-size:11px;font-family:Cinzel,serif;font-weight:700;white-space:nowrap;">+ Add</button>
          </div>`
        );
      }
    }
  }

  // Siblings
  html += _wzYesNo('hasSiblings', 'Did you have siblings?');
  if (q.hasSiblings === 'yes') {
    html += _wzField('How many siblings?',
      `<div style="display:flex;gap:8px;align-items:center;">
        <input type="number" min="1" max="10" value="${q.siblingCount||1}"
          oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ.siblingCount=parseInt(this.value)||1;wzState.bgQ.siblings=wzRandomSiblingNames(wzState.bgQ.siblingCount);buildWzCustomBgPanel();"
          style="width:80px;padding:7px 10px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);color:var(--ink);font-size:13px;">
        <button onclick="wzState.bgQ.siblings=wzRandomSiblingNames(wzState.bgQ.siblingCount||1);buildWzCustomBgPanel();"
          style="padding:6px 12px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);cursor:pointer;font-size:11px;color:var(--ink-3);">⚄ Randomise all names</button>
      </div>`
    );

    const siblings = q.siblings || [];
    const sibCount = q.siblingCount || 1;
    // Ensure sibling array matches count
    const _fSurnameModal = (() => {
      const fn = (wzState.bgQ?.fatherName || '').trim();
      const parts = fn.split(' ');
      return parts.length > 1 ? parts[parts.length-1] : '';
    })();
    while (siblings.length < sibCount) {
      const g = Math.random() > 0.5 ? 'male' : 'female';
      siblings.push({ name: wzRandomName(g) + (_fSurnameModal ? ' ' + _fSurnameModal : ''), alive: true });
    }
    if (siblings.length > sibCount) siblings.splice(sibCount);

    html += _wzField('Siblings',
      siblings.map((sib, i) =>
        `<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
          <div style="font-family:Cinzel,serif;font-size:10px;color:var(--ink-3);min-width:52px;">Sibling ${i+1}</div>
          <input type="text" value="${(sib.name||'').replace(/"/g,'&quot;')}" placeholder="Name…"
            oninput="wzState.bgQ.siblings[${i}].name=this.value;"
            style="flex:2;padding:6px 8px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);color:var(--ink);font-size:12px;">
          <button onclick="wzState.bgQ.siblings[${i}].name=wzRandomFullName('');buildWzCustomBgPanel();"
            style="padding:5px 8px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);cursor:pointer;font-size:11px;color:var(--ink-3);" title="Randomise">⚄</button>
          <label style="display:flex;align-items:center;gap:4px;font-size:11px;color:var(--ink-3);cursor:pointer;white-space:nowrap;">
            <input type="checkbox" ${sib.alive?'checked':''} onchange="wzState.bgQ.siblings[${i}].alive=this.checked;"> Alive
          </label>
        </div>`
      ).join('')
    );
  }

  // ── Hometown / Where you grew up ─────────────────────────
  const SETTLEMENT_TYPES = [
    'A great city — sprawling, noisy, and full of strangers',
    'A prosperous trading town',
    'A quiet market town',
    'A remote village',
    'A frontier outpost or garrison',
    'A fishing or river settlement',
    'A mining camp or industrial settlement',
    'A nomadic group — no fixed home',
    'A secluded religious community',
    'Deep wilderness — no settlement at all',
    'A crumbling ruin being resettled',
    'Underground — tunnels, undercity, or warren',
  ];
  html += _wzSelect('settlementType', 'Where did you grow up?', SETTLEMENT_TYPES);

  if (q.settlementType) {
    html += _wzField('Settlement name (optional)',
  `<input type="text" value="${(q.settlementName||'').replace(/"/g,'&quot;')}"
        placeholder="e.g. Ashford, the Coppergate Quarter…"
        oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ.settlementName=this.value;"
        style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">`
    );

    const REGION_FEELS = [
      'Orderly and law-abiding',
      'Rough and dangerous — law was scarce',
      'Religious and devout',
      'Trade-focused and mercantile',
      'Suspicious of outsiders',
      'Welcoming and communal',
      'War-scarred or recovering from conflict',
      'Prosperous and ambitious',
      'Declining and forgotten',
      'Dominated by a single powerful family or faction',
    ];
    html += _wzSelect('regionFeel', 'What was the character of where you grew up?', REGION_FEELS);
  }

  return _wzBgSection('1. Family & Upbringing', 'Parents, guardians, home life, siblings, and where you were raised', html);
}

// ── Section 2: Working Life ──────────────────────────────────────
function _wzBgWorkSection() {
  const q = wzState.bgQ || {};
  const BG_NAMES = ['Peasant Farmer','Blacksmith','Apothecary','Merchant','Stable Hand','Scribe','Sailor','Beggar','Hunter','Miner','Servant','Executioner','Knight','Man-at-Arms','Hedge Wizard','Priest','Thief','Ranger','Berserker','Bard','Monk','Witch','Paladin','Necromancer','Alchemist','Inquisitor','Outlaw','Courtier'];
  const HOW_LEARNED = ['Family tradition','Mentorship / apprenticeship','Self-taught','Formal schooling or academy','Military training','Religious instruction','Learned on the job','Stolen knowledge','Trial and error','Taught by a stranger'];
  const SKILL_OPTS = (typeof SKILL_PRESETS !== 'undefined') ? SKILL_PRESETS.map(s=>s.name) : [];

  let html = '';

  html += _wzField('Vocation or Trade',
    `<div style="display:flex;gap:6px;">
      <select onchange="wzBgQ('vocation',this.value);wzRefreshModal('work');"
        style="flex:2;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">
        <option value="">— Choose a vocation —</option>
        <option value="__custom__" ${q.vocation==='__custom__'?'selected':''}>✦ Build your own vocation…</option>
        <option disabled style="color:var(--ink-3);">──────────────</option>
        ${BG_NAMES.map(n=>`<option value="${n}" ${q.vocation===n?'selected':''}>${n}</option>`).join('')}
      </select>
      ${q.vocation==='__custom__' || (!BG_NAMES.includes(q.vocation) && q.vocation)
        ? `<input type="text" value="${(q.vocationCustom||'').replace(/"/g,'&quot;')}" placeholder="Custom name…"
            oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ.vocationCustom=this.value;"
            style="flex:2;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">`
        : ''}
    </div>`
  );

  // Show premade vocation description when one is selected
  if (q.vocation && q.vocation !== '__custom__') {
    const _selBg = (typeof WZ_BACKGROUNDS !== 'undefined') ? WZ_BACKGROUNDS.find(b => b.name === q.vocation) : null;
    if (_selBg) {
      html += `<div style="margin-bottom:14px;padding:12px 14px;border:1px solid var(--gold-dark);border-radius:8px;background:rgba(200,150,44,0.05);">
        <div style="font-family:Cinzel,serif;font-size:12px;font-weight:700;color:var(--gold-dark);margin-bottom:6px;">${_selBg.name}</div>
        ${_selBg.lore ? `<div style="font-size:12px;color:var(--ink-2);line-height:1.6;margin-bottom:8px;font-style:italic;">${_selBg.lore}</div>` : ''}
        ${_selBg.feature ? `<div style="font-size:11px;color:var(--ink-3);"><strong>Feature:</strong> ${_selBg.feature}</div>` : ''}
        ${(_selBg.grants && _selBg.grants.startingWealth) ? `<div style="font-size:11px;color:var(--ink-3);margin-top:4px;"><strong>Starting wealth:</strong> ${_selBg.grants.startingWealth} gp</div>` : ''}
      </div>`;
    }
  }

  html += _wzSelect('howLearned', 'How did you learn the trade?', HOW_LEARNED);

  // Skills
  const skills = q.workSkills || [];
  const skillChips = skills.map((s,i) =>
    `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 8px;background:rgba(74,153,64,0.12);border:1px solid rgba(74,153,64,0.3);border-radius:12px;font-size:11px;color:var(--green);">
      ${s}<button onclick="wzState.bgQ.workSkills.splice(${i},1);buildWzCustomBgPanel();" style="background:none;border:none;color:var(--green);cursor:pointer;font-size:11px;padding:0;">✕</button>
    </span>`
  ).join('');

  html += _wzField('Skills used in this trade (Basic — up to 3)',
    `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px;min-height:24px;">${skillChips||'<span style="font-size:11px;color:var(--ink-3);">None added</span>'}</div>
    ${skills.length < 3
      ? `<select onchange="if(this.value){if(!wzState.bgQ.workSkills)wzState.bgQ.workSkills=[];if(!wzState.bgQ.workSkills.includes(this.value)){wzState.bgQ.workSkills.push(this.value);buildWzCustomBgPanel();}this.value=''}"
          style="width:100%;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">
          <option value="">+ Add skill…</option>
          ${SKILL_OPTS.filter(s=>!skills.includes(s)).map(s=>`<option value="${s}">${s}</option>`).join('')}
        </select>`
      : '<div style="font-size:11px;color:var(--ink-3);font-style:italic;">Maximum 3 skills.</div>'
    }`
  );

  html += _wzYesNo('hasGuild', 'Did you belong to a professional organisation?');
  if (q.hasGuild === 'yes') {
    html += _wzText('guildName', 'Organisation Name', 'e.g. The Merchant\'s Guild, The Arcanist Society…');
  }

  // Contacts
  const contacts = q.workContacts || [];
  const contactCards = contacts.map((c,i) =>
    `<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;padding:7px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);">
      <input type="text" value="${(c.name||'').replace(/"/g,'&quot;')}" placeholder="Name…"
        oninput="wzState.bgQ.workContacts[${i}].name=this.value;"
        style="flex:2;padding:5px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:rgba(255,255,255,0.05);color:var(--ink);font-size:12px;">
      <button onclick="wzState.bgQ.workContacts[${i}].name=wzRandomFullName('');buildWzCustomBgPanel();"
        style="padding:4px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:transparent;cursor:pointer;font-size:11px;color:var(--ink-3);">⚄</button>
      <input type="text" value="${(c.role||'').replace(/"/g,'&quot;')}" placeholder="Their role (e.g. former boss, old mentor)…"
        oninput="wzState.bgQ.workContacts[${i}].role=this.value;"
        style="flex:3;padding:5px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:rgba(255,255,255,0.05);color:var(--ink);font-size:12px;">
      <button onclick="wzRandomiseContactRole(${i})" title="Randomise role" style="padding:4px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:transparent;cursor:pointer;font-size:11px;color:var(--ink-3);">⚄</button>
      <button onclick="wzState.bgQ.workContacts.splice(${i},1);buildWzCustomBgPanel();" style="background:none;border:none;color:var(--ink-3);cursor:pointer;font-size:13px;">✕</button>
    </div>`
  ).join('');

  html += _wzField('Who can you still call on for a favour?',
    contactCards +
    `<button onclick="if(!wzState.bgQ.workContacts)wzState.bgQ.workContacts=[];wzState.bgQ.workContacts.push({name:wzRandomFullName(''),role:''});buildWzCustomBgPanel();"
      style="width:100%;padding:7px;border:1px dashed var(--parch-shadow);border-radius:5px;background:transparent;cursor:pointer;font-size:11px;color:var(--ink-3);margin-top:4px;">+ Add Contact</button>`,
    'These become named NPCs in your character sheet.'
  );

  return _wzBgSection('2. Working Life', 'Vocation, skills, connections', html);
}

// ── Section 3: The Persona ───────────────────────────────────────
function _wzBgPersonaSection() {
  const q = wzState.bgQ || {};
  const traits = typeof TRAIT_PRESETS !== 'undefined' ? TRAIT_PRESETS : [];

  // bgQ.personaTraits = array of { name, cat, desc, cost }
  if (!q.personaTraits) q.personaTraits = [];

  // Migrate old single-field traits if upgrading
  const oldKeys = ['pVirtue','pFlaw','pTemper','pDrive','pQuirk'];
  oldKeys.forEach(k => {
    if (q[k] && !q.personaTraits.find(t => t.name === q[k])) {
      const td = traits.find(t => t.name === q[k]);
      if (td) q.personaTraits.push({ name: td.name, cat: td.cat, desc: td.desc || '', cost: td.cost || 0 });
      // Also set legacy keys so backstory still reads them
    }
  });

  const PERSONALITY_CATS = ['Virtue','Flaw','Temperament','Drive','Quirk','Warped'];
  const PHYSICAL_CATS = ['Physical','Aberration','AnimalPhysical'];
  const ALL_TRAIT_CATS = [...PERSONALITY_CATS, ...PHYSICAL_CATS];

  // Build selected chips
  const selectedNames = q.personaTraits.map(t => t.name);

  let html = '';

  // Show selected traits as removable chips
  if (q.personaTraits.length) {
    html += '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px;">';
    q.personaTraits.forEach((t, i) => {
      const colorMap = {
        Virtue:'var(--viridian)', Flaw:'var(--rubric)', Temperament:'var(--amber)',
        Drive:'var(--lapis)', Quirk:'#a070d0', Warped:'#c050a0',
        Physical:'#c08850', Aberration:'#40c8a0', AnimalPhysical:'#c08850',
      };
      const col = colorMap[t.cat] || 'var(--gold)';
      html += '<div style="display:flex;align-items:center;gap:0;border:1px solid ' + col + ';border-radius:20px;overflow:hidden;">';
      html += '<span style="padding:4px 10px;font-size:11px;color:' + col + ';font-family:Cinzel,serif;cursor:pointer;" onclick="var d=this.nextElementSibling.nextElementSibling;if(d)d.style.display=d.style.display===\'none\'?\'block\':\'none\'">' + t.name + ' <span style="font-size:9px;opacity:0.7;">(' + t.cat + ')</span></span>';
      if (t.cost && t.cost !== 0) {
        const costLabel = t.cost > 0 ? '−' + t.cost + ' CP' : '+' + Math.abs(t.cost) + ' CP';
        html += '<span style="padding:4px 6px;font-size:10px;font-family:Cinzel,serif;color:' + (t.cost > 0 ? 'var(--rubric)' : 'var(--viridian)') + ';border-left:1px solid ' + col + ';">' + costLabel + '</span>';
      }
      html += '<button onclick="wzState.bgQ.personaTraits.splice(' + i + ',1);if(typeof buildWzCustomBgPanel===\'function\')buildWzCustomBgPanel();" style="padding:4px 8px;background:none;border:none;border-left:1px solid ' + col + ';color:var(--ink-3);cursor:pointer;font-size:13px;line-height:1;">✕</button>';
      // Expandable description
      html += '</div>';
      if (t.desc) {
        html += '<div style="display:none;width:100%;margin-top:-4px;margin-bottom:4px;padding:6px 10px;background:rgba(200,150,44,0.05);border:1px solid var(--parch-shadow);border-radius:0 0 6px 6px;font-size:11px;color:var(--ink-2);font-style:italic;">' + t.desc + '</div>';
      }
    });
    html += '</div>';
  } else {
    html += '<div style="font-size:11px;color:var(--ink-3);margin-bottom:10px;font-style:italic;">No traits selected yet.</div>';
  }

  // Add trait — categorised dropdown
  html += '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">';
  // Filter to available traits by category
  const catGroups = {};
  PERSONALITY_CATS.forEach(cat => {
    const available = traits.filter(t => t.cat === cat && !selectedNames.includes(t.name));
    if (available.length) catGroups[cat] = available;
  });
  PHYSICAL_CATS.forEach(cat => {
    const available = traits.filter(t => t.cat === cat && !selectedNames.includes(t.name));
    if (available.length) catGroups[cat] = available;
  });

  if (Object.keys(catGroups).length) {
    html += '<select onchange="(function(s){if(!s.value)return;var t=window.TRAIT_PRESETS?TRAIT_PRESETS.find(function(x){return x.name===s.value;}):null;if(!t)return;if(!wzState.bgQ.personaTraits)wzState.bgQ.personaTraits=[];if(!wzState.bgQ.personaTraits.find(function(x){return x.name===t.name;})){wzState.bgQ.personaTraits.push({name:t.name,cat:t.cat,desc:t.desc||\'\',cost:t.cost||0});}if(typeof buildWzCustomBgPanel===\'function\')buildWzCustomBgPanel();s.value=\'\'})(this)" style="flex:1;min-width:200px;padding:7px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">';
    html += '<option value="">+ Add trait…</option>';
    Object.entries(catGroups).forEach(([cat, items]) => {
      html += '<optgroup label="' + cat + '">';
      items.forEach(t => {
        const costTag = t.cost > 0 ? ' [−' + t.cost + ' CP]' : t.cost < 0 ? ' [+' + Math.abs(t.cost) + ' CP]' : '';
        html += '<option value="' + t.name.replace(/"/g,'&quot;') + '">' + t.name + costTag + '</option>';
      });
      html += '</optgroup>';
    });
    html += '</select>';
  }
  html += '</div>';

  // Cost note
  html += '<div style="font-size:11px;color:var(--ink-3);font-style:italic;">Virtues and physical traits cost CP. Flaws return CP. You can select as many as you like — limits apply on the Traits tab.</div>';

  return _wzBgSection('3. The Persona', 'Traits, virtues, flaws & what defines you', html, false);
}



// ── Section 4: The Call to Adventure ────────────────────────────
function _wzBgAdventureSection() {
  const q = wzState.bgQ || {};
  let html = '';

  const CALL_REASONS = [
    'Forced out — disaster, war, or persecution drove me from home',
    'Seeking revenge for a wrong done to me or my family',
    'Searching for a missing person — family or someone I love',
    'Chasing wealth and a better life',
    'Running from something — law, debts, or enemies',
    'Duty — I was sent, hired, or conscripted',
    'Curiosity and wanderlust — I wanted to see the world',
    'My old life ended — I had nowhere else to go',
    'A calling, vision, or prophecy compelled me',
    'I stumbled into it and could not turn back',
    'Seeking knowledge, power, or a lost secret',
    'Redemption — I have something to make right',
  ];
  html += _wzSelect('adventureCall', 'Why did you leave your old life behind?', CALL_REASONS);

  if (q.adventureCall) {
    const FIRST_STEPS = [
      'I fell in with a travelling company or mercenary band',
      'I was recruited by someone who saw potential in me',
      'I answered a public notice or call for help',
      'I acted alone out of necessity, then kept going',
      'A chance encounter changed everything',
      'I followed someone I trusted into this life',
      'I was sent on an errand that became much more',
      'I sought out adventure deliberately — trained for this',
    ];
    html += _wzSelect('firstStep', 'How did you take your first step into this life?', FIRST_STEPS);

    const FEELINGS = [
      'Determined — this is what I was meant for',
      'Reluctant — I would rather be home, but here I am',
      'Hungry for it — I have never felt more alive',
      'Frightened but pressing on regardless',
      'Detached — it is just a means to an end',
      'Conflicted — part of me wants to turn back',
      'Angry — fuelled by something that burns in me',
      'Hopeful — this is my chance at something better',
    ];
    html += _wzSelect('adventureFeeling', 'How do you feel about the life you have chosen?', FEELINGS);

    html += _wzField('What does your character want most from this life? (optional)',
  `<textarea
        placeholder="Gold, justice, to find someone, to prove themselves, to forget something…"
        oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ.adventureGoal=this.value;"
        style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;min-height:72px;resize:vertical;"
      >${(q.adventureGoal||'').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</textarea>`
    );
  }

  return _wzBgSection('4. The Call to Adventure', 'Why you left and what drives you forward', html);
}

// ── Main renderer ────────────────────────────────────────────────
function buildWzCustomBgPanel() {
  const el = document.getElementById('wz-custombg-panel');
  if (!el) return;
  if (!wzState.bgQ) wzState.bgQ = {};
  if (!wzState.bgQ.siblings && wzState.bgQ.hasSiblings === 'yes') {
    wzState.bgQ.siblings = wzRandomSiblingNames(wzState.bgQ.siblingCount || 1);
  }

  // Background name
  let html = _wzField('Background Name (Optional)',
    `<div style="display:flex;gap:6px;">
      <input type="text" id="wz-custom-bg-name" value="${(wzState.customBgName||'').replace(/"/g,'&quot;')}"
        placeholder="Leave blank to generate from your answers…"
        oninput="wzState.customBgName=this.value;"
        style="flex:1;padding:8px 12px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">
    </div>`
  );

  html += _wzBgFamilySection();
  html += _wzBgWorkSection();
  html += _wzBgPersonaSection();
  html += _wzBgAdventureSection();

  // Confirm button
  html += `<button onclick="wzSaveCustomBackground();"
    style="width:100%;padding:11px;font-family:Cinzel,serif;font-size:13px;font-weight:700;letter-spacing:1px;background:linear-gradient(135deg,var(--gold-dark,#a07828),var(--gold,#c89c2c));color:#fff;border:none;border-radius:6px;cursor:pointer;margin-top:8px;">
    ✦ Confirm Background
  </button>`;

  el.innerHTML = html;
}


// Save custom vocation and propagate all grants to wizard state
function wzSaveCustomVocation() {
  const cv = wzState.bgQ?.customVocation;
  if (!cv) { wzCloseVocModal && wzCloseVocModal(); wzCloseStoryModal && wzCloseStoryModal(); return; }

  // Build a clean vocation bgObj and register/re-register it via the background pipeline
  // so ALL downstream systems (attributes, combat, perception, skills, sheet export) see it.
  const q = wzState.bgQ || {};
  const vocName = cv.name || 'Custom Vocation';

  // Merge vocation skills with any general workSkills from the BG questionnaire
  const allSkills = [
    ...(cv.skills || []),
    ...((q.workSkills || []).filter(s => !(cv.skills || []).includes(s)))
  ];

  // Build attrBonus (only if vocElite === 'yes' and attrKey is set)
  const vq = cv.answers || {};
  const attrBonus = (vq.vocElite === 'yes' && cv.attrKey)
    ? { [cv.attrKey]: 1 }
    : {};

  // Combat bonuses (spellpower, manaregen)
  const combatBonus = {};
  if ((cv.spellpower || 0) > 0) combatBonus.spellpower = cv.spellpower;
  if ((cv.manaregen  || 0) > 0) combatBonus.manaregen  = cv.manaregen;

  // Perception bonus (arcane)
  const percBonus = (cv.arcane || 0) > 0 ? { arcane: cv.arcane } : {};

  // Determine starting wealth
  const PAY = {destitute:1,poor:5,working:15,comfortable:30,wealthy:60,affluent:100,noble:200};
  const startingWealth = cv.startingWealth != null
    ? cv.startingWealth
    : (PAY[vq.vocPayGrade] != null ? PAY[vq.vocPayGrade] : 10);

  // Free spell allowance
  const freeSpellCount = cv.freeSpellCount || 0;

  // Build the bgObj — same structure as wzSaveCustomBackground produces
  const bgObj = {
    name:     vocName,
    type:     'Custom Vocation',
    icon:     '⚒',
    skills:   [...allSkills],
    feature:  vocName,
    lore:     'A vocation shaped by your own story.',
    _isCustom: true,
    _isVocation: true,
    _vocData:  { ...cv },
    _bgQ:      { ...q },
    grants: {
      armourProfs:      [...(cv.armourGrants || [])],
      freeWeaponSkills: (cv.weaponGrants || []).map(n => ({ name: n, prof: 'basic' })),
      weaponChoices:    0,
      languages:        [...(cv.languages || [])],
      freeSpells:       [],      // handled separately via vocationFreeSpells
      freeWeaponCount:  cv.freeWeaponCount   || 0,
      freeLanguageCount:cv.freeLanguageCount || 0,
      attrBonus,
      combatBonus,
      percBonus,
      startingWealth,
      totalManaBonus:   cv.totalMana || 0,
      grantedTraits:    [],
      heirlooms:        q.heirloomItems || [],
      contacts:         q.workContacts  || [],
    },
  };

  // Store free spell allowance (chosen on Magic tab, not pre-selected)
  wzState.vocationFreeSpells = freeSpellCount;

  // Store free weapon and language choice allowances
  // These are set directly here AND via wzApplyBackgroundGrants for robustness
  wzState.vocationFreeWeapons   = cv.freeWeaponCount   || 0;
  wzState.vocationFreeLanguages = cv.freeLanguageCount || 0;

  // Remove any previously registered custom bg/vocation, add this one at front
  const prev = WZ_BACKGROUNDS.findIndex(b => b._isCustom);
  if (prev >= 0) WZ_BACKGROUNDS.splice(prev, 1);
  WZ_BACKGROUNDS.unshift(bgObj);

  // Go through the proper background selection pipeline —
  // this writes attrs, combat, perc, skills, armour, weapons, languages
  // into wzState correctly and notifies all dependent panels
  if (typeof wzExpSelectBg === 'function') {
    wzExpSelectBg(bgObj.name);
  } else {
    // fallback: apply directly
    if (typeof wzApplyBackgroundGrants === 'function') wzApplyBackgroundGrants(bgObj.name);
    wzState.background = bgObj.name;
  }

  // Update CP + starting gold
  wzState.startingGold = startingWealth;
  if (typeof wzUpdateWealth === 'function') wzUpdateWealth();
  if (typeof wzUpdateCPDisplay === 'function') wzUpdateCPDisplay();
  if (typeof wzRecalcCP === 'function') wzRecalcCP();

  // Refresh background card and pickers
  if (typeof wzRenderBgCard === 'function') wzRenderBgCard();
  if (typeof wzBuildBgExp   === 'function') wzBuildBgExp('exp-bg-list');

  // Rebuild all affected wizard panels
  const p4 = document.getElementById('wz-step4-panels');
  if (p4 && typeof buildWizardSkillsPanel === 'function') buildWizardSkillsPanel(p4);
  if (p4 && typeof buildWizardLanguagesPanel === 'function') buildWizardLanguagesPanel(p4);
  const p3 = document.getElementById('wz-step3-panels');
  if (p3 && typeof wzStep3Tab === 'function') wzStep3Tab();
  const p6 = document.getElementById('wz-step6-panels');
  if (p6 && typeof wzStep6Tab === 'function') wzStep6Tab('magic');
  const p7 = document.getElementById('wz-step7-panels');
  if (p7 && typeof buildCombatAndArmourPage === 'function') buildCombatAndArmourPage(p7);

  // Visual feedback then close
  const btn = document.querySelector('[onclick="wzSaveCustomVocation()"]');
  if (btn) {
    btn.textContent = '✦ Vocation Saved!';
    btn.style.background = 'linear-gradient(135deg,var(--viridian,#3d6a48),#2a5035)';
    setTimeout(() => {
      if (typeof wzCloseVocModal === 'function') wzCloseVocModal();
      if (typeof wzCloseStoryModal === 'function') wzCloseStoryModal();
    }, 700);
  } else {
    if (typeof wzCloseVocModal === 'function') wzCloseVocModal();
    if (typeof wzCloseStoryModal === 'function') wzCloseStoryModal();
  }
}

// ── Save & apply ─────────────────────────────────────────────────
function wzSaveCustomBackground() {
  const q = wzState.bgQ || {};

  // Derive background name
  let bgName = (wzState.customBgName || '').trim();
  if (!bgName) {
    if (q.vocation === '__custom__') {
      bgName = (q.customVocation && q.customVocation.name) ? q.customVocation.name : 'Custom Vocation';
    } else {
      const voc = q.vocation || '';
      bgName = voc ? voc : 'Custom Background';
    }
  }

  // Derive wealth from family status + inheritance
  const STATUS_WEALTH = {destitute:1,poor:5,working:15,middling:25,comfortable:50,wealthy:100,noble:200,oligarch:500};
  let baseWealth = STATUS_WEALTH[q.familyStatus] || 10;
  if (q.inherited === 'yes') baseWealth = Math.round(baseWealth);
  else if (q.inherited === 'split') baseWealth = Math.round(baseWealth * ((q.inheritShare||50)/100));
  else baseWealth = Math.round(baseWealth * 0.1); // no inheritance — just took what you earned

  // Accumulate grants — merge workSkills with custom vocation if applicable
  const cv = (q.vocation === '__custom__' && q.customVocation) ? q.customVocation : null;

  // For premade vocations, pull their WZ_BACKGROUNDS data so grants carry over
  const allBgsForSave = typeof WZ_BACKGROUNDS !== 'undefined' ? WZ_BACKGROUNDS : [];
  const premadeBg = (q.vocation && q.vocation !== '__custom__')
    ? allBgsForSave.find(b => b.name === q.vocation)
    : null;
  const premadeGrants = (premadeBg && premadeBg.grants) || {};

  const skills  = [
    ...(q.workSkills || []),
    ...(premadeBg ? (premadeBg.skills || []).filter(s => !(q.workSkills||[]).includes(s)) : []),
    ...((cv && cv.skills) ? cv.skills.filter(s => !(q.workSkills||[]).includes(s)) : [])
  ];
  const armour  = cv ? [...(cv.armourGrants || [])] : [...(premadeGrants.armourProfs || [])];
  const attrBonus  = cv && cv.attrKey
    ? {[cv.attrKey]: 1}
    : { ...(premadeGrants.attrBonus || {}) };
  const combatBonus = cv
    ? Object.fromEntries([['spellpower', cv.spellpower||0],['manaregen', cv.manaregen||0]].filter(([,v])=>v>0))
    : { ...(premadeGrants.combatBonus || {}) };
  const percBonus = cv && cv.arcane > 0
    ? {arcane: cv.arcane}
    : { ...(premadeGrants.percBonus || {}) };
  const grantedTraits = [];

  // Persona traits → add to character traits list on apply
  // New multi-select array
  if (q.personaTraits && q.personaTraits.length) {
    q.personaTraits.forEach(t => { if (!grantedTraits.includes(t.name)) grantedTraits.push(t.name); });
  } else {
    // Legacy single-field fallback
    ['pVirtue','pFlaw','pTemper','pDrive','pQuirk'].forEach(pk => {
      if (q[pk] && !grantedTraits.includes(q[pk])) grantedTraits.push(q[pk]);
    });
  }

  // Build background object
  const bgObj = {
    name: bgName,
    type: 'Custom',
    icon: '✦',
    skills: [...skills],
    feature: bgName,
    lore: 'A background shaped by your own story.',
    _isCustom: true,
    _bgQ: { ...q },
    grants: {
      armourProfs:       armour,
      freeWeaponSkills:  cv ? (cv.weaponGrants||[]).map(n=>({name:n,prof:'basic'}))
                           : (premadeGrants.freeWeaponSkills || []),
      weaponChoices:     cv ? 0 : (premadeGrants.weaponChoices || 0),
      languages:         cv ? (cv.languages||[]) : (premadeGrants.languages || []),
      freeSpells:        cv ? (cv.spells||[]) : (premadeGrants.freeSpells || []),
      attrBonus,
      combatBonus,
      percBonus,
      startingWealth:    premadeGrants.startingWealth || baseWealth,
      totalManaBonus:    cv ? (cv.totalMana||0) : (premadeGrants.totalManaBonus || 0),
      freeWeaponCount:   cv ? (cv.freeWeaponCount||0) : 0,
      freeLanguageCount: cv ? (cv.freeLanguageCount||0) : 0,
      freeSpellCount:    cv ? (cv.freeSpellCount||0) : 0,
      features:          cv ? [] : (premadeGrants.features || []),
      grantedTraits,
      heirlooms:         q.heirloomItems || [],
      contacts:          q.workContacts  || [],
      guild:             q.guildName     || '',
    },
  };

  // Remove old custom bg, add new
  const prev = WZ_BACKGROUNDS.findIndex(b => b._isCustom);
  if (prev >= 0) WZ_BACKGROUNDS.splice(prev, 1);
  WZ_BACKGROUNDS.unshift(bgObj);

  // Close panel and select
  const panel = document.getElementById('exp-custombg');
  if (panel) panel.classList.remove('open');

  wzExpSelectBg(bgObj.name);

  // Apply traits immediately
  if (grantedTraits.length) {
    if (!wzState.traits) wzState.traits = [];
    const existing = wzState.traits.map(t => t.name || t);
    grantedTraits.forEach(tn => {
      if (!existing.includes(tn)) {
        const td = (typeof TRAIT_PRESETS !== 'undefined') ? TRAIT_PRESETS.find(t=>t.name===tn) : null;
        if (td) wzState.traits.push(td);
      }
    });
  }

  wzRenderBgCard();
  wzBuildBgExp('exp-bg-list');
}

// ── Step 2: Story Cards & Modals ─────────────────────────────────

function buildWzStoryCards() {
  const el = document.getElementById('wz-story-cards');
  if (!el) return;
  const q = wzState.bgQ || {};

  const cards = [
    { id:'family',    icon:'🏠', title:'Family & Upbringing',            subtitle:'Parents, guardians, home life and where you were raised', onclick:"wzOpenStoryModal('family')",    summary:_wzFamilySummary(q)    },
    { id:'work',      icon:'⚒',  title:'Working Life',                   subtitle:'Vocation, skills and connections',                         onclick:"wzOpenStoryModal('work')",      summary:_wzWorkSummary(q)      },
    { id:'persona',   icon:'✦',  title:'Defining Moments & Persona',     subtitle:'Key events, personality traits and what shaped you',       onclick:"wzOpenStoryModal('persona')",   summary:_wzPersonaSummary(q)   },
    { id:'adventure', icon:'⚔',  title:'The Call to Adventure',          subtitle:'Why you left your old life and what drives you forward',   onclick:"wzOpenStoryModal('adventure')", summary:_wzAdventureSummary(q) },
  ];

  el.innerHTML = cards.map(c => {
    const done = !!c.summary;
    return '<div onclick="' + c.onclick + '" ' + 'style="display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid ' + (done ? 'var(--gold)' : 'var(--parch-shadow)') + ';border-radius:8px;background:' + (done ? 'rgba(200,150,44,0.05)' : 'var(--parch-0)') + ';cursor:pointer;transition:all 0.15s;margin-bottom:2px;">' +
      '<div style="font-size:22px;flex-shrink:0;">' + c.icon + '</div>' +
      '<div style="flex:1;min-width:0;">' +
        '<div style="font-family:Cinzel,serif;font-size:12px;font-weight:700;color:' + (done ? 'var(--gold)' : 'var(--ink)') + ';">' + c.title + '</div>' +
        '<div style="font-size:11px;color:var(--ink-3);margin-top:1px;">' + (done ? c.summary : c.subtitle) + '</div>' +
      '</div>' +
      '<div style="font-size:18px;color:' + (done ? 'var(--gold)' : 'var(--ink-3)') + ';">' + (done ? '✦' : '›') + '</div>' +
    '</div>';
  }).join('');
}

function _wzFamilySummary(q) {
  const parts = [];
  if (q.knewParents === 'yes') { const n=[q.fatherName,q.motherName].filter(Boolean); if(n.length) parts.push(n.join(' & ')); }
  else if (q.hadGuardian === 'yes' && q.guardianName) parts.push('Guardian: ' + q.guardianName);
  else if (q.knewParents === 'no') parts.push('No parents or guardian');
  if (q.familyStatus) parts.push(q.familyStatus.charAt(0).toUpperCase()+q.familyStatus.slice(1));
  if (q.hasSiblings === 'yes') parts.push((q.siblingCount||1)+' sibling'+((q.siblingCount||1)>1?'s':''));
  if (q.settlementType) parts.push(q.settlementType.split(' — ')[0]);
  return parts.join(' · ') || '';
}
function _wzWorkSummary(q) {
  const parts = [];
  const voc = q.vocation === '__custom__' ? q.vocationCustom : q.vocation;
  if (voc) parts.push(voc);
  if (q.workSkills && q.workSkills.length) parts.push(q.workSkills.join(', '));
  if (q.hasGuild === 'yes' && q.guildName) parts.push(q.guildName);
  return parts.join(' · ') || '';
}
function _wzPersonaSummary(q) {
  const parts = [];
  if (q.pVirtue) parts.push(q.pVirtue);
  if (q.pFlaw) parts.push(q.pFlaw);
  if (q.personaTraits && q.personaTraits.length) parts.push(q.personaTraits.length + ' trait'+(q.personaTraits.length>1?'s':''));
  if (q.definedMoments && q.definedMoments.length) parts.push(q.definedMoments.length + ' moment'+(q.definedMoments.length>1?'s':''));
  return parts.join(' · ') || '';
}
function _wzAdventureSummary(q) {
  const parts = [];
  const _lbl = (key) => {
    const v = q[key] || '';
    if (v === '__other__') return (q[key + 'Other'] || 'Other').trim().split(' ')[0];
    return v.split(' — ')[0];
  };
  if (q.adventureCall) parts.push(_lbl('adventureCall'));
  if (q.adventureFeeling) parts.push(_lbl('adventureFeeling'));
  if (q.currentHome) parts.push(_lbl('currentHome').split(' ')[0] + ' home');
  return parts.join(' · ') || '';
}

function _wzAdventureOtherInp(field, placeholder) {
  const q = wzState.bgQ || {};
  if ((q[field] || '') !== '__other__') return '';
  const otherKey = field + 'Other';
  const cur = (q[otherKey] || '').replace(/"/g,'&quot;');
  return `<input type="text" value="${cur}" placeholder="${placeholder}"
    oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ['${otherKey}']=this.value;"
    style="width:100%;box-sizing:border-box;margin-top:6px;padding:8px 10px;border:1px solid var(--gold);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">`;
}

function _wzModalAdventure() {
  const q = wzState.bgQ || {};
  let h = '';

  const CALL_REASONS = [
    'Forced out — disaster, war, or persecution drove me from home',
    'Seeking revenge for a wrong done to me or my family',
    'Searching for a missing person — family or someone I love',
    'Chasing wealth and a better life',
    'Running from something — law, debts, or enemies',
    'Duty — I was sent, hired, or conscripted',
    'Curiosity and wanderlust — I wanted to see the world',
    'My old life ended — I had nowhere else to go',
    'A calling, vision, or prophecy compelled me',
    'I stumbled into it and could not turn back',
    'Seeking knowledge, power, or a lost secret',
    'Redemption — I have something to make right',
    '__other__||Other — describe it yourself',
  ];
  h += _wzSelect('adventureCall', 'Why did you leave your old life behind?', CALL_REASONS);
  h += _wzAdventureOtherInp('adventureCall', 'Describe why you left…');

  if (q.adventureCall) {
    const FIRST_STEPS = [
      'I fell in with a travelling company or mercenary band',
      'I was recruited by someone who saw potential in me',
      'I answered a public notice or call for help',
      'I acted alone out of necessity, then kept going',
      'A chance encounter changed everything',
      'I followed someone I trusted into this life',
      'I was sent on an errand that became much more',
      'I sought out adventure deliberately — trained for this',
      '__other__||Other — describe it yourself',
    ];
    h += _wzSelect('firstStep', 'How did you take your first step into this life?', FIRST_STEPS);
    h += _wzAdventureOtherInp('firstStep', 'Describe your first step…');

    const FEELINGS = [
      'Determined — this is what I was meant for',
      'Reluctant — I would rather be home, but here I am',
      'Hungry for it — I have never felt more alive',
      'Frightened but pressing on regardless',
      'Detached — it is just a means to an end',
      'Conflicted — part of me wants to turn back',
      'Angry — fuelled by something that burns in me',
      'Hopeful — this is my chance at something better',
      '__other__||Other — describe it yourself',
    ];
    h += _wzSelect('adventureFeeling', 'How do you feel about the life you have chosen?', FEELINGS);
    h += _wzAdventureOtherInp('adventureFeeling', 'Describe how you feel…');

    // Where do you live now?
    const CURRENT_HOMES = [
      'No fixed home — I travel constantly',
      'I rent lodgings in a town or city',
      'I keep a small permanent dwelling somewhere',
      'I live with companions or fellow adventurers',
      'I have a base of operations — a safe house or hideout',
      'I stay at inns and way-stations as I travel',
      'I sleep rough — the road is my home',
      'I am attached to an organisation with quarters',
      'I am returning to a place I once called home',
      '__other__||Other — describe it yourself',
    ];
    h += _wzSelect('currentHome', 'Where do you live now?', CURRENT_HOMES);
    h += _wzAdventureOtherInp('currentHome', 'Describe where you live…');

    if (q.currentHome && q.currentHome !== '__other__') {
      h += _wzField('Settlement or location name (optional)',
        '<input type="text" value="' + (q.currentHomeName||'').replace(/"/g,'&quot;') + '" ' +
        'placeholder="e.g. The Broken Wheel Inn, Ashford… (leave blank if nomadic)" ' +
        'oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ.currentHomeName=this.value;" ' + 'style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">'
      );
    }

    h += _wzField('What does your character want most from this life? (optional)',
      '<textarea ' +
      'placeholder="Gold, justice, to find someone, to prove themselves, to forget something…" ' +
      'oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ.adventureGoal=this.value;" ' + 'style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;min-height:72px;resize:vertical;">' +
      (q.adventureGoal||'').replace(/</g,'&lt;').replace(/>/g,'&gt;') +
      '</textarea>'
    );
  }

  return h;
}

function wzOpenStoryModal(section) {
  document.getElementById('wz-story-modal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'wz-story-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.55);display:flex;align-items:flex-start;justify-content:center;padding-top:40px;overflow-y:auto;';
  modal.innerHTML = '<div style="width:min(680px,calc(100vw - 32px));background:var(--parch-0);border-radius:10px;overflow:hidden;margin-bottom:40px;"><div id="wz-story-modal-inner"></div></div>';
  modal.addEventListener('click', e => { if (e.target === modal) wzCloseStoryModal(); });
  document.body.appendChild(modal);
  wzRenderStoryModal(section);
}
function wzCloseStoryModal() {
  document.getElementById('wz-story-modal')?.remove();
  wzState._storyModalSection = null;
  buildWzStoryCards();
  if (typeof wzRenderBgCard === 'function') wzRenderBgCard();
  // Refresh backstory with latest answers
  const bsBox = document.getElementById('wz-backstory-box');
  if (bsBox && typeof wzBuildBackstoryBox === 'function') {
    if (!wzState.backstory) wzRegenerateBackstory();
    else wzBuildBackstoryBox(bsBox);
  }
}
function wzRefreshModal(section) { wzRenderStoryModal(section); }

function wzRenderStoryModal(section) {
  const inner = document.getElementById('wz-story-modal-inner');
  if (!inner) return;
  if (!wzState.bgQ) wzState.bgQ = {};
  wzState._storyModalSection = section;
  const SEC = { family:{title:'Family & Upbringing',icon:'🏠',fn:_wzModalFamily}, work:{title:'Working Life',icon:'⚒',fn:_wzModalWork}, persona:{title:'Defining Moments & Persona',icon:'✦',fn:_wzModalPersona}, adventure:{title:'The Call to Adventure',icon:'⚔',fn:_wzModalAdventure} };
  const sec = SEC[section];
  if (!sec) return;
  inner.innerHTML =
    '<div style="display:flex;align-items:center;gap:10px;padding:14px 18px;background:linear-gradient(180deg,var(--parch-1),var(--parch-0));border-bottom:1px solid var(--parch-shadow);">' +
      '<span style="font-size:20px;">' + sec.icon + '</span>' +
      '<div style="font-family:Cinzel,serif;font-size:14px;font-weight:700;color:var(--ink);flex:1;">' + sec.title + '</div>' +
      '<button onclick="wzCloseStoryModal()" style="background:none;border:1px solid var(--parch-shadow);border-radius:4px;padding:4px 10px;cursor:pointer;font-size:12px;color:var(--ink);">✕ Done</button>' +
    '</div>' +
    '<div style="padding:18px;">' + sec.fn() + '</div>' +
    '<div style="padding:12px 18px;border-top:1px solid var(--parch-shadow);background:var(--parch-1);">' +
      '<button onclick="wzCloseStoryModal()" style="width:100%;padding:10px;font-family:Cinzel,serif;font-size:12px;font-weight:700;letter-spacing:1px;background:var(--gold,#c89c2c);color:#fff;border:none;border-radius:6px;cursor:pointer;">Save & Close</button>' +
    '</div>';
}

function _wzModalFamily() {
  const q = wzState.bgQ;
  const inp = 'width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;';
  let h = '';
  h += _wzYesNo('knewParents','Did you know your parents?');
  if (q.knewParents === 'no') {
    h += _wzYesNo('hadGuardian','Did you have a guardian?');
    if (q.hadGuardian === 'yes') h += _wzField('Guardian', _wzPersonCard('guardianName','guardianAlive','Guardian',''));
  }
  if (q.knewParents === 'yes') {
    h += _wzField('Parents', _wzPersonCard('fatherName','fatherAlive','Father','male') + _wzPersonCard('motherName','motherAlive','Mother','female'));
    const OCCS = ['Farmer','Blacksmith','Merchant','Soldier','Sailor','Priest','Scribe','Physician','Innkeeper','Hunter','Miner','Noble Lord/Lady','Craftsperson','Fisherman','Beggar','Thief','Scholar','Guard','Midwife','Apothecary'];
    if (q.fatherAlive) h += _wzSelect('fatherJob',"Father's occupation",OCCS);
    if (q.motherAlive) h += _wzSelect('motherJob',"Mother's occupation",OCCS);
  }
  if (q.knewParents === 'yes' || q.hadGuardian === 'yes') {
    h += _wzSelect('familyStatus','Family status & wealth',[
      {v:'destitute',l:'Destitute — starving, on the streets'},{v:'poor',l:'Poor — barely getting by'},{v:'working',l:'Working Class — stable but never comfortable'},{v:'middling',l:'Middling — respectable, small property'},{v:'comfortable',l:'Comfortable — prosperous, some servants'},{v:'wealthy',l:'Wealthy — influential, substantial property'},{v:'noble',l:'Noble — land, title, real power'},{v:'oligarch',l:'Oligarch — immense wealth, regional control'},
    ],'Determines your starting wealth range.');
    h += _wzSelect('homeAtmo','Atmosphere at home',['Warm and loving','Strict but fair','Rigidly disciplined','Cold and distant','Chaotic and unpredictable','Neglectful','Abusive','Devoutly religious','Secretive','Cheerful and boisterous','Melancholic','Isolated']);
    h += _wzYesNo('inherited','Did you inherit the family fortune?','Whether you received any share of what they had.');
    if (q.inherited === 'yes' || q.inherited === 'split') {
      if (q.inherited === 'split') {
        h += _wzField('Your share (%)',
          '<input type="number" min="1" max="100" value="' + (q.inheritShare||50) + '" oninput="wzState.bgQ.inheritShare=parseInt(this.value)||50;" style="' + inp + 'width:100px;">',
          'This percentage of the family wealth is added to your starting gold.'
        );
      }
      h += _wzYesNo('heirlooms','Did you inherit any family heirlooms?');
      if (q.heirlooms === 'yes') {
        const items = q.heirloomItems || [];
        h += _wzField('Heirlooms',
          items.map((item,i) =>
            '<div style="display:flex;align-items:center;gap:6px;padding:5px 8px;margin-bottom:4px;background:rgba(160,120,32,0.08);border:1px solid var(--parch-shadow);border-radius:5px;">' +
            '<span style="flex:1;font-size:12px;color:var(--ink);">' + item.name + (item.desc?' — '+item.desc:'') + '</span>' +
            '<button onclick="wzState.bgQ.heirloomItems.splice(' + i + ',1);wzRefreshModal(\'family\');" style="background:none;border:none;color:var(--ink-3);cursor:pointer;font-size:12px;">✕</button></div>'
          ).join('') +
          '<div style="display:flex;gap:6px;margin-top:6px;">' +
          '<input type="text" id="wz-heir-name" placeholder="Item name…" style="flex:2;padding:6px 8px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);color:var(--ink);font-size:12px;">' +
          '<input type="text" id="wz-heir-desc" placeholder="Brief description…" style="flex:3;padding:6px 8px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);color:var(--ink);font-size:12px;">' +
          '<button onclick="(function(){var n=document.getElementById(\'wz-heir-name\').value.trim();if(!n)return;if(!wzState.bgQ.heirloomItems)wzState.bgQ.heirloomItems=[];wzState.bgQ.heirloomItems.push({name:n,desc:document.getElementById(\'wz-heir-desc\').value.trim()});wzRefreshModal(\'family\');})()" style="padding:6px 12px;border:1px solid var(--gold);border-radius:5px;background:rgba(200,150,44,0.1);color:var(--gold);cursor:pointer;font-size:11px;font-family:Cinzel,serif;font-weight:700;white-space:nowrap;">+ Add</button></div>'
        );
      }
    }
  }
  h += _wzYesNo('hasSiblings','Did you have siblings?');
  if (q.hasSiblings === 'yes') {
    h += _wzField('How many siblings?',
      '<div style="display:flex;gap:8px;align-items:center;">' +
      '<input type="number" min="1" max="10" value="' + (q.siblingCount||1) + '" oninput="wzState.bgQ.siblingCount=parseInt(this.value)||1;wzState.bgQ.siblings=wzRandomSiblingNames(wzState.bgQ.siblingCount);wzRefreshModal(\'family\');" style="width:80px;padding:7px 10px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);color:var(--ink);font-size:13px;">' +
      '<button onclick="wzState.bgQ.siblings=wzRandomSiblingNames(wzState.bgQ.siblingCount||1);wzRefreshModal(\'family\');" style="padding:6px 12px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);cursor:pointer;font-size:11px;color:var(--ink-3);">⚄ Randomise all</button></div>'
    );
    const siblings = q.siblings || [];
    const sibCount = q.siblingCount || 1;
    const _fSurname = (q.fatherName && q.fatherName.trim().includes(' '))
      ? q.fatherName.trim().split(' ').slice(-1)[0]
      : (wzState.customBgName || '');
    while (siblings.length < sibCount) siblings.push({ name: wzRandomName('') + (_fSurname ? ' ' + _fSurname : ''), alive: true });
    if (siblings.length > sibCount) siblings.splice(sibCount);
    if (!q.siblings) wzState.bgQ.siblings = siblings;
    h += _wzField('Siblings',
      siblings.map((sib,i) =>
        '<div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">' +
        '<div style="font-family:Cinzel,serif;font-size:10px;color:var(--ink-3);min-width:52px;">Sibling ' + (i+1) + '</div>' +
        '<input type="text" value="' + (sib.name||'').replace(/"/g,'&quot;') + '" placeholder="Name…" oninput="wzState.bgQ.siblings[' + i + '].name=this.value;" style="flex:2;padding:6px 8px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);color:var(--ink);font-size:12px;">' +
        '<button onclick="(function(){var fs=wzState.bgQ?.fatherName||\'\';var parts=fs.trim().split(\' \');var sn=parts.length>1?parts[parts.length-1]:\'\';wzState.bgQ.siblings[' + i + '].name=wzRandomName(\'\')+(sn?\' \'+sn:\'\');wzRefreshModal(\'family\');})()" style="padding:5px 8px;border:1px solid var(--parch-shadow);border-radius:5px;background:var(--parch-0);cursor:pointer;font-size:11px;color:var(--ink-3);" title="Randomise">⚄</button>' +
        '<label style="display:flex;align-items:center;gap:4px;font-size:11px;color:var(--ink-3);cursor:pointer;white-space:nowrap;"><input type="checkbox" ' + (sib.alive?'checked':'') + ' onchange="wzState.bgQ.siblings[' + i + '].alive=this.checked;"> Alive</label>' +
        '</div>'
      ).join('')
    );
  }
  // ── Hometown ─────────────────────────────────────────────────
  const SETTLEMENT_TYPES_M = [
    'A great city — sprawling, noisy, and full of strangers',
    'A prosperous trading town',
    'A quiet market town',
    'A remote village',
    'A frontier outpost or garrison',
    'A fishing or river settlement',
    'A mining camp or industrial settlement',
    'A nomadic group — no fixed home',
    'A secluded religious community',
    'Deep wilderness — no settlement at all',
    'A crumbling ruin being resettled',
    'Underground — tunnels, undercity, or warren',
  ];
  h += _wzSelect('settlementType', 'Where did you grow up?', SETTLEMENT_TYPES_M);
  if (q.settlementType) {
    h += _wzField('Settlement name (optional)',
      '<input type="text" value="' + (q.settlementName||'').replace(/"/g,'&quot;') + '" ' +
      'placeholder="e.g. Ashford, the Coppergate Quarter…" ' +
      'oninput="if(!wzState.bgQ)wzState.bgQ={};wzState.bgQ.settlementName=this.value;" ' + 'style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">'
    );
    const REGION_FEELS_M = [
      'Orderly and law-abiding',
      'Rough and dangerous — law was scarce',
      'Religious and devout',
      'Trade-focused and mercantile',
      'Suspicious of outsiders',
      'Welcoming and communal',
      'War-scarred or recovering from conflict',
      'Prosperous and ambitious',
      'Declining and forgotten',
      'Dominated by a single powerful family or faction',
    ];
    h += _wzSelect('regionFeel', 'What was the character of where you grew up?', REGION_FEELS_M);
  }

  return h;
}

function _wzModalWork() {
  const q = wzState.bgQ;
  const BG_NAMES = ['Peasant Farmer','Blacksmith','Apothecary','Merchant','Stable Hand','Scribe','Sailor','Beggar','Hunter','Miner','Servant','Executioner','Knight','Man-at-Arms','Hedge Wizard','Priest','Thief','Ranger','Berserker','Bard','Monk','Witch','Paladin','Necromancer','Alchemist','Inquisitor','Outlaw','Courtier'];
  const HOW_LEARNED = ['Family tradition','Mentorship / apprenticeship','Self-taught','Formal schooling or academy','Military training','Religious instruction','Learned on the job','Stolen knowledge','Trial and error','Taught by a stranger'];
  const SKILL_OPTS = (typeof SKILL_PRESETS !== 'undefined') ? SKILL_PRESETS.map(s=>s.name) : [];
  const inp = 'width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;';
  let h = '';
  // ── Vocation picker ──────────────────────────────────────────
  const vocIsCustom = q.vocation === '__custom__';
  h += _wzField('Vocation or Trade',
    '<select onchange="wzBgQ(\'vocation\',this.value);wzRefreshModal(\'work\');" style="width:100%;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;margin-bottom:6px;">' +
    '<option value="">— Select or build your own —</option>' +
    BG_NAMES.map(n => '<option value="' + n + '"' + (q.vocation===n?' selected':'') + '>' + n + '</option>').join('') +
    '<option value="__custom__"' + (vocIsCustom?' selected':'') + '>✦ Build your own vocation…</option>' +
    '</select>'
  );

  if (vocIsCustom) {
    // ── Inline custom vocation builder — questionnaire style ──────
    const cv = q.customVocation || {};
    const vq = cv.answers || {};   // vocation-specific answers

    // Helper: save to customVocation.answers
    const cvqSet = (field, val) => `if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};if(!wzState.bgQ.customVocation.answers)wzState.bgQ.customVocation.answers={};wzState.bgQ.customVocation.answers['${field}']=${JSON.stringify(val)};wzRefreshModal('work');`;
    const cvqGet = f => vq[f] !== undefined ? vq[f] : '';

    // Summary helpers for each card
    const _vocIdentitySummary = () => {
      const parts = [];
      if (cv.name) parts.push(cv.name);
      if (vq.combatStyle) parts.push(vq.combatStyle);
      if (vq.isMagic === 'yes') parts.push('Practitioner');
      return parts.join(' · ');
    };
    const _vocSkillsSummary = () => {
      const sk = cv.skills || [];
      const wk = []; // weapon choices are made on the Weapons tab
      const ar = cv.armourGrants || [];
      const parts = [];
      if (sk.length) parts.push(sk.slice(0,2).join(', ') + (sk.length > 2 ? '…' : ''));
      if (wk.length) parts.push(wk[0] + (wk.length > 1 ? '…' : ''));
      if (ar.length) parts.push(ar.map(k=>({light:'Lt',medium:'Med',heavy:'Hvy',shield:'Shd'})[k]||k).join(', ') + ' armour');
      return parts.join(' · ');
    };
    const _vocMagicSummary = () => {
      const parts = [];
      if (cv.spellpower > 0) parts.push('SP+' + cv.spellpower);
      if (cv.manaregen > 0) parts.push('MR+' + cv.manaregen);
      if (cv.arcane > 0) parts.push('Arc+' + cv.arcane);
      if (cv.freeSpellCount > 0) parts.push(cv.freeSpellCount + ' free spell' + (cv.freeSpellCount > 1 ? 's' : ''));
      return parts.join(' · ') || (vq.isMagic === 'yes' ? 'Set up' : '');
    };
    const _vocWealthSummary = () => {
      return cv.startingWealth != null ? cv.startingWealth + ' gp' : '';
    };

    const vocCards = [
      { id:'voc-identity', icon:'⚒', title:'Identity & Role',     subtitle:'Name, combat style, and nature of the work',    done:!!(_vocIdentitySummary()), summary:_vocIdentitySummary() },
      { id:'voc-skills',   icon:'📜', title:'Skills & Proficiencies', subtitle:'Learned skills, weapons, and armour',       done:!!(_vocSkillsSummary()),  summary:_vocSkillsSummary()  },
      { id:'voc-magic',    icon:'✦',  title:'Magic & Arcane',      subtitle:'Spellcraft, arcane sense, and free spells',     done:!!(_vocMagicSummary()),   summary:_vocMagicSummary()   },
      { id:'voc-wealth',   icon:'⚖',  title:'Starting Wealth',     subtitle:'What coin and resources this work provides',    done:!!(_vocWealthSummary()),  summary:_vocWealthSummary()  },
    ];

    h += '<div style="margin-top:2px;padding:14px 16px;border:1px solid var(--gold);border-radius:8px;background:rgba(200,150,44,0.04);">';
    h += '<div style="font-family:Cinzel,serif;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--gold);margin-bottom:14px;">✦ Build Your Own Vocation</div>';

    h += vocCards.map(c => {
      return '<div onclick="wzOpenVocModal(\'' + c.id + '\')" ' + 'style="display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid ' + (c.done ? 'var(--gold)' : 'var(--parch-shadow)') + ';border-radius:8px;background:' + (c.done ? 'rgba(200,150,44,0.05)' : 'var(--parch-0)') + ';cursor:pointer;transition:all 0.15s;margin-bottom:6px;">' +
        '<div style="font-size:22px;flex-shrink:0;">' + c.icon + '</div>' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="font-family:Cinzel,serif;font-size:12px;font-weight:700;color:' + (c.done ? 'var(--gold)' : 'var(--ink)') + ';">' + c.title + '</div>' +
          '<div style="font-size:11px;color:var(--ink-3);margin-top:1px;">' + (c.done ? c.summary : c.subtitle) + '</div>' +
        '</div>' +
        '<div style="font-size:18px;color:' + (c.done ? 'var(--gold)' : 'var(--ink-3)') + ';">' + (c.done ? '✦' : '›') + '</div>' +
      '</div>';
    }).join('');

    h += '<button onclick="wzSaveCustomVocation()" style="width:100%;margin-top:14px;padding:12px;font-family:Cinzel,serif;font-size:13px;font-weight:700;letter-spacing:1.5px;background:linear-gradient(135deg,var(--gold-dark,#8b6818),var(--gold,#c89c2c));color:#fff;border:none;border-radius:6px;cursor:pointer;box-shadow:0 2px 8px rgba(200,150,44,0.3);">' +
      '✦ Save Vocation' +
    '</button>';

    h += '</div>'; // close custom vocation builder box
  }
  h += _wzSelect('howLearned','How did you learn the trade?',HOW_LEARNED);

  h += _wzYesNo('hasGuild','Did you belong to a professional organisation?');
  if (q.hasGuild === 'yes') h += _wzText('guildName','Organisation name',"e.g. The Merchants Guild, The Arcanist Society");
  const contacts = q.workContacts || [];
  h += _wzField('Who can you still call on for a favour?',
    contacts.map((c,i) =>
      '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px;padding:7px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);">' +
      '<input type="text" value="' + (c.name||'').replace(/"/g,'&quot;') + '" placeholder="Name…" oninput="wzState.bgQ.workContacts[' + i + '].name=this.value;" style="flex:2;padding:5px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:rgba(255,255,255,0.05);color:var(--ink);font-size:12px;">' +
      '<button onclick="wzState.bgQ.workContacts[' + i + '].name=wzRandomFullName(\'\');wzRefreshModal(\'work\');" style="padding:4px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:transparent;cursor:pointer;font-size:11px;color:var(--ink-3);">⚄</button>' +
      '<input type="text" value="' + (c.role||'').replace(/"/g,'&quot;') + '" placeholder="Their role or connection…" oninput="wzState.bgQ.workContacts[' + i + '].role=this.value;" style="flex:3;padding:5px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:rgba(255,255,255,0.05);color:var(--ink);font-size:12px;">' +
      '<button onclick="wzState.bgQ.workContacts.splice(' + i + ',1);wzRefreshModal(\'work\');" style="background:none;border:none;color:var(--ink-3);cursor:pointer;font-size:13px;">✕</button></div>'
    ).join('') +
    '<button onclick="if(!wzState.bgQ.workContacts)wzState.bgQ.workContacts=[];wzState.bgQ.workContacts.push({name:wzRandomFullName(\'\'),role:\'\'});wzRefreshModal(\'work\');" style="width:100%;padding:7px;border:1px dashed var(--parch-shadow);border-radius:5px;background:transparent;cursor:pointer;font-size:11px;color:var(--ink-3);margin-top:4px;">+ Add Contact</button>',
    'These become named NPCs in your character sheet.'
  );
  return h;
}

const WZ_PREMADE_MOMENTS = [
  {
    id:'battle', label:'Survived a great battle',
    narratives:[
      '{N} fought in the battle of Greyveil Ford — a clash that lasted three days and left the riverbank black with ash. {N} was not supposed to survive it. Neither was a soldier called Tamsin Vrel, who {n} pulled from the mud on the second night. Tamsin is still out there. So are the people who gave the orders that sent them both into that field. Some of those people are still in power. Hook: a former commanding officer, Commander Aldas Fen, has risen to governorship on the back of Greyveil — {np} story, if told, would contradict the official account.',
      'The battle had a name: the Breach at Coldwater. {N} was on the losing side. When the line broke, it was Sergeant Dara Voss who held the rear long enough for the survivors — including {no} — to get clear. Dara did not make it. {N} has never been sure whether {np} survival was luck or cowardice. The enemy that day, the Ashmark Legion, was not destroyed. They reorganised. Hook: the Legion is active again, under a new commander, and {N} recognises their sigil on a wanted notice nailed to a tavern door.',
      '{N} was seventeen when the siege of Dreth Keep ended. By then {n} had stopped counting the dead. A mercenary captain named Halvard took {no} under his wing in those weeks — showed {no} how to keep moving when everything in you wants to stop. Halvard is dead now, killed in a job gone wrong two winters later. Hook: someone is hiring under Halvard\'s old company banner, collecting debts in his name. The recruiter knows {np} face.',
    ],
    grants:{ skills:['Athletics'], attrBonus:{str:1} }
  },
  {
    id:'loss', label:'Lost someone they loved',
    narratives:[
      '{N} lost Emra — a childhood friend, or something more than that, depending on who is asking. Emra died in a fire that the inquest called an accident. {N} has never believed that. A merchant named Corthis Bael was the last person seen leaving Emra\'s building. Bael now runs a respectable trading concern in the city. Hook: {N} has recently seen Bael\'s face on a new business pamphlet, looking prosperous and untouched. The rage that produced has not gone anywhere.',
      'There was a person called Solen — a sibling in all but blood, someone {n} grew up alongside. Solen was taken by a fever that spread through their quarter the winter {n} was eighteen. The fever came from the river. The river was contaminated by a tannery that the city council had been paid to ignore. The council members who voted for it are still sitting. Hook: one of them is now seeking a second term and is campaigning on public health.',
      '{N} does not talk about Maren except when drinking, and even then only to people {n} trusts completely. Maren died badly, and the person responsible — a hedge lord named Devrin Asholt — walked away without consequence because he had the right connections. Hook: Asholt is still alive, still powerful, and his name has come up in connection with a job {N} has just been offered.',
    ],
    grants:{ skills:['Insight'] }
  },
  {
    id:'betrayal', label:'Betrayed by someone they trusted',
    narratives:[
      '{N} trusted a man called Prael Dunn with something that could not be untrusted: a name, a location, a secret that mattered. Dunn sold it — to whom, and for how much, {N} eventually worked out. The consequences cost {no} a year and nearly everything else. Dunn claimed it was self-preservation. Maybe it was. Hook: Dunn has surfaced again, apparently working for a faction that has been taking an unwelcome interest in {np} current activities.',
      'The betrayal came from inside a group {n} had believed in — people with a cause, an organisation, a shared purpose. One of them, a woman called Sira Holke, passed information to the authorities. The arrest that followed broke the group apart. {N} was not caught, but three others were. Two of them are still imprisoned. Hook: Sira is now a mid-level official in the same authority she reported to — and she has just been assigned oversight of a district {N} needs access to.',
      '{N} and a partner called Gavin Thrace had a plan and the trust to carry it. Thrace took the money and left {no} with the evidence. {N} spent six months dealing with what that evidence implied. Thrace has not been found since — until now. Hook: someone matching Thrace\'s description has been seen in the port district, and the person who spotted him wants {N} to confirm the identification.',
    ],
    grants:{ skills:['Insight','Deception'] }
  },
  {
    id:'miracle', label:'Witnessed or experienced a miracle',
    narratives:[
      'At a crossroads outside the village of Halden, {N} watched a woman called Blessed Oria lay her hands on a man who had been dying for three days — and watched him get up. Not recover. Get up. {N} was not the only witness. Most of the others have since changed their account of what happened. Oria has not been seen since that evening. Hook: someone is looking for Oria — a well-funded someone, travelling under a religious seal — and they are asking questions in the places {N} used to frequent.',
      'The event happened in the old shrine at Vethmark. {N} will not describe it exactly, not to anyone. What {n} will say is that the priest who was there — Father Correl Ans — went mad within a week and has been confined ever since. {N} has visited Ans three times. Ans always says the same thing: that it is coming back, and that {N} is connected to it. Hook: the shrine at Vethmark has been sealed by the church. A sealed notice on its door carries an inquisitorial crest.',
      '{N} was sixteen and sick with fever when {n} saw the figure at the foot of {np} bed. The fever broke that night. Every physician who heard the story said it was a hallucination. Then, twelve years later, {N} saw the same figure standing behind a man called Aldric Sorn at a market stall — perfectly ordinary, browsing vegetables. Sorn dropped dead of a stopped heart three days later. Hook: {N} has just seen the figure again, this time standing behind someone {n} knows.',
    ],
    grants:{ skills:['Religion'] }
  },
  {
    id:'exile', label:'Exiled or cast out',
    narratives:[
      '{N} was expelled from the city of Mourne by order of the Civic Council — specifically by Councillor Veth Orram, who authored the edict and had {np} name read aloud in the market square. The charge was sedition. The truth was more complicated. Orram is still on the council. The city is still closed to {no}. Hook: a messenger has arrived carrying a letter sealed with Mourne\'s civic crest — someone inside the walls wants to make contact.',
      'The religious order that cast {no} out — the Dawnkeepers of Solvar — gave {no} three hours and a written denunciation. The Prior who signed it was Brother Caleth. Caleth believed he was acting on evidence. The evidence was fabricated by a fellow initiate called Denas Stour, who wanted {np} place. Stour is now a senior voice in the order. Hook: the Dawnkeepers have just put out a contract for a piece of work that, by coincidence, requires someone with exactly {np} skills.',
      'The village of Thren burned {np} family out when {n} was nineteen — not literally, but effectively. A dispute over land, a magistrate who was bought, a family name that suddenly meant nothing. The magistrate, Gorlis Tane, retired to a comfortable house in the valley. {N} has passed that house twice. Hook: Gorlis Tane has been found dead, and the local authority is looking for anyone with a grievance against him — which includes {no}.',
    ],
    grants:{ skills:['Survival'] }
  },
  {
    id:'crime', label:'Committed a serious crime',
    narratives:[
      'The man {N} killed was called Rend Avor, and he had it coming — that is what {n} told {no}self at the time, and it is largely still true. Avor was a slaver who operated under a legitimate trading licence. The licence was issued by a harbour official called Magistrix Solen Farr, who is still issuing them. {N} was never charged. Avor\'s associates were told the death was an accident. Hook: Avor\'s son, Cael Avor, has just arrived in the region, asking questions about his father\'s death.',
      'The thing {N} stole was not money — it was a document, a sealed record from a lord\'s archive that named names in a conspiracy that had already claimed two lives. {N} stole it to protect someone. The someone is safe. The lord whose archive it came from, Baron Halek Dreun, has quietly been searching for the document ever since. Hook: Dreun has hired a professional finder called the Ledger — a notorious information broker — and the Ledger has just sent {no} a politely worded note.',
      '{N} forged the document on behalf of a woman called Isra Vel, who needed a new identity to escape a marriage contract enforced by her family and a church-sanctioned magistrate. The forgery was discovered — not quickly, but eventually. The magistrate, Deacon Wyll, takes the law personally. He is still looking for the forger. Hook: Isra Vel has sent word: Wyll has found her, and she needs {no} to solve the problem they created together.',
    ],
    grants:{ skills:['Stealth','Deception'] }
  },
  {
    id:'discovery', label:'Made a strange discovery',
    narratives:[
      '{N} found it in a dead man\'s pack on the road to Aster\'s Crossing — a journal, a map, and a key, all belonging to a scholar called Petyr Mool who was apparently killed by bandits. The map shows a location that does not appear on any chart {n} has since been able to find. The key is unusual in a way {n} cannot fully articulate. Hook: someone has been asking after Mool\'s possessions — a well-dressed woman who knows the scholar\'s name and is not the grieving type.',
      'The door was in a cellar beneath a building that should have been empty. It opened onto a room that should not have existed, containing things that should not have been there. {N} took one item — a small sealed box with a name engraved on it. The name belonged to someone who had been dead for two centuries. The box is still sealed. Hook: a scholar named Aldren Cass has published a monograph about exactly the kind of artefacts {N} saw in that room. Cass is now missing.',
      '{N} overheard a conversation in a dockside tavern between two people who clearly believed they were not being overheard. Names were used, numbers were discussed, and a location was mentioned. Two of the names {n} did not know at the time. {n} knows them now — they belong to respected figures in the city. The third name was {np} own. Hook: one of the two speakers has since died under circumstances described as natural. The other has just walked through the door of the place {N} is currently in.',
    ],
    grants:{ skills:['Investigation','Arcana'] }
  },
  {
    id:'rescue', label:"Saved someone's life",
    narratives:[
      '{N} pulled a girl called Lena Voss from the canal before she went under — a simple thing, the kind of thing most people tell themselves they would do. What made it complicated was who her father was: Aldric Voss, a minor factor in the wool trade with connections to people who did not want their names known. Voss has been trying to repay the debt ever since, with information {n} was not sure {n} wanted. Hook: Voss has gone quiet. Lena has sent a message asking {N} to find out why.',
      'The man {N} saved from the burning building was a stranger who turned out to be a disgraced auditor called Ferren Day. Day had been drinking himself to death in a rented room for three years before the lamp fell. Alive again, he latched onto {no} with a devotion that was uncomfortable and turned out to be useful — Day knew things, numbers, names, amounts. He is still alive. So is the information. Hook: someone has been following Day, and Day believes it is connected to the ledgers he used to maintain.',
      'It was a caravan ambush on the Redstone Road, and {N} was not supposed to be there. {N} intervened anyway, and a merchant named Caelan Roth survived because of it. Roth paid {no} well and asked for a way to contact {no} again. {N} gave one. Last month, Roth used it — a short message, three words: they found it. Hook: Roth has not responded to follow-up. The merchant\'s last known location was a way-station that, according to recent travellers, appears to have been abandoned in a hurry.',
    ],
    grants:{ skills:['Medicine'] }
  },
  {
    id:'ruin', label:'Lost everything',
    narratives:[
      '{N} had a business, a reputation, and a partner — a woman called Mira Sols — until Sols signed a contract with a lending house called Brennar & Thom that {n} did not know about. When the debt was called, it took everything. Brennar & Thom operate legally. Mira is gone. The lead partner at the firm, Oskar Brennar, has expanded significantly since. Hook: Brennar has just made an offer to acquire a property that once belonged to {np} family.',
      'The fire was ruled an accident. {N} knows it was not. The man who stood to gain most from the destruction of {np} warehouse and its contents was a merchant called Dorvan Esh, who purchased the site for a fraction of its value six months later. Dorvan Esh is now a city alderman. Hook: the alderman is seeking approval for a new development on that very site, and there is a public consultation period during which objections can be lodged.',
      '{N} went to prison for a debt that was not legally theirs — a technicality, a forged co-signature, and a judge called Relman Fael who did not look closely enough or was paid not to. Fael has since retired. The man who forged the signature — a clerk called Tessem — moved away and changed his name. {N} eventually tracked down Tessem\'s current identity. Hook: Judge Fael has come out of retirement to take a seat on a high court panel. He will be ruling on a case that directly affects {np} current situation.',
    ],
    grants:{ skills:['Survival','Persuasion'] }
  },
  {
    id:'mentor', label:'Trained under a great master',
    narratives:[
      '{N} trained under a woman called Master Sariel Ev for four years, during which time Ev taught {no} everything {n} knows about the craft and very little about herself. Ev disappeared two years ago — not died, not retired, simply stopped being findable. The workshop is locked. The other students have no idea. Hook: a letter arrived addressed to {np} in Ev\'s handwriting, posted from a city three hundred miles away, containing only a date and a gate number.',
      'The master\'s name was Brother Casson — not a monk, despite the title, but a man who had earned the honorific from a guild that no longer formally exists. Casson was old when {N} knew him, and is dead now, killed in what was described as a robbery. {N} does not believe it was a robbery. Nothing was taken. Hook: a former rival of Casson\'s, a woman named Orveth, has recently begun acquiring Casson\'s old materials and correspondence. She has sent {no} a letter inviting {no} to a meeting.',
      '{N} spent three years studying under a retired court wizard named Aldric Thane, who was brilliant and paranoid in equal measure. Thane made {no} memorise a set of encoded names before {n} was allowed to study anything useful. He said they were names {n} might need one day. He died before explaining why. Hook: one of the encoded names belongs to a person who is now a prominent and powerful figure — and that person has just done something that Thane would have considered a catastrophic mistake.',
    ],
    grants:{}
  },
  {
    id:'war', label:'Lived through a war or siege',
    narratives:[
      'The siege of Ashport lasted ninety-one days. {N} was a runner — a civilian pressed into service carrying messages between positions that kept moving. A captain called Renn Halverd trusted {no} with routes that should not have been trusted to a civilian. When the siege broke, Halverd gave {no} a sealed letter and told {no} to deliver it only in person, only to a woman called the Ironscribe, and only if Halverd did not claim it within a year. Halverd has not claimed it. Hook: the Ironscribe operates out of a city {N} is currently passing through.',
      '{N} lived through the occupation of Vethmark — three years under Threshing Company rule, during which time {n} did things that kept {no} alive and {n} is not entirely proud of. The Company\'s field commander, Colonel Idris Vael, is now a privateer operating in the eastern sea lanes under a letter of marque. Hook: a ship {N} has an interest in has just been seized by a privateer vessel flying a pennant {n} recognises as Vael\'s.',
      'The border conflict called the Cinder Years — nobody declared it a war, so technically it was not one — cost {N} two years and a brother. The brother\'s name was Davan, and he was killed by friendly fire that was never officially acknowledged. The officer responsible, Lieutenant Corren Ash, was promoted out of the conflict into a desk position. Hook: Ash has recently been appointed to a ceremonial post that will require a public appearance at a function {N} has been hired to attend.',
    ],
    grants:{ skills:['Survival','Athletics'] }
  },
  {
    id:'awakening', label:'Felt a sudden magical awakening',
    narratives:[
      'It happened in a library — specifically, in the restricted archive of a scholar named Aldren Cass, which {n} had broken into looking for something unrelated. Whatever was in the room triggered something {n} had not known was there. {N} left with more than {n} had come for, and someone in the library that night saw {no}. That person, a junior archivist called Tessal, has since been dismissed from the library and is now trying to find {no}. Hook: Tessal has information about what caused the awakening and believes {N} owes {no} something in exchange.',
      'The awakening was induced — not naturally, not by bloodline, but by a ritual conducted by a woman called Mara of the Crossed Keys, who was paid to do it by a patron whose name was never given. Mara said the patron simply wanted it done. She does not know why. {N} has the ability now, and a debt to a faceless patron who may eventually collect. Hook: a letter arrives with no sender, containing only a task and the implication that the debt is being called in.',
      '{N} was struck by lightning on a clear night on the Ashfen road and woke up three days later in a farmhouse with the smell of ozone still in {np} hair and a farmer called Donal who said {n} had been glowing. Whatever the lightning carried, it settled into {no} and stayed. A scholar who heard about the incident — an elderly woman named Sorva Cress — has been corresponding with {no} about it. Sorva recently stopped writing. Hook: the last letter from Sorva mentioned that someone else had been asking her about the Ashfen lightning.',
    ],
    grants:{ skills:['Arcana'] }
  },
  {
    id:'journey', label:'Made a long and dangerous journey',
    narratives:[
      'The journey from the Amber Coast to the interior took four months and almost killed {no} twice. {N} made it with a travelling party of six; only two of them completed the route. One of the others who survived, a woman called Bera Sols, is now {np} most reliable contact in the region — someone who knows what {n} is capable of because she watched {no} do it. The guide who led them into the worst of the route, a man called Davan Redd, was paid to do so by a merchant factor {N} can now name. Hook: Redd has recently been seen in a city {n} is passing through, apparently prospering.',
      '{N} crossed the Greymere Wastes with a cartographer called Fen Aldris who was mapping territory nobody had charted. Aldris made it further into the Wastes than anyone on record before something stopped her. {N} does not know exactly what stopped her — only that {n} woke up on the western edge of the Wastes alone, with no memory of the last two days and Aldris\'s satchel in {np} hands. The satchel contains maps of territory that should not exist. Hook: a geographic society has published a notice offering a substantial reward for information about Aldris\'s last expedition.',
      'The pilgrimage to Solvar took {N} through six kingdoms and one war. Along the way {n} was robbed by a man calling himself Deacon Wren, who turned out to be a fugitive using church credentials to move unquestioned. {N} helped Wren across two borders before discovering this. Wren is still using those credentials. Hook: a real deacon of the Solvar church has just approached {no} asking whether {n} encountered a man matching Wren\'s description on the road. The deacon seems frightened.',
    ],
    grants:{ skills:['Survival','Navigation'] }
  },
  {
    id:'fame', label:'Had a moment of great public fame',
    narratives:[
      '{N} was celebrated as the hero of the Dunhollow flood — the person who organised the evacuation before the levee broke. That is not quite what happened, but it is what the pamphlets said, and the pamphlets spread. The person who actually made the critical decision was an engineer called Saret Voss, who was quietly dismissed from her position three days later by the same alderman who took credit in the official record. Hook: Voss has just published a private memoir. The alderman, Greun Aldas, is trying to have it suppressed.',
      '{N} won a tournament — a public one, with a crowd and a purse and a name that was read aloud and applauded. What followed was not entirely welcome: a patron called Lord Enric Farr who wanted to own {np} skills, a rival called Dalla Vren who took the loss personally, and three years of expectation that {n} could not always meet. Farr has since found other champions. Dalla Vren, however, has not moved on. Hook: Vren has entered the same circuit {N} is now working in, under a new name.',
      '{N} was in the wrong place at the right time — a public square, a runaway cart, a child who would have been killed. {N} acted. The story spread, was embellished, and eventually bore little resemblance to what actually happened. A writer called Maren Doss turned it into a popular ballad. The ballad is still sung. {N} does not like it. Hook: Doss has been commissioned to write a follow-up piece and has requested an interview with {no} — but Doss\'s recent correspondence has been intercepted by someone, and that someone is now reading {np} mail.',
    ],
    grants:{ skills:['Persuasion','Performance'] }
  },
  {
    id:'debt', label:'Fell into serious debt',
    narratives:[
      '{N} owes money to the Curneth Lending House — specifically to a factor called Aldric Sol, who has been patient so far and has made it quietly clear that the patience is not unlimited. The original loan was legitimate. The interest rate became less so after a contract clause that {n} did not read carefully enough. Sol is professional, not cruel, which makes him harder to hate and no easier to deal with. Hook: Sol has offered to clear the debt in exchange for a single job — one that {n} would not normally take.',
      'The debt was incurred to save someone else — a person called Mira, who is alive and free and has offered to repay {no} when she is able. The creditor is not a lending house but a criminal enterprise operating under a legitimate merchant front, run by a woman known only as the Factor. The Factor is patient in the way that predators are patient. Hook: the Factor has sent an intermediary with a counter-proposal: not money, but a piece of information that only {N} is positioned to obtain.',
      '{N} was ruined by a contract dispute — a legal matter that was decided against {no} by a judge who may or may not have been paid to rule that way. The ruling party was a consortium of merchants represented by an advocate called Prael Dunne. Dunne won. {N} owes the debt. Dunne is now representing a much larger commercial interest that has an obstacle in its path — and the obstacle happens to be someone {N} knows. Hook: the consortium has made {no} an offer: help remove the obstacle, and the debt is forgiven.',
    ],
    grants:{ skills:['Streetwise'] }
  },
];
function _wzModalPersona() {
  const q = wzState.bgQ;
  const traits = typeof TRAIT_PRESETS !== 'undefined' ? TRAIT_PRESETS : [];
  const moments = q.definedMoments || [];
  const inp = 'width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;';
  let h = '';

  // Personality traits — multi-add chips per category
  const PERSONA_CATS = [
    {cat:'Virtue',      hint:'A virtue that genuinely defines you.'},
    {cat:'Flaw',        hint:'A flaw that holds you back or causes problems.'},
    {cat:'Temperament', hint:'How others see you in everyday life.'},
    {cat:'Drive',       hint:'What keeps you going when things are hard.'},
    {cat:'Quirk',       hint:'Something small and distinctive about you.'},
    {cat:'Warped',      hint:'Something darker — a trait turned strange or dangerous.'},
  ];
  const COLOR_MAP = {Virtue:'#3d7a48',Flaw:'var(--rubric)',Temperament:'#c08030',Drive:'#4060a0',Quirk:'#8050b0',Warped:'#a03080'};

  if (!q.personaTraits) q.personaTraits = [];

  h += '<div style="font-family:Cinzel,serif;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--ink-3);margin-bottom:10px;">Personality Traits</div>';
  h += '<div style="font-size:11px;color:var(--ink-3);font-style:italic;margin-bottom:12px;">Add as many as fit your character — limits only apply when spending CP on the Traits tab.</div>';

  PERSONA_CATS.forEach(pc => {
    const catTraits = traits.filter(t => t.cat === pc.cat);
    const picked = q.personaTraits.filter(t => t.cat === pc.cat);
    const pickedNames = picked.map(t => t.name);
    const col = COLOR_MAP[pc.cat] || 'var(--gold)';

    h += `<div style="margin-bottom:16px;">`;
    h += `<div style="display:flex;align-items:baseline;gap:8px;margin-bottom:7px;">
      <div style="font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${col};">${pc.cat}</div>
      <div style="font-size:10px;color:var(--ink-3);font-style:italic;">${pc.hint}</div>
    </div>`;

    // One dropdown row per already-picked trait
    picked.forEach((t) => {
      const gIdx = q.personaTraits.indexOf(t);
      const selTrait = catTraits.find(tr => tr.name === t.name);
      const descPrev = selTrait && selTrait.desc ? selTrait.desc.substring(0,50) + (selTrait.desc.length>50?'…':'') : '';
      const descFull = selTrait && selTrait.desc ? selTrait.desc.replace(/"/g,'&quot;') : '';
      const opts = catTraits.map(tr => {
        const cost = (tr.cost && tr.cost !== 0) ? ` (${tr.cost>0?'−':'+'}${Math.abs(tr.cost)} CP)` : '';
        return `<option value="${tr.name.replace(/"/g,'&quot;')}" ${t.name===tr.name?'selected':''}>${tr.name}${cost}</option>`;
      }).join('');
      h += `<div style="display:flex;gap:6px;align-items:center;margin-bottom:5px;">
        <select onchange="(function(s,i){var tr=window.TRAIT_PRESETS?TRAIT_PRESETS.find(function(x){return x.name===s.value;}):null;if(!tr)return;wzState.bgQ.personaTraits[i]={name:tr.name,cat:tr.cat,desc:tr.desc||'',cost:tr.cost||0};wzRefreshModal('persona');})(this,${gIdx})"
          style="flex:1;${inp}border-color:${col};color:${col};">${opts}</select>
        <div style="font-size:10px;color:var(--ink-3);font-style:italic;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${descFull}">${descPrev}</div>
        <button onclick="wzState.bgQ.personaTraits.splice(${gIdx},1);wzRefreshModal('persona')"
          style="padding:4px 8px;background:none;border:1px solid var(--parch-shadow);border-radius:4px;color:var(--ink-3);cursor:pointer;font-size:12px;" title="Remove">✕</button>
      </div>`;
    });

    // "+ Add [Cat]" button
    const remaining = catTraits.filter(t => !pickedNames.includes(t.name));
    if (remaining.length) {
      const firstAvail = remaining[0];
      h += `<button onclick="(function(){if(!wzState.bgQ.personaTraits)wzState.bgQ.personaTraits=[];var t=window.TRAIT_PRESETS?TRAIT_PRESETS.find(function(x){return x.cat==='${pc.cat}'&&!wzState.bgQ.personaTraits.find(function(p){return p.name===x.name;})}):null;if(!t)return;wzState.bgQ.personaTraits.push({name:t.name,cat:t.cat,desc:t.desc||'',cost:t.cost||0});wzRefreshModal('persona');})()"
        style="padding:5px 12px;background:transparent;border:1px dashed ${col};border-radius:6px;color:${col};font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:0.8px;cursor:pointer;">+ Add ${pc.cat}</button>`;
    }

    h += `</div>`;
  });

  // Defining moments
  h += '<div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--parch-shadow);">';
  h += '<div style="font-family:Cinzel,serif;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--ink-3);margin-bottom:10px;">Defining Moments</div>';

  moments.forEach((m,i) => {
    // Get a preview of the narrative (first sentence from pool if available)
    const presetNarr = (typeof WZ_PREMADE_MOMENTS !== 'undefined')
      ? WZ_PREMADE_MOMENTS.find(x => x.id === m.premadeId) : null;
    const previewText = (presetNarr && presetNarr.narratives && presetNarr.narratives.length)
      ? presetNarr.narratives[0].replace(/\{N\}/g,'They').replace(/\{n\}/g,'they').replace(/\{np\}/g,'their').replace(/\{no\}/g,'them').split('.')[0] + '…'
      : (m.desc || '');
    h += '<div style="padding:10px 12px;margin-bottom:8px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);">' +
      '<div style="display:flex;align-items:flex-start;gap:8px;">' +
        '<div style="flex:1;">' +
          '<div style="font-family:Cinzel,serif;font-size:11px;font-weight:700;color:var(--ink);">' + m.label + '</div>' +
          '<div style="font-size:11px;color:var(--ink-3);margin-top:2px;line-height:1.4;font-style:italic;">' + previewText + '</div>' +
        '</div>' +
        '<button onclick="wzState.bgQ.definedMoments.splice(' + i + ',1);wzRefreshModal(\'persona\');" style="background:none;border:none;color:var(--ink-3);cursor:pointer;font-size:13px;flex-shrink:0;">✕</button>' +
      '</div>' +
      '<div style="display:flex;gap:6px;margin-top:8px;align-items:flex-start;">' +
        '<textarea rows="2" id="wz-mom-detail-' + i + '" placeholder="Add personal detail… (optional)" oninput="wzState.bgQ.definedMoments[' + i + '].detail=this.value;" style="flex:1;box-sizing:border-box;padding:6px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:rgba(255,255,255,0.04);color:var(--ink);font-size:12px;resize:vertical;">' + (m.detail||'') + '</textarea>' +
        '<button onclick="wzRandomiseMomentDetail(' + i + ')" title="Randomise detail" style="padding:4px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:transparent;cursor:pointer;font-size:11px;color:var(--ink-3);">⚄</button>' +
      '</div>' +
    '</div>';
  });

  const usedIds = moments.filter(m=>m.premadeId).map(m=>m.premadeId);
  const available = WZ_PREMADE_MOMENTS.filter(m=>!usedIds.includes(m.id));

  h += '<div style="margin-bottom:8px;">' +
    '<div style="font-size:11px;color:var(--ink-3);font-weight:700;font-family:Cinzel,serif;letter-spacing:0.5px;margin-bottom:5px;">Add a premade moment:</div>' +
    '<select onchange="(function(sel){if(!sel.value)return;var m=WZ_PREMADE_MOMENTS.find(function(x){return x.id===sel.value;});if(!m)return;if(!wzState.bgQ.definedMoments)wzState.bgQ.definedMoments=[];wzState.bgQ.definedMoments.push({premadeId:m.id,label:m.label,desc:m.desc,grants:m.grants,detail:\'\'});wzRefreshModal(\'persona\');sel.value=\'\';})(this)" style="' + inp + '">' +
    '<option value="">— Choose a defining moment —</option>' +
    available.map(m => '<option value="' + m.id + '">' + m.label + '</option>').join('') +
    '</select></div>';

  h += '<div style="border:1px dashed var(--parch-shadow);border-radius:6px;padding:10px 12px;margin-top:4px;">' +
    '<div style="font-size:11px;color:var(--ink-3);font-weight:700;font-family:Cinzel,serif;letter-spacing:0.5px;margin-bottom:8px;">Or describe your own:</div>' +
    '<input type="text" id="wz-moment-label" placeholder="What happened? (e.g. Witnessed the fall of my home city…)" style="' + inp + 'margin-bottom:6px;">' +
    '<textarea id="wz-moment-desc" rows="2" placeholder="How did it shape you?" style="' + inp + 'resize:vertical;margin-bottom:6px;"></textarea>' +
    '<button onclick="(function(){var lbl=document.getElementById(\'wz-moment-label\').value.trim();if(!lbl)return;if(!wzState.bgQ.definedMoments)wzState.bgQ.definedMoments=[];wzState.bgQ.definedMoments.push({label:lbl,desc:document.getElementById(\'wz-moment-desc\').value.trim(),detail:\'\'});wzRefreshModal(\'persona\');})()" style="width:100%;padding:7px;border:1px solid var(--gold);border-radius:5px;background:rgba(200,150,44,0.1);color:var(--gold);cursor:pointer;font-size:11px;font-family:Cinzel,serif;font-weight:700;">+ Add This Moment</button>' +
  '</div></div>';

  // ── Antagonists ──────────────────────────────────────────────
  h += '<div style="margin-top:18px;padding-top:14px;border-top:1px solid var(--parch-shadow);">';
  h += '<div style="font-family:Cinzel,serif;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--ink-3);margin-bottom:6px;">Antagonists</div>';
  h += '<div style="font-size:11px;color:var(--ink-3);font-style:italic;margin-bottom:10px;">People who mean you harm, hold power over you, or have unfinished business with you.</div>';

  const antagonists = q.antagonists || [];
  antagonists.forEach((a, i) => {
    h += '<div style="display:flex;flex-direction:column;gap:6px;padding:10px 12px;margin-bottom:8px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);">';
    h += '<div style="display:flex;align-items:center;gap:8px;">';
    h += '<input type="text" value="' + (a.name||'').replace(/"/g,'&quot;') + '" placeholder="Name…" ' +
      'oninput="wzState.bgQ.antagonists[' + i + '].name=this.value;" ' +
      'onblur="wzState.bgQ.antagonists[' + i + '].name=this.value;" ' + 'style="flex:2;padding:6px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:var(--parch-0);color:var(--ink);font-size:12px;">';
    h += '<button onclick="wzState.bgQ.antagonists[' + i + '].name=wzRandomFullName(\'\');wzRefreshModal(\'persona\');" ' + 'style="padding:4px 8px;border:1px solid var(--parch-shadow);border-radius:4px;background:transparent;cursor:pointer;font-size:11px;color:var(--ink-3);" title="Random name">⚄</button>';
    h += '<button onclick="wzState.bgQ.antagonists.splice(' + i + ',1);wzRefreshModal(\'persona\');" ' + 'style="background:none;border:none;color:var(--ink-3);cursor:pointer;font-size:13px;">✕</button>';
    h += '</div>';
    h += '<select onchange="wzState.bgQ.antagonists[' + i + '].type=this.value;" ' + 'style="' + inp + '">' +
      '<option value="">— Their relationship to you —</option>' +
      ['Old enemy','Creditor / debt-holder','Betrayer','Rival','Authority with a grievance','Criminal with a grudge','Former employer','Jealous peer','Agent of an institution','Unknown — but watching'].map(t =>
        '<option value="' + t + '"' + (a.type === t ? ' selected' : '') + '>' + t + '</option>'
      ).join('') +
      '</select>';
    h += '<input type="text" value="' + (a.reason||'').replace(/"/g,'&quot;') + '" placeholder="Why are they a threat? (brief)" ' +
      'oninput="wzState.bgQ.antagonists[' + i + '].reason=this.value;" ' +
      'onblur="wzState.bgQ.antagonists[' + i + '].reason=this.value;" ' + 'style="' + inp + '">';
    h += '<input type="text" value="' + (a.hook||'').replace(/"/g,'&quot;') + '" placeholder="Plot hook — what might they do or want?" ' +
      'oninput="wzState.bgQ.antagonists[' + i + '].hook=this.value;" ' +
      'onblur="wzState.bgQ.antagonists[' + i + '].hook=this.value;" ' + 'style="' + inp + '">';
    h += '</div>';
  });

  h += '<button onclick="if(!wzState.bgQ.antagonists)wzState.bgQ.antagonists=[];wzState.bgQ.antagonists.push({name:wzRandomFullName(\'\'),type:\'\',reason:\'\',hook:\'\'});wzRefreshModal(\'persona\');" ' + 'style="width:100%;padding:8px;border:1px dashed var(--parch-shadow);border-radius:5px;background:transparent;cursor:pointer;font-size:11px;color:var(--ink-3);margin-top:4px;">+ Add Antagonist</button>';
  h += '</div>';

  return h;
}

// ── Background chooser modal ──────────────────────────────────────
function wzOpenBgModal(mode) {
  document.getElementById('wz-bg-modal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'wz-bg-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:9998;background:rgba(0,0,0,0.55);display:flex;align-items:flex-start;justify-content:center;padding-top:40px;overflow-y:auto;';
  const title = mode === 'custom' ? '✦ Create Your Own Background' : '📜 Premade Backgrounds';
  modal.innerHTML = '<div style="width:min(680px,calc(100vw - 32px));background:var(--parch-0);border-radius:10px;overflow:hidden;margin-bottom:40px;">' +
    '<div style="display:flex;align-items:center;gap:10px;padding:14px 18px;background:linear-gradient(180deg,var(--parch-1),var(--parch-0));border-bottom:1px solid var(--parch-shadow);">' +
      '<div style="font-family:Cinzel,serif;font-size:14px;font-weight:700;color:var(--ink);flex:1;">' + title + '</div>' +
      '<button onclick="document.getElementById(\'wz-bg-modal\').remove();buildWzStoryCards();wzRenderBgCard();" style="background:none;border:1px solid var(--parch-shadow);border-radius:4px;padding:4px 10px;cursor:pointer;font-size:12px;color:var(--ink);">✕ Close</button>' +
    '</div>' +
    '<div style="padding:16px;" id="wz-bg-modal-body">' +
      (mode === 'premade'
        ? '<input id="exp-bg-search-modal" placeholder="Search backgrounds…" oninput="wzBuildBgExpModal()" style="width:100%;box-sizing:border-box;padding:8px 12px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;margin-bottom:8px;"><div id="exp-bg-list-modal" style="max-height:60vh;overflow-y:auto;"></div>'
        : '<div id="wz-custombg-panel-modal" style="max-height:65vh;overflow-y:auto;padding-right:4px;"></div>'
      ) +
    '</div></div>';
  modal.addEventListener('click', e => { if(e.target===modal){modal.remove();buildWzStoryCards();wzRenderBgCard();} });
  document.body.appendChild(modal);
  if (mode === 'premade') wzBuildBgExpModal();
  else wzBuildCustomBgModalBody();
}

function wzBuildBgExpModal() {
  const c = document.getElementById('exp-bg-list-modal');
  if (!c) return;
  if (!window._bgModalTypeFilter) window._bgModalTypeFilter = 'All';
  const allBgs = (typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined') ? [...WZ_BACKGROUNDS,...WZ_ANIMAL_BACKGROUNDS] : [...WZ_BACKGROUNDS];
  const q_search = (document.getElementById('exp-bg-search-modal')?.value||'').toLowerCase();
  const TYPE_ORDER = ['All','Rural','Trade','Martial','Arcane','Divine','Scholarly','Criminal','Noble','Maritime','Performer','Custom','Other'];
  const presentTypes = new Set(allBgs.map(b=>b.type||'Other'));
  const tabs = TYPE_ORDER.filter(t=>t==='All'||presentTypes.has(t));

  let html = '<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;">';
  tabs.forEach(t => {
    const active = window._bgModalTypeFilter === t;
    html += '<button onclick="window._bgModalTypeFilter=\'' + t + '\';wzBuildBgExpModal();" style="padding:3px 9px;font-size:10px;font-family:Cinzel,serif;font-weight:700;border-radius:20px;cursor:pointer;border:1px solid ' + (active?'var(--gold)':'var(--parch-shadow)') + ';background:' + (active?'rgba(200,150,44,0.15)':'transparent') + ';color:' + (active?'var(--gold)':'var(--ink-3)') + ';">' + t + '</button>';
  });
  html += '</div>';

  let filtered = window._bgModalTypeFilter === 'All' ? allBgs : allBgs.filter(b=>(b.type||'Other')===window._bgModalTypeFilter);
  if (q_search) filtered = filtered.filter(b=>b.name.toLowerCase().includes(q_search)||(b.feature||'').toLowerCase().includes(q_search));

  filtered.forEach(b => {
    const selected = wzState.background === b.name;
    const skills = (b.skills||[]).join(', ');
    html += '<div class="wz-exp-item-wrap">' +
      '<div class="wz-exp-item' + (selected?' selected':'') + '" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">' +
        '<div class="wz-exp-item-check">' + (selected?'✦':'') + '</div>' +
        '<div style="flex:1;"><div class="wz-exp-item-name">' + b.name +
          (b.type&&window._bgModalTypeFilter==='All'?' <span style="font-size:9px;color:var(--ink-3);font-family:Cinzel,serif;">' + b.type + '</span>':'') +
        '</div>' + (skills?'<div class="wz-exp-item-meta">'+skills+'</div>':'') + '</div>' +
      '</div>' +
      '<div class="wz-exp-detail" style="display:' + (selected?'block':'none') + ';padding:12px 14px;border-bottom:1px solid var(--border);background:var(--vellum,#faf5eb);">' +
        '<p style="font-size:13px;color:var(--text2);line-height:1.6;margin-bottom:8px;">' + (b.feature||'') + '</p>' +
        (skills?'<div style="font-size:12px;margin-bottom:4px;"><span style="color:var(--text3);">Skills:</span> <span style="color:var(--green);">' + skills + '</span></div>':'') +
        (b.grants?.startingWealth?'<div style="font-size:12px;margin-bottom:4px;"><span style="color:var(--text3);">Gold:</span> <span style="color:var(--text);">' + b.grants.startingWealth + ' gp</span></div>':'') +
        '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpSelectBg(\'' + b.name.replace(/'/g,"\\'") + '\');document.getElementById(\'wz-bg-modal\').remove();buildWzStoryCards();wzRenderBgCard();" style="margin-top:8px;">' + (selected?'✦ Selected':'Select') + '</button>' +
      '</div></div>';
  });
  c.innerHTML = html;
}

function wzBuildCustomBgModalBody() {
  const c = document.getElementById('wz-custombg-panel-modal');
  if (!c) return;
  if (!wzState.bgQ) wzState.bgQ = {};
  // Pre-fill the background name from the selected vocation if not already named
  const q = wzState.bgQ;
  const vocName = q.vocation === '__custom__' ? (q.vocationCustom || '') : (q.vocation || '');
  if (vocName && !wzState.customBgName) {
    wzState.customBgName = vocName;
  }
  // Render the custom bg panel into the modal container
  const el = document.getElementById('wz-custombg-panel');
  const savedContainer = el;
  // Temporarily point buildWzCustomBgPanel at the modal container
  if (!wzState.bgQ.siblings && wzState.bgQ.hasSiblings === 'yes') {
    wzState.bgQ.siblings = wzRandomSiblingNames(wzState.bgQ.siblingCount || 1);
  }
  let html = _wzField('Background Name',
    '<div style="display:flex;gap:6px;">' +
    '<input type="text" id="wz-custom-bg-name" value="' + (wzState.customBgName||'').replace(/"/g,'&quot;') + '"' +
    ' placeholder="Leave blank to generate from your answers…"' +
    ' oninput="wzState.customBgName=this.value;"' +
    ' style="flex:1;padding:8px 12px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">' +
    '</div>'
  );
  html += _wzBgWorkSection();
  html += _wzBgPersonaSection();
  html += '<button onclick="wzSaveCustomBackground();document.getElementById(\'wz-bg-modal\').remove();buildWzStoryCards();wzRenderBgCard();"' +
    ' style="width:100%;padding:11px;font-family:Cinzel,serif;font-size:13px;font-weight:700;letter-spacing:1px;' +
    'background:linear-gradient(135deg,var(--gold-dark,#a07828),var(--gold,#c89c2c));color:#fff;border:none;border-radius:6px;cursor:pointer;margin-top:8px;">' +
    '✦ Confirm Background</button>';
  c.innerHTML = html;
}

// Override buildWzCustomBgPanel to optionally return HTML
var _wzOrigCustomBgPanel = null;

// Step 4 tabs: Skills & Languages
function wzStep4Tab(key, btn) {
  const panel = document.getElementById('wz-step4-panels');
  if (!panel) return;
  if (key === 'skills') buildWizardSkillsPanel(panel);
  else if (key === 'languages') buildWizardLanguagesPanel(panel);
  document.querySelectorAll('#wz-step4-tabs .wz-spend-tab').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  else document.querySelector('#wz-step4-tabs .wz-spend-tab')?.classList.add('active');
}

// Step 3 tab: Attributes, Perception, Combat
function wzStep3Tab() {
  const panel = document.getElementById('wz-step3-panels');
  if (!panel) return;
  panel.innerHTML = '<div id="wz-s3-attr"></div><div id="wz-s3-perc" style="margin-top:16px;"></div><div id="wz-s3-combat" style="margin-top:16px;"></div>';
  buildAttrPanel(document.getElementById('wz-s3-attr'));
  buildPercPanel(document.getElementById('wz-s3-perc'));
  buildCombatPanel(document.getElementById('wz-s3-combat'));
}

// Step 5 tab: Traits & Abilities (delegates to buildTraitsPanel via wzBuildCurrentStep)
function wzStep5Tab(key, btn) {
  const tp = document.getElementById('wz-traits-panel');
  if (tp) buildTraitsPanel(tp);
}

// Helper: build a spend panel into a specific container instead of wz-spend-panels
function buildSpendPanel_into(container, key) {
  // Create a temp panel, build into it, then move contents to container
  container.innerHTML = '';
  const tempPanel = document.createElement('div');
  tempPanel.className = 'wz-spend-panel active';
  tempPanel.id = 'wz-panel-' + key;
  container.appendChild(tempPanel);

  if (key === 'attributes')  buildAttrPanel(tempPanel);
  else if (key === 'perception') buildPercPanel(tempPanel);
  else if (key === 'combat') buildCombatPanel(tempPanel);
  else if (key === 'armour') buildArmourPanel(tempPanel);
  else if (key === 'weapons') buildWeaponsPanel(tempPanel);
  else if (key === 'words') buildWordsPanel(tempPanel);
  else if (key === 'spells') buildSpellsPanel(tempPanel);
  else if (key === 'traits') buildTraitsPanel(tempPanel);
  else if (key === 'features') buildFeaturesPanel(tempPanel);
  else if (key === 'skills') buildWizardSkillsPanel(tempPanel);
  else if (key === 'languages') buildWizardLanguagesPanel(tempPanel);
}

// ── Spend Tabs ───────────────────────────────────────────────────
const WZ_SPEND_TABS = [
  { key:'perception',    label:'Perception',         icon:'👁' },
  { key:'combat',        label:'Combat Stats',       icon:'⚔' },
  { key:'traits',        label:'Traits',             icon:'✦' },
  { key:'armour',        label:'Armour Proficiency', icon:'🛡' },
  { key:'weapons',       label:'Weapon Skills',      icon:'🗡' },
  { key:'words',         label:'Words of Power',     icon:'✨' },
  { key:'spells',        label:'Spells',             icon:'📖' },
  { key:'skills',        label:'Skills',             icon:'📜' },
];


const LANGUAGE_LIST = [
  'Elvish','Dwarvish','Orcish','Gnomish','Halfling','Draconic',
  'Infernal','Celestial','Abyssal','Deep Speech','Undercommon','Sylvan',
  'Primordial','Giant','Goblin','Thieves Cant','Sign Language',
  'Ancient Elvish','Old Imperial','Draconic Runes','Celestial Script',
];
const LANGUAGE_DESCS = {
  'Elvish':           'The flowing tongue of elves — spoken across ancient forests and high courts. Written in elegant curved script.',
  'Dwarvish':         'The blunt, consonant-heavy language of dwarves — well-suited to stone halls and forge-side conversation. Written in angular runes.',
  'Orcish':           'A harsh, guttural language of the orc clans. Expressive in combat terms and insults. Has no native writing system.',
  'Gnomish':          'A rapid, tinkering language full of compound words and technical jargon. Often used among artificers and inventors.',
  'Halfling':         'A warm, lilting tongue spoken in shire communities. Rich in idiom and domestic vocabulary.',
  'Draconic':         'The ancient language of dragons — powerful and precise. Still used in arcane study and magical inscription.',
  'Infernal':         'The tongue of devils and the Nine Hells. Cold, contractual, and exact — every word carries legal weight.',
  'Celestial':        'The language of angels and divine beings. Spoken prayers and holy texts are written in Celestial.',
  'Abyssal':          'The chaotic screech-tongue of demons. Unsettling to hear and difficult to master without losing something of yourself.',
  'Deep Speech':      'The alien language of aberrations from beyond the known planes. Hard to parse with a mortal mind.',
  'Undercommon':      'A trade pidgin of the Underdark — blending Elvish, Dwarvish, and Draconic roots. Widely understood below ground.',
  'Sylvan':           'The language of fey and nature spirits. Musical and untranslatable in places — some meanings exist only in feeling.',
  'Primordial':       'The elemental tongue — spoken by genies and elemental creatures. Has four dialects: Auran, Aquan, Ignan, and Terran.',
  'Giant':            'The booming language of giants. Simple grammar, enormous vocabulary for landscape and weather.',
  'Goblin':           'Quick, nasal, and efficient. Used widely among goblinoids and some criminal underworlds.',
  'Thieves Cant':     'Not a full language — a coded argot of slang, hand signs, and chalk marks used by rogues and criminal guilds.',
  'Sign Language':    'A complete visual language using hands and expression. Universal among the deaf communities of the realm.',
  'Ancient Elvish':   'The archaic predecessor to modern Elvish. Used in old texts, ruins, and high ritual. Rarely spoken aloud.',
  'Old Imperial':     'The administrative language of a fallen empire. Found in law texts, monuments, and bureaucratic records.',
  'Draconic Runes':   'The written form of Draconic as used in magical inscription — distinct enough from spoken Draconic to require separate study.',
  'Celestial Script': 'The written form of Celestial. Used in religious texts, divine contracts, and the markings of holy relics.',
};
const LANGUAGE_CP = 3; // cost per additional language

function buildWizardLanguagesPanel(panel) {
  if (!wzState.wzLanguages) wzState.wzLanguages = [];
  const normName   = l => typeof l === 'object' ? l.name : l;
  const isFreeL    = l => typeof l === 'object' && l._free;
  const freeAllowance = wzState.vocationFreeLanguages || 0;
  const freeUsed      = wzState.wzLanguages.filter(isFreeL).length;
  const freeRemaining = Math.max(0, freeAllowance - freeUsed);

  let html = '<div class="wz-section-title">Languages — Common is free</div>';

  // Free allowance badge
  if (freeAllowance > 0) {
    html += '<span style="display:inline-block;margin-bottom:8px;font-family:Cinzel,serif;font-size:10px;font-weight:700;padding:3px 10px;border-radius:12px;background:rgba(200,150,44,0.12);border:1px solid var(--gold);color:var(--gold);">✦ ' + freeRemaining + ' free language' + (freeRemaining !== 1 ? 's' : '') + ' remaining from vocation</span>';
  }

  // Common — always shown as a fixed free card
  html += wzSelectedCard('lang-Common', 'Common', '✦ Always free', 'The universal trade language spoken across the realm.', null, '');

  // Selected languages as wzSelectedCard entries
  wzState.wzLanguages.forEach((lang) => {
    const name   = normName(lang);
    const isFree = isFreeL(lang);
    const label  = isFree ? '✦ Free (vocation)' : '3 CP';
    const desc   = (typeof LANGUAGE_DESCS !== 'undefined' && LANGUAGE_DESCS[name]) ? LANGUAGE_DESCS[name] : '';
    const removeCall = "wzExpToggleLang('" + name.replace(/'/g,"\\'") + "')";
    html += wzSelectedCard('lang-' + name.replace(/\s/g,''), name, label, desc, removeCall, '');
  });

  // Toggle button + expandable picker
  const btnLabel = freeRemaining > 0
    ? 'Add Free Language (' + freeRemaining + ' remaining)'
    : 'Add Language (3 CP each)';
  html += '<button class="wz-toggle-btn" id="exp-lang-btn" onclick="wzToggleExpPanel(\'exp-lang\')"><span class="toggle-arrow">▼</span> ' + btnLabel + '</button>';
  html += '<div class="wz-expandable" id="exp-lang"><div class="wz-exp-body" id="exp-lang-list"></div></div>';
  setTimeout(() => { if (typeof wzBuildLangExp === 'function') wzBuildLangExp('exp-lang-list'); }, 50);
  panel.innerHTML = html;
}

function buildSpendTabs() {
  const c = document.getElementById('wz-spend-tabs');
  if (!c) return;
  c.innerHTML = '';
  WZ_SPEND_TABS.forEach(tab => {
    const btn = document.createElement('button');
    btn.className = 'wz-spend-tab' + (tab.key===wzState.activeSpendTab?' active':'');
    btn.textContent = tab.icon + ' ' + tab.label;
    btn.onclick = () => {
      wzState.activeSpendTab = tab.key;
      document.querySelectorAll('.wz-spend-tab').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.wz-spend-panel').forEach(p=>p.classList.remove('active'));
      const panel = document.getElementById('wz-panel-' + tab.key);
      if (!panel) buildSpendPanel(tab.key);
      else { panel.classList.add('active'); refreshSpendPanel(tab.key); }
    };
    c.appendChild(btn);
  });
  // Build all panels
  const panels = document.getElementById('wz-spend-panels');
  if (panels) panels.innerHTML = '';
  WZ_SPEND_TABS.forEach(tab => buildSpendPanel(tab.key));
}


function buildSpendPanel(key) {
  let panel = document.getElementById('wz-panel-' + key);
  if (!panel) {
    panel = document.createElement('div');
    panel.className = 'wz-spend-panel' + (key===wzState.activeSpendTab?' active':'');
    panel.id = 'wz-panel-' + key;
    const container = document.getElementById('wz-spend-panels');
    if (container) container.appendChild(panel);
  }
  if (key !== wzState.activeSpendTab) panel.classList.remove('active');
  else panel.classList.add('active');

  if (key === 'attributes')  buildAttrPanel(panel);
  else if (key === 'perception') buildPercPanel(panel);
  else if (key === 'combat') buildCombatPanel(panel);
  else if (key === 'armour') buildArmourPanel(panel);
  else if (key === 'weapons') buildWeaponsPanel(panel);
  else if (key === 'features') buildFeaturesPanel(panel);
  else if (key === 'traits') buildTraitsPanel(panel);
  else if (key === 'words') buildWordsPanel(panel);
  else if (key === 'spells') buildSpellsPanel(panel);
  else if (key === 'skills') buildWizardSkillsPanel(panel);
  else if (key === 'languages') buildWizardLanguagesPanel(panel);
}

function buildAttrPanel(panel) {
  panel.innerHTML = `<div class="wz-section-title">Attributes — Exponential cost per step</div>`;
  WZ_ATTR_DEFS.forEach(a => {
    const cur = wzState.attrs[a.key];
    const displayVal = (cur >= 0 ? '+' : '') + cur;
    const row = document.createElement('div');
    row.className = 'wz-spend-row';
    row.innerHTML = `
      <div class="wz-spend-label-group">
        <div class="wz-spend-name">${a.label} <span class="wz-cost-badge" title="Cost increases each step above 0">${wzAttrCost(wzState.attrs[a.key], wzState.attrs[a.key]+1)} CP</span></div>
        <div class="wz-spend-desc">${a.desc}</div>
      </div>
      <div class="wz-spend-controls">
        <div class="wz-btn" id="wz-attr-minus-${a.key}"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <span class="wz-val" id="wz-attr-val-${a.key}">${displayVal}</span>
        <div class="wz-btn" id="wz-attr-plus-${a.key}"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
      </div>`;
    panel.appendChild(row);
    row.querySelector('#wz-attr-minus-' + a.key).onclick = () => {
      const cur=wzState.attrs[a.key]; if(cur<=-5) return;
      const refund = wzAttrCost(cur-1,cur);
      wzState.attrs[a.key]--; wzState.cpSpent -= refund; wzUpdateCPDisplay();
      const ad = document.getElementById('wz-s3-attr') || document.getElementById('wz-ct-attrs-panel');
      if (ad) buildAttrPanel(ad);
      wzRefreshSheetStats();
    };
    row.querySelector('#wz-attr-plus-' + a.key).onclick = () => {
      const cur=wzState.attrs[a.key]; if(cur>=5) return;
      const stepCost = wzAttrCost(cur,cur+1);
      if(!wzSpend(stepCost)) return;
      wzState.attrs[a.key]++;
      const ad = document.getElementById('wz-s3-attr') || document.getElementById('wz-ct-attrs-panel');
      if (ad) buildAttrPanel(ad);
      wzRefreshSheetStats();
    };
  });
}

function buildPercPanel(panel) {
  panel.innerHTML = `<div class="wz-section-title">Perception — Base 5 CP, exponential scaling</div>`;
  WZ_PERC_DEFS.forEach(p => {
    const cur = wzState.perc[p.key];
    const displayVal = (cur >= 0 ? '+' : '') + cur;
    const row = document.createElement('div');
    row.className = 'wz-spend-row';
    row.innerHTML = `
      <div class="wz-spend-label-group">
        <div class="wz-spend-name">${p.label} <span class="wz-cost-badge" style="${(() => { const s=WZ_SPECIES.find(x=>x.name===wzAppliedSpecies); return s&&(s.percGrants||{})[p.key]?'background:rgba(74,153,64,0.12);color:var(--green);border-color:var(--green-bdr);':''; })()}">${(() => { const s=WZ_SPECIES.find(x=>x.name===wzAppliedSpecies); const g=(s&&(s.percGrants||{})[p.key])||0; return g>0 ? '+'+g+' free':''; })()||wzPercCost(wzState.perc[p.key], wzState.perc[p.key]+1)+' CP'}</span></div>
        <div class="wz-spend-desc">${p.desc}</div>
      </div>
      <div class="wz-spend-controls">
        <div class="wz-btn" id="wz-perc-minus-${p.key}"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <span class="wz-val" id="wz-perc-val-${p.key}">${displayVal}</span>
        <div class="wz-btn" id="wz-perc-plus-${p.key}"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
      </div>`;
    panel.appendChild(row);
    row.querySelector('#wz-perc-minus-' + p.key).onclick = () => {
      const cur=wzState.perc[p.key]; if(cur<=-5) return;
      const refund = wzPercCost(cur-1,cur);
      wzState.perc[p.key]--; wzState.cpSpent -= refund; wzUpdateCPDisplay();
      const pd = document.getElementById('wz-s3-perc') || document.getElementById('wz-s5-perc');
      if (pd) buildPercPanel(pd);
      wzRefreshSheetStats();
    };
    row.querySelector('#wz-perc-plus-' + p.key).onclick = () => {
      const cur=wzState.perc[p.key]; if(cur>=5) return;
      const stepCost = wzPercCost(cur,cur+1);
      if(!wzSpend(stepCost)) return;
      wzState.perc[p.key]++;
      const pd = document.getElementById('wz-s3-perc') || document.getElementById('wz-s5-perc');
      if (pd) buildPercPanel(pd);
      wzRefreshSheetStats();
    };
  });
}

function buildCombatPanel(panel) {
  panel.innerHTML = `<div class="wz-section-title">Combat Stats</div>`;
  WZ_COMBAT_SPENDABLE.forEach(s => {
    const cur = wzState.combat[s.key];
    const row = document.createElement('div');
    row.className = 'wz-spend-row';
    row.innerHTML = `
      <div class="wz-spend-label-group">
        <div class="wz-spend-name">${s.label} <span class="wz-cost-badge">${wzCombatCostForStep(s, wzState.combat[s.key])} CP</span></div>
        <div class="wz-spend-desc">${s.desc}</div>
      </div>
      <div class="wz-spend-controls">
        <div class="wz-btn" id="wz-cbt-minus-${s.key}"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M15 18l-6-6 6-6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <span class="wz-val" id="wz-cbt-val-${s.key}">${cur >= 0 && s.min < 0 ? '+' : ''}${cur}</span>
        <div class="wz-btn" id="wz-cbt-plus-${s.key}"><svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 6l6 6-6 6" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
      </div>`;
    panel.appendChild(row);
    row.querySelector('#wz-cbt-minus-' + s.key).onclick = () => {
      const cur=wzState.combat[s.key]; if(cur<=s.min) return;
      const refund = wzCombatRefundForStep(s, cur);
      wzState.combat[s.key]--; wzState.cpSpent -= refund; wzUpdateCPDisplay();
      const _cd = document.getElementById('wz-s3-combat') || document.getElementById('wz-s5-combat');
      if (_cd) buildCombatPanel(_cd); else buildSpendPanel('combat');
      wzRefreshSheetStats();
    };
    row.querySelector('#wz-cbt-plus-' + s.key).onclick = () => {
      const cur=wzState.combat[s.key]; if(cur>=s.max) return;
      const stepCost = wzCombatCostForStep(s, cur);
      if(!wzSpend(stepCost)) return;
      wzState.combat[s.key]++;
      const _cd2 = document.getElementById('wz-s3-combat') || document.getElementById('wz-s5-combat');
      if (_cd2) buildCombatPanel(_cd2); else buildSpendPanel('combat');
      wzRefreshSheetStats();
    };
  });
}


// Armour hierarchy: buying a heavier tier at Basic grants all lighter tiers at Basic too.
// Proficient/Mastery are purchased independently per type.
// Basic costs: light=4, medium=4 (+light=4, total 8), heavy=4 (+light+medium=8, total 12), shield=4
const WZ_ARMOUR_IMPLIES = { heavy:['light','medium'], medium:['light'], light:[], shield:[] };
const WZ_ARMOUR_BASIC_COST = 4; // per type, so heavy = 4*3 = 12 total

function wzArmourProfCost(key, level) {
  const perTypeCosts = { basic:4, proficient:8, mastery:14 };
  return perTypeCosts[level] || 4;
}

function wzToggleArmourProf(key) {
  if (!wzState.armourProfs) wzState.armourProfs = [];
  if (wzState.armourProfs.length && typeof wzState.armourProfs[0] === 'string') {
    wzState.armourProfs = wzState.armourProfs.map(k => ({key:k, level:'basic'}));
  }

  const implied = WZ_ARMOUR_IMPLIES[key] || [];
  const idx = wzState.armourProfs.findIndex(a => a.key === key);

  if (idx >= 0) {
    // Remove this type — refund its basic cost
    wzState.cpSpent -= WZ_ARMOUR_BASIC_COST;
    wzUpdateCPDisplay();
    wzState.armourProfs.splice(idx, 1);
    // Also remove any implied lighter types that were granted free by this key
    implied.forEach(g => {
      const gi = wzState.armourProfs.findIndex(a => a.key === g && a.source === 'Implied by ' + key);
      if (gi >= 0) {
        // Refund only the basic cost (proficient/mastery were independent)
        wzState.cpSpent -= WZ_ARMOUR_BASIC_COST;
        wzUpdateCPDisplay();
        wzState.armourProfs.splice(gi, 1);
      }
    });
  } else {
    // Total basic cost = 4 CP per type being added
    const toAdd = [key, ...implied.filter(g => !wzState.armourProfs.find(a => a.key === g))];
    const totalCost = toAdd.length * WZ_ARMOUR_BASIC_COST;
    if (!wzSpend(totalCost)) { alert('Not enough CP! Need ' + totalCost + '.'); return; }
    // Add this type
    wzState.armourProfs.push({key, level:'basic', source:'Character Creation'});
    // Add implied lighter types (Basic only — prof/mastery purchased separately)
    implied.forEach(g => {
      if (!wzState.armourProfs.find(a => a.key === g)) {
        wzState.armourProfs.push({key:g, level:'basic', source:'Implied by ' + key});
      }
    });
  }

  const p = document.getElementById('wz-step7-panels');
  if (p && typeof buildArmourPanel === 'function') buildArmourPanel(p);
}

function wzSetArmourLevel(key, newLevel) {
  if (!wzState.armourProfs) wzState.armourProfs = [];
  const idx = wzState.armourProfs.findIndex(a => a.key === key);
  if (idx < 0) return;
  const curLevel = wzState.armourProfs[idx].level || 'basic';
  // Can't downgrade to basic if it was free from implication — cost is just the upgrade
  const curCost = curLevel === 'basic' ? 0 : wzArmourProfCost(key, curLevel);
  const newCost = newLevel === 'basic' ? 0 : wzArmourProfCost(key, newLevel);
  const diff = newCost - curCost;
  if (diff > 0) {
    if (!wzSpend(diff)) { alert('Not enough CP! Need ' + diff + ' more.'); return; }
  } else if (diff < 0) {
    wzState.cpSpent += diff;
    wzUpdateCPDisplay();
  }
  wzState.armourProfs[idx].level = newLevel;
  const p = document.getElementById('wz-step7-panels');
  if (p && typeof buildArmourPanel === 'function') buildArmourPanel(p);
}

// Legacy alias
function wzToggleArmour(key) { wzToggleArmourProf(key); }


// ── Weapon picker for background free picks ─────────────────
function wzBuildBgWeaponPicker(containerId, query) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const q = (query || '').toLowerCase();
  const weapons = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY : [];
  const alreadyPicked = new Set(wzState.bgWeaponPicks || []);
  const alreadyOwned  = new Set((wzState.weaponSkills || []).map(w => w.name));
  const available = weapons.filter(w =>
    !alreadyPicked.has(w.name) &&
    !alreadyOwned.has(w.name) &&
    (!q || w.name.toLowerCase().includes(q) || (w.weaponCat||'').toLowerCase().includes(q))
  );

  const catOrder = ['Swords','Axes','Maces & Hammers','Polearms','Daggers & Small','Ranged','Firearms','Unarmed'];
  const cats = {};
  available.forEach(w => {
    const cat = w.weaponCat || 'Other';
    if (!cats[cat]) cats[cat] = [];
    cats[cat].push(w);
  });

  c.innerHTML = '';
  const orderedCats = [...catOrder.filter(k => cats[k]), ...Object.keys(cats).filter(k => !catOrder.includes(k))];
  if (!orderedCats.length) {
    c.innerHTML = '<div style="padding:12px;font-size:12px;color:var(--text3);">No weapons available.</div>';
    return;
  }
  let html = '';
  orderedCats.forEach(cat => {
    const items = cats[cat];
    if (!items || !items.length) return;
    html += '<div class="wz-exp-cat">' + cat + '</div>';
    items.forEach(w => {
      const safeName = w.name.replace(/'/g,"\\'");
      const wpnDesc  = w.desc || (w.damage + ' damage · Speed ' + w.attackSpeed);
      const profLine = w.proficiency ? '<div style="font-size:11px;color:var(--ink-3);margin-bottom:4px;">Proficiency skill: <strong>' + w.proficiency + '</strong></div>' : '';
      html += '<div class="wz-exp-item-wrap">';
      html += '<div class="wz-exp-item" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">'
        + '<div class="wz-exp-item-check"></div>'
        + '<div style="flex:1;"><div class="wz-exp-item-name">' + w.name + '</div>'
        + '<div class="wz-exp-item-meta">' + w.damage + ' · Speed ' + w.attackSpeed + ' · ' + (w.weaponCat||'') + '</div></div>'
        + '<div class="wz-exp-item-meta" style="color:var(--viridian);">Free</div>'
        + '</div>';
      html += '<div class="wz-exp-detail" style="display:none;padding:12px 14px;border-bottom:1px solid var(--parch-shadow);background:var(--parch-0);">'
        + '<p style="font-size:13px;color:var(--ink-2);line-height:1.6;margin-bottom:8px;">' + wpnDesc + '</p>'
        + profLine
        + '<button class="wz-exp-buy" style="background:linear-gradient(135deg,var(--viridian),#2a5035);border-color:var(--viridian);" onclick="event.stopPropagation();wzPickBgWeapon(\'' + safeName + '\');">✦ Take Free Pick (Basic)</button>'
        + '</div>';
      html += '</div>';
    });
  });
  c.innerHTML = html;
}

// ── Helpers for custom-background free weapon picks ──────────
function wzPickBgWeapon(name) {
  if (!wzState.bgWeaponPicks) wzState.bgWeaponPicks = [];
  if (wzState.bgWeaponPicks.length >= (wzState.bgWeaponChoices || 0)) return;
  if (wzState.bgWeaponPicks.includes(name)) return;
  wzState.bgWeaponPicks.push(name);
  if (!wzState.weaponSkills) wzState.weaponSkills = [];
  if (!wzState.weaponSkills.find(w => w.name === name)) {
    wzState.weaponSkills.push({ name, prof: 'basic', source: 'Background (free)' });
  }
  // If all picks used, close the bg picker expandable
  if (wzState.bgWeaponPicks.length >= wzState.bgWeaponChoices) {
    if (typeof wzCloseExpPanel === 'function') wzCloseExpPanel('exp-bg-wpn');
  }
  // Rebuild the whole weapons panel so chips update and picker refreshes
  const p = document.getElementById('wz-panel-weapons') || document.getElementById('wz-step7-panels');
  if (p && typeof buildWeaponsPanel === 'function') {
    buildWeaponsPanel(p);
  }
}
function wzRemoveBgWeaponPick(i) {
  if (!wzState.bgWeaponPicks) return;
  const name = wzState.bgWeaponPicks[i];
  wzState.bgWeaponPicks.splice(i, 1);
  wzState.weaponSkills = (wzState.weaponSkills || []).filter(w => !(w.name === name && w.source === 'Background (free)'));
  // Rebuild step 7 page (shows free picks + armour together)
  const p7 = document.getElementById('wz-step7-panels');
  if (p7 && typeof buildCombatAndArmourPage === 'function') buildCombatAndArmourPage(p7);
  // Also refresh the spend panel if it's open
  const pw = document.getElementById('wz-panel-weapons');
  if (pw && typeof buildWeaponsPanel === 'function') buildWeaponsPanel(pw);
  if (typeof wzBuildWeaponSkillExp === 'function') wzBuildWeaponSkillExp('exp-wpn-list');
}

// ── Helpers for custom-background free armour picks ──────────
function wzPickBgArmour(key) {
  if (!wzState.bgArmourPicks) wzState.bgArmourPicks = [];
  if (wzState.bgArmourPicks.length >= (wzState.bgArmourChoices || 0)) return;
  if (wzState.bgArmourPicks.includes(key)) return;
  wzState.bgArmourPicks.push(key);
  // Grant basic prof — NO implies chain (shield is separate from heavy)
  if (!wzState.armourProfs) wzState.armourProfs = [];
  if (!wzState.armourProfs.find(a => (typeof a === 'string' ? a : a.key) === key)) {
    wzState.armourProfs.push({key, level:'basic', source:'Background (free)'});
  }
  // Close picker if all picks used
  if (wzState.bgArmourPicks.length >= wzState.bgArmourChoices) {
    if (typeof wzCloseExpPanel === 'function') wzCloseExpPanel('exp-bg-armour');
  }
  // Rebuild combined step7 page
  const p7 = document.getElementById('wz-step7-panels');
  if (p7 && typeof buildCombatAndArmourPage === 'function') buildCombatAndArmourPage(p7);
}
function wzBuildVocWeaponPicker(containerId, query) {
  const c = document.getElementById(containerId);
  if (!c) return;
  const q = (query || '').toLowerCase();
  const weapons = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY : [];
  const alreadyOwned = new Set((wzState.weaponSkills || []).map(w => w.name));
  const available = weapons.filter(w =>
    !alreadyOwned.has(w.name) &&
    (!q || w.name.toLowerCase().includes(q) || (w.weaponCat||'').toLowerCase().includes(q))
  );

  const catOrder = ['Swords','Axes','Maces & Hammers','Polearms','Daggers & Small','Ranged','Firearms','Unarmed'];
  const cats = {};
  available.forEach(w => {
    const cat = w.weaponCat || 'Other';
    if (!cats[cat]) cats[cat] = [];
    cats[cat].push(w);
  });

  const orderedCats = [...catOrder.filter(k => cats[k]), ...Object.keys(cats).filter(k => !catOrder.includes(k))];
  if (!orderedCats.length) {
    c.innerHTML = '<div style="padding:12px;font-size:12px;color:var(--ink-3);">No weapons available.</div>';
    return;
  }

  const freeAllowance  = wzState.vocationFreeWeapons || 0;
  const freeUsed       = (wzState.weaponSkills || []).filter(w => w.source === 'Vocation (free)').length;
  const freeRemaining  = Math.max(0, freeAllowance - freeUsed);

  let html = '';
  orderedCats.forEach(cat => {
    const items = cats[cat];
    if (!items || !items.length) return;
    html += '<div class="wz-exp-cat">' + cat + '</div>';
    items.forEach(w => {
      const safeName = w.name.replace(/'/g,"\\'");
      const wpnDesc  = w.desc || (w.damage + ' damage · Speed ' + w.attackSpeed);
      const profLine = w.proficiency ? '<div style="font-size:11px;color:var(--ink-3);margin-bottom:4px;">Proficiency skill: <strong>' + w.proficiency + '</strong></div>' : '';
      html += '<div class="wz-exp-item-wrap">';
      html += '<div class="wz-exp-item" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">'
        + '<div class="wz-exp-item-check"></div>'
        + '<div style="flex:1;"><div class="wz-exp-item-name">' + w.name + '</div>'
        + '<div class="wz-exp-item-meta">' + w.damage + ' · Speed ' + w.attackSpeed + ' · ' + (w.weaponCat||'') + '</div></div>'
        + '<div class="wz-exp-item-meta" style="color:var(--gold);">' + (freeRemaining > 0 ? 'Free' : 'No picks left') + '</div>'
        + '</div>';
      html += '<div class="wz-exp-detail" style="display:none;padding:12px 14px;border-bottom:1px solid var(--parch-shadow);background:var(--parch-0);">'
        + '<p style="font-size:13px;color:var(--ink-2);line-height:1.6;margin-bottom:8px;">' + wpnDesc + '</p>'
        + profLine;
      if (freeRemaining > 0) {
        html += '<button class="wz-exp-buy" style="background:linear-gradient(135deg,var(--gold),#a07020);border-color:var(--gold-dark,#a07020);color:#1a1000;" onclick="event.stopPropagation();wzPickVocWeapon(\'' + safeName + '\');">✦ Take Free Pick (Basic)</button>';
      } else {
        html += '<div style="font-size:11px;color:var(--ink-3);">All free picks used.</div>';
      }
      html += '</div>';
      html += '</div>';
    });
  });
  c.innerHTML = html;
}
function wzPickVocWeapon(name) {
  if (!wzState.weaponSkills) wzState.weaponSkills = [];
  const freeAllowance = wzState.vocationFreeWeapons || 0;
  const freeUsed = wzState.weaponSkills.filter(w => w.source === 'Vocation (free)').length;
  if (freeUsed >= freeAllowance) return;
  if (wzState.weaponSkills.find(w => w.name === name)) return;
  wzState.weaponSkills.push({ name, prof: 'basic', source: 'Vocation (free)' });
  if (wzState.weaponSkills.filter(w => w.source === 'Vocation (free)').length >= freeAllowance) {
    if (typeof wzCloseExpPanel === 'function') wzCloseExpPanel('exp-voc-wpn');
  }
  const p7 = document.getElementById('wz-step7-panels');
  if (p7 && typeof buildCombatAndArmourPage === 'function') buildCombatAndArmourPage(p7);
}

function wzRemoveVocWeaponPick(i) {
  // i is the index within vocation-free weapon skills
  const vocWpns = (wzState.weaponSkills || []).filter(w => w.source === 'Vocation (free)');
  const target = vocWpns[i];
  if (!target) return;
  wzState.weaponSkills = wzState.weaponSkills.filter(w => w !== target);
  const p7 = document.getElementById('wz-step7-panels');
  if (p7 && typeof buildCombatAndArmourPage === 'function') buildCombatAndArmourPage(p7);
}



function wzRemoveBgArmourPick(i) {
  if (!wzState.bgArmourPicks) return;
  const key = wzState.bgArmourPicks[i];
  wzState.bgArmourPicks.splice(i, 1);
  // Remove from armourProfs if it came from background free
  wzState.armourProfs = (wzState.armourProfs || []).filter(a => !(a.key === key && a.source === 'Background (free)'));
  // Rebuild combined step7 page
  const p7 = document.getElementById('wz-step7-panels');
  if (p7 && typeof buildCombatAndArmourPage === 'function') buildCombatAndArmourPage(p7);
}

function buildWeaponsPanel(panel) {
  let html = '<div class="wz-section-title">Weapon Skills</div>';

  // Free-choice weapon picks from custom background — separate expandable
  if ((wzState.bgWeaponChoices || 0) > 0) {
    const picksLeft = wzState.bgWeaponChoices - (wzState.bgWeaponPicks || []).length;
    const alreadyPicked = new Set(wzState.bgWeaponPicks || []);
    const alreadyOwned  = new Set((wzState.weaponSkills || []).filter(w => w.source !== 'Background (free)').map(w => w.name));
    const availableWpns = (typeof WEAPON_LIBRARY !== 'undefined')
      ? WEAPON_LIBRARY.filter(w => !alreadyPicked.has(w.name) && !alreadyOwned.has(w.name))
      : [];

    html += '<div style="margin-bottom:16px;padding:12px;border:1px solid var(--green);border-radius:6px;background:rgba(85,192,112,0.05);">';
    html += '<div style="font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--green);margin-bottom:6px;">'
          + '✦ Background Free Weapon — ' + wzState.bgWeaponChoices + ' Pick' + (wzState.bgWeaponChoices > 1 ? 's' : '') + '</div>';

    // Chosen weapon picks as wzSelectedCard entries
    (wzState.bgWeaponPicks || []).forEach((name, i) => {
      const wpnD = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY.find(x => x.name === name) : null;
      html += wzSelectedCard('bgwpn2-'+name.replace(/\s/g,''), name, '✦ Free (background) · Basic',
        wpnD ? (wpnD.desc||(wpnD.damage+' damage · Speed '+wpnD.attackSpeed)) : '',
        'wzRemoveBgWeaponPick(' + i + ')', '');
    });

    if (picksLeft > 0) {
      html += '<div style="font-size:11px;color:var(--text3);margin-bottom:8px;">'
            + picksLeft + ' free pick' + (picksLeft > 1 ? 's' : '') + ' remaining</div>';
      // Toggle button for the expandable weapon picker
      html += '<button class="wz-toggle-btn" id="exp-bg-wpn-btn" onclick="wzToggleExpPanel(\'exp-bg-wpn\')">'
            + '<span class="toggle-arrow">▼</span> Choose Free Weapon Skill (Basic)</button>';
      html += '<div class="wz-expandable" id="exp-bg-wpn">'
            + '<input class="wz-exp-search" id="exp-bg-wpn-search" placeholder="Search weapons..." '
            + 'oninput="wzBuildBgWeaponPicker(\'exp-bg-wpn-list\',this.value)">'
            + '<div class="wz-exp-body" id="exp-bg-wpn-list"></div>'
            + '</div>';
    } else {
      html += '<div style="font-size:11px;color:var(--green);">✓ All free picks used</div>';
    }
    html += '</div>';
  }

  if (wzState.weaponSkills && wzState.weaponSkills.length) {
    html += '<div class="pick-grid" style="margin-bottom:12px;">';
    wzState.weaponSkills.forEach((ws, i) => {
      const col = ws.prof === 'mastery' ? 'var(--red)' : ws.source === 'Background (free)' ? 'var(--green,#55c070)' : 'var(--accent)';
      const label = ws.prof === 'mastery' ? '\u2726\u2726\u2726 Mastery' : ws.prof === 'proficient' ? '\u2726\u2726 Proficient' : '\u2726 Basic';
      const freeTag = ws.source === 'Background (free)' ? ' <span style="font-size:8px;color:var(--green);">(free)</span>' : '';
      html += '<div class="pick-card selected" style="border-color:' + col + ';">' +
        '<div class="pick-name">' + ws.name + freeTag + '</div>' +
        '<div style="font-size:9px;color:' + col + ';margin-top:2px;">' + label + '</div>' +
        '</div>';
    });
    html += '</div>';
  }

  html += '<button class="screen-btn sec" style="width:auto;padding:8px 18px;font-size:11px;" onclick="wzToggleExpPanel(\'exp-wpn\')"><span class="toggle-arrow">▼</span> Weapon Skills</button>';
  html += '<div class="wz-expandable" id="exp-wpn"><div class="wz-exp-header"><span class="wz-exp-title">Weapon Skills</span><button class="wz-exp-done" onclick="wzCloseExpPanel(\'exp-wpn\')">Done</button></div><input class="wz-exp-search" id="exp-wpn-search" placeholder="Search weapons..." oninput="wzBuildWeaponSkillExp(\'exp-wpn-list\')"><div class="wz-exp-body" id="exp-wpn-list"></div></div>';
  panel.innerHTML = html;
  setTimeout(() => {
    if (typeof wzBuildWeaponSkillExp === 'function') wzBuildWeaponSkillExp('exp-wpn-list');
    if ((wzState.bgWeaponChoices || 0) > 0 && typeof wzBuildBgWeaponPicker === 'function') {
      wzBuildBgWeaponPicker('exp-bg-wpn-list', '');
    }
  }, 50);
}

// ── WZ FEATURE PRESETS (abilities purchasable with CP) ───────────
// WZ_FEATURE_PRESETS — moved to data/wz_feature_presets.js

// ── TRAIT PRESETS ─────────────────────────────────────────────────
// Character-defining personal qualities. Each has a name, description,
// and a CP cost. Traits are innate or deeply personal — they define WHO
// the character is, not what they can do mechanically.
// TRAIT_PRESETS — moved to data/trait_presets.js


// ── Add "traits" to wzState ──────────────────────────────────────
if (!wzState.traits) wzState.traits = []; // [{name, cost, desc, cat}]


function wzRemoveTraitByIdx(idx) {
  if (!wzState.traits || idx < 0 || idx >= wzState.traits.length) return;
  const t = wzState.traits[idx];
  if (t.cost) { wzState.cpSpent -= t.cost; wzUpdateCPDisplay(); }
  wzState.traits.splice(idx, 1);
  const tp = document.getElementById('wz-traits-panel');
  if (tp) buildTraitsPanel(tp);
}

function buildTraitsPanel(panel) {
  if (!wzState.traits) wzState.traits = [];
  const isAnimalFolk = wzState.species === 'Animal Folk';
  const physicalCats = isAnimalFolk ? ['AnimalPhysical'] : ['Physical','Aberration'];
  const PHYSICAL_LIMIT = 3;
  const physicalTraits = wzState.traits.filter(t => physicalCats.includes(t.cat));
  const physicalTraitsFree = physicalTraits.filter(t => t.source !== 'species');

  let html = '';

  // Personality traits (Virtue, Flaw, Temperament, Drive, Quirk, Warped)
  const PERSONALITY_LIMIT = 3;
  const personalityCats = ['Virtue','Flaw','Temperament','Drive','Quirk','Warped'];
  const personalityTraits = wzState.traits.filter(t => personalityCats.includes(t.cat) && t.source !== 'species');
  if (personalityTraits.length || true) {
    html += '<div class="wz-section-title">Personality Traits (' + personalityTraits.length + '/' + PERSONALITY_LIMIT + ')</div>';
    html += '<div class="wz-trait-grid">';
    personalityTraits.forEach(t => {
      const idx = wzState.traits.indexOf(t);
      html += wzSelectedCard('trait-pers-' + idx, t.name, t.cat + (t.cost ? ' · ' + (t.cost > 0 ? '−' : '+') + Math.abs(t.cost) + ' CP' : ''),
        t.desc || '', "wzRemoveTraitByIdx(" + idx + ")", '', false, 'wz-trait-compact');
    });
    html += '</div>';
    html += '<button class="wz-toggle-btn" id="exp-trait-pers-btn" onclick="wzToggleExpPanel(\'exp-trait-personality\')"><span class="toggle-arrow">▼</span> Add Personality Trait</button>';
    html += '<div class="wz-expandable" id="exp-trait-personality"><div class="wz-exp-body" id="exp-trait-personality-list"></div></div>';
  }

  // Physical traits
  html += '<div class="wz-section-title" style="margin-top:20px;">' + (isAnimalFolk ? 'Animal' : 'Physical') + ' Traits (' + physicalTraitsFree.length + '/' + PHYSICAL_LIMIT + ')</div>';
  html += '<div class="wz-trait-grid">';
  wzState.traits.filter(t => t.source === 'species').forEach(t => {
    html += wzSelectedCard('trait-racial-' + t.name.replace(/\s/g,''), t.name, 'Racial', t.desc || '', '', '', false, 'wz-trait-compact');
  });
  physicalTraitsFree.forEach((t, i) => {
    const idx = wzState.traits.indexOf(t);
    html += wzSelectedCard('trait-' + idx, t.name, t.cat, t.desc || '',
      "wzRemoveTraitByIdx(" + idx + ")", '', false, 'wz-trait-compact');
  });
  html += '</div>';
  html += '<button class="wz-toggle-btn" id="exp-trait-physical-btn" onclick="wzToggleExpPanel(\'exp-trait-physical\')"><span class="toggle-arrow">▼</span> Add ' + (isAnimalFolk ? 'Animal' : 'Physical') + ' Trait</button>';
  html += '<div class="wz-expandable" id="exp-trait-physical"><div class="wz-exp-body" id="exp-trait-physical-list"></div></div>';

  panel.innerHTML = html;

  setTimeout(() => {
    if (typeof wzBuildTraitExp === 'function') {
      wzBuildTraitExp('exp-trait-personality-list', 'personality');
      wzBuildTraitExp('exp-trait-physical-list','physical');
    }
  }, 50);
}

function buildFeaturesPanel(panel) {
  let html = '<div class="wz-section-title">Features &amp; Abilities</div>';

  // Selected features as chips
  if (wzState.features.length) {
    html += '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:12px;">';
    wzState.features.forEach((f, i) => {
      html += '<span class="sc-ability-chip" style="color:var(--accent2);border-color:var(--accent);" title="' + (f.desc||'').replace(/"/g,'&quot;') + '">' +
        f.name + ' <span style="font-size:8px;opacity:0.6;">(' + (f.cost||0) + ' CP)</span>' +
        ' <span style="cursor:pointer;margin-left:4px;color:var(--red);opacity:0.6;" onclick="wzRemoveFeatureByIdx(' + i + ')">&times;</span></span>';
    });
    html += '</div>';
  }

  html += '<button class="screen-btn sec" style="width:auto;padding:8px 18px;font-size:11px;" onclick="wzToggleExpPanel(\'exp-feat\')"><span class="toggle-arrow">▼</span> Choose Features</button>';
  html += '<div class="wz-expandable" id="exp-feat"><div class="wz-exp-header"><span class="wz-exp-title">Features</span><button class="wz-exp-done" onclick="wzCloseExpPanel(\'exp-feat\')">Done</button></div><input class="wz-exp-search" id="exp-feat-search" placeholder="Search..." oninput="wzBuildFeatExp(\'exp-feat-list\')"><div class="wz-exp-body" id="exp-feat-list"></div></div>';
  setTimeout(() => { if (typeof wzBuildFeatExp === 'function') wzBuildFeatExp('exp-feat-list'); }, 50);
  html += '';

  // Custom feature
  html += '<div class="wz-section-title" style="margin-top:14px;">Custom Feature</div>';
  html += '<div style="display:flex;gap:6px;margin-top:6px;">' +
    '<input class="screen-input" id="wz-feat-custom-name" placeholder="Feature name…" style="flex:2;font-size:12px;padding:6px 10px;">' +
    '<input class="screen-input" id="wz-feat-custom-cost" type="number" min="1" value="2" style="width:60px;font-size:12px;padding:6px 10px;" title="CP cost">' +
    '<button class="screen-btn" style="width:auto;padding:6px 14px;font-size:10px;" onclick="wzAddCustomFeature()">+ Add</button>' +
    '</div>';

  panel.innerHTML = html;
}


function buildWordsPanel(panel) {
  let html = '<div class="wz-section-title">Words of Power — ' + WZ_WORD_COST + ' CP each</div>';

  if (wzState.wordsOfPower.length) {
    html += '<div class="pick-grid" style="margin-bottom:12px;">';
    wzState.wordsOfPower.forEach((w, i) => {
      const wopData = (typeof WOP_LIBRARY !== 'undefined') ? WOP_LIBRARY.find(x => x.word === w) : null;
      const english = wopData ? wopData.english : w;
      html += '<div class="pick-card selected" style="border-color:var(--accent);">' +
        '<div class="pick-name">' + english + ' <span style="font-size:9px;color:var(--text3);">(' + w + ')</span></div>' +
        '<div style="font-size:9px;color:var(--accent2);margin-top:2px;">' + WZ_WORD_COST + ' CP</div>' +
        '</div>';
    });
    html += '</div>';
  }

  html += '<button class="screen-btn sec" style="width:auto;padding:8px 18px;font-size:11px;" onclick="wzToggleExpPanel(\'exp-wop\')"><span class="toggle-arrow">▼</span> Words of Power</button>';
  html += '<div class="wz-expandable" id="exp-wop"><div class="wz-exp-header"><span class="wz-exp-title">Words of Power (15 CP each)</span><button class="wz-exp-done" onclick="wzCloseExpPanel(\'exp-wop\')">Done</button></div><div class="wz-exp-body" id="exp-wop-list"></div></div>';
  setTimeout(() => { if (typeof wzBuildWopExp === 'function') wzBuildWopExp('exp-wop-list'); }, 50);
  html += '';
  panel.innerHTML = html;
}

// ── Review ───────────────────────────────────────────────────────
function buildWzReview() {
  wzState.name       = document.getElementById('wz-name')?.value.trim() || wzState.name;
  // species and background are already in wzState from chip selection
  wzState.gender     = document.getElementById('wz-gender')?.value || wzState.gender;
  wzState.level      = parseInt(document.getElementById('wz-level')?.value) || wzState.level || 1;

  const c = document.getElementById('wz-review');
  if (!c) return;
  const row = (l,v) => `<div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid var(--border);"><span style="color:var(--text3);font-size:11px;">${l}</span><span style="font-family:'Cinzel',serif;font-size:12px;font-weight:700;color:var(--text);">${v||'—'}</span></div>`;
  const bold = v => `<span style="font-family:'Cinzel',serif;font-weight:700;color:var(--accent2);">${v}</span>`;

  const attrRows = WZ_ATTR_DEFS.map(a => {
    const v=wzState.attrs[a.key]; return row(a.label, (v>=0?'+':'')+v);
  }).join('');
  const percRows = WZ_PERC_DEFS.map(p => {
    const v=wzState.perc[p.key]; return row(p.label, (v>=0?'+':'')+v);
  }).join('');
  const combatRows = WZ_COMBAT_SPENDABLE.map(s => {
    return row(s.label, String(wzState.combat[s.key]));
  }).join('');

  c.innerHTML = `
    ${row('Name', wzState.name)}
    ${row('Species', wzState.species)}
    ${row('Background', wzState.background + (WZ_BACKGROUNDS.find(b=>b.name===wzState.background) ? '  →  ' + (WZ_BACKGROUNDS.find(b=>b.name===wzState.background).skills.join(', ') || 'Custom') : ''))}
    ${row('Level', wzState.level)}
    ${row('Character Points', wzState.cpTotal + ' (' + wzState.cpSpent + ' spent, ' + wzCPRemaining() + ' remaining)')}
    <div class="wz-section-title" style="margin-top:10px;">Attributes</div>${attrRows}
    <div class="wz-section-title" style="margin-top:10px;">Perception</div>${percRows}
    <div class="wz-section-title" style="margin-top:10px;">Combat</div>${combatRows}
    ${wzState.armourProfs.length ? `<div class="wz-section-title" style="margin-top:10px;">Armour Proficiency</div>${wzState.armourProfs.map(a=>{const k=typeof a==='string'?a:a.key; const lv=typeof a==='object'?(' · '+(a.level||'basic')):''; return row(k[0].toUpperCase()+k.slice(1)+' Armour','✦'+lv+(a&&a.source==='Background (free)'?' (free)':''));}).join('')}` : ''}
    ${(wzState.bgArmourChoices||0)>0&&(wzState.bgArmourPicks||[]).length<wzState.bgArmourChoices ? `<div style="font-size:11px;color:var(--gold);margin-top:4px;">⚠ ${wzState.bgArmourChoices-(wzState.bgArmourPicks||[]).length} free armour pick(s) remaining — visit Combat tab</div>` : ''}
    ${wzState.weaponSkills.length ? `<div class="wz-section-title" style="margin-top:10px;">Weapon Skills (${wzState.weaponSkills.length})</div>${wzState.weaponSkills.map(s=>row(s.name, (s.prof||'basic')+(s.source==='Background (free)'?' (free)':''))).join('')}` : ''}
    ${(wzState.bgWeaponChoices||0)>0&&(wzState.bgWeaponPicks||[]).length<wzState.bgWeaponChoices ? `<div style="font-size:11px;color:var(--gold);margin-top:4px;">⚠ ${wzState.bgWeaponChoices-(wzState.bgWeaponPicks||[]).length} free weapon pick(s) remaining — visit Combat tab</div>` : ''}
    ${(wzState.wzLanguages||[]).length ? `<div class="wz-section-title" style="margin-top:10px;">Languages</div>${row('Common','free')}${wzState.wzLanguages.map(l=>row(l,'free')).join('')}` : row('Languages','Common (free)')}
    ${wzState.skills.length ? `<div class="wz-section-title" style="margin-top:10px;">Skills (${wzState.skills.length})</div>${wzState.skills.map(s=>row(s.name, (s.prof||'basic')+(s.source==='Background (free)'?' (free)':''))).join('')}` : ''}
    ${wzState.features.length ? `<div class="wz-section-title" style="margin-top:10px;">Features (${wzState.features.length})</div>${wzState.features.map(f=>row(f.name, f.cost+' CP')).join('')}` : ''}
    ${(wzState.traits||[]).length ? `<div class="wz-section-title" style="margin-top:10px;">Traits (${wzState.traits.length})</div>${wzState.traits.map(t=>row(t.name, t.cost+' CP')).join('')}` : ''}
    ${wzState.wordsOfPower.length ? `<div class="wz-section-title" style="margin-top:10px;">Words of Power (${wzState.wordsOfPower.length})</div>${wzState.wordsOfPower.map(w=>row(w,'—')).join('')}` : ''}
    ${wzState.spells.length ? `<div class="wz-section-title" style="margin-top:10px;">Spells Known (${wzState.spells.length})</div>${wzState.spells.map(s=>row(s.name, (s.level||'')+(s.source==='Background (free)'?' (free)':''))).join('')}` : ''}
    ${(wzState.bgTotalManaBonus||0)>0 ? row('Total Mana Bonus (Background)','+'+wzState.bgTotalManaBonus) : ''}
  `;
}


function buildSpellsPanel(panel) {
  let html = '<div class="wz-section-title">Spells</div>';

  if (wzState.spells && wzState.spells.length) {
    wzState.spells.forEach((sp, i) => {
      const _spPreset = (typeof SPELL_LIBRARY !== 'undefined') ? SPELL_LIBRARY.find(x => x.name === sp.name) : null;
      const _spDesc = _spPreset ? (_spPreset.desc || '') : '';
      html += wzSelectedCard('spell-' + sp.name.replace(/\s/g,''), sp.name, (sp.level||'') + ' · ' + (sp.school||''),
        _spDesc, "wzExpToggleSpell(\'" + sp.name.replace(/'/g,"\\'") + "\')", '');
    });
  }

  html += '<button class="screen-btn sec" style="width:auto;padding:8px 18px;font-size:11px;" onclick="wzToggleExpPanel(\'exp-spells\')"><span class="toggle-arrow">▼</span> Choose Spells</button>';
  html += '<div class="wz-expandable" id="exp-spells"><div class="wz-exp-header"><span class="wz-exp-title">Spells</span><button class="wz-exp-done" onclick="wzCloseExpPanel(\'exp-spells\')">Done</button></div><input class="wz-exp-search" id="exp-spell-search" placeholder="Search spells..." oninput="wzBuildSpellExp(\'exp-spell-list\')"><div class="wz-exp-body" id="exp-spell-list"></div></div>';
  setTimeout(() => { if (typeof wzBuildSpellExp === 'function') wzBuildSpellExp('exp-spell-list'); }, 50);
  html += '';
  panel.innerHTML = html;
}

function buildWizardSkillsPanel(panel) {
  let html = '';

  // Selected skills as cards with upgrade buttons
  html += '<div class="wz-section-title">Skills</div>';

  // Banner for unfilled vocation free weapon picks — directs player to Weapons tab
  const _vocWpnAllowance = wzState.vocationFreeWeapons || 0;
  const _vocWpnUsed = (wzState.weaponSkills || []).filter(w => w.source === 'Vocation (free)').length;
  const _vocWpnLeft = Math.max(0, _vocWpnAllowance - _vocWpnUsed);
  if (_vocWpnLeft > 0) {
    html += '<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;margin-bottom:12px;border:1px solid var(--gold);border-radius:8px;background:rgba(200,150,44,0.06);cursor:pointer;" onclick="wzGoToStep(7);">' +
      '<span style="font-size:18px;">⚔</span>' +
      '<div style="flex:1;">' +
        '<div style="font-family:Cinzel,serif;font-size:11px;font-weight:700;color:var(--gold);">Free Weapon Proficiencies Pending</div>' +
        '<div style="font-size:11px;color:var(--ink-3);margin-top:1px;">' + _vocWpnLeft + ' free weapon choice' + (_vocWpnLeft > 1 ? 's' : '') + ' from your vocation — tap to go to the Weapons tab</div>' +
      '</div>' +
      '<span style="color:var(--gold);font-size:16px;">›</span>' +
    '</div>';
  }

  (wzState.skills || []).forEach(sk => {
    const isFree = sk.source === 'Background (free)';
    const levels = ['basic','proficient','mastery'];
    const costs = {basic:2, proficient:5, mastery:10};
    const curIdx = levels.indexOf(sk.prof || 'basic');
    let upgradeHtml = '';
    if (curIdx < 2) {
      const nextLvl = levels[curIdx + 1];
      const curCost = isFree ? 0 : costs[sk.prof || 'basic'];
      const nextCost = costs[nextLvl];
      const diffCost = nextCost - curCost;
      const SKILL_ORDER = ['basic','proficient','mastery'];
      const curSkIdx = SKILL_ORDER.indexOf(sk.prof);
      const prevSkLv = curSkIdx > 0 ? SKILL_ORDER[curSkIdx - 1] : null;
      const prevSkCost = prevSkLv ? costs[prevSkLv] : 0;
      const refundSk = isFree ? 0 : (costs[sk.prof] - prevSkCost);
      const downLvl = prevSkLv || 'none';
      const downLabel = prevSkLv
        ? ('Downgrade to ' + prevSkLv.charAt(0).toUpperCase() + prevSkLv.slice(1) + ' +' + refundSk + ' CP')
        : ('Remove +' + refundSk + ' CP');
      // For free skills above basic, show downgrade back toward basic
      const showSkDowngrade = !isFree || curIdx > 0;
      const skDownTarget = isFree && curIdx > 0 ? (curIdx === 1 ? 'basic' : prevSkLv || 'basic') : downLvl;
      const skDownCost = isFree ? (costs[sk.prof] - costs[skDownTarget === 'none' ? 'basic' : skDownTarget]) : refundSk;
      const skDownTxt = skDownTarget === 'none' ? ('Remove +' + skDownCost + ' CP') : ('Downgrade to ' + skDownTarget.charAt(0).toUpperCase() + skDownTarget.slice(1) + ' +' + skDownCost + ' CP');
      upgradeHtml = '<div class="wz-selected-grants" style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">' +
        '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpSetSkillLevel(\'' + sk.name.replace(/'/g,"\\'") + '\',\'' + nextLvl + '\')" style="background:linear-gradient(135deg,var(--accent),#4a9a80);">Upgrade to ' + nextLvl.charAt(0).toUpperCase() + nextLvl.slice(1) + ' — ' + diffCost + ' CP</button>' +
        (showSkDowngrade ? '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpSetSkillLevel(\'' + sk.name.replace(/'/g,"\\'") + '\',\'' + skDownTarget + '\')" style="background:transparent;border:1px solid var(--rubric);color:var(--rubric);">' + skDownTxt + '</button>' : '') +
        '</div>';
    } else if (sk.prof === 'mastery') {
      // At mastery — only downgrade available (for both free and paid skills if above basic)
      const refundToProf = costs['mastery'] - costs['proficient'];
      upgradeHtml = '<div class="wz-selected-grants" style="margin-top:8px;">' +
        '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpSetSkillLevel(\'' + sk.name.replace(/'/g,"\\'") + '\',\'proficient\')" style="background:transparent;border:1px solid var(--rubric);color:var(--rubric);">Downgrade to Proficient +' + refundToProf + ' CP</button>' +
        '</div>';
    }
    const label = sk.prof === 'mastery' ? '✦✦✦ Mastery' : sk.prof === 'proficient' ? '✦✦ Proficient' : '✦ Basic';
    const skPreset = (typeof SKILL_PRESETS !== 'undefined') ? SKILL_PRESETS.find(p => p.name === sk.name) : null;
    const skDesc = skPreset ? (skPreset.desc || '') : '';
    html += wzSelectedCard('skill-' + sk.name.replace(/\s/g,''), sk.name, label + (isFree ? ' (free)' : ''),
      skDesc, !isFree ? "wzExpSetSkillLevel(\'" + sk.name.replace(/'/g,"\\'") + "\',\'none\')" : '', upgradeHtml);
  });
  html += '<button class="wz-toggle-btn" id="exp-skills-btn" onclick="wzToggleExpPanel(\'exp-skills\')"><span class="toggle-arrow">▼</span> Add Skill</button>';
  html += '<div class="wz-expandable" id="exp-skills"><input class="wz-exp-search" id="exp-skill-search" placeholder="Search skills..." oninput="wzBuildSkillExp(\'exp-skill-list\')"><div class="wz-exp-body" id="exp-skill-list"></div></div>';

  // Languages
  const _freeAllowSk  = wzState.vocationFreeLanguages || 0;
  const _freeUsedSk   = (wzState.wzLanguages||[]).filter(l => typeof l==='object'&&l._free).length;
  const _freeRemSk    = Math.max(0, _freeAllowSk - _freeUsedSk);
  html += '<div class="wz-section-title" style="margin-top:20px;">Languages' + (_freeRemSk > 0 ? ' <span style="font-size:10px;font-weight:400;color:var(--gold);">(✦ ' + _freeRemSk + ' free)</span>' : ' (3 CP each)') + '</div>';
  // Common always shown first as a non-removable free card
  html += wzSelectedCard('lang-Common', 'Common', '✦ Always free', 'The universal trade language spoken across the realm.', null, '');
  (wzState.wzLanguages || []).forEach(l => {
    const lName  = typeof l === 'object' ? l.name : l;
    const lFree  = typeof l === 'object' && l._free;
    const lLabel = lFree ? '✦ Free (vocation)' : '3 CP';
    const lDesc  = (typeof LANGUAGE_DESCS !== 'undefined' && LANGUAGE_DESCS[lName]) ? LANGUAGE_DESCS[lName] : '';
    html += wzSelectedCard('lang-' + lName.replace(/\s/g,''), lName, lLabel, lDesc, "wzExpToggleLang('"+lName.replace(/'/g,"\\'")+"')", '');
  });
  const _btnLabelSk = _freeRemSk > 0
    ? 'Add Free Language (' + _freeRemSk + ' remaining)'
    : 'Add Language (3 CP each)';
  html += '<button class="wz-toggle-btn" id="exp-lang-btn" onclick="wzToggleExpPanel(\'exp-lang\')"><span class="toggle-arrow">▼</span> ' + _btnLabelSk + '</button>';
  html += '<div class="wz-expandable" id="exp-lang"><div class="wz-exp-body" id="exp-lang-list"></div></div>';

  panel.innerHTML = html;
  setTimeout(() => {
    if (typeof wzBuildSkillExp === 'function') wzBuildSkillExp('exp-skill-list');
    if (typeof wzBuildLangExp === 'function') wzBuildLangExp('exp-lang-list');
  }, 50);
}








function buildArmourPanel(panel) {
  let html = '<div class="wz-section-title">Armour Proficiency</div>';

  // Free-choice armour picks from custom background — separate expandable
  if ((wzState.bgArmourChoices || 0) > 0) {
    const picksLeft = wzState.bgArmourChoices - (wzState.bgArmourPicks || []).length;
    const alreadyPicked = new Set(wzState.bgArmourPicks || []);
    const alreadyOwned  = new Set((wzState.armourProfs || []).map(a => typeof a === 'string' ? a : a.key));
    // Shields are NOT implied by heavy — each type is independent
    const available = [
      {key:'light',  label:'Light Armour',  desc:'Leather, padded, hide. Best mobility.'},
      {key:'medium', label:'Medium Armour', desc:'Chain, scale, breastplate. Balanced.'},
      {key:'heavy',  label:'Heavy Armour',  desc:'Splint, plate. Highest protection.'},
      {key:'shield', label:'Shields',       desc:'+2 AC. Independent of armour type.'},
    ].filter(a => !alreadyPicked.has(a.key) && !alreadyOwned.has(a.key));

    html += '<div style="margin-bottom:16px;padding:12px;border:1px solid var(--green);border-radius:6px;background:rgba(85,192,112,0.05);">';
    html += '<div style="font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--green);margin-bottom:6px;">'
          + '✦ Background Free Armour — ' + wzState.bgArmourChoices + ' Pick' + (wzState.bgArmourChoices > 1 ? 's' : '') + '</div>';

    // Chosen armour picks as wzSelectedCard entries
    (wzState.bgArmourPicks || []).forEach((k, i) => {
      const armLbls = {light:'Light Armour', medium:'Medium Armour', heavy:'Heavy Armour', shield:'Shields'};
      const armDescs = {light:'Leather, padded, hide — best mobility.', medium:'Chain, scale, breastplate — balanced protection.', heavy:'Splint, plate — highest AC, heavy and loud.', shield:'+2 AC when wielding a shield.'};
      html += wzSelectedCard(
        'bgarmour-' + k,
        armLbls[k] || k,
        '✦ Free (background) · Basic',
        armDescs[k] || '',
        'wzRemoveBgArmourPick(' + i + ')',
        ''
      );
    });

    if (picksLeft > 0) {
      // Status line
      html += '<div style="font-size:11px;color:var(--text3);margin-bottom:8px;">'
            + picksLeft + ' free pick' + (picksLeft > 1 ? 's' : '') + ' remaining</div>';
      // Toggle button for the expandable picker
      html += '<button class="wz-toggle-btn" id="exp-bg-armour-btn" onclick="wzToggleExpPanel(\'exp-bg-armour\')">'
            + '<span class="toggle-arrow">▼</span> Choose Free Armour Proficiency</button>';
      html += '<div class="wz-expandable" id="exp-bg-armour"><div class="wz-exp-body" id="exp-bg-armour-body"></div></div>';
    } else {
      html += '<div style="font-size:11px;color:var(--green);">✓ All free picks used</div>';
    }
    html += '</div>';
  }

  const ARMOUR_DEFS = [
    {key:'light',  label:'Light Armour',  desc:'Leather, padded, hide. Best mobility.'},
    {key:'medium', label:'Medium Armour', desc:'Chain, scale, breastplate. Balanced protection.'},
    {key:'heavy',  label:'Heavy Armour',  desc:'Splint, plate. Highest AC, heavy and loud.'},
    {key:'shield', label:'Shields',       desc:'+2 AC when wielding a shield.'}
  ];
  const ARMOUR_LEVEL_COSTS = {basic:4, proficient:8, mastery:14};
  const ARMOUR_LEVELS = ['basic','proficient','mastery'];
  const ARMOUR_LEVEL_LABELS = {basic:'✦ Basic', proficient:'✦✦ Proficient', mastery:'✦✦✦ Mastery'};
  const ARMOUR_LEVEL_DESC = {
    basic:      'Can wear this armour type without penalty.',
    proficient: 'No speed penalty; ignore Str requirements.',
    mastery:    'Reduce Stealth disadvantage; +1 AC from expertise.'
  };

  // Ensure armourProfs is array of objects
  if (!wzState.armourProfs) wzState.armourProfs = [];
  if (wzState.armourProfs.length && typeof wzState.armourProfs[0] === 'string') {
    wzState.armourProfs = wzState.armourProfs.map(k => ({key:k, level:'basic', source:'legacy'}));
  }

  // Show all owned armour types as individual cards
  // Implied types (from buying Heavy) show as free Basic but can upgrade independently
  const ARMOUR_ORDER = ['light','medium','heavy','shield'];
  const sorted = [...wzState.armourProfs].sort((a,b) => ARMOUR_ORDER.indexOf(a.key) - ARMOUR_ORDER.indexOf(b.key));

  sorted.forEach(ap => {
    const def = ARMOUR_DEFS.find(a => a.key === ap.key);
    if (!def) return;
    const isImplied = ap.source && ap.source.startsWith('Implied by');
    const isFree = ap.source === 'Background (free)';
    const curLevel = ap.level || 'basic';
    const impliedBy = isImplied ? ap.source.replace('Implied by ','') : null;

    let upgradeHtml = '';
    if (isImplied) {
      upgradeHtml += '<div style="margin-top:6px;font-size:11px;color:var(--ink-3);font-style:italic;">Basic granted free by ' +
        (ARMOUR_DEFS.find(d => d.key === impliedBy)?.label || impliedBy) + '. Upgrade independently below.</div>';
    }
    if (!isFree) {
      const ARMOUR_IDX = ARMOUR_LEVELS.indexOf(curLevel);
      if (ARMOUR_IDX < ARMOUR_LEVELS.length - 1) {
        const nextALv = ARMOUR_LEVELS[ARMOUR_IDX + 1];
        const curACost = curLevel === 'basic' ? (isImplied ? 0 : 4) : wzArmourProfCost(ap.key, curLevel);
        const nextACost = wzArmourProfCost(ap.key, nextALv);
        const diffACost = nextACost - curACost;
        const ARMOUR_IDX2 = ARMOUR_LEVELS.indexOf(curLevel);
        const prevALv = ARMOUR_IDX2 > 0 ? ARMOUR_LEVELS[ARMOUR_IDX2 - 1] : null;
        const prevACost2 = prevALv ? wzArmourProfCost(ap.key, prevALv) : 0;
        const refundA = isFree ? 0 : (wzArmourProfCost(ap.key, curLevel) - prevACost2);
        const aDownLvl = prevALv || 'basic';
        const aDownLabel = prevALv
          ? ('Downgrade to ' + prevALv.charAt(0).toUpperCase() + prevALv.slice(1) + ' +' + refundA + ' CP')
          : ('Remove upgrade +' + refundA + ' CP');
        upgradeHtml += '<div class="wz-selected-grants" style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">'
          + '<button class="wz-exp-buy" onclick="event.stopPropagation();wzSetArmourLevel(\'' + ap.key + '\',\'' + nextALv + '\')" style="background:linear-gradient(135deg,var(--accent),#4a9a80);">Upgrade to ' + nextALv.charAt(0).toUpperCase() + nextALv.slice(1) + ' — ' + diffACost + ' CP</button>'
          + (!isFree && ARMOUR_IDX2 > 0 ? '<button class="wz-exp-buy" onclick="event.stopPropagation();wzSetArmourLevel(\'' + ap.key + '\',\'' + aDownLvl + '\')" style="background:transparent;border:1px solid var(--rubric);color:var(--rubric);">' + aDownLabel + '</button>' : '')
          + '</div>';
      }
    }

    const metaLabel = ARMOUR_LEVEL_LABELS[curLevel] + (isFree || isImplied ? ' (free)' : '');
    const removeCallback = isImplied
      ? "wzToggleArmourProf(\'" + impliedBy + "\')"  // removing implied type removes the parent
      : (!isFree ? "wzToggleArmourProf(\'" + ap.key + "\')" : '');

    html += wzSelectedCard('armour-' + ap.key, def.label, metaLabel,
      def.desc, removeCallback, upgradeHtml, true);
  });

  // Purchase panel — only show types not yet owned or implied
  const ownedKeys = wzState.armourProfs.map(a => a.key);
  const unowned = ARMOUR_DEFS.filter(a => !ownedKeys.includes(a.key));
  if (unowned.length) {
    html += '<button class="wz-toggle-btn" id="exp-armour-btn" onclick="wzToggleExpPanel(\'exp-armour\')"><span class="toggle-arrow">▼</span> Purchase Armour Proficiency</button>';
    html += '<div class="wz-expandable" id="exp-armour"><div class="wz-exp-body">';
    unowned.forEach(a => {
      // Skip implied tiers from the purchase list (e.g. if Heavy is owned, Light/Medium are implied)
      if (ownedKeys.includes(a.key)) return;
      const implied = (typeof WZ_ARMOUR_IMPLIES !== 'undefined') ? (WZ_ARMOUR_IMPLIES[a.key] || []) : [];
      const toAdd = [a.key, ...implied.filter(g => !ownedKeys.includes(g))];
      const basicCost = toAdd.length * 4;
      const grants = implied.length > 0
        ? 'also grants: ' + implied.map(g => ARMOUR_DEFS.find(d => d.key === g)?.label || g).join(', ')
        : '';
      html += '<div class="wz-exp-item-wrap">';
      html += '<div class="wz-exp-item" onclick="this.parentElement.querySelector(\'.wz-exp-detail\').style.display=this.parentElement.querySelector(\'.wz-exp-detail\').style.display===\'block\'?\'none\':\'block\'">';
      html += '<div style="flex:1;"><div class="wz-exp-item-name">' + a.label + '</div>';
      html += '<div class="wz-exp-item-meta">' + a.desc.substring(0,60) + (grants ? ' · ' + grants : '') + '</div></div>';
      html += '</div>';
      html += '<div class="wz-exp-detail" style="display:none;padding:12px 14px;border-bottom:1px solid var(--border);background:var(--vellum,#faf5eb);">';
      html += '<p style="font-size:13px;color:var(--text2);line-height:1.6;margin-bottom:6px;">' + a.desc + '</p>';
      if (grants) html += '<p style="font-size:12px;color:var(--ink-3);margin-bottom:8px;font-style:italic;">' + grants.replace(' (','').replace(')','') + '.</p>';
      html += '<button class="wz-exp-buy" onclick="event.stopPropagation();wzToggleArmourProf(\'' + a.key + '\')">Purchase Basic — ' + basicCost + ' CP</button>';
      html += '</div></div>';
    });
    html += '</div></div>';
  }

  // Weapon Skills — same upgrade button grid as skills
  html += '<div class="wz-section-title" style="margin-top:20px;">Weapon Skills</div>';
  (wzState.weaponSkills || []).forEach(ws => {
    const WPN_COSTS = {basic:3, proficient:5, mastery:15};
    const WPN_LEVELS = ['basic','proficient','mastery'];
    const WPN_LABELS = {basic:'✦ Basic', proficient:'✦✦ Proficient', mastery:'✦✦✦ Mastery'};
    const isFreeWpn = ws.source === 'Background (free)';
    const curLevel = ws.prof || 'basic';
    const w = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY.find(x => x.name === ws.name) : null;
    let wpnUpgradeHtml = '';
    {
      // Free weapon skills (isFreeWpn) can be upgraded above basic — they just pay from basic upward.
      // Downgrade is allowed above basic; cannot remove (wzExpSetWpnLevel handles this).
      const WPN_IDX = WPN_LEVELS.indexOf(curLevel);
      const paidBase = isFreeWpn ? WPN_COSTS['basic'] : 0;

      if (WPN_IDX === WPN_LEVELS.length - 1) {
        // At mastery — downgrade only
        const prevWLvDown = WPN_LEVELS[WPN_IDX - 1];
        const refundMastery = WPN_COSTS['mastery'] - WPN_COSTS[prevWLvDown] - paidBase + (isFreeWpn ? WPN_COSTS[prevWLvDown] - WPN_COSTS['basic'] : 0);
        const actualRefund = isFreeWpn
          ? (WPN_COSTS['mastery'] - WPN_COSTS[prevWLvDown])   // above-basic upgrade refund
          : (WPN_COSTS['mastery'] - WPN_COSTS[prevWLvDown]);
        wpnUpgradeHtml += '<div class="wz-selected-grants" style="margin-top:8px;"><button class="wz-exp-buy" onclick="event.stopPropagation();wzExpSetWpnLevel(\'' + ws.name.replace(/'/g,"\\'") + '\',\'' + prevWLvDown + '\')" style="background:transparent;border:1px solid var(--rubric);color:var(--rubric);">Downgrade to ' + prevWLvDown.charAt(0).toUpperCase() + prevWLvDown.slice(1) + ' +' + actualRefund + ' CP</button></div>';
      } else {
        const nextWLv = WPN_LEVELS[WPN_IDX + 1];
        // Upgrade cost: for free weapons, pay from current above-basic; for paid, pay diff
        const upgradeCost = isFreeWpn
          ? WPN_COSTS[nextWLv] - WPN_COSTS[curLevel]
          : WPN_COSTS[nextWLv] - WPN_COSTS[curLevel];
        // Downgrade refund
        const WPN_PREV = WPN_LEVELS[WPN_IDX - 1] || null;
        const canDowngrade = isFreeWpn ? WPN_IDX > 0 : true;
        const refundWpn = WPN_COSTS[curLevel] - (WPN_PREV ? WPN_COSTS[WPN_PREV] : 0);
        const wDownLvl = WPN_PREV || 'none';
        const wDownLabel = WPN_PREV
          ? ('Downgrade to ' + WPN_PREV.charAt(0).toUpperCase() + WPN_PREV.slice(1) + ' +' + refundWpn + ' CP')
          : ('Remove +' + refundWpn + ' CP');

        wpnUpgradeHtml += '<div class="wz-selected-grants" style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">'
          + '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpSetWpnLevel(\'' + ws.name.replace(/'/g,"\\'") + '\',\'' + nextWLv + '\')" style="background:linear-gradient(135deg,var(--accent),#4a9a80);">Upgrade to ' + nextWLv.charAt(0).toUpperCase() + nextWLv.slice(1) + ' — ' + upgradeCost + ' CP</button>'
          + (canDowngrade ? '<button class="wz-exp-buy" onclick="event.stopPropagation();wzExpSetWpnLevel(\'' + ws.name.replace(/'/g,"\\'") + '\',\'' + wDownLvl + '\')" style="background:transparent;border:1px solid var(--rubric);color:var(--rubric);">' + wDownLabel + '</button>' : '')
          + '</div>';
      }
    }
    html += wzSelectedCard('ws-' + ws.name.replace(/\s/g,''), ws.name, WPN_LABELS[curLevel] + (isFreeWpn ? ' (free)' : ''),
      w ? (w.damage + ' · Speed ' + w.attackSpeed) : '',
      !isFreeWpn ? "wzExpSetWpnLevel(\'" + ws.name.replace(/'/g,"\'") + "\',\'none\')" : '',
      wpnUpgradeHtml, true);
  });
  html += '<button class="wz-toggle-btn" id="exp-wpn-btn" onclick="wzToggleExpPanel(\'exp-wpn\')"><span class="toggle-arrow">▼</span> Purchase Weapon Skill</button>';
  html += '<div class="wz-expandable" id="exp-wpn"><input class="wz-exp-search" id="exp-wpn-search" placeholder="Search weapons..." oninput="wzBuildWeaponSkillExp(\'exp-wpn-list\')"><div class="wz-exp-body" id="exp-wpn-list"></div></div>';

  panel.innerHTML = html;

  // Populate the bg armour free-choice picker using DOM (avoids quote escaping)
  if ((wzState.bgArmourChoices || 0) > 0) {
    const body = document.getElementById('exp-bg-armour-body');
    if (body) _wzBuildBgArmourPickerBody(body);
  }

  setTimeout(() => {
    if (typeof wzBuildWeaponSkillExp === 'function') wzBuildWeaponSkillExp('exp-wpn-list');
  }, 50);
}

function _wzBuildBgArmourPickerBody(body) {
  const alreadyPicked = new Set(wzState.bgArmourPicks || []);
  const alreadyOwned  = new Set((wzState.armourProfs || []).map(a => typeof a === 'string' ? a : a.key));
  const options = [
    {key:'light',  label:'Light Armour',  desc:'Leather, padded, hide. Best mobility.'},
    {key:'medium', label:'Medium Armour', desc:'Chain, scale, breastplate. Balanced protection.'},
    {key:'heavy',  label:'Heavy Armour',  desc:'Splint, plate. Highest AC, heavy and loud.'},
    {key:'shield', label:'Shields',       desc:'+2 AC when wielding a shield. Independent of armour type.'},
  ].filter(a => !alreadyPicked.has(a.key) && !alreadyOwned.has(a.key));

  body.innerHTML = '';
  if (!options.length) {
    body.innerHTML = '<div style="padding:12px;font-size:12px;color:var(--text3);">No armour types available to pick.</div>';
    return;
  }
  options.forEach(a => {
    const wrap = document.createElement('div');
    wrap.className = 'wz-exp-item-wrap';

    const itemRow = document.createElement('div');
    itemRow.className = 'wz-exp-item';
    itemRow.innerHTML = '<div class="wz-exp-item-check"></div>'
      + '<div style="flex:1;">'
      +   '<div class="wz-exp-item-name">' + a.label + '</div>'
      +   '<div class="wz-exp-item-meta">' + a.desc + '</div>'
      + '</div>';

    const detail = document.createElement('div');
    detail.className = 'wz-exp-detail';
    detail.style.cssText = 'display:none;padding:12px 14px;border-bottom:1px solid var(--border);background:var(--vellum,#faf5eb);';
    detail.innerHTML = '<p style="font-size:13px;color:var(--text2);line-height:1.6;margin-bottom:10px;">' + a.desc + '</p>';
    const btn = document.createElement('button');
    btn.className = 'wz-exp-buy';
    btn.style.background = 'linear-gradient(135deg,var(--green),#3a9a60)';
    btn.textContent = '✦ Take Free Pick (Basic)';
    (function(key) {
      btn.addEventListener('click', function(e) { e.stopPropagation(); wzPickBgArmour(key); });
    })(a.key);
    detail.appendChild(btn);

    itemRow.addEventListener('click', function() {
      detail.style.display = detail.style.display === 'block' ? 'none' : 'block';
    });

    wrap.appendChild(itemRow);
    wrap.appendChild(detail);
    body.appendChild(wrap);
  });
}


// ── WZ FEATURE PRESETS (abilities purchasable with CP) ───────────
// WZ_FEATURE_PRESETS — moved to data/wz_feature_presets.js

// ── TRAIT PRESETS ─────────────────────────────────────────────────
// Character-defining personal qualities. Each has a name, description,
// and a CP cost. Traits are innate or deeply personal — they define WHO
// the character is, not what they can do mechanically.
// TRAIT_PRESETS — moved to data/trait_presets.js


// ── Add "traits" to wzState ──────────────────────────────────────
if (!wzState.traits) wzState.traits = []; // [{name, cost, desc, cat}]







// ── Review ───────────────────────────────────────────────────────





// ── WZ FEATURE PRESETS (abilities purchasable with CP) ───────────
// WZ_FEATURE_PRESETS — moved to data/wz_feature_presets.js

// ── TRAIT PRESETS ─────────────────────────────────────────────────
// Character-defining personal qualities. Each has a name, description,
// and a CP cost. Traits are innate or deeply personal — they define WHO
// the character is, not what they can do mechanically.
// TRAIT_PRESETS — moved to data/trait_presets.js


// ── Add "traits" to wzState ──────────────────────────────────────
if (!wzState.traits) wzState.traits = []; // [{name, cost, desc, cat}]


// ── Review ───────────────────────────────────────────────────────


// ── Finish ───────────────────────────────────────────────────────

// ── RANDOMISE CHARACTER ──────────────────────────────────────────
const WZ_RANDOM_NAMES_M = ['Aldric','Borin','Cedric','Darvyn','Edric','Faldric','Gareth','Haldor','Ivar','Jorik','Kael','Leoric','Magnus','Norven','Orin','Percival','Quinn','Roderic','Silas','Theron','Ulric','Varen','Wulfric','Xander','Yorick','Zephyr','Bram','Corwin','Dorian','Elric','Fenris','Godric','Henrik','Isak','Jareth'];
const WZ_RANDOM_NAMES_F = ['Alara','Brenna','Celeste','Dahlia','Elara','Freya','Gwendolyn','Helena','Isolde','Jora','Kira','Lyra','Maren','Nessa','Orla','Petra','Questa','Rowan','Sera','Thalia','Una','Vera','Wren','Xyla','Yara','Zara','Astrid','Brigid','Cora','Della','Eira','Fiona','Greta','Hester','Ilsa'];
const WZ_RANDOM_EPITHETS = ['the Bold','the Brave','the Cunning','the Dark','the Elder','the Fair','the Grim','the Hardy','the Iron','the Just','the Keen','the Lost','the Mighty','the Noble','Oathkeeper','the Pilgrim','the Quick','the Red','Shadowwalker','the Tall','the Unbroken','the Vigilant','the Wanderer','the Young','Ironhand','Stormborn','Ashwalker','Dawnbringer','Nightstalker','Fireblood','Frostborn','Stonefist','Blackthorn','Whiteoak','Greycloak'];

function wzRandomise() {
  const pick     = arr => arr[Math.floor(Math.random() * arr.length)];
  const randInt  = (lo, hi) => Math.floor(Math.random() * (hi - lo + 1)) + lo;
  const shuffled = arr => arr.slice().sort(() => Math.random() - 0.5);
  const chance   = p => Math.random() < p;

  // ── Full reset ──────────────────────────────────────────────
  wzRemoveSpeciesGrants();
  if (typeof wzRemoveBackgroundGrants === 'function') wzRemoveBackgroundGrants();
  wzState.traits              = [];
  wzState.skills              = [];
  wzState.wzLanguages         = [];
  wzState.weaponSkills        = [];
  wzState.armourProfs         = [];
  wzState.spells              = [];
  wzState.wordsOfPower        = [];
  wzState.features            = [];
  wzState.bgWeaponPicks       = [];
  wzState.bgArmourPicks       = [];
  wzState.vocationFreeWeapons   = 0;
  wzState.vocationFreeLanguages = 0;
  wzState.vocationFreeSpells    = 0;
  wzState.cpSpent             = 0;
  WZ_ATTR_DEFS.forEach(a => { wzState.attrs[a.key] = 0; });
  WZ_PERC_DEFS.forEach(p => { wzState.perc[p.key] = 0; });
  if (typeof WZ_COMBAT_SPENDABLE !== 'undefined') {
    WZ_COMBAT_SPENDABLE.forEach(s => { wzState.combat[s.key] = 0; });
  }

  // ── Gender & Name ───────────────────────────────────────────
  const gender = pick(['male', 'female']);
  wzState.gender = gender;
  const genderSel = document.getElementById('wz-gender');
  if (genderSel) genderSel.value = gender;
  const names  = gender === 'female' ? WZ_RANDOM_NAMES_F : WZ_RANDOM_NAMES_M;
  const surname = typeof WZ_SURNAMES !== 'undefined' ? pick(WZ_SURNAMES) : '';
  wzState.name = pick(names) + (surname ? ' ' + surname : '');
  const nameInp = document.getElementById('wz-name');
  if (nameInp) nameInp.value = wzState.name;

  // ── Level ───────────────────────────────────────────────────
  wzState.level = 1;
  const lvlInp = document.getElementById('wz-level');
  if (lvlInp) lvlInp.value = 1;
  wzRecalcCP();

  // ── Species ─────────────────────────────────────────────────
  const speciesPool = WZ_SPECIES.filter(s => s.name !== 'Other/Custom' && s.name !== 'Animal Folk');
  const species = pick(speciesPool);
  wzState.species = species.name;
  wzApplySpeciesGrants(species.name);

  // ── Background ──────────────────────────────────────────────
  // 70% chance: pick a premade background directly (full grants preserved)
  // 30% chance: use the custom vocation questionnaire path
  // Always use a premade background so all grants (weapons, armour, features) are correct
  const bgPool = WZ_BACKGROUNDS.filter(b => !b._isCustom);
  const randBg = pick(bgPool);
  wzRandomiseBackground();           // fill bgQ story fields
  wzState.bgQ.vocation = randBg.name; // set vocation to chosen premade
  wzState.customBgName = '';
  wzSaveCustomBackground();           // builds bgObj merging premade grants

  // Fill free weapon picks from background/vocation
  const allWeapons = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY : [];

  if ((wzState.bgWeaponChoices || 0) > 0) {
    const owned = new Set((wzState.weaponSkills || []).map(w => w.name));
    const pool  = shuffled(allWeapons.filter(w => !owned.has(w.name)));
    for (let i = 0; i < wzState.bgWeaponChoices && i < pool.length; i++) {
      wzState.bgWeaponPicks.push(pool[i].name);
      wzState.weaponSkills.push({ name: pool[i].name, prof: 'basic', source: 'Background (free)' });
    }
  }
  if ((wzState.vocationFreeWeapons || 0) > 0) {
    const owned = new Set((wzState.weaponSkills || []).map(w => w.name));
    const pool  = shuffled(allWeapons.filter(w => !owned.has(w.name)));
    for (let i = 0; i < wzState.vocationFreeWeapons && i < pool.length; i++) {
      wzState.weaponSkills.push({ name: pool[i].name, prof: 'basic', source: 'Vocation (free)' });
    }
  }

  // Fill free language picks from vocation
  if ((wzState.vocationFreeLanguages || 0) > 0) {
    const LANG_LIST = ['Elvish','Dwarvish','Orcish','Halfling','Draconic','Infernal','Celestial','Sylvan','Abyssal','Giant','Goblin'];
    const ownedL = new Set((wzState.wzLanguages || []).map(l => typeof l === 'object' ? l.name : l));
    const pool = shuffled(LANG_LIST.filter(l => !ownedL.has(l)));
    for (let i = 0; i < wzState.vocationFreeLanguages && i < pool.length; i++) {
      wzState.wzLanguages.push({ name: pool[i], _free: true });
    }
  }

  // Fill free spell picks from vocation
  if ((wzState.vocationFreeSpells || 0) > 0 && typeof SPELL_LIBRARY !== 'undefined') {
    const ownedS = new Set((wzState.spells || []).map(s => s.name));
    const pool = shuffled(SPELL_LIBRARY.filter(s => !ownedS.has(s.name)));
    for (let i = 0; i < wzState.vocationFreeSpells && i < pool.length; i++) {
      const sp = pool[i];
      wzState.spells.push({ name: sp.name, level: sp.tier || 'Tier 1', school: sp.school || '', source: 'Vocation (free)' });
    }
  }

  // ── Attributes — spread across positives AND some negatives ─────────────
  // Character archetype: pick 2-3 "strong" attrs and optionally 1-2 "dump" attrs
  const attrKeys  = WZ_ATTR_DEFS.map(a => a.key);
  const shuffAttrs = shuffled(attrKeys);
  // How many attrs to raise vs dump
  const numRaise = randInt(2, 4);
  const numDump  = randInt(0, 2);  // 0-2 dump stats (go negative for CP)

  // Raise selected attrs
  const raiseAttrs = shuffAttrs.slice(0, numRaise);
  const dumpAttrs  = shuffAttrs.slice(numRaise, numRaise + numDump).filter(k => !raiseAttrs.includes(k));

  // Each raised attr: +1 to +3
  raiseAttrs.forEach(key => {
    const target = randInt(1, 3);
    for (let v = wzState.attrs[key]; v < target; v++) {
      const cost = wzAttrCost(v, v + 1);
      if (wzCPRemaining() >= cost) {
        wzSpend(cost);
        wzState.attrs[key]++;
      }
    }
  });

  // Dump selected attrs: -1 or -2, refund CP (symmetric cost)
  dumpAttrs.forEach(key => {
    const target = randInt(-2, -1);
    for (let v = wzState.attrs[key]; v > target; v--) {
      const refund = Math.abs(wzAttrCost(v - 1, v));
      wzState.attrs[key]--;
      wzState.cpSpent -= refund;
    }
  });

  // ── Perception — raise 1-3 senses ──────────────────────────────────────
  const percKeys = WZ_PERC_DEFS.map(p => p.key);
  const numPerc = randInt(1, 3);
  shuffled(percKeys).slice(0, numPerc).forEach(key => {
    const target = randInt(1, 2);
    for (let v = wzState.perc[key]; v < target; v++) {
      const cost = wzPercCost(v, v + 1);
      if (wzCPRemaining() >= cost) { wzSpend(cost); wzState.perc[key]++; }
    }
  });

  // ── Combat stats — raise 1-3 stats above their base ─────────────────────
  if (typeof WZ_COMBAT_SPENDABLE !== 'undefined') {
    const numCombat = randInt(1, 3);
    shuffled(WZ_COMBAT_SPENDABLE).slice(0, numCombat).forEach(stat => {
      const cur  = wzState.combat[stat.key];
      const bump = randInt(1, 2);
      for (let b = 0; b < bump; b++) {
        const cv = wzState.combat[stat.key];
        if (cv >= (stat.max || 10)) break;
        const cost = wzCombatCostForStep(stat, cv);
        if (wzCPRemaining() >= cost) { wzSpend(cost); wzState.combat[stat.key]++; }
      }
    });
  }

  // ── Traits — 1 per category, chosen from Virtue/Flaw/Temperament/Drive ─
  if (typeof TRAIT_PRESETS !== 'undefined') {
    ['Virtue','Flaw','Temperament','Drive'].forEach(cat => {
      if (!chance(0.75)) return; // 75% chance each category is filled
      const pool = TRAIT_PRESETS.filter(t => t.cat === cat &&
        !wzState.traits.find(x => x.name === t.name));
      if (!pool.length) return;
      const t = pick(pool);
      wzState.traits.push({ name: t.name, cost: t.cost || 0, desc: t.desc || '', cat: t.cat });
      if ((t.cost || 0) !== 0) wzSpend(Math.abs(t.cost));
    });
  }

  // ── Skills — 1-3 extra beyond background grants ─────────────────────────
  if (typeof SKILL_PRESETS !== 'undefined') {
    const skillPool = shuffled(SKILL_PRESETS.filter(s => !wzState.skills.find(x => x.name === s.name)));
    const num = randInt(1, 3);
    for (let i = 0; i < num && i < skillPool.length; i++) {
      if (wzCPRemaining() < 2) break;
      wzSpend(2);
      wzState.skills.push({ name: skillPool[i].name, prof: 'basic', source: 'Randomised' });
    }
  }

  // ── Languages — 0-2 extra ───────────────────────────────────────────────
  if (chance(0.6)) {
    const LANG_LIST2 = ['Elvish','Dwarvish','Orcish','Halfling','Draconic','Infernal','Celestial','Sylvan','Abyssal','Giant','Goblin','Thieves Cant','Sign Language'];
    const ownedL2 = new Set((wzState.wzLanguages || []).map(l => typeof l === 'object' ? l.name : l));
    const pool2 = shuffled(LANG_LIST2.filter(l => !ownedL2.has(l)));
    const num = randInt(1, 2);
    for (let i = 0; i < num && i < pool2.length && wzCPRemaining() >= 3; i++) {
      wzSpend(3);
      wzState.wzLanguages.push(pool2[i]);
    }
  }

  // ── Words of Power — maybe 1 if CP allows ───────────────────────────────
  if (typeof WOP_LIBRARY !== 'undefined' && chance(0.4) && wzCPRemaining() >= 15) {
    const wop = pick(WOP_LIBRARY);
    if (!wzState.wordsOfPower.includes(wop.word)) {
      wzSpend(15);
      wzState.wordsOfPower.push(wop.word);
    }
  }

  // ── Extra weapon proficiencies with remaining CP ─────────────────────────
  if (wzCPRemaining() >= 3 && chance(0.6)) {
    const owned3 = new Set((wzState.weaponSkills || []).map(w => w.name));
    const pool3  = shuffled(allWeapons.filter(w => !owned3.has(w.name)));
    const num3   = randInt(1, 2);
    for (let i = 0; i < num3 && i < pool3.length && wzCPRemaining() >= 3; i++) {
      wzSpend(3);
      wzState.weaponSkills.push({ name: pool3[i].name, prof: 'basic', source: 'Randomised' });
    }
  }

  // ── Spend any remaining CP on a skill upgrade or second language ─────────
  if (wzCPRemaining() >= 3 && wzState.skills.length && chance(0.5)) {
    const basic = wzState.skills.filter(s => s.prof === 'basic' && s.source !== 'Background (free)' && s.source !== 'Vocation (free)');
    if (basic.length && wzCPRemaining() >= 3) {
      const sk = pick(basic);
      wzSpend(3); // basic→proficient costs 3 (5-2)
      sk.prof = 'proficient';
    }
  }

  // ── Finalise ─────────────────────────────────────────────────────────────
  wzState.randomised = true;
  wzUpdateCPDisplay();
  wzRecalcCP();
  if (typeof wzRenderSpeciesCard === 'function') wzRenderSpeciesCard();
  if (typeof buildWzStoryCards === 'function') buildWzStoryCards();
  if (typeof wzRenderBgCard === 'function') wzRenderBgCard();
  if (typeof wzRegenerateBackstory === 'function') wzRegenerateBackstory();
  wzGoToStep(wzState.totalSteps);
}


// ── STARTER PACKS ────────────────────────────────────────────

let wzShopCat = 'All';
let wzCart = []; // [{name, price, qty}]

function wzGoldRemaining() {
  const spent = wzCart.reduce((s, item) => s + item.price * item.qty, 0);
  const bg = WZ_BACKGROUNDS.find(b => b.name === wzState.background);
  const bgWealth = (bg && bg.grants && bg.grants.startingWealth) || 0;
  return Math.round((wzState.startingWealth + bgWealth - spent) * 100) / 100;
}

function buildWzShop() {
  const panel = document.getElementById('wz-step-8');
  if (!panel) return;
  
  wzShopCat = wzShopCat || 'All';
  renderWzShopTabs();
  renderWzShopList();
  renderWzCart();
  updateWzGold();
}


function updateWzGold() {
  const el = document.getElementById('wz-gold-remaining');
  const rem = wzGoldRemaining();
  if (el) {
    el.textContent = rem;
    el.style.color = rem < 0 ? 'var(--red)' : 'var(--accent2)';
  }
}

function renderWzShopTabs() {
  const c = document.getElementById('wz-shop-tabs');
  if (!c) return;
  c.innerHTML = '';
  const btn = document.createElement('button');
  btn.className = 'wz-exp-buy';
  btn.style.cssText = 'width:100%;padding:12px;font-size:14px;letter-spacing:1px;margin-bottom:4px;display:flex;align-items:center;justify-content:center;gap:8px;';
  btn.innerHTML = '⚔ Browse Items';
  btn.onclick = () => wzOpenShopModal();
  c.appendChild(btn);
}

function renderWzShopList() {
  const c = document.getElementById('wz-shop-list');
  if (c) c.innerHTML = '';
}

function wzOpenShopModal() {
  const existing = document.getElementById('wz-shop-modal');
  if (existing) existing.remove();
  const source = (typeof PREMADE_ITEMS !== 'undefined') ? PREMADE_ITEMS : [];
  const cats = ['All', ...new Set(source.map(i => i.cat).filter(Boolean))];
  wzShopCat = wzShopCat || 'All';
  const modal = document.createElement('div');
  modal.id = 'wz-shop-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:var(--parch-0);';
  modal.innerHTML =
    '<div style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--parch-shadow);background:var(--parch-1);flex-shrink:0;">' +
      '<div style="font-family:Cinzel,serif;font-size:14px;font-weight:700;color:var(--ink);flex:1;">⚔ Item Shop</div>' +
      '<div style="font-family:Cinzel,serif;font-size:12px;color:var(--gold);font-weight:700;" id="wz-modal-gold"></div>' +
      '<button onclick="document.getElementById(\'wz-shop-modal\').remove();renderWzCart();" style="background:none;border:1px solid var(--parch-shadow);border-radius:4px;padding:4px 10px;cursor:pointer;font-size:12px;color:var(--ink);">✕ Close</button>' +
    '</div>' +
    '<div id="wz-modal-tabs" style="display:flex;gap:4px;flex-wrap:wrap;padding:10px 12px;border-bottom:1px solid var(--parch-shadow);flex-shrink:0;background:var(--parch-0);"></div>' +
    '<div id="wz-modal-list" style="flex:1;overflow-y:auto;padding:10px 12px;"></div>' +
    '<div style="border-top:1px solid var(--parch-shadow);padding:10px 16px;background:var(--parch-1);flex-shrink:0;display:flex;align-items:center;gap:10px;">' +
      '<div style="flex:1;font-size:12px;color:var(--ink-2);" id="wz-modal-cart-label">Cart is empty</div>' +
      '<button onclick="document.getElementById(\'wz-shop-modal\').remove();renderWzCart();" style="font-family:Cinzel,serif;font-size:11px;font-weight:700;padding:6px 14px;background:var(--gold);color:#fff;border:none;border-radius:4px;cursor:pointer;">Done ✓</button>' +
    '</div>';
  document.body.appendChild(modal);
  wzRenderModalTabs(cats, source);
  wzRenderModalItems(source);
  wzUpdateModalGold();
}

function wzRenderModalTabs(cats, source) {
  const c = document.getElementById('wz-modal-tabs');
  if (!c) return;
  c.innerHTML = '';
  cats.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'wz-spend-tab' + (wzShopCat === cat ? ' active' : '');
    btn.style.cssText = 'font-size:11px;padding:4px 10px;';
    btn.textContent = cat;
    btn.onclick = () => {
      wzShopCat = cat;
      document.querySelectorAll('#wz-modal-tabs .wz-spend-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      wzRenderModalItems(source);
    };
    c.appendChild(btn);
  });
}

function wzRenderModalItems(source) {
  const c = document.getElementById('wz-modal-list');
  if (!c) return;
  c.innerHTML = '';
  const items = wzShopCat === 'All' ? source : source.filter(it => it.cat === wzShopCat);
  if (!items.length) {
    c.innerHTML = '<div style="color:var(--ink-3);font-size:13px;padding:20px;text-align:center;">No items in this category.</div>';
    return;
  }
  items.forEach(item => {
    const price = (typeof item.price === 'number') ? item.price : parseFloat(String(item.val||'').replace(/[^0-9.]/g,'')) || 0;
    const desc = item.desc || item.notes || '';
    const inCart = wzCart.find(ci => ci.name === item.name);
    const safeName = (item.name||'').replace(/\\/g,'\\\\').replace(/'/g,"\'");
    const row = document.createElement('div');
    row.className = 'wz-spend-row';
    row.style.cssText = 'align-items:center;margin-bottom:6px;';
    row.innerHTML =
      '<div style="flex:1;min-width:0;">' +
        '<div class="wz-spend-name" style="font-size:13px;">' + item.name + '</div>' +
        (desc ? '<div class="wz-spend-desc" style="font-size:11px;">' + desc + '</div>' : '') +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">' +
        '<span class="wz-cost-badge">' + (item.val || price + ' gp') + '</span>' +
        (inCart
          ? '<span style="font-family:Cinzel,serif;font-size:11px;font-weight:700;color:var(--gold);">×' + inCart.qty + '</span>' +
            '<button onclick="wzModalCartRemove(\'' + safeName + '\',' + price + ')" style="width:24px;height:24px;border:1px solid var(--parch-shadow);border-radius:4px;background:var(--parch-1);cursor:pointer;font-size:14px;color:var(--ink);">−</button>' +
            '<button onclick="wzModalCartAdd(\'' + safeName + '\',' + price + ')" ' + (price > wzGoldRemaining() ? 'disabled style="width:24px;height:24px;border:1px solid var(--parch-shadow);border-radius:4px;background:transparent;cursor:not-allowed;font-size:14px;color:var(--ink-3);opacity:0.4;"' : 'style="width:24px;height:24px;border:1px solid var(--gold);border-radius:4px;background:rgba(200,150,44,0.1);cursor:pointer;font-size:14px;color:var(--gold);"') + '>+</button>'
          : (price > wzGoldRemaining()
            ? '<button disabled style="padding:4px 12px;border:1px solid var(--parch-shadow);border-radius:4px;background:transparent;cursor:not-allowed;font-size:11px;font-family:Cinzel,serif;font-weight:700;color:var(--ink-3);opacity:0.4;">Add</button>'
            : '<button onclick="wzModalCartAdd(\'' + safeName + '\',' + price + ')" style="padding:4px 12px;border:1px solid var(--gold);border-radius:4px;background:rgba(200,150,44,0.1);cursor:pointer;font-size:11px;font-family:Cinzel,serif;font-weight:700;color:var(--gold);">Add</button>'
            )
        ) +
      '</div>';
    c.appendChild(row);
  });
}

function wzModalCartAdd(name, price) {
  const spent = wzCart.reduce((s, i) => s + i.price * i.qty, 0);
  const available = wzGoldRemaining();
  if (price > available) {
    const goldEl = document.getElementById('wz-modal-gold');
    if (goldEl) {
      goldEl.style.color = 'var(--red, #c04040)';
      goldEl.textContent = 'Not enough gold!';
      setTimeout(() => { goldEl.style.color = ''; wzUpdateModalGold(); }, 1500);
    }
    return;
  }
  const existing = wzCart.find(c => c.name === name);
  if (existing) existing.qty++;
  else wzCart.push({name, price, qty:1});
  const source = (typeof PREMADE_ITEMS !== 'undefined') ? PREMADE_ITEMS : [];
  wzRenderModalItems(source);
  wzUpdateModalGold();
  updateWzGold();
}

function wzModalCartRemove(name, price) {
  const idx = wzCart.findIndex(c => c.name === name);
  if (idx < 0) return;
  wzCart[idx].qty--;
  if (wzCart[idx].qty <= 0) wzCart.splice(idx, 1);
  const source = (typeof PREMADE_ITEMS !== 'undefined') ? PREMADE_ITEMS : [];
  wzRenderModalItems(source);
  wzUpdateModalGold();
  updateWzGold();
}

function wzUpdateModalGold() {
  const spent = wzCart.reduce((s, i) => s + i.price * i.qty, 0);
  const remaining = Math.round(wzGoldRemaining() * 100) / 100;
  const goldEl = document.getElementById('wz-modal-gold');
  if (goldEl) {
    goldEl.style.color = remaining < 0 ? 'var(--red, #c04040)' : '';
    goldEl.textContent = remaining + ' gp remaining';
  }
  const label = document.getElementById('wz-modal-cart-label');
  if (label) {
    if (!wzCart.length) { label.textContent = 'Cart is empty'; return; }
    const totalItems = wzCart.reduce((s, i) => s + i.qty, 0);
    label.textContent = totalItems + ' item' + (totalItems !== 1 ? 's' : '') + ' — ' + Math.round(spent*100)/100 + ' gp spent';
  }
}

function wzCartAdd(name, price) {
  const existing = wzCart.find(c => c.name === name);
  if (existing) existing.qty++;
  else wzCart.push({name, price, qty:1});
  renderWzCart();
  updateWzGold();
}

function wzCartRemove(name) {
  const idx = wzCart.findIndex(c => c.name === name);
  if (idx < 0) return;
  wzCart[idx].qty--;
  if (wzCart[idx].qty <= 0) wzCart.splice(idx, 1);
  renderWzCart();
  updateWzGold();
}

function renderWzCart() {
  const c = document.getElementById('wz-cart');
  if (!c) return;
  c.innerHTML = '';
  if (!wzCart.length) {
    c.innerHTML = '<div style="font-size:11px;color:var(--text3);padding:6px 0;">No items purchased yet.</div>';
    return;
  }
  wzCart.forEach(item => {
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:4px 8px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:3px;';
    row.innerHTML =
      '<span style="flex:1;font-size:12px;color:var(--text2);">' + item.name + '</span>' +
      '<span style="font-family:Cinzel,serif;font-size:11px;font-weight:700;color:var(--text);">x' + item.qty + '</span>' +
      '<span style="font-size:11px;color:var(--accent2);">' + Math.round(item.price * item.qty * 100)/100 + ' gp</span>' +
      '<button class="btn-del" onclick="wzCartRemove(\'' + item.name.replace(/'/g,"\'") + '\')">\u2715</button>';
    c.appendChild(row);
  });
  const total = document.createElement('div');
  total.style.cssText = 'display:flex;justify-content:space-between;padding:6px 8px;border-top:1px solid var(--border);margin-top:4px;';
  const spent = wzCart.reduce((s, item) => s + item.price * item.qty, 0);
  total.innerHTML = '<span style="font-size:11px;color:var(--text3);">Total Spent</span><span style="font-family:Cinzel,serif;font-size:13px;font-weight:700;color:var(--accent2);">' + Math.round(spent*100)/100 + ' gp</span>';
  c.appendChild(total);
}

function wzFinish() {
  // Prevent duplicate saves
  if (wzState._finished) return;

  // Sync name from input before validating
  const _nameInp = document.getElementById('wz-name');
  if (_nameInp) wzState.name = _nameInp.value.trim();

  // Validate required fields
  const _missing = wzValidateRequired();
  if (_missing.length) { wzShowValidationError(_missing); return; }

  wzState.name       = document.getElementById('wz-name')?.value.trim() || wzState.name;
  // species and background are set via chip clicks into wzState directly — don't overwrite from DOM
  wzState.gender     = document.getElementById('wz-gender')?.value || wzState.gender;
  wzState.level      = parseInt(document.getElementById('wz-level')?.value) || wzState.level || 1;

  const charData = {
    name:        wzState.name,
    species:     wzState.species,
    animalKin:   wzState.animalKin || '',
    background:  wzState.background,
    biography:   wzState.biography || {},
    gender:      wzState.gender,
    level:       wzState.level,
    cpTotal:     wzState.cpTotal,
    cpSpent:     wzState.cpSpent,
    attrs:       {...wzState.attrs},
    perc:        {...wzState.perc},
    combat:      {...wzState.combat},
    features:    [...wzState.features],
    traits:      [...(wzState.traits || [])],
    armourProfs: [...wzState.armourProfs],
    weaponSkills: (wzState.weaponSkills||[]).map(ws => ({name:ws.name, prof:ws.prof||'proficient', source:ws.source||''})),
    wordsOfPower:[...wzState.wordsOfPower],
    spells:      [...wzState.spells],
    bgWeaponPicks:[...wzState.bgWeaponPicks],
    bgWeaponUpgrades:[...(wzState.bgWeaponUpgrades||[])],
    bgArmourPicks:[...(wzState.bgArmourPicks||[])],
    skills:      [...wzState.skills],
    languages:   ['Common', ...(wzState.wzLanguages || []).map(l => typeof l === 'object' ? l.name : l)],
    shopItems:   wzCart ? [...wzCart] : [],
    startingWealth: wzState.startingWealth || 0,
    goldRemaining: wzGoldRemaining(),
    bgStartingWealth: (() => { const bg = WZ_BACKGROUNDS.find(b=>b.name===wzState.background); return (bg && bg.grants && bg.grants.startingWealth) || 0; })(),
    bgTotalManaBonus: wzState.bgTotalManaBonus || 0,
    portrait:    wzPortraitData || null,
    characterNotes: wzState.characterNotes || '',
    created:     Date.now(),
    randomised:  wzState.randomised || false,
    bonusXP:     wzState.randomised ? 150 : 0,
  };

  // Save to server via API (with localStorage fallback)
  (async () => {
    try {
      if (_useLocalMode) {
        const db = _getLocalDB();
        if (!db[_currentUser]) db[_currentUser] = { password: '', characters: [] };
        db[_currentUser].characters.push(charData);
        _saveLocalDB(db);
        window._activeCharId = db[_currentUser].characters.length - 1;
        charData.id = window._activeCharId;
        window._activeChar = charData;
      } else {
        const result = await api('POST', '/api/characters', charData);
        window._activeCharId = result.id;
        charData.id = result.id;
        window._activeChar = charData;
      }
      // Only mark finished after successful save
      wzState._finished = true;
    } catch(e) {
      console.error('Save error:', e);
      // Emergency localStorage fallback
      try {
        const db = _getLocalDB();
        if (!db[_currentUser]) db[_currentUser] = { password: '', characters: [] };
        db[_currentUser].characters.push(charData);
        _saveLocalDB(db);
        window._activeCharId = db[_currentUser].characters.length - 1;
        charData.id = window._activeCharId;
        window._activeChar = charData;
      } catch(e2) {
        console.error('Emergency save also failed:', e2);
        wzState._finished = false; // allow retry
        alert('Could not save character. Please try again.');
        return;
      }
      wzState._finished = true;
    }
    // Show the sheet FIRST so all DOM elements are available
    try {
      enterSheet();
    } catch(e) {
      console.error('enterSheet error:', e);
      wzState._finished = false; // allow retry
      return;
    }
    // Then populate it
    setTimeout(() => {
      try {
        applyCharacterToSheet(charData);
      } catch(e) {
        console.error('applyCharacterToSheet error:', e);
      }
    }, 50);
  })();
}


// Delegate weapon roll clicks from equipped items panel
document.addEventListener('click', function(e) {
  const btn = e.target.closest('.eq-weapon-roll-btn');
  if (!btn) return;
  const name = btn.getAttribute('data-wname') || '';
  const dmg  = btn.getAttribute('data-wdmg')  || '1d6';
  openWeaponAttackRoll(name, dmg, e);
});

// ── Init: check for existing session ────────────────────────────
(async function initAuth() {
  // Try server session first
  try {
    const sess = await api('GET', '/api/session');
    if (sess.authenticated) {
      _currentUser = sess.username;
      showScreen('roster');
      return;
    }
  } catch(e) {
    console.warn('Server unavailable, checking local session');
  }
  // Fallback: check localStorage session
  const localSess = localStorage.getItem('grimoire_session');
  if (localSess) {
    const db = _getLocalDB();
    if (db[localSess]) {
      _currentUser = localSess;
      _useLocalMode = true;
      showScreen('roster');
      return;
    }
  }
  showScreen('login');
})().catch(e => console.warn('initAuth error:', e.message));


// ══ SKILLS SYSTEM ════════════════════════════════════════════════
// SKILL_PRESETS moved to data/equipment.js


function renderSkillBadges() {
  const c = document.getElementById('skills-badge-list');
  if (!c) return;
  c.innerHTML = '';
  if (!characterSkills.length) {
    c.innerHTML = '<span style="font-size:11px;color:var(--text3);">No skills yet</span>';
    return;
  }
  characterSkills.forEach(sk => {
    const preset = SKILL_PRESETS.find(p => p.name === sk.name);
    const wrap = document.createElement('span');
    wrap.className = 'skill-tooltip-wrap';

    const badge = document.createElement('span');
    badge.className = 'skill-badge ' + (sk.prof || 'proficient');
    badge.textContent = sk.name;
    wrap.appendChild(badge);

    if (preset) {
      wrap.addEventListener('mouseenter', e => {
        const tt = document.getElementById('skill-global-tooltip');
        const nm = document.getElementById('sgt-name');
        const ds = document.getElementById('sgt-desc');
        if (!tt || !nm || !ds) return;
        nm.textContent = sk.name + ' (' + (sk.prof === 'mastery' ? '✦✦ Mastery' : '✦ Proficient') + ')';
        ds.textContent = preset.desc;
        tt.classList.add('visible');
        const x = Math.min(e.clientX + 12, window.innerWidth - 296);
        const y = Math.min(e.clientY + 16, window.innerHeight - 120);
        tt.style.left = x + 'px';
        tt.style.top  = y + 'px';
      });
      wrap.addEventListener('mousemove', e => {
        const tt = document.getElementById('skill-global-tooltip');
        if (!tt) return;
        const x = Math.min(e.clientX + 12, window.innerWidth - 296);
        const y = Math.min(e.clientY + 16, window.innerHeight - 120);
        tt.style.left = x + 'px';
        tt.style.top  = y + 'px';
      });
      wrap.addEventListener('mouseleave', () => {
        const tt = document.getElementById('skill-global-tooltip');
        if (tt) tt.classList.remove('visible');
      });
    }
    c.appendChild(wrap);
  });
}

function renderSkillsFull() {
  const c = document.getElementById('skills-full-list');
  if (!c) return;
  c.innerHTML = '';
  if (!characterSkills.length) {
    c.innerHTML = '<div style="padding:10px 0;font-size:12px;color:var(--text3);">No skills — click + Add Skill to begin.</div>';
    return;
  }
  characterSkills.forEach((sk, i) => {
    const row = document.createElement('div');
    row.className = 'skill-full-row';
    const preset = SKILL_PRESETS.find(p => p.name === sk.name);
    const descText = preset ? preset.desc : (sk.source || '');
    row.innerHTML =
      '<span class="skill-full-name">' + sk.name + '</span>' +
      '<span class="skill-full-desc">' + descText + '</span>' +
      '<span class="skill-badge ' + (sk.prof || 'proficient') + '" style="cursor:pointer;" title="Click to toggle Proficient/Mastery" onclick="toggleSkillProf(' + i + ')">' +
        (sk.prof === 'mastery' ? '✦✦ Mastery' : '✦ Proficient') + '</span>' +
      '<button class="btn-del" onclick="deleteSkill(' + i + ')">✕</button>';
    c.appendChild(row);
  });
}

function renderSkills() {
  renderSkillBadges();
  renderSkillsFull();
  if (typeof renderMovement === 'function') renderMovement();
}

function toggleSkillProf(i) {
  characterSkills[i].prof = characterSkills[i].prof === 'mastery' ? 'proficient' : 'mastery';
  renderSkills();
}

function deleteSkill(i) {
  characterSkills.splice(i, 1);
  renderSkills();
}

function addSkillEntry(name, prof, source) {
  if (!name) return;
  if (characterSkills.find(s => s.name.toLowerCase() === name.toLowerCase())) return;
  characterSkills.push({ name, prof: prof || 'proficient', source: source || '' });
  renderSkills();
}

function openAddSkill() {
  const overlay = document.createElement('div');
  overlay.className = 'cog-overlay open';
  overlay.id = 'skill-add-overlay';
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };

  overlay.innerHTML = `
    <div class="cog-modal ws-modal" onclick="event.stopPropagation()">
      <div class="cog-modal-title">
        <div>
          <div>Add Skill</div>
          <div class="cog-modal-sub">Choose a skill and your level of proficiency</div>
        </div>
        <button class="cog-close" onclick="document.getElementById('skill-add-overlay').remove()">✕</button>
      </div>
      <div class="cog-base-row" style="flex-direction:column;align-items:stretch;gap:8px;">
        <label style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--text3);">Skill</label>
        <div style="display:flex;gap:6px;">
          <select id="skill-preset-sel" class="cog-base-inp" style="flex:1;font-size:13px;padding:6px 8px;">
            <option value="">Select skill…</option>
            ${SKILL_PRESETS.map(s => `<option value="${s.name}" title="${s.desc}">${s.name}</option>`).join('')}
          </select>
          <span style="display:flex;align-items:center;color:var(--text3);font-size:11px;padding:0 4px;">or</span>
          <input id="skill-custom-inp" class="cog-base-inp" type="text" placeholder="Custom skill…" style="flex:1;font-size:13px;">
        </div>
      </div>
      <div style="margin-top:12px;">
        <div style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--text3);margin-bottom:10px;">Skill Level</div>
        <div style="display:flex;gap:10px;">
          <div id="skill-opt-proficient" onclick="skillSelectProf('proficient')"
            style="flex:1;padding:12px;border-radius:8px;border:2px solid var(--border);cursor:pointer;text-align:center;transition:all .15s;">
            <div style="font-family:'Cinzel',serif;font-size:11px;font-weight:700;color:var(--green);margin-bottom:4px;">✦ Proficient</div>
            <div style="font-size:10px;color:var(--text3);">Basic competency</div>
          </div>
          <div id="skill-opt-mastery" onclick="skillSelectProf('mastery')"
            style="flex:1;padding:12px;border-radius:8px;border:2px solid var(--border);cursor:pointer;text-align:center;transition:all .15s;">
            <div style="font-family:'Cinzel',serif;font-size:11px;font-weight:700;color:var(--red);margin-bottom:4px;">✦✦ Mastery</div>
            <div style="font-size:10px;color:var(--text3);">Expert level</div>
          </div>
        </div>
        <div id="skill-level-err" style="font-size:11px;color:var(--red);margin-top:6px;min-height:14px;"></div>
      </div>
      <button class="cog-apply" onclick="confirmAddSkill()" style="margin-top:14px;">Add Skill</button>
    </div>
  `;
  document.body.appendChild(overlay);
  // Show desc of selected skill on change
  const selEl = overlay.querySelector('#skill-preset-sel');
  const descEl = document.createElement('div');
  descEl.style.cssText = 'font-size:10px;color:var(--text3);margin-top:4px;min-height:30px;';
  selEl.parentElement.parentElement.appendChild(descEl);
  selEl.onchange = () => {
    const found = SKILL_PRESETS.find(s => s.name === selEl.value);
    descEl.textContent = found ? found.desc : '';
  };
  selEl.focus();
  _skillSelectedProf = null;
}

let _skillSelectedProf = null;
function skillSelectProf(prof) {
  _skillSelectedProf = prof;
  const profEl = document.getElementById('skill-opt-proficient');
  const mastEl = document.getElementById('skill-opt-mastery');
  const errEl  = document.getElementById('skill-level-err');
  if (profEl) { profEl.style.borderColor = prof === 'proficient' ? 'var(--green)' : 'var(--border)'; profEl.style.background = prof === 'proficient' ? 'rgba(74,158,110,0.1)' : 'transparent'; }
  if (mastEl) { mastEl.style.borderColor = prof === 'mastery' ? 'var(--red)' : 'var(--border)'; mastEl.style.background = prof === 'mastery' ? 'rgba(192,80,106,0.1)' : 'transparent'; }
  if (errEl) errEl.textContent = '';
}

function confirmAddSkill() {
  const sel = document.getElementById('skill-preset-sel');
  const inp = document.getElementById('skill-custom-inp');
  const name = (sel?.value.trim() || inp?.value.trim() || '');
  const errEl = document.getElementById('skill-level-err');
  if (!name) { if (sel) sel.focus(); return; }
  if (!_skillSelectedProf) { if (errEl) errEl.textContent = 'Please select Proficient or Mastery.'; return; }
  if (characterSkills.find(s => s.name.toLowerCase() === name.toLowerCase())) {
    if (errEl) errEl.textContent = 'You already have this skill.'; return;
  }
  addSkillEntry(name, _skillSelectedProf, 'Manual');
  document.getElementById('skill-add-overlay')?.remove();
}

// Init
renderSkills();


// ══ FEATURE PICKER ════════════════════════════════════════════════
function renderWopPickerList() {
  const list = document.getElementById('wop-picker-list');
  if (!list) return;
  list.innerHTML = '';
  const known = new Set(wordsOfPower);

  WOP_LIBRARY.forEach(w => {
    const has = known.has(w.word);
    const row = document.createElement('div');
    row.className = 'eq-picker-item';
    row.style.alignItems = 'flex-start';
    row.innerHTML =
      '<div style="flex:1;min-width:0;">' +
        '<div style="display:flex;align-items:baseline;gap:8px;margin-bottom:3px;">' +
          '<span style="font-family:Cinzel,serif;font-size:14px;font-weight:700;color:var(--gold);">' + w.word + '</span>' +
          '<span style="font-size:10px;color:var(--text3);">(' + w.english + ')</span>' +
        '</div>' +
        '<div style="font-size:11px;color:var(--text3);line-height:1.5;">' + w.desc + '</div>' +
      '</div>' +
      '<button class="' + (has ? 'eq-unequip-btn' : 'armour-equip-btn unequipped') + '" ' + 'style="font-size:10px;padding:4px 12px;flex-shrink:0;margin-left:10px;margin-top:2px;">' +
        (has ? '✦ Known' : '+ Learn') + '</button>';
    if (!has) {
      row.querySelector('button').onclick = () => {
        wordsOfPower.push(w.word);
        renderWordsOfPower();
        renderWopPickerList();
        updateSccWopSelect();
        const wp6 = document.getElementById('wz-step6-panels');
        if (wp6 && wzState.step === 6) buildSpendPanel_into(wp6, 'words');
      };
    } else {
      row.querySelector('button').onclick = () => {
        wordsOfPower.splice(wordsOfPower.indexOf(w.word), 1);
        renderWordsOfPower();
        renderWopPickerList();
        updateSccWopSelect();
        const wp6 = document.getElementById('wz-step6-panels');
        if (wp6 && wzState.step === 6) buildSpendPanel_into(wp6, 'words');
      };
    }
    list.appendChild(row);
  });
}

// ── Keep WoP dropdown in calculator in sync ───────────────────────
function updateSccWopSelect() {
  const sel = document.getElementById('scc-wop-select');
  if (!sel) return;
  const current = sel.value;
  sel.innerHTML = '<option value="">— None —</option>';
  wordsOfPower.forEach(w => {
    const opt = document.createElement('option');
    opt.value = w;
    opt.textContent = w;
    if (w === current) opt.selected = true;
    sel.appendChild(opt);
  });
  sccUpdate();
}

// Override renderWordsOfPower to also sync calculator
const _origRenderWop = renderWordsOfPower;
renderWordsOfPower = function() {
  _origRenderWop();
  updateSccWopSelect();
};


// ══ SPELL COST CALCULATOR ════════════════════════════════════════
const sccState = {
  delivery: 'targeted',
  shape:    'none',
  effect:   'damage'
};


// ══════════════════════════════════════════════════════════════════
// VOCATION QUESTIONNAIRE MODALS
// ══════════════════════════════════════════════════════════════════

function wzOpenVocModal(section) {
  document.getElementById('wz-voc-modal')?.remove();
  const modal = document.createElement('div');
  modal.id = 'wz-voc-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.55);display:flex;align-items:flex-start;justify-content:center;padding-top:40px;overflow-y:auto;';
  modal.innerHTML = '<div style="width:min(680px,calc(100vw - 32px));background:var(--parch-0);border-radius:10px;overflow:hidden;margin-bottom:40px;"><div id="wz-voc-modal-inner"></div></div>';
  modal.addEventListener('click', e => { if (e.target === modal) wzCloseVocModal(); });
  document.body.appendChild(modal);
  wzRenderVocModal(section);
}

function wzCloseVocModal() {
  document.getElementById('wz-voc-modal')?.remove();
  wzRefreshModal('work');
}

function wzRenderVocModal(section) {
  const inner = document.getElementById('wz-voc-modal-inner');
  if (!inner) return;
  if (!wzState.bgQ) wzState.bgQ = {};
  if (!wzState.bgQ.customVocation) wzState.bgQ.customVocation = {};
  const cv = wzState.bgQ.customVocation;
  if (!cv.answers) cv.answers = {};

  const SECTIONS = {
    'voc-identity': { title:'Identity & Role', icon:'⚒', fn: _wzVocIdentityModal },
    'voc-skills':   { title:'Skills & Proficiencies', icon:'📜', fn: _wzVocSkillsModal },
    'voc-magic':    { title:'Magic & Arcane', icon:'✦', fn: _wzVocMagicModal },
    'voc-wealth':   { title:'Starting Wealth', icon:'⚖', fn: _wzVocWealthModal },
  };
  const sec = SECTIONS[section];
  if (!sec) return;

  inner.innerHTML =
    '<div style="display:flex;align-items:center;gap:10px;padding:14px 18px;background:linear-gradient(180deg,var(--parch-1),var(--parch-0));border-bottom:1px solid var(--parch-shadow);">' +
      '<span style="font-size:20px;">' + sec.icon + '</span>' +
      '<div style="font-family:Cinzel,serif;font-size:14px;font-weight:700;color:var(--ink);flex:1;">' + sec.title + '</div>' +
      '<button onclick="wzCloseVocModal()" style="background:none;border:1px solid var(--parch-shadow);border-radius:4px;padding:4px 10px;cursor:pointer;font-size:12px;color:var(--ink);">✕ Done</button>' +
    '</div>' +
    '<div style="padding:18px;">' + sec.fn() + '</div>' +
    '<div style="padding:12px 18px;border-top:1px solid var(--parch-shadow);background:var(--parch-1);">' +
      '<button onclick="wzCloseVocModal()" style="width:100%;padding:10px;font-family:Cinzel,serif;font-size:12px;font-weight:700;letter-spacing:1px;background:var(--gold,#c89c2c);color:#fff;border:none;border-radius:6px;cursor:pointer;">✦ Save & Close</button>' +
    '</div>';
}

function wzRefreshVocModal(section) { wzRenderVocModal(section); }

// ── Helpers for vocation questions ─────────────────────────────────

function _vzField(label, html, hint) {
  return `<div style="margin-bottom:14px;">
    <label style="display:block;font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--ink-3);margin-bottom:5px;">${label}</label>
    ${hint ? `<div style="font-size:11px;color:var(--ink-3);font-style:italic;margin-bottom:5px;">${hint}</div>` : ''}
    ${html}
  </div>`;
}

function _vzYesNo(field, label, hint) {
  const cv = wzState.bgQ?.customVocation;
  const val = cv?.answers?.[field];
  const btn = (v, lbl) =>
    `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};if(!wzState.bgQ.customVocation.answers)wzState.bgQ.customVocation.answers={};wzState.bgQ.customVocation.answers['${field}']='${v}';wzRefreshVocModal(wzState._vocModalSection);"
      style="flex:1;padding:8px;font-family:Cinzel,serif;font-size:11px;font-weight:700;border-radius:5px;cursor:pointer;border:1px solid ${val===v?'var(--gold)':'var(--parch-shadow)'};background:${val===v?'rgba(200,150,44,0.15)':'transparent'};color:${val===v?'var(--gold)':'var(--ink-2)'};">
      ${lbl}
    </button>`;
  return _vzField(label,
    `<div style="display:flex;gap:8px;">${btn('yes','Yes')}${btn('no','No')}</div>`, hint);
}

function _vzSelect(field, label, opts, hint) {
  const cv = wzState.bgQ?.customVocation;
  const val = cv?.answers?.[field] || '';
  return _vzField(label,
    `<select onchange="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};if(!wzState.bgQ.customVocation.answers)wzState.bgQ.customVocation.answers={};wzState.bgQ.customVocation.answers['${field}']=this.value;wzRefreshVocModal(wzState._vocModalSection);"
      style="width:100%;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">
      <option value="">— Choose —</option>
      ${opts.map(o => typeof o === 'string'
        ? `<option value="${o}" ${val===o?'selected':''}>${o}</option>`
        : `<option value="${o.v}" ${val===o.v?'selected':''}>${o.l}</option>`
      ).join('')}
    </select>`, hint);
}

function _vzText(field, label, placeholder, hint) {
  const cv = wzState.bgQ?.customVocation;
  const val = (cv?.answers?.[field] || '').replace(/"/g, '&quot;');
  return _vzField(label,
    `<input type="text" value="${val}" placeholder="${placeholder}"
      oninput="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};if(!wzState.bgQ.customVocation.answers)wzState.bgQ.customVocation.answers={};wzState.bgQ.customVocation.answers['${field}']=this.value;"
      style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">`, hint);
}

function _vzTileSelect(field, options, allowNone) {
  const cv = wzState.bgQ?.customVocation;
  const val = cv?.answers?.[field];
  let h = '<div style="display:flex;gap:6px;flex-wrap:wrap;">';
  if (allowNone) {
    const active = !val;
    h += `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};if(!wzState.bgQ.customVocation.answers)wzState.bgQ.customVocation.answers={};delete wzState.bgQ.customVocation.answers['${field}'];wzRefreshVocModal(wzState._vocModalSection);"
      style="padding:7px 14px;font-family:Cinzel,serif;font-size:11px;border-radius:5px;cursor:pointer;border:1px solid ${active?'var(--gold)':'var(--parch-shadow)'};background:${active?'rgba(200,150,44,0.15)':'transparent'};color:${active?'var(--gold)':'var(--ink-2)'};">None</button>`;
  }
  options.forEach(o => {
    const v = typeof o === 'string' ? o : o.v;
    const l = typeof o === 'string' ? o : o.l;
    const active = val === v;
    h += `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};if(!wzState.bgQ.customVocation.answers)wzState.bgQ.customVocation.answers={};wzState.bgQ.customVocation.answers['${field}']='${v}';wzRefreshVocModal(wzState._vocModalSection);"
      style="padding:7px 14px;font-family:Cinzel,serif;font-size:11px;border-radius:5px;cursor:pointer;border:1px solid ${active?'var(--gold)':'var(--parch-shadow)'};background:${active?'rgba(200,150,44,0.15)':'transparent'};color:${active?'var(--gold)':'var(--ink-2)'};">${l}</button>`;
  });
  h += '</div>';
  return h;
}

function _vzMultiChip(cvField, allOptions, label, hint, maxItems, color) {
  const cv = wzState.bgQ?.customVocation;
  if (!cv) return '';
  const list = cv[cvField] || [];
  const chip = (item, i) =>
    `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid ${color};border-radius:20px;font-size:11px;color:${color};">${item}<button onclick="wzState.bgQ.customVocation['${cvField}'].splice(${i},1);wzRefreshVocModal(wzState._vocModalSection);" style="background:none;border:none;color:var(--ink-3);cursor:pointer;font-size:13px;line-height:1;padding:0 0 0 2px;">&times;</button></span>`;

  let h = `<div style="margin-bottom:14px;">
    <label style="display:block;font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--ink-3);margin-bottom:5px;">${label}</label>`;
  if (hint) h += `<div style="font-size:11px;color:var(--ink-3);font-style:italic;margin-bottom:5px;">${hint}</div>`;
  h += `<div style="display:flex;flex-wrap:wrap;gap:5px;min-height:26px;margin-bottom:6px;">`;
  h += list.length ? list.map((item, i) => chip(item, i)).join('') : `<span style="font-size:11px;color:var(--ink-3);">None selected</span>`;
  h += '</div>';
  if (!maxItems || list.length < maxItems) {
    const available = allOptions.filter(o => !list.includes(o));
    h += `<select onchange="(function(s){if(!s.value)return;if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};if(!wzState.bgQ.customVocation['${cvField}'])wzState.bgQ.customVocation['${cvField}']=[];if(!wzState.bgQ.customVocation['${cvField}'].includes(s.value)){wzState.bgQ.customVocation['${cvField}'].push(s.value);}wzRefreshVocModal(wzState._vocModalSection);s.value=''})(this)"
      style="width:100%;padding:7px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">
      <option value="">+ Add…</option>${available.map(o=>`<option value="${o}">${o}</option>`).join('')}
    </select>`;
  } else {
    h += `<div style="font-size:11px;color:var(--ink-3);font-style:italic;">Maximum reached.</div>`;
  }
  h += '</div>';
  return h;
}

// ── Section 1: Identity & Role ──────────────────────────────────────
function _wzVocIdentityModal() {
  wzState._vocModalSection = 'voc-identity';
  const cv = wzState.bgQ?.customVocation || {};
  const vq = cv.answers || {};

  let h = '';

  // Vocation name
  h += _vzField('What do you call this vocation?',
    `<input type="text" value="${(cv.name||'').replace(/"/g,'&quot;')}" placeholder="e.g. Hedge Surgeon, River Pirate, Court Spy…"
      oninput="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.name=this.value;"
      style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">`,
    'Give it a name that captures what this person did for a living.');

  // How was the work performed?
  h += _vzSelect('workStyle', 'How was the work performed?', [
    {v:'alone', l:'Alone — independent, self-reliant'},
    {v:'small-group', l:'Small group — a crew, cell, or partnership'},
    {v:'institution', l:'Institution — guild, temple, military, court'},
    {v:'itinerant', l:'Itinerant — travelling, no fixed base'},
  ], 'This shapes the contacts and organisation of the vocation.');

  // Physical or intellectual?
  h += _vzField('Was the work primarily physical or intellectual?',
    _vzTileSelect('workNature', [
      {v:'physical', l:'Physical'},
      {v:'intellectual', l:'Intellectual'},
      {v:'both', l:'Both equally'},
      {v:'social', l:'Social — people & persuasion'},
    ]), 'This helps determine which attributes benefit most.');

  // Combat role
  h += _vzField('What was the combat style, if any?',
    _vzTileSelect('combatStyle', [
      {v:'warrior', l:'Frontline fighter'},
      {v:'skirmisher', l:'Skirmisher / ranged'},
      {v:'defender', l:'Defender / guardian'},
      {v:'caster', l:'Spellcaster'},
      {v:'support', l:'Support / healer'},
      {v:'none', l:'Not a fighter'},
    ], true), 'Leave blank if combat was not a part of the work.');

  // Does this vocation involve magic?
  h += _vzYesNo('isMagic', 'Did this vocation involve arcane or magical practice?',
    'Even minor dabbling counts — hedge magic, folk remedies, alchemical work.');

  // Attribute that best fits
  const ATTR_DEFS = typeof WZ_ATTR_DEFS !== 'undefined' ? WZ_ATTR_DEFS :
    [{key:'str',label:'Strength'},{key:'agi',label:'Agility'},{key:'con',label:'Constitution'},{key:'int',label:'Intelligence'},{key:'wil',label:'Willpower'},{key:'cha',label:'Charisma'}];

  // Only grant an attribute bonus if the vocation places someone above the general population
  h += _vzYesNo('vocElite', 'Did this vocation make you exceptional — measurably above most people — in a physical or mental capacity?',
    'A blacksmith is strong, but not unusually so. A tournament champion, elite soldier, or master scholar would be. Only choose Yes if the work demanded and built genuine excellence beyond the common person.');

  if (vq.vocElite === 'yes') {
    h += _vzField('Which capacity did the work push to its limit? (+1 attribute)',
      (() => {
        const val = cv.attrKey;
        let ab = '<div style="display:flex;gap:6px;flex-wrap:wrap;">';
        ab += `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.attrKey='';wzRefreshVocModal(wzState._vocModalSection);"
          style="padding:7px 14px;font-family:Cinzel,serif;font-size:11px;border-radius:5px;cursor:pointer;border:1px solid ${!val?'var(--gold)':'var(--parch-shadow)'};background:${!val?'rgba(200,150,44,0.15)':'transparent'};color:${!val?'var(--gold)':'var(--ink-2)'};">None</button>`;
        ATTR_DEFS.forEach(a => {
          const active = val === a.key;
          ab += `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.attrKey='${a.key}';wzRefreshVocModal(wzState._vocModalSection);"
            style="padding:7px 14px;font-family:Cinzel,serif;font-size:11px;border-radius:5px;cursor:pointer;border:1px solid ${active?'var(--gold)':'var(--parch-shadow)'};background:${active?'rgba(200,150,44,0.15)':'transparent'};color:${active?'var(--gold)':'var(--ink-2)'};">+1 ${a.label}</button>`;
        });
        ab += '</div>';
        return ab;
      })(), 'This reflects a genuine edge — not just practice, but mastery that sets you apart from peers in the same trade.');
  } else if (vq.vocElite === 'no') {
    // Clear any previously set attr bonus if they changed their answer
    if (cv.attrKey) {
      if (!wzState.bgQ.customVocation) wzState.bgQ.customVocation = {};
      wzState.bgQ.customVocation.attrKey = '';
    }
    h += '<div style="font-size:11px;color:var(--ink-3);font-style:italic;padding:8px 12px;border-radius:6px;border:1px solid var(--parch-shadow);margin-bottom:14px;">No attribute bonus — this vocation builds skills and knowledge, not exceptional natural ability.</div>';
  }

  // Apply identity answers to customVocation on close
  // Vocation description free text
  const vocDescVal = (cv.answers?.vocDesc || '').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  h += _vzField('Describe your vocation <span style="font-weight:400;text-transform:none;letter-spacing:0;">(optional — appears in your backstory)</span>',
    `<textarea id="wz-voc-desc"
       placeholder="In your own words, describe what this vocation entailed — the daily work, the dangers, the people, the code of conduct…"
       oninput="if(!wzState.bgQ.customVocation.answers)wzState.bgQ.customVocation.answers={};wzState.bgQ.customVocation.answers.vocDesc=this.value;"
       onblur="if(!wzState.bgQ.customVocation.answers)wzState.bgQ.customVocation.answers={};wzState.bgQ.customVocation.answers.vocDesc=this.value;"
       style="width:100%;min-height:100px;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;font-family:'IM Fell English',Georgia,serif;line-height:1.6;resize:vertical;"
     >${vocDescVal}</textarea>`
  );

  h += `<div style="font-size:11px;color:var(--ink-3);font-style:italic;padding:10px 12px;background:rgba(200,150,44,0.05);border-radius:6px;border:1px solid rgba(200,150,44,0.2);">
    Your answers here define the flavour of the vocation. The next sections set the mechanical grants.
  </div>`;

  return h;
}

// ── Section 2: Skills & Proficiencies ──────────────────────────────
function _wzVocSkillsModal() {
  wzState._vocModalSection = 'voc-skills';
  const cv = wzState.bgQ?.customVocation || {};
  const vq = cv.answers || {};

  const SKILL_ALL    = typeof SKILL_PRESETS !== 'undefined' ? SKILL_PRESETS.map(s => s.name) : [];
  const WEAPON_NAMES = typeof WEAPON_LIBRARY !== 'undefined' ? WEAPON_LIBRARY.map(w => w.name) : [];
  const ARMOUR_KEYS  = [
    {v:'light',l:'Light Armour'},{v:'medium',l:'Medium Armour'},
    {v:'heavy', l:'Heavy Armour'},{v:'shield',l:'Shields'},
  ];
  const LANG_LIST = ['Elvish','Dwarvish','Orcish','Halfling','Gnomish','Draconic','Infernal',
    'Celestial','Sylvan','Abyssal','Primordial','Undercommon','Giant','Goblin',
    'Thieves Cant','Sign Language','Ancient Elvish','Old Imperial'];

  let h = `<div style="font-size:12px;color:var(--ink-2);margin-bottom:14px;padding:10px 12px;
    background:rgba(200,150,44,0.05);border-radius:6px;border:1px solid rgba(200,150,44,0.2);">
    Answer each question — these grants are free and do not cost Character Points.
  </div>`;

  // ── Q1: Did the work demand physical strength or combat? ───────────────
  h += _vzYesNo('vocPhysical', 'Did the vocation demand physical strength or involve combat?',
    'This determines whether weapon and armour training is expected.');

  if (vq.vocPhysical === 'yes') {
    // Free weapon choice allowance (player picks later on the Weapons tab)
    h += _vzField('Free weapon proficiency choices',
      (() => {
        const wcount = cv.freeWeaponCount || 0;
        let wh = '<div style="font-size:11px;color:var(--ink-3);margin-bottom:8px;">How many weapons can the character choose freely? These appear as pick slots on the Weapons tab.</div>';
        wh += '<div style="display:flex;gap:5px;">';
        [1, 2, 3].forEach(v => {
          const active = wcount === v;
          wh += `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.freeWeaponCount=${v};wzRefreshVocModal(wzState._vocModalSection);"
            style="width:44px;height:44px;border:1px solid ${active?'var(--gold)':'var(--parch-shadow)'};border-radius:6px;background:${active?'rgba(200,150,44,0.15)':'transparent'};color:${active?'var(--gold)':'var(--ink-2)'};cursor:pointer;font-family:Cinzel,serif;font-size:16px;font-weight:700;">${v}</button>`;
        });
        if (wcount > 0) {
          wh += `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.freeWeaponCount=0;wzRefreshVocModal(wzState._vocModalSection);"
            style="padding:0 10px;height:44px;border:1px solid var(--rubric);border-radius:6px;background:transparent;color:var(--rubric);cursor:pointer;font-size:11px;font-family:Cinzel,serif;">Clear</button>`;
        }
        wh += `<span style="align-self:center;margin-left:8px;font-size:12px;color:var(--ink-3);">${wcount > 0 ? 'Player picks ' + wcount + ' weapon' + (wcount>1?'s':'') + ' on the Weapons tab' : 'No free weapon choices'}</span>`;
        wh += '</div>';
        return wh;
      })(),
      null);

    // Armour proficiency
    h += _vzField('Armour worn on the job',
      (() => {
        const cur = cv.armourGrants || [];
        const chip = (k, i) => {
          const lbl = ARMOUR_KEYS.find(a => a.v === k)?.l || k;
          return `<span style="display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:1px solid var(--lapis);border-radius:20px;font-size:11px;color:var(--lapis);">${lbl}<button onclick="wzState.bgQ.customVocation.armourGrants.splice(${i},1);wzRefreshVocModal(wzState._vocModalSection);" style="background:none;border:none;color:var(--ink-3);cursor:pointer;font-size:13px;line-height:1;padding:0 0 0 2px;">&times;</button></span>`;
        };
        let arh = `<div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px;min-height:24px;">${cur.length ? cur.map((k,i)=>chip(k,i)).join('') : '<span style="font-size:11px;color:var(--ink-3);">None</span>'}</div>`;
        arh += `<div style="display:flex;gap:5px;flex-wrap:wrap;">`;
        ARMOUR_KEYS.filter(a => !cur.includes(a.v)).forEach(a => {
          arh += `<button onclick="if(!wzState.bgQ.customVocation.armourGrants)wzState.bgQ.customVocation.armourGrants=[];wzState.bgQ.customVocation.armourGrants.push('${a.v}');wzRefreshVocModal(wzState._vocModalSection);" style="padding:5px 10px;font-size:11px;border:1px solid var(--parch-shadow);border-radius:4px;background:var(--parch-0);color:var(--ink-2);cursor:pointer;">+ ${a.l}</button>`;
        });
        arh += '</div>';
        return arh;
      })(),
      'Only armour actively worn and trained in — not ceremonial or occasional.');
  } else if (vq.vocPhysical === 'no') {
    h += '<div style="font-size:11px;color:var(--ink-3);padding:8px 12px;border:1px solid var(--parch-shadow);border-radius:6px;margin-bottom:14px;">No weapon or armour training granted — this vocation was not a martial one.</div>';
  }

  // ── Q2: Were specific physical skills required? ────────────────────────
  h += _vzYesNo('vocHasSkills', 'Did the work require trained skills — climbing, persuasion, healing, etc?',
    'Practical knowledge the vocation developed through regular use.');

  if (vq.vocHasSkills === 'yes') {
    h += _vzMultiChip('skills', SKILL_ALL,
      'Skills this vocation trained (Basic, up to 4)',
      'Select skills that were a regular, necessary part of the work.',
      4, 'var(--viridian)');
  }

  // ── Q3: Did the trade require speaking other languages? ────────────────
  h += _vzYesNo('vocHasLangs', 'Did the work require speaking languages other than Common?',
    'Trade routes, foreign clients, ancient texts, or overseas travel.');

  if (vq.vocHasLangs === 'yes') {
    h += _vzMultiChip('languages', LANG_LIST,
      'Languages required by the vocation (free, up to 2)',
      'Only languages the vocation genuinely needed — not ones learned out of personal interest.',
      2, 'var(--lapis)');

    // Free language allowance for the Skills tab
    h += _vzField('Extra language allowance',
      (() => {
        const count = cv.freeLanguageCount || 0;
        let fh = '<div style="font-size:11px;color:var(--ink-3);margin-bottom:8px;">Grant the character additional languages they can choose freely on the Skills & Languages tab (up to 2).</div>';
        fh += '<div style="display:flex;gap:5px;">';
        [1,2].forEach(v => {
          const active = count === v;
          fh += `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.freeLanguageCount=${v};wzRefreshVocModal(wzState._vocModalSection);"
            style="width:44px;height:44px;border:1px solid ${active?'var(--gold)':'var(--parch-shadow)'};border-radius:6px;background:${active?'rgba(200,150,44,0.15)':'transparent'};color:${active?'var(--gold)':'var(--ink-2)'};cursor:pointer;font-family:Cinzel,serif;font-size:16px;font-weight:700;">${v}</button>`;
        });
        fh += `<span style="align-self:center;margin-left:8px;font-size:12px;color:var(--ink-3);">${count > 0 ? 'Player picks ' + count + ' language' + (count>1?'s':'') + ' on the Languages tab' : 'No extra language choices'}</span>`;
        fh += '</div>';
        return fh;
      })(),
      null);
  }

  return h;
}

// ── Section 3: Magic & Arcane ───────────────────────────────────────
function _wzVocMagicModal() {
  wzState._vocModalSection = 'voc-magic';
  const cv = wzState.bgQ?.customVocation || {};
  const vq = cv.answers || {};
  const isMagic = vq.isMagic === 'yes';

  let h = '';

  if (!isMagic) {
    h += `<div style="padding:16px;text-align:center;color:var(--ink-3);font-style:italic;border:1px solid var(--parch-shadow);border-radius:8px;margin-bottom:14px;">
      You indicated this vocation did not involve magic.<br>
      <button onclick="if(!wzState.bgQ.customVocation.answers)wzState.bgQ.customVocation.answers={};wzState.bgQ.customVocation.answers.isMagic='yes';wzRefreshVocModal('voc-magic');" style="margin-top:10px;padding:6px 14px;font-family:Cinzel,serif;font-size:11px;border:1px solid var(--gold);border-radius:4px;background:transparent;color:var(--gold);cursor:pointer;">
        ✦ It did involve magic — reconsider
      </button>
    </div>`;
  }

  h += `<div style="font-size:12px;color:var(--ink-2);margin-bottom:14px;padding:10px 12px;background:rgba(200,150,44,0.05);border-radius:6px;border:1px solid rgba(200,150,44,0.2);">
    All magic grants are free from this vocation. Combined Spell Power + Mana Regen cannot exceed +2 total.
  </div>`;

  // Spell Power
  const sp = cv.spellpower || 0;
  const mr = cv.manaregen || 0;
  const magicTotal = sp + mr;

  h += _vzField('Spell Power (max +2 combined with Mana Regen)',
    (() => {
      let sh = '<div style="display:flex;gap:5px;">';
      [0,1,2].forEach(v => {
        const wouldTotal = v + mr;
        const active = sp === v;
        const disabled = wouldTotal > 2;
        sh += `<button onclick="${disabled?'':'if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.spellpower=${v};wzRefreshVocModal(wzState._vocModalSection);'}"
          style="width:44px;height:44px;border:1px solid ${active?'var(--gold)':'var(--parch-shadow)'};border-radius:6px;background:${active?'rgba(200,150,44,0.15)':'transparent'};color:${active?'var(--gold)':disabled?'var(--ink-4)':'var(--ink-2)'};cursor:${disabled?'not-allowed':'pointer'};font-family:Cinzel,serif;font-size:16px;font-weight:700;opacity:${disabled?'0.35':'1'};">+${v}</button>`;
      });
      sh += `<span style="align-self:center;margin-left:8px;font-size:12px;color:var(--ink-3);">${sp > 0 ? 'Adds to spell attack rolls and DC' : 'No spell power'}</span>`;
      sh += '</div>';
      return sh;
    })(),
    'How potent were spells cast through this vocation?');

  // Mana Regen
  h += _vzField('Mana Regen (max +2 combined with Spell Power)',
    (() => {
      let mh = '<div style="display:flex;gap:5px;">';
      [0,1,2].forEach(v => {
        const wouldTotal = sp + v;
        const active = mr === v;
        const disabled = wouldTotal > 2;
        mh += `<button onclick="${disabled?'':'if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.manaregen=${v};wzRefreshVocModal(wzState._vocModalSection);'}"
          style="width:44px;height:44px;border:1px solid ${active?'var(--gold)':'var(--parch-shadow)'};border-radius:6px;background:${active?'rgba(200,150,44,0.15)':'transparent'};color:${active?'var(--gold)':disabled?'var(--ink-4)':'var(--ink-2)'};cursor:${disabled?'not-allowed':'pointer'};font-family:Cinzel,serif;font-size:16px;font-weight:700;opacity:${disabled?'0.35':'1'};">+${v}</button>`;
      });
      mh += `<span style="align-self:center;margin-left:8px;font-size:12px;color:var(--ink-3);">${mr > 0 ? 'Mana recovered per turn' : 'No mana regen'}</span>`;
      mh += '</div>';
      return mh;
    })(),
    'Did the work involve sustained magical effort?');

  // Arcane Sense
  const arc = cv.arcane || 0;
  h += _vzField('Arcane Sense (max +2)',
    (() => {
      let ah = '<div style="display:flex;gap:5px;">';
      [0,1,2].forEach(v => {
        const active = arc === v;
        ah += `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.arcane=${v};wzRefreshVocModal(wzState._vocModalSection);"
          style="width:44px;height:44px;border:1px solid ${active?'var(--gold)':'var(--parch-shadow)'};border-radius:6px;background:${active?'rgba(200,150,44,0.15)':'transparent'};color:${active?'var(--gold)':'var(--ink-2)'};cursor:pointer;font-family:Cinzel,serif;font-size:16px;font-weight:700;">${v > 0 ? '+'+v : '0'}</button>`;
      });
      ah += `<span style="align-self:center;margin-left:8px;font-size:12px;color:var(--ink-3);">Sensitivity to magical auras and phenomena</span>`;
      ah += '</div>';
      return ah;
    })(),
    'Could this vocation detect or attune to magical forces?');

  // Total Mana Bonus
  const tm = cv.totalMana || 0;
  h += _vzField('Bonus Mana Pool (max +5)',
    (() => {
      let tmh = '<div style="display:flex;gap:5px;flex-wrap:wrap;">';
      [0,1,2,3,4,5].forEach(v => {
        const active = tm === v;
        tmh += `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.totalMana=${v};wzRefreshVocModal(wzState._vocModalSection);"
          style="width:44px;height:44px;border:1px solid ${active?'var(--gold)':'var(--parch-shadow)'};border-radius:6px;background:${active?'rgba(200,150,44,0.15)':'transparent'};color:${active?'var(--gold)':'var(--ink-2)'};cursor:pointer;font-family:Cinzel,serif;font-size:15px;font-weight:700;">${v > 0 ? '+'+v : '0'}</button>`;
      });
      tmh += `<span style="align-self:center;margin-left:8px;font-size:12px;color:var(--ink-3);">Added to total mana pool</span>`;
      tmh += '</div>';
      return tmh;
    })(),
    'Did the vocation expand the character\'s raw magical reserves?');

  // Free spells
  const fsc = cv.freeSpellCount || 0;
  h += _vzField('Free Spells (chosen on the Magic tab)',
    (() => {
      let fsh = '<div style="display:flex;gap:5px;align-items:center;">';
      [0,1,2,3].forEach(v => {
        const active = fsc === v;
        fsh += `<button onclick="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.freeSpellCount=${v};wzRefreshVocModal(wzState._vocModalSection);"
          style="width:52px;height:52px;border:1px solid ${active?'var(--gold)':'var(--parch-shadow)'};border-radius:6px;background:${active?'rgba(200,150,44,0.15)':'transparent'};color:${active?'var(--gold)':'var(--ink-2)'};cursor:pointer;font-family:Cinzel,serif;font-size:18px;font-weight:700;">${v}</button>`;
      });
      fsh += `<span style="margin-left:8px;font-size:12px;color:var(--ink-3);">${fsc > 0 ? 'Player picks ' + fsc + ' spell' + (fsc>1?'s':'') + ' at no CP cost' : 'No free spells'}</span>`;
      fsh += '</div>';
      return fsh;
    })(),
    'Vocations steeped in magic may grant spells as part of training.');

  return h;
}

// ── Section 4: Starting Wealth ──────────────────────────────────────
function _wzVocWealthModal() {
  wzState._vocModalSection = 'voc-wealth';
  const cv = wzState.bgQ?.customVocation || {};
  const vq = cv.answers || {};

  let h = '';

  // How well-paid was the work?
  h += _vzSelect('vocPayGrade', 'How well did this vocation pay?', [
    {v:'destitute',  l:'Destitute — barely surviving (1 gp)'},
    {v:'poor',       l:'Poor — scraping by (5 gp)'},
    {v:'working',    l:'Working — honest wages (15 gp)'},
    {v:'comfortable',l:'Comfortable — skilled trade (30 gp)'},
    {v:'wealthy',    l:'Wealthy — specialist or senior role (60 gp)'},
    {v:'affluent',   l:'Affluent — lucrative profession (100 gp)'},
    {v:'noble',      l:'Noble-tier — extremely well-compensated (200 gp)'},
  ], 'This sets the default starting gold from this vocation.');

  // Apply the pay grade automatically to cv.startingWealth
  const PAY = {destitute:1,poor:5,working:15,comfortable:30,wealthy:60,affluent:100,noble:200};
  const payGrade = vq.vocPayGrade;
  if (payGrade && PAY[payGrade] != null) {
    if (!wzState.bgQ.customVocation) wzState.bgQ.customVocation = {};
    wzState.bgQ.customVocation.startingWealth = PAY[payGrade];
  }

  // Was equipment part of the deal?
  h += _vzYesNo('vocEquipProvided', 'Was equipment or kit provided by the job?',
    'Soldiers, guard captains, and guild craftsmen often received their tools as part of the role.');

  if (vq.vocEquipProvided === 'yes') {
    h += _vzField('What was provided?',
      `<input type="text" value="${(vq.vocEquipDesc||'').replace(/"/g,'&quot;')}" placeholder="e.g. Tools of the trade, uniform, standard weapon…"
        oninput="if(!wzState.bgQ.customVocation.answers)wzState.bgQ.customVocation.answers={};wzState.bgQ.customVocation.answers.vocEquipDesc=this.value;"
        style="width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">`,
      'This becomes narrative detail on the character sheet.');
  }

  // Override wealth
  h += _vzField('Or set a precise amount (overrides selection above)',
    `<div style="display:flex;align-items:center;gap:8px;">
      <input type="number" min="0" max="500" value="${cv.startingWealth != null ? cv.startingWealth : ''}" placeholder="Leave blank to use grade above"
        oninput="if(!wzState.bgQ.customVocation)wzState.bgQ.customVocation={};wzState.bgQ.customVocation.startingWealth=this.value===''?null:Math.max(0,parseInt(this.value)||0);"
        style="width:100px;padding:8px 10px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);color:var(--ink);font-size:13px;">
      <span style="font-family:Cinzel,serif;font-size:13px;color:var(--ink-2);">gp</span>
    </div>`,
    'Set an exact gold amount if the pay grade doesn\'t fit.');

  // Debts or obligations
  h += _vzYesNo('vocDebts', 'Did the work leave any financial obligations or debts?',
    'Guild dues, loans for equipment, obligations to a patron.');

  if (vq.vocDebts === 'yes') {
    h += _vzText('vocDebtDesc', 'Describe the obligation',
      'e.g. Owes 50 gp to the Blacksmiths Guild, patron expects favours in return…');
  }

  // Current wealth display
  const currentWealth = cv.startingWealth != null ? cv.startingWealth : (payGrade ? PAY[payGrade] || 0 : 0);
  h += `<div style="margin-top:16px;padding:12px 16px;border:1px solid var(--gold);border-radius:8px;background:rgba(200,150,44,0.06);display:flex;align-items:center;gap:12px;">
    <span style="font-size:24px;">⚖</span>
    <div>
      <div style="font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--ink-3);">Starting Gold from Vocation</div>
      <div style="font-family:Cinzel,serif;font-size:22px;font-weight:900;color:var(--gold);">${currentWealth} <span style="font-size:14px;font-weight:400;color:var(--ink-3);">gp</span></div>
    </div>
  </div>`;

  return h;
}

// ══════════════════════════════════════════════════════════════════
// BACKSTORY GENERATOR
// Three templates: Chronicle, Shadow, Wanderer
// Each weaves together the bgQ answers into a cohesive paragraph.
// ══════════════════════════════════════════════════════════════════


// Trait phrase system — returns an object with:
//   noun: plain noun ("honour", "recklessness")
//   virtue: phrase for virtue/temperament context ("a strong sense of honour")
//   flaw: phrase for flaw context ("a tendency toward recklessness")
//   drive: phrase for drive context ("a hunger for knowledge")  [null if trait isn't really a drive]
// Falls back to noun if specific form is absent.
function wzTraitPhrases(name) {
  const MAP = {
    // ── Virtues ──────────────────────────────────────────────────
    'Brave':              { noun:'bravery',      virtue:'a readiness to face danger that most people lacked',           flaw:null },
    'Honest':             { noun:'honesty',       virtue:'an honesty that could be inconvenient as often as it was admirable', flaw:null },
    'Compassionate':      { noun:'compassion',    virtue:'a deep compassion for others',                                 flaw:null },
    'Honourable':         { noun:'honour',        virtue:'a personal code of honour that was rarely compromised',        flaw:null },
    'Generous':           { noun:'generosity',    virtue:'a generosity that occasionally outpaced good sense',           flaw:null },
    'Loyal':              { noun:'loyalty',       virtue:'a loyalty to those they called their own',                     flaw:null },
    'Patient':            { noun:'patience',      virtue:'a patience that served them well where others had long since given up', flaw:null },
    'Humble':             { noun:'humility',      virtue:'a genuine humility — rare in those of their ability',         flaw:null },
    // ── Flaws ────────────────────────────────────────────────────
    'Hot-Headed':         { noun:'a hot temper',  virtue:null, flaw:'a temper that got ahead of good judgement more than once' },
    'Greedy':             { noun:'greed',         virtue:null, flaw:'a greed that made generosity harder than it should have been' },
    'Cowardly':           { noun:'cowardice',     virtue:null, flaw:'a tendency to avoid danger that had cost them on more than one occasion' },
    'Arrogant':           { noun:'arrogance',     virtue:null, flaw:'an arrogance that made it difficult to accept being wrong' },
    'Vengeful':           { noun:'a vengeful streak', virtue:null, flaw:'a vengefulness that could hold a grudge long past the point of usefulness' },
    'Reckless':           { noun:'recklessness',  virtue:null, flaw:'a recklessness that made caution feel like cowardice' },
    'Distrustful':        { noun:'distrust',      virtue:null, flaw:'a distrust of others that made genuine closeness difficult' },
    'Addictive':          { noun:'a particular vice', virtue:null, flaw:'a susceptibility to certain vices that could not always be held in check' },
    'Compulsive Liar':    { noun:'a habit of lying', virtue:null, flaw:'a compulsion to deceive even when the truth would have served just as well' },
    'Cruel':              { noun:'cruelty',       virtue:null, flaw:'a cruelty that surfaced when the restraints were off' },
    'Jealous':            { noun:'jealousy',      virtue:null, flaw:'a jealousy that made other people\'s success difficult to witness without resentment' },
    'Gullible':           { noun:'gullibility',   virtue:null, flaw:'a willingness to believe almost anything they were told' },
    'Phobia':             { noun:'a deep fear',   virtue:null, flaw:'an irrational fear that had the power to stop them completely' },
    'Oath-Bound':         { noun:'a binding oath', virtue:null, flaw:'an obligation they could not break without cost' },
    'Wanted':             { noun:'a price on their head', virtue:null, flaw:'enemies with long memories and longer reaches' },
    'Frail':              { noun:'a fragile constitution', virtue:null, flaw:'a constitution that did not take punishment well' },
    'Slow Learner':       { noun:'a slow mind for new things', virtue:null, flaw:'a mind that took longer than most to absorb new knowledge' },
    'Clumsy':             { noun:'clumsiness',    virtue:null, flaw:'a physical clumsiness that could not always be concealed' },
    'Absent-Minded':      { noun:'a wandering mind', virtue:null, flaw:'a tendency to lose track of details at inconvenient moments' },
    'Loud':               { noun:'a lack of subtlety', virtue:null, flaw:'a difficulty with silence and discretion' },
    'Squeamish':          { noun:'squeamishness', virtue:null, flaw:'a squeamishness that certain professions did not accommodate' },
    'Trusting':           { noun:'misplaced trust', virtue:null, flaw:'a trust in others that was not always deserved' },
    'Unlucky':            { noun:'bad luck',      virtue:null, flaw:'a tendency to find themselves on the wrong side of fortune' },
    'Cursed':             { noun:'an old curse',  virtue:null, flaw:'something following them — a curse, an ill star, an enemy they could not name' },
    // ── Temperaments ─────────────────────────────────────────────
    'Charismatic':        { noun:'charm',         virtue:'a natural charm that made people want to listen',              flaw:null },
    'Stoic':              { noun:'stoicism',      virtue:'a stoicism that rarely let anything show on the surface',      flaw:null },
    'Optimistic':         { noun:'optimism',      virtue:'an optimism that was difficult to entirely extinguish',        flaw:null },
    'Melancholic':        { noun:'melancholy',    virtue:'a deep and abiding melancholy that coloured everything',       flaw:'a melancholy that was difficult to shift' },
    'Cunning':            { noun:'cunning',       virtue:'a cunning that saw angles others missed',                      flaw:null },
    'Impulsive':          { noun:'impulsiveness', virtue:null, flaw:'an impulsiveness that meant decisions were made before they were fully thought through' },
    'Intimidating':       { noun:'an intimidating presence', virtue:'a presence that unsettled people before a word was spoken', flaw:null },
    'Charming':           { noun:'charm',         virtue:'a warmth and ease that put others at their comfort',           flaw:null },
    'Cold':               { noun:'emotional distance', virtue:'a detachment that allowed clear thinking where others grew clouded', flaw:'a coldness that made real closeness difficult' },
    'Jovial':             { noun:'a good humour', virtue:'a lightness and good humour that others found hard to resist', flaw:null },
    // ── Drives ───────────────────────────────────────────────────
    'Ambitious':          { noun:'ambition',      virtue:null, drive:'a hunger for advancement and the kind of standing that others simply accepted they would never have' },
    'Curious':            { noun:'curiosity',     virtue:null, drive:'a curiosity that had to understand the world — or at least the parts of it that resisted easy explanation' },
    'Protective':         { noun:'a protective instinct', virtue:null, drive:'a need to stand between those who could not protect themselves and whatever was coming for them' },
    'Devout':             { noun:'faith',         virtue:null, drive:'a faith that had not broken despite considerable pressure' },
    'Rebellious':         { noun:'a defiant streak', virtue:null, drive:'a refusal to accept authority simply because it called itself authority' },
    'Scholarly':          { noun:'a scholarly bent', virtue:null, drive:'a commitment to learning that treated ignorance as the only real enemy' },
    'Glory-Seeker':       { noun:'a hunger for glory', virtue:null, drive:'a need to be known — to do something that would outlast them' },
    'Survivor':           { noun:'a survival instinct', virtue:null, drive:'a stubborn refusal to be extinguished, whatever the circumstances' },
    // ── Quirks ───────────────────────────────────────────────────
    'Lucky':              { noun:'an uncommon luck', virtue:'a luck that seemed unlikely given everything else',         flaw:null },
    'Superstitious':      { noun:'superstition',  virtue:null, flaw:'a superstition that made certain decisions more complicated than they needed to be' },
    'Silver Tongue':      { noun:'a gifted tongue', virtue:'a talent for saying precisely what a situation needed to hear', flaw:null },
    'Paranoid':           { noun:'paranoia',      virtue:null, flaw:'a paranoia that found enemies where there were only strangers' },
    'Photographic Memory':{ noun:'an exceptional memory', virtue:'a memory that held everything it had ever taken in',  flaw:null },
    'Insomniac':          { noun:'sleeplessness', virtue:null, flaw:'a difficulty with sleep that left the nights long and the mornings hard' },
    'Animal Affinity':    { noun:'an ease with animals', virtue:'a calmness around animals that they rarely showed around people', flaw:null },
    'Sixth Sense':        { noun:'an instinct for danger', virtue:'a sixth sense for trouble — the kind that woke them before the sound arrived', flaw:null },
    'Kleptomaniac':       { noun:'a compulsion to take things', virtue:null, flaw:'an inability to resist pocketing small objects that did not belong to them' },
    'Dramatic':           { noun:'a flair for drama', virtue:'a flair for the dramatic that could be both a gift and an embarrassment', flaw:null },
  };
  return MAP[name] || { noun: name.toLowerCase(), virtue: name.toLowerCase(), flaw: name.toLowerCase(), drive: null };
}

// Legacy shim — used in a few places that expect a plain string
function wzNormaliseTrait(name) {
  return wzTraitPhrases(name).noun;
}
// ── Background dot-point summary ──────────────────────────────────────
// Compiles all bgQ answers into a structured bullet-point summary
// that can be copied to the Notes section of the character sheet.

function wzGenerateBackstorySummary() {
  const q  = wzState.bgQ || {};
  const cv = q.customVocation || {};
  const lines = [];

  // ── Identity ─────────────────────────────────────────────────
  const charName = (wzState.name || document.getElementById('wz-name')?.value || '').trim();
  if (charName) lines.push('Name: ' + charName);

  const voc = q.vocation === '__custom__'
    ? (cv.name || q.vocationCustom || null)
    : (q.vocation || null);
  if (voc) lines.push('Vocation: ' + voc);

  // ── Family ───────────────────────────────────────────────────
  lines.push('');
  lines.push('— Family & Upbringing —');

  if (q.knewParents === 'no') {
    if (q.hadGuardian === 'yes' && q.guardianName) {
      lines.push('Parents: Unknown — raised by ' + q.guardianName + (q.guardianAlive === false ? ' (deceased)' : ''));
    } else {
      lines.push('Parents: Unknown — no guardian');
    }
  } else if (q.knewParents === 'yes') {
    if (q.fatherName) {
      let f = 'Father: ' + q.fatherName;
      if (q.fatherJob) f += ', ' + q.fatherJob;
      if (q.fatherAlive === false) f += ' (deceased)';
      lines.push(f);
    }
    if (q.motherName) {
      let m = 'Mother: ' + q.motherName;
      if (q.motherJob) m += ', ' + q.motherJob;
      if (q.motherAlive === false) m += ' (deceased)';
      lines.push(m);
    }
  }

  if (q.familyStatus) {
    const STATUS_LABELS = {
      destitute:'Destitute', poor:'Poor', working:'Working class',
      middling:'Middling', comfortable:'Comfortable', wealthy:'Wealthy',
      noble:'Noble', oligarch:'Extremely wealthy'
    };
    lines.push('Family status: ' + (STATUS_LABELS[q.familyStatus] || q.familyStatus));
  }

  if (q.homeAtmo) lines.push('Home atmosphere: ' + q.homeAtmo);

  if (q.settlementType) {
    const shortType = q.settlementType.split(' — ')[0];
    let homeLine = 'Grew up in: ' + (q.settlementName ? q.settlementName + ' (' + shortType + ')' : shortType);
    lines.push(homeLine);
  }
  if (q.regionFeel) lines.push('Local character: ' + q.regionFeel);

  if (q.inherited) {
    const INH = { yes:'Full inheritance', split:'Partial inheritance (' + (q.inheritShare||50) + '%)', no:'No inheritance' };
    lines.push('Inheritance: ' + (INH[q.inherited] || q.inherited));
  }

  const heirlooms = q.heirloomItems || [];
  if (heirlooms.length) {
    heirlooms.forEach(h => {
      lines.push('Heirloom: ' + h.name + (h.desc ? ' — ' + h.desc : ''));
    });
  }

  if (q.hasSiblings === 'yes') {
    const sibs = q.siblings || [];
    const total = q.siblingCount || sibs.length || 1;
    if (sibs.length) {
      sibs.forEach(s => {
        lines.push('Sibling: ' + s.name + (s.alive === false ? ' (deceased)' : ''));
      });
    } else {
      lines.push('Siblings: ' + total);
    }
  }

  // ── Work ─────────────────────────────────────────────────────
  lines.push('');
  lines.push('— Working Life —');

  if (voc) lines.push('Vocation: ' + voc);
  if (q.howLearned) lines.push('How learned: ' + q.howLearned);

  const vocDesc = (cv.answers?.vocDesc || '').trim();
  if (vocDesc) lines.push('About the work: ' + vocDesc);

  if (q.hasGuild === 'yes' && q.guildName) lines.push('Organisation: ' + q.guildName);

  const contacts = q.workContacts || [];
  contacts.forEach(c => {
    if (c.name) {
      lines.push('Contact: ' + c.name + (c.role ? ' — ' + c.role : ''));
    }
  });

  // ── Custom vocation grants ────────────────────────────────────
  if (q.vocation === '__custom__' && cv) {
    if (cv.skills && cv.skills.length) lines.push('Vocation skills: ' + cv.skills.join(', '));
    if (cv.languages && cv.languages.length) lines.push('Vocation languages: ' + cv.languages.join(', '));
    if (cv.freeWeaponCount && cv.freeWeaponCount > 0) lines.push('Free weapon choices: ' + cv.freeWeaponCount + ' (chosen on Weapons tab)');
    if (cv.armourGrants && cv.armourGrants.length) lines.push('Armour proficiencies: ' + cv.armourGrants.join(', '));
    if (cv.startingWealth != null) lines.push('Starting gold: ' + cv.startingWealth + ' gp');
  }

  // ── Persona ───────────────────────────────────────────────────
  lines.push('');
  lines.push('— Persona —');

  const allTraits = q.personaTraits && q.personaTraits.length
    ? q.personaTraits
    : ['pVirtue','pFlaw','pTemper','pDrive','pQuirk']
        .filter(k => q[k])
        .map(k => ({ name: q[k], cat: k.replace('p','') }));

  if (allTraits.length) {
    allTraits.forEach(t => {
      lines.push(t.cat + ': ' + t.name);
    });
  }

  const moments = q.definedMoments || [];
  if (moments.length) {
    lines.push('');
    lines.push('Defining moments:');
    moments.forEach(m => {
      const label = m.label || '';
      const detail = (m.detail || '').trim();
      const desc = (m.desc || '').trim();
      // Prefer player-written detail, then the standard description
      const text = detail || desc;
      if (text) {
        lines.push('  • ' + label + ' — ' + text);
      } else {
        lines.push('  • ' + label);
      }
    });
  }

  // ── Hometown ─────────────────────────────────────────────
  if (q.settlementType || q.settlementName) {
    lines.push('');
    lines.push('— Hometown —');
    if (q.settlementName) lines.push('Settlement: ' + q.settlementName);
    if (q.settlementType) lines.push('Type: ' + q.settlementType.split(' — ')[0]);
    if (q.regionFeel) lines.push('Character: ' + q.regionFeel);
  }

  // ── Adventure ────────────────────────────────────────────
  const _advLabel = (key) => {
    const v = q[key] || '';
    if (v === '__other__') return (q[key + 'Other'] || '').trim();
    return v.split(' — ')[0];
  };
  if (q.adventureCall || q.firstStep || q.adventureGoal || q.currentHome) {
    lines.push('');
    lines.push('— Call to Adventure —');
    if (q.adventureCall) lines.push('Why left: ' + _advLabel('adventureCall'));
    if (q.firstStep) lines.push('First step: ' + _advLabel('firstStep'));
    if (q.adventureFeeling) lines.push('Attitude: ' + _advLabel('adventureFeeling'));
    if (q.currentHome) {
      let home = _advLabel('currentHome');
      if (q.currentHomeName) home += ' (' + q.currentHomeName + ')';
      lines.push('Lives now: ' + home);
    }
    if (q.adventureGoal) lines.push('Goal: ' + q.adventureGoal.trim());
  }

  // ── Antagonists ─────────────────────────────────────────────
  const antagonists = q.antagonists || [];
  if (antagonists.length) {
    lines.push('');
    lines.push('— Antagonists —');
    antagonists.forEach(a => {
      if (!a.name) return;
      let line = a.name;
      if (a.type) line += ' (' + a.type + ')';
      if (a.reason) line += ' — ' + a.reason;
      lines.push(line);
      if (a.hook) lines.push('  Hook: ' + a.hook);
    });
  }

  return lines.join('\n');
}

// Build the summary box — shows dot-point preview with a copy-to-notes button
function wzBuildBackstoryBox(container) {
  if (!container) return;
  const summary = wzGenerateBackstorySummary();

  container.innerHTML =
    '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">' +
      '<div style="font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:var(--ink-3);">Background Summary</div>' +
      '<button onclick="wzCopyBackgroundToNotes()" style="padding:6px 14px;font-family:Cinzel,serif;font-size:10px;font-weight:700;letter-spacing:0.5px;border-radius:4px;cursor:pointer;border:1px solid var(--gold);background:rgba(200,150,44,0.08);color:var(--gold);">✦ Copy to Notes</button>' +
    '</div>' +
    '<div style="padding:10px 12px;border:1px solid var(--parch-shadow);border-radius:6px;background:var(--parch-0);max-height:260px;overflow-y:auto;">' +
      '<pre id="wz-backstory-preview" style="margin:0;font-family:Georgia,serif;font-size:12px;color:var(--ink);line-height:1.65;white-space:pre-wrap;word-break:break-word;">' +
        (summary || '<span style="color:var(--ink-3);font-style:italic;">Fill in your background to see a summary here.</span>') +
      '</pre>' +
    '</div>';
}

function wzRegenerateBackstory() {
  const box = document.getElementById('wz-backstory-box');
  if (box) wzBuildBackstoryBox(box);
}

// Copy background summary to the Notes section of the character sheet
// Stored in wzState.characterNotes so it's written to the sheet on finish
function wzCopyBackgroundToNotes() {
  const summary = wzGenerateBackstorySummary();
  // Store for use on character sheet
  wzState.characterNotes = summary;

  // If the sheet is already open (shouldn't be during wizard), write directly
  const notesTA = document.querySelector('#page-notes .notes-inp');
  if (notesTA) notesTA.value = summary;

  // Visual feedback
  const btn = document.querySelector('[onclick="wzCopyBackgroundToNotes()"]');
  if (btn) {
    const orig = btn.textContent;
    btn.textContent = '✦ Copied!';
    btn.style.background = 'rgba(61,106,72,0.15)';
    btn.style.borderColor = 'var(--viridian)';
    btn.style.color = 'var(--viridian)';
    setTimeout(() => {
      btn.textContent = orig;
      btn.style.background = 'rgba(200,150,44,0.08)';
      btn.style.borderColor = 'var(--gold)';
      btn.style.color = 'var(--gold)';
    }, 2000);
  }
}


// ══════════════════════════════════════════════════════════════════
// RANDOMISE ENTIRE BACKGROUND
// Fills all bgQ fields with plausible random selections, then
// regenerates the backstory.
// ══════════════════════════════════════════════════════════════════

function wzRandomiseBackground() {
  const pick  = arr => arr[Math.floor(Math.random() * arr.length)];
  const maybe = (chance, val) => Math.random() < chance ? val : undefined;
  const BG_NAMES = ['Peasant Farmer','Blacksmith','Apothecary','Merchant','Stable Hand','Scribe',
    'Sailor','Beggar','Hunter','Miner','Servant','Executioner','Knight','Man-at-Arms',
    'Hedge Wizard','Priest','Thief','Ranger','Berserker','Bard','Monk','Witch','Paladin',
    'Necromancer','Alchemist','Inquisitor','Outlaw','Courtier'];
  const HOW_LEARNED = ['Family tradition','Mentorship / apprenticeship','Self-taught',
    'Formal schooling or academy','Military training','Religious instruction',
    'Learned on the job','Stolen knowledge','Trial and error','Taught by a stranger'];
  const STATUSES = ['destitute','poor','working','middling','comfortable','wealthy'];
  const ATMOSPHERES = ['Warm and loving','Strict but fair','Rigidly disciplined','Cold and distant',
    'Chaotic and unpredictable','Neglectful','Abusive','Devoutly religious','Secretive',
    'Cheerful and boisterous','Melancholic','Isolated'];
  const JOBS = ['Farmer','Blacksmith','Merchant','Soldier','Sailor','Priest','Scribe',
    'Physician','Innkeeper','Hunter','Miner','Noble Lord/Lady','Craftsperson',
    'Fisherman','Beggar','Thief','Scholar','Guard','Midwife','Apothecary'];
  const CONTACT_ROLES = [
    'a former mentor whose methods they did not always agree with, but whose judgement they have come to trust',
    'an old colleague from the same trade — someone who knows what the work really looks like from the inside',
    'a merchant with a long memory and a network of connections that crosses more borders than it should',
    'a retired soldier who settled in the wrong town and made the best of it; reliable in a crisis',
    'an innkeeper who hears everything and forgets nothing, and who has found knowing things to be better currency than coin',
    'a guard captain who has decided, on balance, that looking away from certain things costs less than the alternative',
    'an old rival who lost gracefully and ended up something closer to a friend',
    'a childhood friend who took a different path and ended up somewhere complicated; the friendship survived the distance',
    'a shipmaster who owes them a debt of the kind that does not expire',
    'a farmer who once sheltered them without asking questions and whose trust has been carefully maintained ever since',
  ];
  const HEIRLOOM_NAMES = ['a worn medallion','a cracked compass','a folded letter','a small knife',
    'a tarnished ring','a lock of hair','a painted miniature','a dice carved from bone',
    'a sealed vial','a scrap of old map','a foreign coin'];

  const q = {};

  // ── Family & Upbringing ──────────────────────────────────────
  const familySurname = WZ_SURNAMES[Math.floor(Math.random() * WZ_SURNAMES.length)];
  q.knewParents = pick(['yes','yes','yes','no']); // 75% knew parents
  if (q.knewParents === 'no') {
    q.hadGuardian = pick(['yes','yes','no']);
    if (q.hadGuardian === 'yes') q.guardianName = wzRandomFullName('');
  } else {
    const fatherAlive = Math.random() > 0.25;
    const motherAlive = Math.random() > 0.25;
    q.fatherName  = wzRandomFullName('male');
    q.fatherAlive = fatherAlive;
    q.motherName  = wzRandomFullName('female');
    q.motherAlive = motherAlive;
    if (fatherAlive) q.fatherJob = pick(JOBS);
    if (motherAlive) q.motherJob = pick(JOBS);
  }
  q.familyStatus = pick(STATUSES);
  q.homeAtmo     = pick(ATMOSPHERES);
  q.inherited    = pick(['yes','split','no','no']); // more often not
  if (q.inherited === 'split') q.inheritShare = pick([25,33,50,66]);
  q.heirlooms    = Math.random() > 0.5 ? 'yes' : 'no';
  if (q.heirlooms === 'yes') {
    const n = pick([1,1,2]);
    q.heirloomItems = Array.from({length:n}, () => ({ name: pick(HEIRLOOM_NAMES), desc:'' }));
  } else {
    q.heirloomItems = [];
  }
  q.hasSiblings = Math.random() > 0.4 ? 'yes' : 'no';
  if (q.hasSiblings === 'yes') {
    q.siblingCount = pick([1,1,2,2,3,4]);
    q.siblings = wzRandomSiblingNames(q.siblingCount, familySurname);
    // Randomly mark some as deceased
    q.siblings.forEach(s => { if (Math.random() < 0.2) s.alive = false; });
  }

  // ── Working Life ─────────────────────────────────────────────
  // Vocation-to-skills mapping: each premade vocation has up to 3 relevant skills
  const VOC_SKILLS = {
    'Peasant Farmer':  ['Herbalism','Survival','Animal Handling'],
    'Blacksmith':      ['Metalworking','Appraising','Strength Training'],
    'Apothecary':      ['Herbalism','Alchemy','Wound Treatment'],
    'Merchant':        ['Negotiation','Bartering','Appraising'],
    'Stable Hand':     ['Animal Handling','Horse Riding','Wound Treatment'],
    'Scribe':          ['Reading & Writing','Calligraphy','Ancient Languages'],
    'Sailor':          ['Navigation','Swimming','Knotwork'],
    'Beggar':          ['Concealment','Shadowing','Streetwise'],
    'Hunter':          ['Tracking','Survival','Trap Setting'],
    'Miner':           ['Climbing','Geology','Strength Training'],
    'Servant':         ['Etiquette','Cooking','Concealment'],
    'Executioner':     ['Intimidation','Anatomy','Wound Treatment'],
    'Knight':          ['Horse Riding','Cavalry Combat','Etiquette'],
    'Man-at-Arms':     ['Athletics','Intimidation','First Aid'],
    'Hedge Wizard':    ['Arcane Theory','Herbalism','Ritual Casting'],
    'Priest':          ['Theology','Public Speaking','Wound Treatment'],
    'Thief':           ['Pickpocketing','Lockpicking','Shadowing'],
    'Ranger':          ['Tracking','Survival','Archery'],
    'Berserker':       ['Athletics','Intimidation','Survival'],
    'Bard':            ['Instrument Playing','Storytelling','Singing'],
    'Monk':            ['Meditation','Athletics','Theology'],
    'Witch':           ['Herbalism','Arcane Theory','Ritual Casting'],
    'Paladin':         ['Theology','Intimidation','Wound Treatment'],
    'Necromancer':     ['Arcane Theory','Ancient Languages','Ritual Casting'],
    'Alchemist':       ['Alchemy','Herbalism','Poisoncraft'],
    'Inquisitor':      ['Interrogation','Theology','Intimidation'],
    'Outlaw':          ['Concealment','Survival','Intimidation'],
    'Courtier':        ['Etiquette','Negotiation','Public Speaking'],
  };

  q.vocation   = pick(BG_NAMES);
  q.howLearned = pick(HOW_LEARNED);

  // Derive workSkills from the chosen vocation — filter to skills that actually exist in SKILL_PRESETS
  const allSkillNames = (typeof SKILL_PRESETS !== 'undefined') ? SKILL_PRESETS.map(s => s.name) : [];
  const vocSkillCandidates = (VOC_SKILLS[q.vocation] || []).filter(s => allSkillNames.includes(s));
  // Take 1-3 skills, with a small chance of fewer
  const numVocSkills = Math.min(vocSkillCandidates.length, pick([1,2,2,3]));
  q.workSkills = vocSkillCandidates.slice(0, numVocSkills);

  q.hasGuild   = pick(['yes','no','no']);
  if (q.hasGuild === 'yes') {
    const GUILDS = ['The Merchants Guild','The Blacksmiths Society','The Arcanist Circle',
      'The Order of the Road','The Sailors Brotherhood','The Healers Covenant',
      'The Thieves Underground','The Hunters Lodge','The Scribes Hall','The Soldiers Free Company'];
    q.guildName = pick(GUILDS);
  }
  // 0–2 contacts
  const nContacts = pick([0,0,1,1,2]);
  q.workContacts = Array.from({length:nContacts}, () => ({
    name: wzRandomFullName(''),
    role: pick(CONTACT_ROLES),
  }));

  // ── Persona ───────────────────────────────────────────────────
  const traits = typeof TRAIT_PRESETS !== 'undefined' ? TRAIT_PRESETS : [];
  const pickTrait = cat => {
    const pool = traits.filter(t => t.cat === cat);
    return pool.length ? pick(pool) : null;
  };
  const chosenTraits = [];
  const addTrait = (cat) => {
    const t = pickTrait(cat);
    if (t && !chosenTraits.find(x => x.name === t.name)) chosenTraits.push({ name:t.name, cat:t.cat, desc:t.desc||'', cost:t.cost||0 });
  };
  addTrait('Virtue');
  addTrait('Flaw');
  if (Math.random() > 0.4) addTrait('Temperament');
  if (Math.random() > 0.5) addTrait('Drive');
  if (Math.random() > 0.6) addTrait('Quirk');
  q.personaTraits = chosenTraits;

  // Defining moments — 1 or 2
  const nMoments = pick([1,1,2]);
  const shuffled = WZ_PREMADE_MOMENTS.slice().sort(() => Math.random() - 0.5);
  q.definedMoments = shuffled.slice(0, nMoments).map(m => ({
    premadeId: m.id, label: m.label, desc: m.desc, grants: m.grants, detail: ''
  }));

  // ── Call to Adventure ────────────────────────────────────────
  const CALL_REASONS = [
    'Forced out — disaster, war, or persecution drove me from home',
    'Seeking revenge for a wrong done to me or my family',
    'Searching for a missing person — family or someone I love',
    'Chasing wealth and a better life',
    'Running from something — law, debts, or enemies',
    'Duty — I was sent, hired, or conscripted',
    'Curiosity and wanderlust — I wanted to see the world',
    'My old life ended — I had nowhere else to go',
    'A calling, vision, or prophecy compelled me',
    'I stumbled into it and could not turn back',
    'Seeking knowledge, power, or a lost secret',
    'Redemption — I have something to make right',
  ];
  const FIRST_STEPS = [
    'I fell in with a travelling company or mercenary band',
    'I was recruited by someone who saw potential in me',
    'I answered a public notice or call for help',
    'I acted alone out of necessity, then kept going',
    'A chance encounter changed everything',
    'I followed someone I trusted into this life',
    'I was sent on an errand that became much more',
    'I sought out adventure deliberately — trained for this',
  ];
  const FEELINGS = [
    'Determined — this is what I was meant for',
    'Reluctant — I would rather be home, but here I am',
    'Hungry for it — I have never felt more alive',
    'Frightened but pressing on regardless',
    'Detached — it is just a means to an end',
    'Conflicted — part of me wants to turn back',
    'Angry — fuelled by something that burns in me',
    'Hopeful — this is my chance at something better',
  ];
  const CURRENT_HOMES = [
    'No fixed home — I travel constantly',
    'I rent lodgings in a town or city',
    'I keep a small permanent dwelling somewhere',
    'I live with companions or fellow adventurers',
    'I have a base of operations — a safe house or hideout',
    'I stay at inns and way-stations as I travel',
    'I sleep rough — the road is my home',
    'I am attached to an organisation with quarters',
  ];
  const SETTLEMENT_TYPES = [
    'A great city — sprawling, noisy, and full of strangers',
    'A prosperous trading town',
    'A quiet market town',
    'A remote village',
    'A frontier outpost or garrison',
    'A fishing or river settlement',
    'A mining camp or industrial settlement',
    'A nomadic group — no fixed home',
    'A secluded religious community',
    'Deep wilderness — no settlement at all',
  ];
  const REGION_FEELS = [
    'Orderly and law-abiding',
    'Rough and dangerous — law was scarce',
    'Religious and devout',
    'Trade-focused and mercantile',
    'Suspicious of outsiders',
    'Welcoming and communal',
    'War-scarred or recovering from conflict',
    'Prosperous and ambitious',
    'Declining and forgotten',
  ];

  q.adventureCall    = pick(CALL_REASONS);
  q.firstStep        = pick(FIRST_STEPS);
  q.adventureFeeling = pick(FEELINGS);
  q.currentHome      = pick(CURRENT_HOMES);
  q.settlementType   = pick(SETTLEMENT_TYPES);
  q.regionFeel       = pick(REGION_FEELS);
  if (Math.random() > 0.6) q.settlementName = pick(['Ashford', 'Dunmere', 'Crestfall', 'Vethmark', 'Oster', 'Halverton', 'Caulbridge', 'Thornwick', 'Greyvale', 'Ironholt', 'Saltmere', 'Dunwall', 'Ashcroft', 'Millhaven', 'Stonegate']);

  // ── Apply and refresh ─────────────────────────────────────────
  wzState.bgQ = q;
  wzState.backstory = '';
  wzState.customBgName = '';

  // Auto-fill moment narrative details
  (q.definedMoments || []).forEach((_, i) => {
    if (typeof wzRandomiseMomentDetail === 'function') wzRandomiseMomentDetail(i);
  });

  // Rebuild all three cards and backstory
  if (typeof buildWzStoryCards === 'function') buildWzStoryCards();
  if (typeof buildWzCustomBgPanel === 'function') buildWzCustomBgPanel();

  // Generate backstory straight away
  wzRegenerateBackstory();

  // Refresh bg card if selected
  if (typeof wzRenderBgCard === 'function') wzRenderBgCard();
}

// ── Randomise a moment detail narrative ─────────────────────────
function wzRandomiseMomentDetail(idx) {
  const m = wzState.bgQ?.definedMoments?.[idx];
  if (!m) return;

  const DRAMA = {
    battle: [
      'The line broke on the third charge. They held — not out of bravery, but because there was nowhere left to run. When the silence finally came, they were standing among the bodies of men they had shared meals with that morning. Nobody talked much on the march home. There was nothing useful to say.',
      'There was a moment, somewhere in the second day, when the noise stopped meaning anything. They moved, struck, fell back, held their ground — on instinct alone, the thinking part of them gone somewhere unreachable. They remember a sword arm that would not stop trembling, even hours after the fighting ended. That trembling took a long time to pass.',
      'The soldier beside them took the blow that was meant for them. They never learned the man\'s name. By the time it was over there was no one left who would have known it. The injustice of that — one life for another, unnamed — has not left them alone since.',
    ],
    loss: [
      'The last time they saw them was an ordinary morning. No reason to mark it. No reason to say anything more than the usual words, the ones that cost nothing because there would always be another chance. There was not. That is the wound underneath every other wound — that they did not know to say something that mattered.',
      'They kept working. Kept moving. The grief was shapeless for a long time, something that lived in their hands and chest rather than their eyes. People remarked on how well they were holding up. They smiled and agreed and went home and sat in silence and understood, for the first time, that some absences simply do not fill.',
      'It was not a sudden loss. It was slow — weeks, then months — and they watched it happen with the helpless precision of someone who can see the ground rising but cannot stop the fall. By the end they were glad of the end, and then guilty for being glad, and have carried both feelings since without quite knowing where to put them.',
    ],
    betrayal: [
      'It was not the act itself that unmade them — it was the realisation of how long it had been happening. All those shared confidences, all those small trusts extended freely. Every one of them counted and used. They spent a long time afterwards replaying conversations they had once found comforting, now understanding every word differently.',
      'They never confronted the person. There was a satisfaction in letting them believe they had got away with it — in watching someone perform a guilt they thought unobserved. But the silence cost something. What it cost exactly, they have been working out ever since.',
      'The betrayal came from someone they would have stood in front of a blade for. The fact that it came from there — from that particular direction — is what made it irreparable. Not the act, but the source. You cannot mend trust that was built on a false foundation. You can only build differently the next time.',
    ],
    miracle: [
      'They had stopped believing years before. Then something happened — in a ruined chapel, on a road that should have been empty, in the middle of an ordinary afternoon — that made them reconsider every conclusion they had drawn. They do not know what it means. They only know they cannot explain it away, though they have tried, methodically, with every tool they have.',
      'The body was cold. They had checked. Then it was not. There were witnesses, though none of them spoke of it afterwards with any consistency. Each remembered something slightly different. What they all agreed on was the light — a light that came from nowhere and left no source and vanished before anyone thought to look for it. They think about that light, still.',
      'They cannot prove it. That is the maddening part. Whatever happened, happened without witnesses or trace, in the kind of moment that leaves nothing solid to hold on to. They have described it a hundred times and each time it sounds smaller and stranger than the thing they actually experienced. Some truths lose their shape in the telling.',
    ],
    exile: [
      'They were escorted to the road. Behind them: the gate closing, the turn of the bolt, the ordinary sounds of a place sealing itself against them. Ahead: nothing that was theirs. They remember looking back once. Just once. Then not looking back again, because looking back would have made moving forward impossible.',
      'It was the small things that hurt most. Not the home, the title, the name — but the particular smell of a certain room, the sound of a door, the worn groove on a step they had walked a thousand times. Those things, now unavailable to them forever. A person can rebuild almost anything except the specific texture of the world they grew up in.',
      'They chose exile. That is the part that complicates everything. The alternative was worse. They have run the numbers on that choice a hundred times and always arrive at the same answer, but the arithmetic does not make the road feel less long, or the welcome in the next town feel any less borrowed.',
    ],
    crime: [
      'They have never told anyone the whole of it. Pieces, yes — the edges, the parts that can be framed to look like misfortune rather than decision. But not the full shape, with all its deliberate angles. Some confessions are not catharsis. They are simply weight passed from one person to another.',
      'It was necessary. They still believe that. But necessity is not innocence, and they gave up on innocence the night they made their choice. What replaced it was something more functional — a clearer understanding of what they are capable of, and a private rule: never again, unless again becomes necessary.',
      'The strangest part was how easy it was. How ordinary. They had expected something to announce itself — some trembling of conscience, some bolt of the sky. Instead there was only the thing done, and then the morning after, and then all the mornings that followed that were unremarkable in every way except that they carried this one new secret.',
    ],
    discovery: [
      'There are things that, once seen, cannot be unseen. The thing they found — in the back of the archive, in the sealed room, in the letter they were not meant to open — was of that kind. It did not destroy their understanding of the world so much as hollow it slightly, filling the space with a question that has never resolved. They have not shared it with anyone. They are not sure they should.',
      'The world turned out to be larger and stranger and less reliably governed by rules than they had assumed. That sounds abstract. The experience was not abstract. It was specific and cold and lit by a lamp that was running low, in a place they should not have been, in front of something they could not have predicted. They think of it as the before and the after.',
      'For a while they tried to find an explanation that would make it ordinary. Rational. Accountable to the rules they had grown up with. The explanation did not come. What came instead was a slow and uncomfortable accommodation — the understanding that the map they had been given was incomplete, and that the blank spaces were not empty.',
    ],
    rescue: [
      'They moved before they thought. That is the part they keep returning to — that there was no decision, no moral calculus, just a body acting. Later they tried to explain it and found they could not. Not in any way that felt honest. What had happened was simpler and stranger than choice: they had acted the way a tree grows, because that was the direction.',
      'The person survived. That is what matters. And yet the ease with which things might have gone the other way — the narrowness of the margin, visible now only in retrospect — is not something they can dismiss. They are more careful now about certain things. And less careful about others. The experience reorganised them without asking permission.',
      'Nobody called it heroic. It was too hurried and unglamorous for that. They took a blow to the shoulder that still aches when it rains. Nobody wrote it down. The person they pulled from the water said thank you once and then life closed over the moment like water over a stone. They do not need it to be more than that. They are not sure why they keep thinking about it.',
    ],
    ruin: [
      'There is a specific quality to the day you lose everything — a strange lightness, like the feeling after a long illness breaks. The grief comes later. First comes the odd clarity of having nothing left to protect. They remember standing in the emptied room and thinking: right. This is what is left. They have built from there.',
      'They made bad decisions. A sequence of them, each one growing from the previous, until the structure collapsed. They are not interested in assigning blame elsewhere. They catalogued the errors honestly, understood what had driven each one, and started again — without the comfort of pretending it was someone else\'s fault.',
      'What they lost can be listed. They have listed it. Property, income, reputation, two friendships, one relationship that had seemed permanent. What cannot be listed is the version of themselves that existed before — the one who had not yet learned what it felt like to be truly at zero. That person is gone. What replaced them is harder but less fragile.',
    ],
    mentor: [
      'The old master was not kind. Kindness was not what they needed, and the master was too experienced to offer what was not needed. What was offered instead was rigour: high expectations, no excuses accepted, and the particular respect of being treated as someone capable of meeting them. That is a rarer gift than kindness. They understood it only later.',
      'They were not the master\'s best student. That distinction belonged to someone else, clearly and legitimately. But they were persistent, and the master valued persistence above talent — said as much, once, in the direct way they had. That was the day the real education began. Not the learning of skill, but the learning of how to continue when skill is not enough.',
      'The master died on an unremarkable afternoon, without drama or ceremony, between one breath and the next. They heard about it three weeks after the fact, on a road somewhere east of home. They sat down on a stone wall and stayed there a long time. The lessons had been received. The debt could never be repaid. That is the nature of the thing.',
    ],
    war: [
      'They were not a soldier. That is the part that doesn\'t fit neatly into the telling. They were simply there — in the wrong city, at the wrong season, trapped inside walls that the enemy had decided to make their business. The siege lasted long enough that what food there had been ran out, and then the next thing ran out, and then the next. By the end they would not have recognised themselves in a mirror. They were a different weight, a different shape. Different in other ways too.',
      'They remember the night the outer wall fell. Not the sound exactly — the sound became impossible to parse, everything merged — but the quality of the light afterwards, and the strange suspension of movement before the next thing began. People froze. Then they did not freeze. Decisions made in that gap between still and moving are the ones that determine who you turn out to be.',
      'What the war taught them — what no other teacher could have managed — was the absolute preciousness of ordinary days. A morning with nothing in it. A meal eaten slowly. The sound of an argument about something small. These were the things that became luminous during the weeks of the siege, lit from behind by their own scarcity. The war ended. They never stopped noticing.',
    ],
    awakening: [
      'They had been ill — they think. The timing was strange: a fever that broke at the wrong hour, a dream that was not quite a dream, a sensation in the hands that had no name yet. The morning after was ordinary until they touched the candle and the flame went somewhere it should not have. They sat with that fact for a long time before telling anyone. They have not told many people. It tends to complicate things.',
      'The first time was violent. Not in a physical sense — but the same way a sound can be violent: sudden, totalising, leaving something ringing that was not ringing before. They were alone, which was fortunate. Whatever they did to the room, they were able to put right before anyone came. The second time was different. Quieter. Deliberate. That was when they understood it was not going away.',
      'They do not experience it the way it is described in the old stories — the blazing certainty, the sacred calling, the clarity that rewrites the world. They experience it as something that arrives when it chooses, that does not entirely obey, that has to be worked with rather than wielded. Which may be more honest. The old stories tend to leave out the parts about confusion.',
    ],
    journey: [
      'There were three weeks somewhere in the middle — after the last familiar landmark had fallen away and before the next reference point appeared on the horizon — when they were genuinely lost. Not panicked. Beyond panic, into something calmer and darker: the simple fact of not knowing where they were, and the realisation that they were managing. Slowly. With difficulty. But managing.',
      'They met, along the way, five people who remain vivid: a carter with a philosophy of roads they still think about, a child who asked a question they could not answer, a priest whose god they did not share but whose discipline they respected, an old woman who lied to them and was right to, and a soldier who was going the same direction for completely different reasons. All of them gone now, down different paths. You collect these briefly-known people on a long journey. You carry them afterwards.',
      'The end of the journey was not what the beginning of it had imagined. That is perhaps the whole lesson. They had been moving towards a fixed destination that kept shifting as they approached — refining itself with each mile, becoming more specific and less certain. When they finally arrived, it was at a place that was both exactly what they had sought and nothing like what they had expected. That is arriving. That is what it actually is.',
    ],
    fame: [
      'For a short time — weeks, not long — people looked at them differently when they walked into a room. It is a peculiar sensation: to have a reputation that arrives ahead of you, that has its own shape and weight and does not quite fit. They found themselves performing for strangers a version of themselves drawn from a story told by someone who had not been present. The original event was simpler. Less clean. The story was better.',
      'The attention came from nowhere, lasted exactly as long as it was convenient, and departed without ceremony. That is the nature of public notice — it is borrowed light, and belongs to the moment rather than the person. What remained, after, was a small social capital they were able to spend carefully over the following years. That was the useful part. The rest was noise.',
      'The strange thing about being celebrated briefly is what you learn about the people doing the celebrating. Their needs, their story-shapes, what they require a hero to look like. They wore the role for long enough to understand it from the inside. What they understood was that the person being celebrated and the person inside the celebration are different people entirely, and only one of them is real.',
    ],
    debt: [
      'It is not the amount. It has never been about the amount. It is the quality of the obligation — the way it sits in every conversation with the creditor, the way certain doors are quietly unavailable, the way they must calculate each move in terms of how it looks to someone who owns a portion of their future. They are working to end it. The working is slow.',
      'They owe money to someone who has not asked for it back yet. The waiting is its own kind of interest. They do not know what the ask will be, or when it will come, or what shape it will take. They have prepared for several possibilities. They sleep adequately. But not well.',
      'The debt began with a decision that seemed reasonable at the time — most debts do. The terms were clear, the agreement fair by the standards of the moment, the interest manageable in theory. Theory and time have a complicated relationship. They now understand that relationship in a personal and specific way that no abstract lesson could have provided.',
    ],
  };

  const pool = DRAMA[m.premadeId] || [
    'It happened quickly, though it has stretched across the years since — expanding in memory the way significant things do, growing more detailed the further away it gets. They cannot say exactly how it changed them. Only that it did.',
    'There are events that declare themselves as turning points at the time, and events that only become turning points in retrospect. This was the second kind. They lived through it without understanding what it was. The understanding came later, in the ordinary aftermath, in the shape of who they found themselves to be on the other side.',
    'They have told the story many times. Each telling leaves something out — a detail that does not translate, a feeling that does not render in words. The version people receive is true but incomplete. The complete version lives in a part of them that does not have language yet.',
  ];

  const text = pool[Math.floor(Math.random() * pool.length)];
  wzState.bgQ.definedMoments[idx].detail = text;
  const el = document.getElementById('wz-mom-detail-' + idx);
  if (el) el.value = text;
}

// ── Randomise a contact role ──────────────────────────────────────
function wzRandomiseContactRole(idx) {
  const CONTACT_NARRATIVES = [
    'a former mentor whose methods they did not always agree with, but whose judgement they have come to trust',
    'an old colleague from the same trade — someone who knows what the work really looks like from the inside',
    'a merchant with a long memory and a network of connections that crosses more borders than it should',
    'a retired soldier who settled in the wrong town and made the best of it; reliable in a crisis',
    'an innkeeper who hears everything and forgets nothing, and who has found knowing things to be better currency than coin',
    'a guild officer who operates in the grey margin between the rules as written and the rules as practised',
    'a healer who has seen them at their worst and reserves judgment; that reserve has the texture of trust',
    'a scribe who keeps records nobody has officially requested and stores them somewhere sensible',
    'a guard captain who has decided, on balance, that looking away from certain things costs less than the alternative',
    'an old rival who lost gracefully and discovered, in the losing, that they were more alike than either had suspected',
    'a childhood friend who took a different path and ended up somewhere complicated; the friendship survived the distance',
    'a priest who believes in the same things they do, approximately, and is willing to interpret doctrine with some flexibility',
    'a fence who has never once asked where something came from and has built a respectable living on that principle',
    'a shipmaster who owes them a debt of the kind that does not expire — a life returned tends to have that quality',
    'a scholar with institutional access and a useful willingness to ask questions that are technically beyond their remit',
    'a farmer who once sheltered them without asking questions and whose trust has been carefully maintained ever since',
    'a former employer who is clear-eyed about what they are capable of, and equally clear-eyed about their limits',
    'someone who was in the same difficult place at the same difficult time; the shared history makes explanation unnecessary',
    'a woman of religion who is less interested in doctrine than in people, and has therefore become quietly indispensable',
    'a city official with a weakness they understand and a need to keep it that way; the arrangement is mutually beneficial',
  ];

  if (!wzState.bgQ?.workContacts?.[idx]) return;
  const role = CONTACT_NARRATIVES[Math.floor(Math.random() * CONTACT_NARRATIVES.length)];
  wzState.bgQ.workContacts[idx].role = role;
  const modal = document.getElementById('wz-story-modal');
  if (modal && wzState._storyModalSection) {
    wzRenderStoryModal(wzState._storyModalSection);
  } else {
    buildWzCustomBgPanel();
  }
}

