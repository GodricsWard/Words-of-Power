let dollMode = 'svg';
let currentGenderLocal = 'female';
// ═══════════════════════════════════════════════════════════════
// CORE: Attributes, Combat Stats, Vitals, Movement, Armour,
//       Inventory, Equipment, Skills, Conditions, Dice Roller
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════
// APPLICATION LOGIC
// Data files loaded separately: species.js, traits.js, spells.js, equipment.js
// ═══════════════════════════════════════════════════════════════


// ══ COG EDIT SYSTEM ══════════════════════════════════════════════
const statBonuses = {}; // key → [{val:number, desc:string}]

function getBonuses(key) { return statBonuses[key] || []; }

function getTotal(key, base) {
  const bonuses = getBonuses(key);
  return base + bonuses.reduce((sum, b) => sum + (parseFloat(b.val) || 0), 0);
}


function makeCogBtn(key, base, label, onApplyFn) {
  const btn = document.createElement('button');
  btn.className = 'cog-btn';
  btn.innerHTML = '⚙';
  btn.title = 'Edit ' + label;
  btn.onclick = (e) => { e.stopPropagation(); openCog(key, base, label, onApplyFn); };
  return btn;
}

// ── COG MODAL STATE ───────────────────────────────────────────────
let cogState = { key: null, base: 0, label: '', onApply: null };

function openCog(key, base, label, onApply) {
  cogState = { key, base, label, onApply };
  document.getElementById('cog-title').textContent = 'Edit: ' + label;
  document.getElementById('cog-sub').textContent = 'Set base value and add named bonuses';
  document.getElementById('cog-base-inp').value = base;
  renderCogBonuses();
  cogUpdateTotal();
  document.getElementById('cog-overlay').classList.add('open');
  document.getElementById('cog-base-inp').focus();
  document.getElementById('cog-base-inp').select();
}

function closeCog() {
  document.getElementById('cog-overlay').classList.remove('open');
}

function cogOverlayClick(e) {
  if (e.target === document.getElementById('cog-overlay')) closeCog();
}

function renderCogBonuses() {
  const list = document.getElementById('cog-bonus-list');
  list.innerHTML = '';
  const bonuses = getBonuses(cogState.key);
  if (bonuses.length === 0) {
    list.innerHTML = '<div style="font-size:12px;color:var(--text3);text-align:center;padding:8px;">No bonuses — click Add Bonus to add one</div>';
    return;
  }
  bonuses.forEach((b, i) => {
    const row = document.createElement('div');
    row.className = 'cog-bonus-row';
    row.innerHTML = `
      <input class="cog-bonus-val-inp" type="number" value="${b.val}" placeholder="±0"
        oninput="getBonuses('${cogState.key}')[${i}].val=parseFloat(this.value)||0;cogUpdateTotal()">
      <input class="cog-bonus-desc-inp" type="text" value="${b.desc || ''}" placeholder="Reason (e.g. Ring of Strength)"
        oninput="getBonuses('${cogState.key}')[${i}].desc=this.value">
      <button class="cog-bonus-del" onclick="cogRemoveBonus(${i})">✕</button>
    `;
    list.appendChild(row);
  });
}

function cogAddBonus() {
  if (!statBonuses[cogState.key]) statBonuses[cogState.key] = [];
  statBonuses[cogState.key].push({ val: 0, desc: '' });
  renderCogBonuses();
  cogUpdateTotal();
  // Focus the new value input
  const inputs = document.getElementById('cog-bonus-list').querySelectorAll('.cog-bonus-val-inp');
  if (inputs.length) inputs[inputs.length - 1].focus();
}

function cogRemoveBonus(i) {
  statBonuses[cogState.key].splice(i, 1);
  renderCogBonuses();
  cogUpdateTotal();
}

function cogUpdateTotal() {
  const base = parseFloat(document.getElementById('cog-base-inp').value) || 0;
  const bonuses = getBonuses(cogState.key);
  const total = base + bonuses.reduce((s, b) => s + (parseFloat(b.val) || 0), 0);
  const el = document.getElementById('cog-total-preview');
  el.textContent = (total > 0 ? '+' : '') + total;
  el.style.color = total > 0 ? 'var(--green)' : total < 0 ? 'var(--red)' : 'var(--accent2)';
}

function cogApply() {
  const base = parseFloat(document.getElementById('cog-base-inp').value) || 0;
  const total = base + getBonuses(cogState.key).reduce((s,b) => s + (parseFloat(b.val)||0), 0);
  if (cogState.onApply) cogState.onApply(base, total, cogState.key);
  closeCog();
}

// ── Helper: build tooltip HTML for a stat ────────────────────────
function buildTooltipHTML(key, base) {
  const bonuses = getBonuses(key);
  if (!bonuses.length) return null;
  let html = `<div class="bonus-tooltip-base">Base: ${base >= 0 ? (base > 0 ? '+' : '') : ''}${base}</div>`;
  bonuses.forEach(b => {
    const n = parseFloat(b.val) || 0;
    const sign = n >= 0 ? '+' : '';
    html += `<div class="bonus-tooltip-row">
      <span class="bonus-tooltip-desc">${b.desc || 'Bonus'}</span>
      <span class="bonus-tooltip-val ${n>=0?'pos':'neg'}">${sign}${n}</span>
    </div>`;
  });
  const total = getTotal(key, base);
  html += `<div class="bonus-tooltip-total">Total: ${total >= 0 ? (total > 0 ? '+' : '') : ''}${total}</div>`;
  return html;
}

// Helper: render a stat value element with optional bonus dot + tooltip
// Portrait
function loadPortrait(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=ev=>{const i=document.getElementById('portrait-img');i.src=ev.target.result;i.style.display='block';document.getElementById('portrait-placeholder').style.display='none';};r.readAsDataURL(f);}

// Combat
const combatDefs=[{key:'walkspeed',label:'Movement',min:0,base:9},{key:'action',label:'Action',min:1,base:1},{key:'reaction',label:'Reaction',min:1,base:1},{key:'weaponspeed',label:'Weapon Spd',min:1,base:1,readonly:true},{key:'initiative',label:'Initiative',min:null,base:0},{key:'spellpower',label:'Spell Power',min:null,base:0},{key:'manaregen',label:'Mana Regen',min:null,base:0}];
const combatVals={};combatDefs.forEach(d=>combatVals[d.key]=d.base);

function recalcWeaponSpeed() {
  // Sum attack speeds of all equipped weapons, add AGI
  let totalSpeed = 0;
  let equippedCount = 0;
  if (typeof weaponRows !== 'undefined') {
    Object.values(weaponRows).forEach(w => {
      if (w.equipped && w.attackSpeed) {
        totalSpeed += parseInt(w.attackSpeed) || 0;
        equippedCount++;
      }
    });
  }
  const agi = (typeof attrVals !== 'undefined' ? attrVals['agi'] : 0) || 0;
  combatVals['weaponspeed'] = Math.max(1, equippedCount > 0 ? totalSpeed + agi : agi);
  // Re-render the combat speed display if it exists
  const el = document.getElementById('cstat-weaponspeed');
  if (el) el.textContent = combatVals['weaponspeed'] >= 0 ? '+' + combatVals['weaponspeed'] : combatVals['weaponspeed'];
  // Full re-render to pick up cog bonus display
  if (typeof renderCombat === 'function') renderCombat();
}
function renderCombat() {
  const c = document.getElementById('combat-stats');
  if (!c) return;
  c.innerHTML = '';
  combatDefs.forEach(d => {
    const base = combatVals[d.key];
    const total = getTotal('combat_' + d.key, base);
    const bonuses = getBonuses('combat_' + d.key);
    const tipHtml = bonuses.length ? buildTooltipHTML('combat_' + d.key, base) : null;

    const cell = document.createElement('div');
    cell.className = 'cstat';

    const lbl = document.createElement('div');
    lbl.className = 'cstat-lbl';
    lbl.innerHTML = d.label + (d.unit ? `<br><span style="font-size:9px;opacity:.6;letter-spacing:0;">${d.unit}</span>` : '');

    const valSpan = document.createElement('span');
    valSpan.className = 'cstat-val';
    valSpan.id = 'cv-' + d.key;
    valSpan.textContent = total;

    const valContainer = document.createElement('div');
    valContainer.style.cssText = 'display:flex;align-items:center;gap:5px;';

    if (tipHtml) {
      const wrap = document.createElement('span');
      wrap.className = 'stat-with-bonus';
      wrap.innerHTML = `<span class="bonus-indicator"></span><div class="bonus-tooltip">${tipHtml}</div>`;
      wrap.prepend(valSpan);
      valContainer.appendChild(wrap);
    } else {
      valContainer.appendChild(valSpan);
    }

    const cog = makeCogBtn('combat_' + d.key, base, d.label, (newBase, newTotal, key) => {
      const def = combatDefs.find(x => x.key === d.key);
      if (def && def.readonly) return; // weapon speed is auto-calculated
      combatVals[d.key] = def && def.min !== null ? Math.max(def.min, newBase) : newBase;
      if (d.key === 'walkspeed') { walkBase = combatVals['walkspeed']; renderMovement(); }
      renderCombat();
    });
    valContainer.appendChild(cog);

    cell.appendChild(lbl);
    cell.appendChild(valContainer);
    c.appendChild(cell);
  });
}
 // legacy no-op

// Attributes
const attrDefs=[{key:'str',label:'Strength'},{key:'agi',label:'Agility'},{key:'con',label:'Constitution'},{key:'int',label:'Intelligence'},{key:'wil',label:'Willpower'}];
const attrVals={};attrDefs.forEach(d=>attrVals[d.key]=0);
function renderAttributes() {
  const c = document.getElementById('attributes');
  if (!c) return;
  c.innerHTML = '';
  attrDefs.forEach(d => {
    const base = attrVals[d.key];
    const total = getTotal('attr_' + d.key, base);
    const cls = total > 0 ? 'positive' : total < 0 ? 'negative' : '';
    const s = total > 0 ? '+' : '';
    const bonuses = getBonuses('attr_' + d.key);
    const tipHtml = bonuses.length ? buildTooltipHTML('attr_' + d.key, base) : null;

    const row = document.createElement('div');
    row.className = 'attr-row';

    const nameDiv = document.createElement('div');
    nameDiv.className = 'attr-name';
    nameDiv.textContent = d.label;
    nameDiv.style.cursor = 'pointer';
    nameDiv.onclick = (e) => { e.stopPropagation(); openDicePopup(d.label, total, e); };

    const valWrap = document.createElement('div');
    valWrap.style.cssText = 'display:flex;align-items:center;gap:6px;';

    const valSpan = document.createElement('span');
    valSpan.className = 'attr-val ' + cls;
    valSpan.id = 'av-' + d.key;
    valSpan.textContent = s + total;

    if (tipHtml) {
      const wrap = document.createElement('span');
      wrap.className = 'stat-with-bonus';
      wrap.innerHTML = `<span class="bonus-indicator" title="Has bonuses"></span><div class="bonus-tooltip">${tipHtml}</div>`;
      wrap.prepend(valSpan);
      valWrap.appendChild(wrap);
    } else {
      valWrap.appendChild(valSpan);
    }

    const cog = makeCogBtn('attr_' + d.key, base, d.label, (newBase, newTotal, key) => {
      attrVals[d.key] = newBase;
      renderAttributes();
      if (d.key === 'con') recalcVitals();
      if (d.key === 'int' || d.key === 'wil') { if (typeof recalcAttrCombatLinks === 'function') recalcAttrCombatLinks(); }
      if (d.key === 'agi') recalcThresholds();
      if (d.key === 'str') renderMovement();
    });
    valWrap.appendChild(cog);

    row.appendChild(nameDiv);
    row.appendChild(valWrap);
    c.appendChild(row);
  });
}
function nudgeAttr(k,d){} // legacy no-op

// Perception
const percDefs=[{key:'hearing',label:'Hearing'},{key:'sight',label:'Sight'},{key:'smell',label:'Smell'},{key:'arcane',label:'Arcane'}];
const percVals={};percDefs.forEach(d=>percVals[d.key]=0);
function renderPerception() {
  const c = document.getElementById('perception');
  if (!c) return;
  c.innerHTML = '';
  percDefs.forEach(d => {
    const base = percVals[d.key];
    const total = getTotal('perc_' + d.key, base);
    const cls = total > 0 ? 'positive' : total < 0 ? 'negative' : '';
    const s = total > 0 ? '+' : '';
    const bonuses = getBonuses('perc_' + d.key);
    const tipHtml = bonuses.length ? buildTooltipHTML('perc_' + d.key, base) : null;

    const row = document.createElement('div');
    row.className = 'perc-row';

    const nameDiv = document.createElement('div');
    nameDiv.className = 'perc-name';
    nameDiv.textContent = d.label;
    nameDiv.style.cursor = 'pointer';
    nameDiv.onclick = (e) => { e.stopPropagation(); openDicePopup(d.label, total, e); };

    const valWrap = document.createElement('div');
    valWrap.style.cssText = 'display:flex;align-items:center;gap:6px;';

    const valSpan = document.createElement('span');
    valSpan.className = 'attr-val ' + cls;
    valSpan.id = 'pv-' + d.key;
    valSpan.textContent = s + total;
    valSpan.style.fontSize = '22px';

    if (tipHtml) {
      const wrap = document.createElement('span');
      wrap.className = 'stat-with-bonus';
      wrap.innerHTML = `<span class="bonus-indicator"></span><div class="bonus-tooltip">${tipHtml}</div>`;
      wrap.prepend(valSpan);
      valWrap.appendChild(wrap);
    } else {
      valWrap.appendChild(valSpan);
    }

    const cog = makeCogBtn('perc_' + d.key, base, d.label + ' Perception', (newBase, newTotal, key) => {
      percVals[d.key] = newBase;
      renderPerception();
    });
    valWrap.appendChild(cog);

    row.appendChild(nameDiv);
    row.appendChild(valWrap);
    c.appendChild(row);
  });
}
 // legacy no-op

// Armour
const armourTypes=[{key:'light',label:'Light',icon:'🥋'},{key:'medium',label:'Medium',icon:'🛡'},{key:'heavy',label:'Heavy',icon:'⚔'},{key:'shield',label:'Shield',icon:'🪬'}];
const armourActive={light:false,medium:false,heavy:false,shield:false};
let armourProfLocked = true;
function renderArmour(){
  const c=document.getElementById('armour-prof');
  if (!c) return;
  c.innerHTML='';
  // Cog toggle button
  const cogRow = document.createElement('div');
  cogRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;';
  const cogBtn = document.createElement('button');
  cogBtn.className = 'cog-btn';
  cogBtn.title = armourProfLocked ? 'Click to edit armour proficiencies' : 'Lock armour proficiencies';
  cogBtn.textContent = '⚙';
  cogBtn.onclick = () => { armourProfLocked = !armourProfLocked; renderArmour(); };
  cogRow.appendChild(cogBtn);
  c.appendChild(cogRow);
  const row = document.createElement('div');
  row.className = 'armour-row';
  armourTypes.forEach(a=>{
    const b=document.createElement('div');
    b.className='armour-badge'+(armourActive[a.key]?' active':'');
    b.style.cursor = armourProfLocked ? 'default' : 'pointer';
    b.title = armourProfLocked ? (armourActive[a.key] ? 'Proficient' : 'Not proficient') + ' — click ⚙ to edit' : 'Click to toggle';
    b.innerHTML=`<span class="ab-icon">${a.icon}</span><span class="ab-label">${a.label}</span>`;
    if (!armourProfLocked) {
      b.onclick=()=>{armourActive[a.key]=!armourActive[a.key];renderArmour();};
    }
    row.appendChild(b);
  });
  c.appendChild(row);
}

// Health & Mana
// HP max = 3 + CON + floor(level/5)   (min 1)
// MP max = 0 + INT                     (min 0)
const vitals = { hp:{cur:3,max:3}, mp:{cur:0,max:0} };

function getLevel() {
  const lvlInput = document.getElementById('level-inp') || document.querySelector('input[oninput*="recalcVitals"]');
  return Math.max(1, parseInt(lvlInput ? lvlInput.value : 1) || 1);
}

function calcVitalMax(type) {
  const con = attrVals['con'] || 0;
  const lvl = getLevel();
  if (type === 'hp') return Math.max(1, 3 + con + Math.floor(lvl / 5));
  if (type === 'mp') return Math.max(0, 0 + con);
  return 0;
}

function recalcVitals() {
  ['hp','mp'].forEach(type => {
    const newMax = Math.min(99, calcVitalMax(type));
    const oldMax = vitals[type].max;
    vitals[type].max = newMax;
    // keep cur proportional if max shrank, or keep as-is if grew
    if (vitals[type].cur > newMax) vitals[type].cur = newMax;
    document.getElementById(type+'-max').value = newMax;
    renderPips(type);
  });
}

function renderPips(type) {
  const v = vitals[type];
  const c = document.getElementById(type+'-pips');
  if (c) c.innerHTML = ''; // pips container may be hidden/absent
  const max = Math.min(v.max, 99);
  if (c) {
    for (let i = 0; i < max; i++) {
      const p = document.createElement('div');
      p.className = 'vpip '+type+(i < v.cur ? ' on' : '');
      p.onclick = () => { v.cur = (i < v.cur) ? i : i+1; refreshVital(type); };
      c.appendChild(p);
    }
  }
  const curEl = document.getElementById(type+'-cur');
  const totEl = document.getElementById(type+'-total');
  if (curEl) { if (curEl.tagName === 'INPUT') curEl.value = v.cur; else curEl.textContent = v.cur; }
  if (totEl) { if (totEl.tagName === 'INPUT') totEl.value = max; else totEl.textContent = max; }
  // show formula hint
  const hint = document.getElementById(type+'-hint');
  if (hint) {
    if (type === 'hp') {
      const con = attrVals['con'] || 0;
      const lvl = getLevel();
      const lvlBonus = Math.floor(lvl / 5);
      hint.textContent = `3 + CON(${con>0?'+':''}${con}) + Lvl÷5(+${lvlBonus})`;
    } else {
      const con = attrVals['con'] || 0;
      hint.textContent = `0 + CON(${con>0?'+':''}${con})`;
    }
  }
}

function refreshVital(type) { renderPips(type); }

function nudgeVital(type, delta) {
  const v = vitals[type];
  v.cur = Math.max(0, Math.min(v.max, v.cur + delta));
  refreshVital(type);
}

function onMaxChange(type) {
  // manual override — clamp to 99
  const input = document.getElementById(type+'-max');
  let val = parseInt(input.value) || 0;
  val = Math.max(0, Math.min(99, val));
  input.value = val;
  vitals[type].max = val;
  vitals[type].cur = Math.min(vitals[type].cur, val);
  refreshVital(type);
}

// Equipment (doll is static HTML; slots managed by equip system above)
function renderEquipment() {}


// Movement — metric, reactive to walk speed and STR
// walk: base 9m (editable), climb = walk/2, swim = walk/2
// high jump: 0.60 + STR/4 (m), long jump: 2.0 + STR/3 (m)
let characterSkills = []; // [{name, prof, source}]
let manaLedger = [];       // [{name, cost}] ongoing mana costs per turn
// Hand slots: null or weaponRow id
let handSlots = { left: null, right: null, belt: null };
let walkBase = 9; // editable base — also mirrored in combatVals.walkspeed

function calcMovement() {
  const str = attrVals['str'] || 0;

  // Climb speed: Proficient = half walk, Mastery = full walk
  const climbSkill = (typeof characterSkills !== 'undefined')
    ? characterSkills.find(s => s.name.toLowerCase() === 'climbing')
    : null;
  const climb = climbSkill
    ? (climbSkill.prof === 'mastery'
        ? walkBase
        : Math.round(walkBase / 2 * 10) / 10)
    : 0;

  // Swim speed: Proficient = half walk, Mastery = full walk
  const swimSkill = (typeof characterSkills !== 'undefined')
    ? characterSkills.find(s => s.name.toLowerCase() === 'swimming')
    : null;
  const swim = swimSkill
    ? (swimSkill.prof === 'mastery'
        ? walkBase
        : Math.round(walkBase / 2 * 10) / 10)
    : 0;

  const hjump = Math.max(0, 0.60 + str / 4);
  const ljump = Math.max(0, 2.0  + str / 3);
  return { walk: walkBase, climb, swim, hjump, ljump };
}

function fmtM(v, decimals=1) {
  return parseFloat(v.toFixed(decimals)) + ' m';
}

// Mobility stat data — editable via cog like perception
const mobilityDefs = [
  { key:'climb',  label:'Climb Speed', derive: (mv) => mv.climb },
  { key:'swim',   label:'Swim Speed',  derive: (mv) => mv.swim  },
  { key:'hjump',  label:'High Jump',   derive: (mv) => mv.hjump },
  { key:'ljump',  label:'Long Jump',   derive: (mv) => mv.ljump },
];
const mobilityBonuses = {}; // key -> [{val, desc}] via cog

function renderMovement() {
  const c = document.getElementById('movement');
  if (!c) return;
  c.innerHTML = '';
  const mv = calcMovement();

  mobilityDefs.forEach((d, idx) => {
    const base = parseFloat(fmtM(d.derive(mv), 2));
    const bns = mobilityBonuses[d.key] || [];
    const total = parseFloat((base + bns.reduce((s,b) => s+(parseFloat(b.val)||0), 0)).toFixed(2));
    const tipHtml = bns.length ? (() => {
      let h = `<div class="bonus-tooltip-base">Base: ${base}</div>`;
      bns.forEach(b => { const n=parseFloat(b.val)||0; h+=`<div class="bonus-tooltip-row"><span class="bonus-tooltip-desc">${b.desc||'Bonus'}</span><span class="bonus-tooltip-val ${n>=0?'pos':'neg'}">${n>=0?'+':''}${n}</span></div>`; });
      h += `<div class="bonus-tooltip-total">Total: ${total}</div>`;
      return h;
    })() : null;

    const row = document.createElement('div');
    row.className = 'perc-cell'; // match perception style
    row.style.cssText = idx === mobilityDefs.length-1 ? 'border-bottom:none;' : '';

    const nameDiv = document.createElement('div');
    nameDiv.className = 'perc-name';
    nameDiv.textContent = d.label;

    const valSpan = document.createElement('span');
    valSpan.className = 'attr-val';
    valSpan.id = 'mv-' + d.key;
    valSpan.textContent = total;
    valSpan.style.cssText = 'font-size:15px;font-weight:700;text-align:right;min-width:46px;';

    let valNode;
    if (tipHtml) {
      const wrap = document.createElement('span');
      wrap.className = 'stat-with-bonus';
      wrap.innerHTML = `<span class="bonus-indicator"></span><div class="bonus-tooltip">${tipHtml}</div>`;
      wrap.prepend(valSpan);
      valNode = wrap;
    } else {
      valNode = valSpan;
    }

    // Cog opens a bonus editor
    const cogKey = 'mobility_' + d.key;
    const cog = makeCogBtn(cogKey, base, d.label, (newBase, newTotal, key) => {
      // Store bonuses in mobilityBonuses
      mobilityBonuses[d.key] = getBonuses(cogKey);
      renderMovement();
    });
    // Sync statBonuses to mobilityBonuses on open
    const origCog = cog.onclick;
    cog.onclick = (e) => {
      statBonuses[cogKey] = mobilityBonuses[d.key] || [];
      origCog(e);
    };

    const controls = document.createElement('div');
    controls.style.cssText = 'display:flex;align-items:center;gap:5px;';
    controls.appendChild(valNode);
    controls.appendChild(cog);

    row.appendChild(nameDiv);
    row.appendChild(controls);
    c.appendChild(row);
  });
}


// ── Attribute → Combat Stat Links ──────────────────────────────
// Spell Power scales with WIL, Mana Regen scales with INT
// These are BASE contributions from attributes — background/feature bonuses
// are added on top via the cog system.
let attrSpellPowerBase = 0;
let attrManaRegenBase = 0;

function recalcAttrCombatLinks() {
  const wil = attrVals['wil'] || 0;
  const int_ = attrVals['int'] || 0;
  const oldSP = attrSpellPowerBase;
  const oldMR = attrManaRegenBase;
  
  // Update spell power: remove old attr contribution, add new
  combatVals['spellpower'] = (combatVals['spellpower'] || 0) - oldSP + wil;
  attrSpellPowerBase = wil;
  
  // Update mana regen: remove old attr contribution, add new
  combatVals['manaregen'] = (combatVals['manaregen'] || 0) - oldMR + int_;
  attrManaRegenBase = int_;
  
  // Re-render combat stats display
  if (typeof renderCombat === 'function') renderCombat();
  // Update spell page displays
  if (typeof updateSpellPageManaDisplay === 'function') updateSpellPageManaDisplay();
}

// Threshold recalc — now handled inside equipment slot state block above
// Call renderMovement after any STR change, recalcVitals after CON, recalcThresholds after AGI
const _origNudgeAttr = nudgeAttr;
nudgeAttr = function(k, d) {
  _origNudgeAttr(k, d);
  if (k === 'str') renderMovement();
  if (k === 'con') recalcVitals();
  if (k === 'int') { if (typeof recalcAttrCombatLinks === 'function') recalcAttrCombatLinks(); }
  if (k === 'wil') { if (typeof recalcAttrCombatLinks === 'function') recalcAttrCombatLinks(); }
  if (k === 'agi') { recalcThresholds(); if (typeof recalcWeaponSpeed === 'function') recalcWeaponSpeed(); }
};

// Languages
const activeLangs=new Set();
function renderLangTags(){const c=document.getElementById('lang-tags');c.innerHTML='';activeLangs.forEach(l=>{const t=document.createElement('span');t.className='lang-tag';t.innerHTML=`${l} <span class="rm" onclick="removeLang(this,'${l.replace(/'/g,"\\'")}')" title="Remove">✕</span>`;c.appendChild(t);});}
function addLanguage(){const sel=document.getElementById('lang-select');const cust=document.getElementById('lang-custom');if(sel.value==='Custom…'){cust.style.display='block';cust.focus();sel.value='';return;}if(sel.value){activeLangs.add(sel.value);sel.value='';renderLangTags();}}
function removeLang(el,l){activeLangs.delete(l);renderLangTags();}
document.getElementById('lang-select')?.addEventListener('change',function(){if(this.value==='Custom…'){document.getElementById('lang-custom').style.display='block';document.getElementById('lang-custom').focus();this.value='';}});
document.getElementById('lang-custom')?.addEventListener('keydown',function(e){if(e.key==='Enter'){const v=this.value.trim();if(v){activeLangs.add(v);renderLangTags();}this.value='';this.style.display='none';}});

// Conditions
const condList=['Blinded','Charmed','Deafened','Exhausted','Frightened','Grappled','Incapacitated','Paralyzed','Poisoned','Prone','Restrained','Stunned'];
const activeConds=new Set();
function renderConditions(){const c=document.getElementById('conditions');c.innerHTML='';const sel=document.createElement('select');sel.className='cond-sel';sel.innerHTML='<option value="">+ Add condition</option>'+condList.map(x=>`<option>${x}</option>`).join('');sel.onchange=()=>{if(sel.value){activeConds.add(sel.value);sel.value='';renderConditions();}};c.appendChild(sel);const tags=document.createElement('div');tags.className='cond-tags';activeConds.forEach(x=>{const t=document.createElement('span');t.className='cond-tag';t.textContent=x;t.title='Click to remove';t.onclick=()=>{activeConds.delete(x);renderConditions();};tags.appendChild(t);});c.appendChild(tags);}

// Tabs
// ── Equipment slot state ──────────────────────────────────────────────────
const equippedSlots = {}; // slotKey → itemName
// New slot system — category-based
const EQUIP_CATS = [
  { id:'weapons',  label:'Weapons & Shields', slots:['weapon1','weapon2'],                 icon:'⚔' },
  { id:'armour',   label:'Armour',            slots:['armour1'],                            icon:'🛡' },
  { id:'clothing', label:'Clothing',          slots:['cloth1','cloth2','cloth3','cloth4'],  icon:'👕' },
  { id:'jewellery',label:'Jewellery',         slots:['jewel1','jewel2','jewel3','jewel4','jewel5'], icon:'💍' },
  { id:'potions',  label:'Potions',           slots:['potion1','potion2','potion3'],        icon:'🧪' },
];
const allSlotKeys = EQUIP_CATS.flatMap(c => c.slots);
// Two-handed weapons still occupy weapon1+weapon2

// Items that occupy both hands when equipped
const TWO_HANDED_KEYWORDS = ['two-handed','twohanded','greataxe','greatsword','longbow','shortbow','light crossbow','hand crossbow','quarterstaff','spear'];

function isTwoHanded(itemName) {
  if (!itemName) return false;
  const n = itemName.toLowerCase();
  // Also check inventory notes for two-handed tag
  let twoHanded = false;
  document.querySelectorAll('#inv-body tr').forEach(tr => {
    const nameInp = tr.querySelector('input.inv-cell:not(.num)');
    if (nameInp && nameInp.value.trim() === itemName) {
      const notes = tr.querySelector('input.inv-cell:not(.num):last-of-type');
      const allTexts = Array.from(tr.querySelectorAll('input,textarea')).map(i => i.value.toLowerCase()).join(' ');
      if (allTexts.includes('two-handed') || allTexts.includes('twohanded') || allTexts.includes('two handed')) twoHanded = true;
    }
  });
  if (twoHanded) return true;
  return TWO_HANDED_KEYWORDS.some(k => n.includes(k));
}

// getEquippedArmourValue replaced by getEquippedArmourPerThreshold above

// Per-threshold armour values: each equipped armour item has av_minor, av_moderate, av_major
function getEquippedArmourPerThreshold() {
  const out = {minor:0, moderate:0, major:0};
  const equippedNames = Object.values(equippedSlots).filter(Boolean);
  const counted = new Set();
  equippedNames.forEach(name => {
    if (counted.has(name)) return;
    counted.add(name);
    document.querySelectorAll('#inv-body tr').forEach(tr => {
      const nameInp = tr.querySelector('input.inv-cell:not(.num)');
      const typeSel = tr.querySelector('.inv-type-sel');
      if (nameInp && nameInp.value.trim() === name && typeSel &&
          (typeSel.value === 'Armour' || typeSel.value === 'Magic')) {
        out.minor    += parseInt(tr.querySelector('.inv-av-minor')?.value)    || 0;
        out.moderate += parseInt(tr.querySelector('.inv-av-moderate')?.value) || 0;
        out.major    += parseInt(tr.querySelector('.inv-av-major')?.value)    || 0;
      }
    });
  });
  return out;
}

function recalcThresholds() {
  const agi = attrVals['agi'] || 0;
  const av = getEquippedArmourPerThreshold();
  const minor    = 10 + av.minor    + agi;
  const moderate = 13 + av.moderate + agi;
  const major    = 16 + av.major    + agi;
  const tmEl = document.getElementById('thresh-minor');
  const tmodEl = document.getElementById('thresh-moderate');
  const tmajEl = document.getElementById('thresh-major');
  if (tmEl) tmEl.textContent = minor;
  if (tmodEl) tmodEl.textContent = moderate;
  if (tmajEl) tmajEl.textContent = major;
  const s = agi >= 0 ? '+' : '';
  const el = document.getElementById('thresh-minor-formula');
  if (el) el.textContent = `Base 10 · AV+${av.minor} · AGI${s}${agi}`;
  const elM = document.getElementById('thresh-moderate-formula');
  if (elM) elM.textContent = `Base 13 · AV+${av.moderate} · AGI${s}${agi}`;
  const elJ = document.getElementById('thresh-major-formula');
  if (elJ) elJ.textContent = `Base 16 · AV+${av.major} · AGI${s}${agi}`;
}

function isItemEquipped(itemName) {
  return Object.values(equippedSlots).includes(itemName);
}

function setSlot(slotKey, itemName) {
  const prevItem = equippedSlots[slotKey];
  const prevOtherSlot = slotKey === 'weapon1' ? 'weapon2' : slotKey === 'weapon2' ? 'weapon1' : null;

  // If equipping — clear from wherever it currently is first (one item per slot)
  if (itemName) {
    allSlotKeys.forEach(k => {
      if (equippedSlots[k] === itemName && k !== slotKey) _clearSlotDisplay(k);
    });
  }

  equippedSlots[slotKey] = itemName || null;
  _updateSlotDisplay(slotKey, itemName);

  // Two-handed: also fill/clear the other hand
  if (slotKey === 'weapon1' || slotKey === 'weapon2') {
    const other = slotKey === 'weapon1' ? 'weapon2' : 'weapon1';
    if (itemName && isTwoHanded(itemName)) {
      equippedSlots[other] = itemName;
      _updateSlotDisplay(other, itemName, true);
    } else if (prevItem && isTwoHanded(prevItem)) {
      // Was two-handed before, clear other hand
      if (equippedSlots[other] === prevItem) {
        equippedSlots[other] = null;
        _clearSlotDisplay(other);
      }
    } else {
      // If other hand had same 2H item as new item, clear it
      if (equippedSlots[other] === itemName && itemName) {
        equippedSlots[other] = null;
        _clearSlotDisplay(other);
      }
    }
  }

  recalcThresholds();
}

function _clearSlotDisplay(slotKey) {
  equippedSlots[slotKey] = null;
  _updateSlotDisplay(slotKey, null);
}

function _updateSlotDisplay(slotKey, itemName, twoH) {
  const val = document.getElementById('slotval-' + slotKey);
  const slot = document.getElementById('slot-' + slotKey);
  if (!val || !slot) return;
  if (itemName) {
    val.textContent = itemName;
    val.classList.remove('empty');
    slot.classList.remove('equipped','two-handed');
    slot.classList.add(twoH ? 'two-handed' : 'equipped');
  } else {
    val.textContent = 'empty';
    val.classList.add('empty');
    slot.classList.remove('equipped','two-handed');
  }
}

function openSlotPopup(e, slotKey) {
  e.stopPropagation();
  document.querySelectorAll('.slot-popup.open').forEach(p => { if (p.id !== 'popup-'+slotKey) p.classList.remove('open'); });
  const popup = document.getElementById('popup-' + slotKey);
  if (popup.classList.contains('open')) { popup.classList.remove('open'); return; }

  const allItems = [];
  document.querySelectorAll('#inv-body tr').forEach(tr => {
    const inp = tr.querySelector('input.inv-cell:not(.num)');
    if (inp && inp.value.trim()) allItems.push(inp.value.trim());
  });
  popup.innerHTML = '';

  if (allItems.length === 0) {
    const em = document.createElement('div');
    em.className = 'slot-popup-item disabled';
    em.textContent = 'No items in inventory';
    popup.appendChild(em);
  } else {
    allItems.forEach(name => {
      const item = document.createElement('div');
      const alreadyEquipped = isItemEquipped(name) && equippedSlots[slotKey] !== name;
      item.className = 'slot-popup-item' + (alreadyEquipped ? ' disabled' : '');
      const tw = isTwoHanded(name) ? ' ⟦2H⟧' : '';
      item.textContent = name + tw;
      if (equippedSlots[slotKey] === name) item.style.color = 'var(--gold-bright)';
      if (alreadyEquipped) {
        item.title = 'Already equipped elsewhere';
      } else {
        item.onclick = ev => { ev.stopPropagation(); setSlot(slotKey, name); popup.classList.remove('open'); };
      }
      popup.appendChild(item);
    });
  }

  if (equippedSlots[slotKey]) {
    const unequip = document.createElement('div');
    unequip.className = 'slot-popup-item unequip';
    unequip.textContent = '✕ Unequip';
    unequip.onclick = ev => { ev.stopPropagation(); setSlot(slotKey, null); popup.classList.remove('open'); };
    popup.appendChild(unequip);
  }

  // Position popup — safe whether doll is visible or hidden
  popup.style.top = '100%';
  popup.style.bottom = 'auto';
  popup.style.left = '50%';
  popup.style.transform = 'translateX(-50%)';
  popup.classList.add('open');
}

document.addEventListener('click', () => {
  document.querySelectorAll('.slot-popup.open').forEach(p => p.classList.remove('open'));
});

allSlotKeys.forEach(key => {
  const slot = document.getElementById('slot-' + key);
  if (!slot) return; // slot may not exist in DOM (e.g. doll removed)
  slot.addEventListener('dragover', e => { e.preventDefault(); slot.classList.add('drag-over'); });
  slot.addEventListener('dragleave', () => slot.classList.remove('drag-over'));
  slot.addEventListener('drop', e => {
    e.preventDefault(); slot.classList.remove('drag-over');
    const name = e.dataTransfer.getData('text/plain');
    if (name) setSlot(key, name);
  });
});

// ── Premade Items Database ─────────────────────────────────────────────────
// PREMADE_ITEMS — moved to data/premade_items.js

// ITEM_CATS — moved to data/equipment.js
let modalActiveCat = 'All';

// Open premade picker


// Open custom item form
function openCustomItemForm() {
  document.getElementById('custom-item-modal').classList.add('open');
  document.getElementById('ci-name').value='';
  document.getElementById('ci-type').value='General';
  document.getElementById('ci-qty').value='1';
  document.getElementById('ci-wt').value='';
  document.getElementById('ci-val').value='';
  const f = document.getElementById('ci-av-minor'); if(f) f.value='0';
  const f2 = document.getElementById('ci-av-moderate'); if(f2) f2.value='0';
  const f3 = document.getElementById('ci-av-major'); if(f3) f3.value='0';
  document.getElementById('ci-notes').value='';
  document.getElementById('ci-av-row').style.display='none';
  const r2 = document.getElementById('ci-av-row2'); if(r2) r2.style.display='none';
  document.getElementById('ci-name').focus();
}

function closeModalById(id, e) {
  if (e && e.target !== document.getElementById(id)) return;
  document.getElementById(id).classList.remove('open');
}

function closeItemPicker(e) { closeModalById('item-picker-modal', e); }
function closeCustomForm(e) { closeModalById('custom-item-modal', e); }

function submitCustomItem() {
  const name = document.getElementById('ci-name').value.trim();
  if (!name) { document.getElementById('ci-name').focus(); return; }
  const type = document.getElementById('ci-type').value;
  const qty = parseInt(document.getElementById('ci-qty').value) || 1;
  const wt = parseFloat(document.getElementById('ci-wt').value) || 0;
  const val = document.getElementById('ci-val').value.trim();
  const avMinor = parseInt(document.getElementById('ci-av-minor')?.value) || 0;
  const avMod = parseInt(document.getElementById('ci-av-moderate')?.value) || 0;
  const avMaj = parseInt(document.getElementById('ci-av-major')?.value) || 0;
  const notes = document.getElementById('ci-notes').value.trim();
  addInvRow(name, qty, wt, val, notes, type, avMinor, avMod, avMaj);
  document.getElementById('custom-item-modal').classList.remove('open');
}

function renderModalCats() {
  const c = document.getElementById('modal-cats');
  c.innerHTML = '';
  ITEM_CATS.forEach(cat => {
    const b = document.createElement('button');
    b.className = 'modal-cat-btn' + (cat === modalActiveCat ? ' active' : '');
    b.textContent = cat;
    b.onclick = () => { modalActiveCat = cat; renderModalCats(); renderModalItems(); };
    c.appendChild(b);
  });
}

function renderModalItems() {
  const c = document.getElementById('modal-items');
  const q = document.getElementById('modal-search').value.trim().toLowerCase();
  c.innerHTML = '';
  const filtered = PREMADE_ITEMS.filter(item =>
    (modalActiveCat === 'All' || item.cat === modalActiveCat) &&
    (!q || item.name.toLowerCase().includes(q) || item.notes.toLowerCase().includes(q))
  );
  if (!filtered.length) {
    c.innerHTML = '<div style="font-family:Crimson Pro,serif;color:var(--gold-dim);padding:14px;text-align:center;opacity:.6;">No items found</div>';
    return;
  }
  filtered.forEach(item => {
    const row = document.createElement('div');
    row.className = 'modal-item';
    row.innerHTML = `<span class="modal-item-cat">${item.cat}</span><span class="modal-item-name">${item.name}</span><span class="modal-item-detail">${item.wt > 0 ? item.wt+' kg · ' : ''}${item.val}</span>`;
    row.onclick = () => {
      addInvRow(item.name, 1, item.wt, item.val, item.notes, item.cat, item.av, 0, 0);
      document.getElementById('item-picker-modal').classList.remove('open');
    };
    c.appendChild(row);
  });
}

// ── Inventory ──────────────────────────────────────────────────────────────
let invId = 0;
const PROF_LEVELS = ['none','proficient','expertise','mastery'];
const PROF_LABELS = {none:'—',proficient:'✦ Prof',expertise:'✦✦ Expert',mastery:'✦✦ Master'};

// Map type to the correct section tbody
function getInvTableBody(type) {
  if (type === 'Weapon') return document.getElementById('inv-weapons');
  if (type === 'Armour' || type === 'Shield') return document.getElementById('inv-armour');
  return document.getElementById('inv-other');
}


function clearInventory() {
  // Clear inventory tbody contents (NOT the table structure)
  ['inv-weapons','inv-armour','inv-other'].forEach(id => {
    const tbody = document.getElementById(id);
    if (tbody) tbody.innerHTML = '';
  });
  // Reset weapon/armour row tracking
  invId = 0;
  if (typeof weaponRowId !== 'undefined') weaponRowId = 0;
  if (typeof weaponRows !== 'undefined') { for (const k in weaponRows) delete weaponRows[k]; }
  if (typeof armourRowId !== 'undefined') armourRowId = 0;
  if (typeof armourRows !== 'undefined') { for (const k in armourRows) delete armourRows[k]; }
  if (typeof invEquipped !== 'undefined') { for (const k in invEquipped) delete invEquipped[k]; }
  if (typeof profState !== 'undefined') { for (const k in profState) delete profState[k]; }
  // Clear equipped slots
  if (typeof equippedSlots !== 'undefined') {
    for (const k in equippedSlots) equippedSlots[k] = null;
  }
  // Reset encumbrance and visibility
  try { calcTotalEnc(); } catch(e) {}
  try { if (typeof updateInvSectionVisibility === 'function') updateInvSectionVisibility(); } catch(e) {}
}

function addInvRow(name='', qty=1, wt='', val='', notes='', type='General', avMinor=0, avModerate=0, avMajor=0) {
  const av = avMinor; // legacy compat
  const id = invId++;
  const tbody = getInvTableBody(type) || document.getElementById('inv-other');
  const tr = document.createElement('tr');
  tr.id = 'inv-' + id;
  tr.draggable = true;
  tr.dataset.type = type;

  tr.innerHTML = `
    <td><span class="inv-drag-handle" title="Drag to equip slot">⠿</span></td>
    <td><input class="inv-cell" type="text" value="${name}" placeholder="Item name…" oninput="refreshSlotDropdowns()"></td>
    <td><input class="inv-cell num" type="number" min="1" value="${qty}" oninput="calcEnc()"></td>
    <td><input class="inv-cell num" type="number" min="0" step="0.1" value="${wt||''}" placeholder="0" oninput="calcEnc()"></td>
    <td><input class="inv-cell num" type="text" value="${val}" placeholder="—"></td>
    <td><input class="inv-cell" type="text" value="${notes}" placeholder="Notes…"></td>
    <td style="text-align:center;"><button class="armour-equip-btn unequipped" id="inv-equip-${id}" onclick="invToggleEquip(${id})">Equip</button></td>
    <td><button class="btn-del" onclick="delInvRow(${id})">✕</button></td>`;

  tr.addEventListener('dragstart', e => {
    const nameInp = tr.querySelector('input.inv-cell:not(.num)');
    e.dataTransfer.setData('text/plain', nameInp ? nameInp.value.trim() : '');
    e.dataTransfer.effectAllowed = 'copy';
    tr.classList.add('inv-dragging');
  });
  tr.addEventListener('dragend', () => tr.classList.remove('inv-dragging'));

  tbody.appendChild(tr);
  calcEnc();
  recalcThresholds();
  try { updateInvSectionVisibility(); } catch(e) {}
}

let invEquipped = {}; // invId → bool

function invToggleEquip(id) {
  invEquipped[id] = !invEquipped[id];
  const btn = document.getElementById('inv-equip-' + id);
  if (btn) {
    btn.className = invEquipped[id] ? 'armour-equip-btn equipped' : 'armour-equip-btn unequipped';
    btn.textContent = invEquipped[id] ? '✦ Equipped' : 'Equip';
  }
  renderEquippedInline();
}

const profState = {}; // id → profLevel index

function updateInvSectionVisibility() {
  ['weapons','armour','other'].forEach(sec => {
    const tbody = document.getElementById('inv-' + sec);
    const section = document.getElementById('inv-section-' + sec);
    if (tbody && section) {
      section.style.display = tbody.rows.length === 0 ? 'none' : '';
    }
  });
}

function delInvRow(id) {
  const r = document.getElementById('inv-' + id);
  if (r) {
    const nameInp = r.querySelector('input.inv-cell:not(.num)');
    if (nameInp) {
      const name = nameInp.value.trim();
      allSlotKeys.forEach(k => { if (equippedSlots[k] === name) { equippedSlots[k]=null; _clearSlotDisplay(k); } });
    }
    r.remove();
  }
  calcEnc();
  recalcThresholds();
  try { updateInvSectionVisibility(); } catch(e) {}
}

function refreshSlotDropdowns() {}

function getInventoryNames() {
  const names = [];
  document.querySelectorAll('#inv-weapons tr, #inv-armour tr, #inv-other tr').forEach(tr => {
    const inp = tr.querySelector('input.inv-cell:not(.num)');
    if (inp && inp.value.trim()) names.push(inp.value.trim());
  });
  return names;
}

function calcEnc() { calcTotalEnc(); }

function safeObjValues(name) {
  try { const v = eval(name); return v ? Object.values(v) : []; } catch(e) { return []; }
}

function calcTotalEnc() {
  let t = 0;
  // Legacy table rows (armour, other)
  document.querySelectorAll('#inv-armour tr, #inv-other tr').forEach(r => {
    const nums = r.querySelectorAll('input.num');
    if (nums.length < 2) return;
    t += (parseFloat(nums[0].value)||0) * (parseFloat(nums[1].value)||0);
  });
  // Weapon rows (declared later in script — safe accessor)
  safeObjValues('weaponRows').forEach(w => { t += (w.wt||0) * (w.qty||1); });
  // Armour rows
  safeObjValues('armourRows').forEach(a => { t += (a.wt||0) * (a.qty||1); });
  // Containers
  safeObjValues('containerItems').forEach(c => {
    t += (c.wt || 0);
    if (!c.magicBag) t += c.contents.reduce((s,item) => s + ((item.wt||0)*(item.qty||1)), 0);
  });
  const s = t.toFixed(1) + ' kg';
  const el = document.getElementById('enc-display');
  if (el) el.textContent = 'Encumbrance: ' + s;
  const ed2 = document.getElementById('enc-display2');
  if (ed2) ed2.textContent = s + ' total';
}

// Features
let featId=0;
function addFeature(name='',src='',desc=''){
  const id=featId++;const list=document.getElementById('feat-list');const card=document.createElement('div');card.className='feat-card';card.id='feat-'+id;
  card.innerHTML=`<button class="feat-del" onclick="delFeat(${id})">✕</button><div class="feat-card-top"><input class="feat-name-inp" type="text" value="${name}" placeholder="Feature / trait name…"><input class="feat-src-inp" type="text" value="${src}" placeholder="Source (class, race…)"></div><textarea class="feat-desc-inp" rows="2" placeholder="Description, mechanics, uses per rest…">${desc}</textarea>`;
  list.appendChild(card);
}
function delFeat(id){const el=document.getElementById('feat-'+id);if(el)el.remove();}

// ── Traits ───────────────────────────────────────────────────────
let traitId = 0;
function addTrait(name='', desc='', source='') {
  const id = traitId++;
  const list = document.getElementById('traits-list');
  if (!list) return;
  const card = document.createElement('div');
  card.className = 'feat-card';
  card.id = 'trait-' + id;
  card.innerHTML = `
    <button class="feat-del" onclick="delTrait(${id})">✕</button>
    <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap;">
      <input class="feat-name-inp" type="text" value="${name}" placeholder="Trait name…" style="flex:2;min-width:140px;">
      <input class="feat-src-inp" type="text" value="${source}" placeholder="Source (race, background…)" style="flex:1;min-width:100px;">
    </div>
    <textarea class="feat-desc-inp" rows="2" placeholder="Passive effect description…">${desc}</textarea>`;
  list.appendChild(card);
}
function delTrait(id) { const el = document.getElementById('trait-' + id); if (el) el.remove(); }

// ── Abilities ────────────────────────────────────────────────────
let abilityId = 0;
function addAbility(name='', desc='', source='', usesMax='', usesPer='rest', cost='') {
  const id = abilityId++;
  const list = document.getElementById('abilities-list');
  if (!list) return;
  const card = document.createElement('div');
  card.className = 'feat-card';
  card.id = 'ability-' + id;
  const perOpts = ['rest','encounter','turn','day'].map(p => `<option${p===usesPer?' selected':''}>${p}</option>`).join('');
  card.innerHTML = `
    <button class="feat-del" onclick="delAbility(${id})">✕</button>
    <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap;">
      <input class="feat-name-inp" type="text" value="${name}" placeholder="Ability name…" style="flex:2;min-width:140px;">
      <input class="feat-src-inp" type="text" value="${source}" placeholder="Source (class, training…)" style="flex:1;min-width:100px;">
    </div>
    <div style="display:flex;gap:8px;margin-bottom:6px;flex-wrap:wrap;align-items:flex-end;">
      <div style="flex:0 0 auto;">
        <div style="font-size:8px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:2px;">Uses</div>
        <div style="display:flex;align-items:center;gap:4px;">
          <input type="number" min="0" value="${usesMax}" placeholder="\u221e"
            style="width:40px;background:var(--bg3);border:1px solid var(--border);border-radius:3px;padding:3px 4px;color:var(--amber);font-family:'Cinzel',serif;font-size:12px;font-weight:700;text-align:center;outline:none;">
          <span style="font-size:10px;color:var(--text3);">per</span>
          <select style="background:var(--bg3);border:1px solid var(--border);border-radius:3px;padding:3px 6px;color:var(--text2);font-family:'IM Fell English',Georgia,serif;font-size:11px;outline:none;">${perOpts}</select>
        </div>
      </div>
      <div style="flex:0 0 auto;">
        <div style="font-size:8px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:2px;">Cost</div>
        <input type="text" value="${cost}" placeholder="e.g. 1 action, 5 mana…"
          style="width:130px;background:var(--bg3);border:1px solid var(--border);border-radius:3px;padding:3px 6px;color:var(--blue);font-family:'IM Fell English',Georgia,serif;font-size:11px;outline:none;">
      </div>
    </div>
    <textarea class="feat-desc-inp" rows="2" placeholder="What the ability does, conditions, targets…">${desc}</textarea>`;
  list.appendChild(card);
}
function delAbility(id) { const el = document.getElementById('ability-' + id); if (el) el.remove(); }

// Spells
const slotData={};for(let i=1;i<=9;i++)slotData[i]={total:0,used:0};
function renderSpellSlots(){
  const c=document.getElementById('spell-slots');if(!c)return;
  for(let lvl=1;lvl<=9;lvl++){
    const d=slotData[lvl];const cell=document.createElement('div');cell.className='spell-slot-cell';
    const maxPips=Math.max(d.total,3);
    const pips=Array.from({length:maxPips},(_,i)=>`<div class="ssl-pip${i<d.used?' used':''}" onclick="togglePip(${lvl},${i})"></div>`).join('');
    cell.innerHTML=`<div class="ssl-label">Lvl ${lvl}</div><div class="ssl-pips" id="pips-${lvl}">${pips}</div><input type="number" min="0" max="20" value="${d.total}" title="Total slots at level ${lvl}" style="width:32px;text-align:center;font-family:'Cinzel',serif;font-size:11px;font-weight:700;color:var(--accent2);background:var(--bg3);border:1px solid var(--border);border-radius:3px;padding:1px 3px;outline:none;" oninput="slotData[${lvl}].total=Math.max(0,parseInt(this.value)||0);slotData[${lvl}].used=Math.min(slotData[${lvl}].used,slotData[${lvl}].total);renderSpellSlots();">`;
    c.appendChild(cell);
  }
}
function togglePip(lvl,i){const s=slotData[lvl];s.used=(i<s.used)?i:i+1;renderSpellSlots();}

const schools=['Abjuration','Conjuration','Divination','Enchantment','Evocation','Illusion','Necromancy','Transmutation','Universal'];
const spellTiers=['Tier 1','Tier 2','Tier 3','Tier 4','Tier 5'];
// SP required to unlock each tier
// const TIER_SP_REQ — moved to data/spells.js
// Mana cost ranges per tier (exponential: roughly doubles each tier)
// Tier 1: 1–5  | Tier 2: 6–12 | Tier 3: 13–25 | Tier 4: 26–50 | Tier 5: 51+
// Tier = mana cost bracket: T1:1-5, T2:6-12, T3:13-25, T4:26-50, T5:51+
// const TIER_MANA_RANGE — moved to data/spells.js
// const TIER_MANA_BASE — moved to data/spells.js

function getMaxSpellTier() {
  const sp = (typeof combatVals !== 'undefined' ? (combatVals['spellpower'] || 0) : 0);
  let maxTier = 'Tier 1';
  if (typeof TIER_SP_REQ === 'undefined') return;
  for (const [tier, req] of Object.entries(TIER_SP_REQ)) {
    if (sp >= req) maxTier = tier;
  }
  return maxTier;
}

// Called whenever mana regen or spell power changes
function updateSpellPageManaDisplay() {
  if (typeof updateManaPerTurnDisplay === 'function' && typeof manaLedger !== 'undefined') updateManaPerTurnDisplay();
  const mpCur   = parseInt(document.getElementById('mp-cur')?.value) || 0;
  const mpRegen = (typeof combatVals !== 'undefined' ? (combatVals['manaregen'] || 0) : 0);
  const sp      = (typeof combatVals !== 'undefined' ? (combatVals['spellpower'] || 0) : 0);
  const maxTier = getMaxSpellTier();

  const spmpEl = document.getElementById('spell-page-mp');
  const regenEl = document.getElementById('spell-page-regen');
  const tierEl  = document.getElementById('spell-page-tier');
  const hintEl  = document.getElementById('spell-page-tier-hint');
  const mptEl   = document.getElementById('mana-per-turn');

  if (spmpEl)  spmpEl.textContent  = mpCur;
  if (regenEl) regenEl.textContent = '+' + mpRegen;
  if (tierEl)  tierEl.textContent  = maxTier;
  if (hintEl)  hintEl.textContent  = 'Spell Power ' + sp;
  if (mptEl)   mptEl.textContent   = '+' + mpRegen;

  const dcEl    = document.getElementById('spell-page-dc');
  const bonusEl = document.getElementById('spell-page-bonus');
  if (dcEl)    dcEl.textContent    = (10 + sp);
  if (bonusEl) bonusEl.textContent = 'Damage: fixed';
}
let spellId=0;let activeFilter='Tier 1';

function renderSpellFilters(){
  const c=document.getElementById('spell-filters');c.innerHTML='';
  const sp = (typeof combatVals !== 'undefined' ? (combatVals['spellpower'] || 0) : 0);
  ['All','Tier 1','Tier 2','Tier 3','Tier 4','Tier 5'].forEach(tier=>{
    const req = (typeof TIER_SP_REQ !== 'undefined' ? TIER_SP_REQ[tier] : 0) ?? 0;
    const unlocked = tier === 'All' || sp >= req;
    const b=document.createElement('button');
    b.className='filter-btn'+(activeFilter===tier?' on':'')+(unlocked?'':' locked-tier');
    b.textContent=tier;
    b.title = unlocked ? '' : 'Requires Spell Power ' + req;
    b.style.opacity = unlocked ? '1' : '0.4';
    b.onclick=()=>{activeFilter=tier;renderSpellFilters();filterSpells();};
    c.appendChild(b);
  });
  updateSpellPageManaDisplay();
}
function filterSpells(){document.querySelectorAll('.spell-card').forEach(c=>{c.style.display=(activeFilter==='All'||c.dataset.level===activeFilter)?'':' none';});}

function addSpell(name='', lvl='Tier 1', school='Evocation', cast='', desc='', manaCost='', manaPerTurn='', ongoing=false, delivery='', effect='', power=0, rangem=0, shape='', shapeSize=0, summonCreature=null){
  const id=spellId++;
  const list=document.getElementById('spell-list');
  const card=document.createElement('div');
  card.className='spell-card'; card.id='sc-'+id; card.dataset.level=lvl;
  if (summonCreature) card.dataset.summon = '1';
  const schOpts=schools.map(s=>`<option${s===school?' selected':''}>${s}</option>`).join('');
  const tierOpts=spellTiers.map(t=>`<option${t===lvl?' selected':''}>${t}</option>`).join('');
  const baseMana = manaCost || TIER_MANA_BASE[lvl] || 0;
  const isArea = delivery === 'area';
  const deliveryOpts = ['targeted','area','self'].map(d=>`<option${d===delivery?' selected':''}>${d}</option>`).join('');
  const effectOpts   = ['damage','save','utility'].map(e=>`<option${e===effect?' selected':''}>${e}</option>`).join('');
  const shapeOpts    = ['none','cone','sphere','cube','cylinder','line','emanation'].map(s=>`<option${s===(shape||'none')?' selected':''}>${s}</option>`).join('');
  const dmgLabels    = {0:'—',1:'Minor',2:'Moderate',3:'Major',5:'Critical'};

  // Build summon creature stat block HTML if this is a summon spell
  let creatureHtml = '';
  if (summonCreature) {
    const cr = summonCreature;
    creatureHtml = `
  <!-- Summon Creature Sheet -->
  <div class="sc-creature-block" id="sc-creature-${id}" style="margin-top:8px;padding:10px 12px;border:1px solid rgba(160,112,208,0.35);border-radius:3px;background:rgba(160,112,208,0.05);">
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
      <div style="display:flex;align-items:baseline;gap:6px;">
        <span style="font-family:'Cinzel',serif;font-size:12px;font-weight:700;color:#a070d0;">${cr.name}</span>
        <span style="font-size:9px;color:var(--text3);">${cr.size || 'Medium'}</span>
      </div>
      <div style="font-size:9px;color:var(--text3);">Acts on summoner\u2019s turn</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:6px;margin-bottom:6px;">
      <div style="text-align:center;padding:4px 2px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:3px;">
        <div style="font-size:7px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;">HP</div>
        <div style="font-family:'Cinzel',serif;font-size:14px;font-weight:700;color:var(--red);">
          <span class="sc-cr-hp" data-id="${id}">${cr.hp}</span>/<span class="sc-cr-hpmax" data-id="${id}">${cr.hp}</span>
        </div>
      </div>
      <div style="text-align:center;padding:4px 2px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:3px;">
        <div style="font-size:7px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;">Def</div>
        <div style="font-family:'Cinzel',serif;font-size:14px;font-weight:700;color:var(--green,#55c070);">${cr.def}</div>
      </div>
      <div style="text-align:center;padding:4px 2px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:3px;">
        <div style="font-size:7px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;">Atk</div>
        <div style="font-family:'Cinzel',serif;font-size:14px;font-weight:700;color:var(--amber);">+${cr.atk}</div>
      </div>
      <div style="text-align:center;padding:4px 2px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:3px;">
        <div style="font-size:7px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;">Dmg</div>
        <div style="font-family:'Cinzel',serif;font-size:12px;font-weight:700;color:var(--amber);">${cr.dmg}</div>
      </div>
      <div style="text-align:center;padding:4px 2px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:3px;">
        <div style="font-size:7px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;">Movement</div>
        <div style="font-family:'Cinzel',serif;font-size:14px;font-weight:700;color:#50c8c8;">${cr.movement || 9}m</div>
      </div>
      <div style="text-align:center;padding:4px 2px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:3px;">
        <div style="font-size:7px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;">Wpn Spd</div>
        <div style="font-family:'Cinzel',serif;font-size:14px;font-weight:700;color:#50c8c8;">${cr.weaponSpd || 0}</div>
      </div>
    </div>
    <div class="sc-ability-chips">${(cr.abilities || []).map(a => typeof a === 'object' ? '<span class="sc-ability-chip">' + a.name + '<span class="chip-tip">' + a.desc + '</span></span>' : '').join('')}${typeof cr.abilities === 'string' ? cr.abilities.split(' \u00b7 ').map(s => { const m = s.match(/^([^(]+)\((.+)\)$/); return m ? '<span class="sc-ability-chip">' + m[1].trim() + '<span class="chip-tip">' + m[2].trim() + '</span></span>' : '<span class="sc-ability-chip">' + s + '<span class="chip-tip">' + s + '</span></span>'; }).join('') : ''}</div>
  </div>`;
  }

  card.innerHTML = `
  <button class="spell-del" onclick="delSpell(${id})">✕</button>

  <!-- Row 1: name / tier / school / cast -->
  <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px;">
    <input class="spell-inp" type="text" value="${name}" placeholder="Spell name…" style="flex:2;min-width:140px;">
    <select class="spell-sel" onchange="setSpellLvl(${id},this.value)" style="flex:0 0 auto;">${tierOpts}</select>
    <select class="spell-sel" style="flex:0 0 auto;">${schOpts}</select>
    <input class="spell-meta-inp" type="text" value="${cast}" placeholder="Cast time…" style="flex:1;min-width:80px;">
  </div>

  <!-- Row 2: delivery / effect / power / range / shape / size -->
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:6px;margin-bottom:8px;">
    <div>
      <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:3px;">Delivery</div>
      <select class="spell-sel" style="width:100%;" onchange="spCardUpdateDelivery(${id},this)">${deliveryOpts}</select>
    </div>
    <div>
      <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:3px;">Effect</div>
      <select class="spell-sel" style="width:100%;">${effectOpts}</select>
    </div>
    <div>
      <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:3px;">Power</div>
      <select class="spell-sel" style="width:100%;">
        <option value="0"${power===0?' selected':''}>— None</option>
        <option value="1"${power===1?' selected':''}>1 Minor</option>
        <option value="2"${power===2?' selected':''}>2 Moderate</option>
        <option value="3"${power===3?' selected':''}>3 Major</option>
        <option value="5"${power===5?' selected':''}>5 Critical</option>
      </select>
    </div>
    <div id="sc-range-col-${id}" style="${isArea?'display:none':''}">
      <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:3px;">Range (m)</div>
      <input type="number" min="0" step="1.5" value="${rangem||0}" class="spell-meta-inp" style="width:100%;" placeholder="0">
    </div>
    <div id="sc-shape-col-${id}" style="${!isArea?'display:none':''}">
      <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:3px;">AoE Shape</div>
      <select class="spell-sel" style="width:100%;">${shapeOpts}</select>
    </div>
    <div id="sc-size-col-${id}" style="${!isArea?'display:none':''}">
      <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:3px;">Size (m)</div>
      <input type="number" min="1.5" step="1.5" value="${shapeSize||0}" class="spell-meta-inp" style="width:100%;" placeholder="0">
    </div>
  </div>

  <!-- Row 3: mana cost / per turn / ongoing -->
  <div style="display:flex;gap:8px;margin-bottom:8px;flex-wrap:wrap;align-items:flex-end;">
    <div style="flex:1;min-width:80px;">
      <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:3px;">Mana Cost</div>
      <div style="display:flex;align-items:center;gap:4px;">
        <input type="number" min="0" value="${baseMana}" placeholder="0"
          style="width:52px;background:var(--bg3);border:1px solid var(--border);border-radius:3px;padding:3px 6px;color:var(--blue);font-family:'Cinzel',serif;font-size:13px;font-weight:700;text-align:center;outline:none;">
        <span style="font-size:10px;color:var(--text3);">mana</span>
      </div>
    </div>
    <div style="flex:1;min-width:100px;">
      <div style="font-size:9px;color:var(--text3);text-transform:uppercase;letter-spacing:1px;margin-bottom:3px;">Per Turn</div>
      <div style="display:flex;align-items:center;gap:4px;">
        <input type="number" min="0" value="${manaPerTurn||0}" placeholder="0"
          style="width:52px;background:var(--bg3);border:1px solid var(--border);border-radius:3px;padding:3px 6px;color:var(--amber);font-family:'Cinzel',serif;font-size:13px;font-weight:700;text-align:center;outline:none;">
        <span style="font-size:10px;color:var(--text3);">/ turn</span>
        <label style="display:flex;align-items:center;gap:3px;font-size:10px;color:var(--text3);cursor:pointer;margin-left:4px;">
          <input type="checkbox" ${ongoing?'checked':''} style="accent-color:var(--amber);"> Ongoing
        </label>
      </div>
    </div>
    <div style="flex:1;min-width:80px;">
      <div style="font-size:9px;color:var(--text3);margin-bottom:3px;">Targets (area): capped at Spell Power</div>
    </div>
  </div>

  <!-- Row 4: description -->
  <textarea class="spell-desc-inp" rows="2" placeholder="Effect description, duration, conditions…">${desc}</textarea>
  ${creatureHtml}`;

  list.appendChild(card);
  const colLabels=document.getElementById('spell-col-labels');if(colLabels)colLabels.style.display='grid';
  filterSpells();
  try { closeSpellCalc(); } catch(e) {}
}

function spCardUpdateDelivery(id, sel) {
  const isArea = sel.value === 'area';
  const rangeCol = document.getElementById('sc-range-col-'+id);
  const shapeCol = document.getElementById('sc-shape-col-'+id);
  const sizeCol  = document.getElementById('sc-size-col-'+id);
  if (rangeCol) rangeCol.style.display = isArea ? 'none' : '';
  if (shapeCol) shapeCol.style.display = isArea ? '' : 'none';
  if (sizeCol)  sizeCol.style.display  = isArea ? '' : 'none';
}
function setSpellLvl(id,lv){const c=document.getElementById('sc-'+id);if(c){c.dataset.level=lv;filterSpells();}}
function delSpell(id){const el=document.getElementById('sc-'+id);if(el)el.remove();}

// Init
try { renderCombat();renderAttributes();renderPerception();renderArmour();renderEquipment();renderMovement();renderConditions();renderSpellFilters();
const _gSel=document.getElementById('gender-select');if(_gSel&&!_gSel.value){_gSel.value='male';setGenderFromSelect('male');}
recalcThresholds();
// Init vitals with correct starting values (CON=0, INT=0, Level=1)
vitals.hp.max=3;vitals.hp.cur=3;vitals.mp.max=0;vitals.mp.cur=0;
renderPips('hp');renderPips('mp'); } catch(e) { console.warn('Init block 1:', e.message); }
// Leather Armour now added via addArmourRow()
// Default pack removed — packs come from wizard starter packs


// ── DICE ROLLER ──────────────────────────────────────────────────────
let diceState = { die: 20, count: 1, modifier: 0, label: '', history: [] };
let dicePopupOpen = false;

function createDicePopup() {
  if (document.getElementById('dice-popup')) return;
  const el = document.createElement('div');
  el.id = 'dice-popup';
  el.className = 'dice-popup';
  el.innerHTML = `
    <div class="dice-popup-title">
      <span>⚄ d20 — <span id="dp-stat-label">—</span></span>
      <button class="dice-close" onclick="closeDicePopup()">✕</button>
    </div>
    <div class="dice-count-row">
      <span>Roll</span>
      <input class="dice-count-inp" id="dp-count" type="number" min="1" max="20" value="1">
      <span>dice</span>
    </div>
    <div class="dice-mod-row">
      <span>Modifier</span>
      <input class="dice-mod-inp" id="dp-mod" type="number" value="0">
      <span style="font-family:'IM Fell English',serif;">(attr auto-applied)</span>
    </div>
    <button class="dice-roll-btn" onclick="rollDice()">⚄ Roll!</button>
    <div class="dice-result" id="dp-result">
      <div class="dice-result-total" id="dp-total">—</div>
      <div class="dice-result-break" id="dp-break"></div>
      <div class="dice-result-rolls" id="dp-rolls"></div>
    </div>
    <div class="dice-history" id="dp-history"></div>
  `;
  document.body.appendChild(el);

  // Close on outside click
  document.addEventListener('click', e => {
    const popup = document.getElementById('dice-popup');
    if (popup && !popup.contains(e.target) && dicePopupOpen) {
      closeDicePopup();
    }
  });
}

 // d20 only — no die selector

function openDicePopup(label, modifier, event) {
  createDicePopup();
  diceState.label = label;
  diceState.modifier = modifier;
  diceState.die = 20;
  diceState.count = 1;

  document.getElementById('dp-stat-label').textContent = label;
  document.getElementById('dp-count').value = 1;
  document.getElementById('dp-mod').value = modifier;
  document.getElementById('dp-result').classList.remove('show');
  diceState.die = 20;

  // Position popup near the click
  const popup = document.getElementById('dice-popup');
  popup.classList.add('open');
  dicePopupOpen = true;

  const x = event.clientX, y = event.clientY;
  const pw = 240, ph = 360;
  const vw = window.innerWidth, vh = window.innerHeight;
  popup.style.left = Math.min(x + 10, vw - pw - 16) + 'px';
  popup.style.top = Math.min(y + 10, vh - ph - 16) + 'px';

  event.stopPropagation();
}

function closeDicePopup() {
  const popup = document.getElementById('dice-popup');
  if (popup) popup.classList.remove('open');
  dicePopupOpen = false;
}

function rollDice() {
  const die = diceState.die;
  const count = Math.max(1, parseInt(document.getElementById('dp-count').value) || 1);
  const mod = parseInt(document.getElementById('dp-mod').value) || 0;

  const rolls = Array.from({length: count}, () => Math.floor(Math.random() * die) + 1);
  const sum = rolls.reduce((a,b) => a+b, 0);
  const total = sum + mod;

  const dpTot=document.getElementById('dp-total');if(dpTot)dpTot.textContent=total;
  const dpBrk=document.getElementById('dp-break');if(dpBrk)dpBrk.textContent=count+'d'+die + (mod !== 0 ? (mod > 0 ? ' + ' + mod : ' − ' + Math.abs(mod)) : '');
  const dpRls=document.getElementById('dp-rolls');if(dpRls)dpRls.textContent='Rolls: ['+rolls.join(', ')+']'+(mod!==0?' + '+mod:'');
  document.getElementById('dp-result').classList.add('show');

  // Colour code the total (always d20)
  const totalEl = document.getElementById('dp-total');
  if (count === 1) {
    if (rolls[0] === 20) { totalEl.style.color = 'var(--accent2)'; } // nat 20 = gold
    else if (rolls[0] === 1) { totalEl.style.color = 'var(--red)'; } // nat 1 = red
    else { totalEl.style.color = 'var(--accent2)'; }
  } else {
    totalEl.style.color = 'var(--accent2)';
  }

  // Add to history
  const label = diceState.label;
  diceState.history.unshift({ label, expr: count+'d'+die+(mod?'+'+ mod:''), total, rolls });
  if (diceState.history.length > 8) diceState.history.pop();
  renderDiceHistory();
}

function renderDiceHistory() {
  const c = document.getElementById('dp-history');
  if (!c) return;
  c.innerHTML = '';
  diceState.history.forEach(h => {
    const row = document.createElement('div');
    row.className = 'dice-history-entry';
    row.innerHTML = `<span>${h.label} · ${h.expr}</span><span class="h-total">${h.total}</span>`;
    c.appendChild(row);
  });
}

// Patch renderAttributes to make names clickable
const _origRenderAttributes = renderAttributes;
renderAttributes = function() {
  _origRenderAttributes();
  document.querySelectorAll('#attributes .attr-row').forEach((row, i) => {
    const nameEl = row.querySelector('.attr-name');
    const key = attrDefs[i]?.key;
    if (nameEl && key) {
      nameEl.onclick = (e) => {
        e.stopPropagation();
        const mod = attrVals[key] || 0;
        openDicePopup(attrDefs[i].label, mod, e);
      };
    }
  });
};

// Patch renderPerception to make names clickable
const _origRenderPerception = renderPerception;
renderPerception = function() {
  _origRenderPerception();
  document.querySelectorAll('#perception .perc-row').forEach((row, i) => {
    const nameEl = row.querySelector('.perc-name');
    const key = percDefs[i]?.key;
    if (nameEl && key) {
      nameEl.onclick = (e) => {
        e.stopPropagation();
        const mod = percVals[key] || 0;
        openDicePopup(percDefs[i].label, mod, e);
      };
    }
  });
};


// ── DOLL IMAGE UPLOAD & MODE SWITCHING ──────────────────────────────
// dollMode and currentGenderLocal moved to top of file

function _showGenderFigure(gender) {
  const f = document.getElementById('doll-female');
  const m = document.getElementById('doll-male');
  if (f) f.style.display = (gender === 'female') ? 'block' : 'none';
  if (m) m.style.display = (gender === 'male') ? 'block' : 'none';
}

function setGender(gender) {
  currentGenderLocal = gender;
  // Only swap figures if we're in the default (gender figure) mode
  if (dollMode === 'svg') {
    _showGenderFigure(gender);
  }
  // Update dropdown to stay in sync
  const sel = document.getElementById('gender-select');
  if (sel) sel.value = gender;
}

function loadDollImage(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const img = document.getElementById('doll-custom-img');
    img.src = ev.target.result;
    img.classList.add('visible');
    document.getElementById('doll-upload-zone').classList.remove('visible');
    document.getElementById('doll-body').classList.add('has-custom');
  };
  reader.readAsDataURL(file);
}

function setGenderFromSelect(val) {
  setGender(val);
}

// (doll system removed)


/* ── Page/section switching ───────────────────────────────────── */

// Mobile bottom nav — syncs with topbar tabs
function mobileNav(name, btn) {
  // Switch page section
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.getElementById('page-' + name)?.classList.add('active');
  
  // Update bottom nav active state
  document.querySelectorAll('.mobile-nav-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  
  // Also sync topbar tabs (for consistency)
  document.querySelectorAll('.topbar-tab').forEach(b => {
    b.classList.toggle('active', b.textContent.trim().toLowerCase() === name);
  });
  
  // Trigger page-specific refreshes
  if (name === 'spells' && typeof updateSpellPageManaDisplay === 'function') {
    setTimeout(() => updateSpellPageManaDisplay(), 0);
  }
  
  // Scroll to top of content
  document.querySelector('.main')?.scrollTo(0, 0);
  
  // Collapse sidebar on mobile when switching tabs
  const sidebar = document.querySelector('.sidebar');
  if (sidebar && window.innerWidth <= 768) sidebar.classList.add('mobile-collapsed');
}

function switchTopTab(name, btn) {
  if (name === 'skills-only') setTimeout(() => { if (typeof renderSkills === 'function') renderSkills(); }, 0);
  if (name === 'spells') setTimeout(() => { if (typeof updateSpellPageManaDisplay === 'function') updateSpellPageManaDisplay(); }, 0);
  document.querySelectorAll('.page-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.topbar-tab').forEach(b => b.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');
  btn.classList.add('active');
  // Sync mobile bottom nav
  document.querySelectorAll('.mobile-nav-btn').forEach(b => {
    const label = b.textContent.trim().toLowerCase();
    const mapping = {stats:'stats',items:'inventory',traits:'features',magic:'spells',notes:'notes'};
    b.classList.toggle('active', mapping[label] === name);
  });
}

function updateNameDisplay(val) {
  const el = document.getElementById('char-name-display');
  if (el) el.textContent = val || 'Unnamed Hero';
}

/* ── Inventory section toggle ─────────────────────────────────── */
function toggleInvSection(sec, headEl) {
  const body = document.getElementById('inv-section-body-' + sec);
  if (!body) return;
  const chevron = headEl.querySelector('.inv-chevron');
  if (body.classList.contains('collapsed')) {
    body.classList.remove('collapsed');
    if (chevron) chevron.textContent = '▼';
  } else {
    body.classList.add('collapsed');
    if (chevron) chevron.textContent = '▶';
  }
}

/* ── Open premade picker filtered to a type ──────────────────── */
let _pickerTargetType = null;
function openCustomItemFormFromPicker() {
  closeItemPicker();
  openCustomItemForm();
}

/* ── Equipped slots list panel (Equipment page) ──────────────── */
const SLOT_LABELS = {
  head:'Head',body:'Body',back:'Back',waist:'Waist',
  lhand:'L. Hand',rhand:'R. Hand',
  ring1:'Ring 1',ring2:'Ring 2',ring3:'Ring 3',ring4:'Ring 4',
  feet:'Feet'
};
function renderEquippedSlotsList() {
  const c = document.getElementById('equipped-slots-list');
  if (!c) return;
  c.innerHTML = '';
  allSlotKeys.forEach(key => {
    const item = equippedSlots[key];
    const row = document.createElement('div');
    row.className = 'equipped-slot-row' + (item ? ' filled' : '');
    row.innerHTML = `
      <span class="esr-label">${SLOT_LABELS[key] || key}</span>
      <span class="esr-value${item ? '' : ' empty'}">${item || '— empty —'}</span>
      <span class="esr-icon">${item ? '⚔' : '○'}</span>
    `;
    row.onclick = () => openSlotPopup({ stopPropagation:()=>{} }, key);
    c.appendChild(row);
  });
}

/* ── Inventory section item counts ───────────────────────────── */
const _origUpdateVis = updateInvSectionVisibility;
updateInvSectionVisibility = function() {
  _origUpdateVis();
  ['weapons','armour','other'].forEach(sec => {
    const tbody = document.getElementById('inv-' + sec);
    const countEl = document.getElementById('inv-count-' + sec);
    if (tbody && countEl) {
      const n = tbody.rows.length;
      countEl.textContent = n > 0 ? `(${n})` : '';
    }
  });
};

/* ── Override renderAttributes/Perception for new grid layout ── */
// renderAttributes override — uses cog system
const _origRenderAttr2 = renderAttributes;
renderAttributes = function() {
  const c = document.getElementById('attributes');
  if (!c) return;
  c.innerHTML = '';
  const CIRC = 113.1;
  attrDefs.forEach(d => {
    const base = attrVals[d.key];
    const total = getTotal('attr_' + d.key, base);
    const cls = total > 0 ? 'positive' : total < 0 ? 'negative' : '';
    const ringCls = total > 0 ? 'pos' : total < 0 ? 'neg' : 'zero';
    const s = total > 0 ? '+' : '';
    const bonuses = getBonuses('attr_' + d.key);
    const tipHtml = bonuses.length ? buildTooltipHTML('attr_' + d.key, base) : null;
    const pct = Math.max(0, Math.min(100, ((total + 5) / 10) * 100));
    const offset = CIRC - (pct / 100) * CIRC;

    const cell = document.createElement('div');
    cell.className = 'attr-cell';

    const nameDiv = document.createElement('div');
    nameDiv.className = 'attr-name';
    nameDiv.id = 'aname-' + d.key;
    nameDiv.textContent = d.label;
    nameDiv.onclick = (e) => { e.stopPropagation(); openDicePopup(d.label, total, e); };

    const circleDiv = document.createElement('div');
    circleDiv.className = 'attr-stat-circle';
    circleDiv.innerHTML = `<svg viewBox="0 0 44 44"><circle class="attr-ring-bg" cx="22" cy="22" r="18"/><circle class="attr-ring-fill ${ringCls}" cx="22" cy="22" r="18" style="stroke-dasharray:${CIRC.toFixed(1)};stroke-dashoffset:${offset.toFixed(1)};"/></svg><div class="attr-circle-inner"><span class="attr-val ${cls}" id="av-${d.key}" style="font-size:14px;font-weight:700;line-height:1;text-align:center;display:block;">${s}${total}</span></div>`;

    let circleNode = circleDiv;
    if (tipHtml) {
      const wrap = document.createElement('span');
      wrap.className = 'stat-with-bonus';
      wrap.style.cssText = 'position:relative;display:inline-flex;';
      wrap.innerHTML = `<span class="bonus-indicator" style="position:absolute;top:1px;right:1px;"></span><div class="bonus-tooltip">${tipHtml}</div>`;
      wrap.prepend(circleDiv);
      circleNode = wrap;
    }

    const cog = makeCogBtn('attr_' + d.key, base, d.label, (newBase) => {
      attrVals[d.key] = newBase;
      renderAttributes();
      if (d.key === 'con') recalcVitals();
      if (d.key === 'int' || d.key === 'wil') { if (typeof recalcAttrCombatLinks === 'function') recalcAttrCombatLinks(); }
      if (d.key === 'agi') { recalcThresholds(); if (typeof recalcWeaponSpeed === 'function') recalcWeaponSpeed(); }
      if (d.key === 'str') renderMovement();
    });

    cell.appendChild(nameDiv);
    cell.appendChild(circleNode);
    cell.appendChild(cog);
    c.appendChild(cell);
  });
};

// renderPerception override — uses cog system
const _origRenderPerc2 = renderPerception;
renderPerception = function() {
  const c = document.getElementById('perception');
  if (!c) return;
  c.innerHTML = '';
  percDefs.forEach(d => {
    const base = percVals[d.key];
    const total = getTotal('perc_' + d.key, base);
    const cls = total > 0 ? 'positive' : total < 0 ? 'negative' : '';
    const s = total > 0 ? '+' : '';
    const bonuses = getBonuses('perc_' + d.key);
    const tipHtml = bonuses.length ? buildTooltipHTML('perc_' + d.key, base) : null;

    const cell = document.createElement('div');
    cell.className = 'perc-cell';

    const nameDiv = document.createElement('div');
    nameDiv.className = 'perc-name';
    nameDiv.id = 'pname-' + d.key;
    nameDiv.textContent = d.label;
    nameDiv.onclick = (e) => { e.stopPropagation(); openDicePopup(d.label, total, e); };

    const valSpan = document.createElement('span');
    valSpan.className = 'attr-val ' + cls;
    valSpan.id = 'pv-' + d.key;
    valSpan.textContent = s + total;
    valSpan.style.fontSize = '22px';

    let valNode;
    if (tipHtml) {
      const wrap = document.createElement('span');
      wrap.className = 'stat-with-bonus';
      wrap.innerHTML = `<span class="bonus-indicator"></span><div class="bonus-tooltip">${tipHtml}</div>`;
      wrap.prepend(valSpan);
      valNode = wrap;
    } else {
      valNode = valSpan;
    }

    const cog = makeCogBtn('perc_' + d.key, base, d.label + ' Perception', (newBase) => {
      percVals[d.key] = newBase;
      renderPerception();
    });

    const controls = document.createElement('div');
    controls.style.cssText = 'display:flex;align-items:center;gap:6px;justify-content:center;';
    controls.appendChild(valNode);
    controls.appendChild(cog);

    cell.appendChild(nameDiv);
    cell.appendChild(controls);
    c.appendChild(cell);
  });
};

/* ── Override movement to use new move-grid style ─────────────── */
const _origRenderMove2 = renderMovement;
renderMovement = function() {
  _origRenderMove2();
  // already uses move-row / move-name / move-val which are styled above
};

/* ── Override renderCombat for new combat-grid style ─────────── */
const _origRenderCombat2 = renderCombat;
renderCombat = function() {
  const cont = document.getElementById('combat-stats');
  if (!cont) return;
  cont.innerHTML = '';
  combatDefs.forEach(d => {
    const base = combatVals[d.key];
    const total = getTotal('combat_' + d.key, base);
    const bonuses = getBonuses('combat_' + d.key);
    const tipHtml = bonuses.length ? buildTooltipHTML('combat_' + d.key, base) : null;
    const cell = document.createElement('div');
    cell.className = 'cstat';
    const lbl = document.createElement('div');
    lbl.className = 'cstat-lbl';
    lbl.innerHTML = d.label + (d.unit ? `<br><span style="font-size:9px;opacity:.6;letter-spacing:0;">${d.unit}</span>` : '');
    const valSpan = document.createElement('span');
    valSpan.className = 'cstat-val';
    valSpan.id = 'cv-' + d.key;
    valSpan.textContent = total;
    let valNode;
    if (tipHtml) {
      const wrap = document.createElement('span');
      wrap.className = 'stat-with-bonus';
      wrap.innerHTML = `<span class="bonus-indicator"></span><div class="bonus-tooltip">${tipHtml}</div>`;
      wrap.prepend(valSpan);
      valNode = wrap;
    } else { valNode = valSpan; }
    const cog = makeCogBtn('combat_' + d.key, base, d.label, (newBase) => {
      const def = combatDefs.find(x => x.key === d.key);
      if (def && def.readonly) return; // weapon speed is auto-calculated
      combatVals[d.key] = def && def.min !== null ? Math.max(def.min, newBase) : newBase;
      if (d.key === 'walkspeed') { walkBase = combatVals['walkspeed']; renderMovement(); }
      renderCombat();
    });
    const controls = document.createElement('div');
    controls.style.cssText = 'display:flex;align-items:center;gap:6px;justify-content:center;';
    controls.appendChild(valNode);
    controls.appendChild(cog);
    cell.appendChild(lbl);
    cell.appendChild(controls);
    cont.appendChild(cell);
  });
};

// Init
try { renderCombat();
renderAttributes();
renderPerception();
renderArmour();
renderEquipment();
renderMovement();
renderConditions();
renderSpellFilters();
recalcThresholds();
if (typeof recalcAttrCombatLinks === 'function') recalcAttrCombatLinks();
vitals.hp.max=3;vitals.hp.cur=3;vitals.mp.max=0;vitals.mp.cur=0;
renderPips('hp');renderPips('mp'); } catch(e) { console.warn('Init block 2:', e.message); }
// (Default items removed — items come from background and shop)
try { updateInvSectionVisibility(); } catch(e) {}

// Init doll
(function() {
  const f = document.getElementById('doll-female');
  const m = document.getElementById('doll-male');
  if (f) f.style.display = 'block';
  if (m) m.style.display = 'none';
  const zone = document.getElementById('doll-upload-zone');
  if (zone) zone.classList.remove('visible');
})();

// Lock system removed

// ── VITAL BARS ────────────────────────────────────────────────────
function renderVitalBar(type) {
  const v = vitals[type];
  const pct = v.max > 0 ? Math.max(0, Math.min(100, (v.cur / v.max) * 100)) : 0;
  const CIRCUMFERENCE = 2 * Math.PI * 34; // r=34

  // SVG ring
  const ring = document.getElementById(type + '-ring');
  if (ring) {
    const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE;
    ring.style.strokeDashoffset = offset;
    ring.style.strokeDasharray = CIRCUMFERENCE;
    ring.classList.toggle('low', pct > 0 && pct <= 25);
  }

  // Legacy bar (hidden but keep in sync)
  const bar = document.getElementById(type + '-bar');
  if (bar && bar.style) bar.style.width = pct + '%';

  // Current value input
  const curEl = document.getElementById(type + '-cur');
  if (curEl) {
    if (curEl.tagName === 'INPUT') {
      if (document.activeElement !== curEl) curEl.value = v.cur;
    } else {
      curEl.textContent = v.cur;
    }
  }

  // Max display
  const totEl = document.getElementById(type + '-total');
  if (totEl) totEl.textContent = v.max;

  const maxInp = document.getElementById(type + '-max');
  if (maxInp && document.activeElement !== maxInp) maxInp.value = v.max;
}

// Directly set vital current value from inline bar input
function setVitalDirect(type, rawVal) {
  const v = vitals[type];
  const n = parseInt(rawVal);
  if (isNaN(n)) return;
  v.cur = Math.max(0, Math.min(v.max, n));
  // Update bar width and max display without overwriting the input (user is typing)
  const pct = v.max > 0 ? Math.max(0, Math.min(100, (v.cur / v.max) * 100)) : 0;
  const bar = document.getElementById(type + '-bar');
  if (bar) {
    bar.style.width = pct + '%';
    bar.classList.toggle('vital-bar-low', pct > 0 && pct <= 25);
  }
  // Clamp the input value to valid range on blur
  const curEl = document.getElementById(type + '-cur');
  if (curEl && document.activeElement !== curEl) curEl.value = v.cur;
}

// applyVitalAdj — kept for compatibility, direct bar input now used instead
function applyVitalAdj(type) {}

// Patch nudgeVital to also update bar
const _origNudgeVital = nudgeVital;
nudgeVital = function(type, delta) {
  _origNudgeVital(type, delta);
  renderVitalBar(type);
};

// Patch onMaxChange to also update bar
const _origOnMaxChange = onMaxChange;
onMaxChange = function(type) {
  _origOnMaxChange(type);
  renderVitalBar(type);
};

// Patch recalcVitals to also update bars
const _origRecalcVitals = recalcVitals;
recalcVitals = function() {
  _origRecalcVitals();
  renderVitalBar('hp');
  renderVitalBar('mp');
};

// Override renderPips to be a no-op (bars replace pips)
renderPips = function(type) {
  renderVitalBar(type);
};

// Initial bar render — called after vitals are set in Init
setTimeout(() => {
  renderVitalBar('hp');
  renderVitalBar('mp');
}, 50);


// ── XP BAR ───────────────────────────────────────────────────────
function updateXPBar() {
  const cur = parseInt(document.getElementById('xp-cur')?.value) || 0;
  const max = parseInt(document.getElementById('xp-max')?.value) || 1000;
  const pct = max > 0 ? Math.max(0, Math.min(100, (cur / max) * 100)) : 0;
  const bar = document.getElementById('xp-bar');
  if (bar) bar.style.width = pct + '%';
}

// ── CHARACTER POINTS ─────────────────────────────────────────────
let cpTotal = 0;   // total points granted
let cpSpent = 0;   // points spent

function updateCP() {
  const totalInp = document.getElementById('cp-total');
  cpTotal = parseInt(totalInp?.value) || 0;
  const avail = Math.max(0, cpTotal - cpSpent);
  const availEl = document.getElementById('cp-available');
  const hintEl = document.getElementById('cp-hint');
  if (availEl) {
    availEl.textContent = avail;
    availEl.style.color = avail === 0 ? 'var(--text3)' : avail < 3 ? 'var(--amber)' : 'var(--accent2)';
  }
  if (hintEl) hintEl.textContent = cpSpent + ' spent';
}

function spendCP(n) {
  if (cpSpent + n > cpTotal) return; // can't overspend
  if (cpSpent + n < 0) return;
  cpSpent = Math.max(0, cpSpent + n);
  updateCP();
}

function gainCP(n) {
  // Gaining points = increasing the total pool
  const totalInp = document.getElementById('cp-total');
  cpTotal = Math.max(0, cpTotal + n);
  if (totalInp) totalInp.value = cpTotal;
  updateCP();
}

// Init XP bar
try { updateXPBar(); } catch(e) {}


// ── DEFENCE THRESHOLDS WITH COG ──────────────────────────────────
// Override recalcThresholds to also render the cog-enabled display
const _origRecalcThresholds = recalcThresholds;
recalcThresholds = function() {
  _origRecalcThresholds();
  renderDefenceThresholds();
};

function renderDefenceThresholds() {
  const container = document.getElementById('def-grid-container');
  if (!container) return;

  const threshDefs = [
    { key:'thresh_minor',    id:'thresh-minor',    label:'Minor',    dmg:'1 Damage', cls:'minor' },
    { key:'thresh_moderate', id:'thresh-moderate', label:'Moderate', dmg:'2 Damage', cls:'moderate' },
    { key:'thresh_major',    id:'thresh-major',    label:'Major',    dmg:'3 Damage', cls:'major' },
  ];
  const formulaIds = {
    thresh_minor: 'thresh-minor-formula',
    thresh_moderate: 'thresh-moderate-formula',
    thresh_major: 'thresh-major-formula',
  };

  // Compute values BEFORE wiping the container (elements are inside it)
  const agi = attrVals ? (attrVals['agi'] || 0) : 0;
  const av  = typeof getEquippedArmourPerThreshold === 'function'
    ? getEquippedArmourPerThreshold()
    : { minor:0, moderate:0, major:0 };
  const computedBases = {
    thresh_minor:    10 + av.minor    + agi,
    thresh_moderate: 13 + av.moderate + agi,
    thresh_major:    16 + av.major    + agi,
  };

  container.innerHTML = '';
  threshDefs.forEach(def => {
    const computedBase = computedBases[def.key];
    const totalWithBonus = getTotal(def.key, computedBase);

    const bonuses = getBonuses(def.key);
    const tipHtml = bonuses.length ? buildTooltipHTML(def.key, computedBase) : null;

    const card = document.createElement('div');
    card.className = 'def-card ' + def.cls;

    // Formula text
    const formulaEl = document.getElementById(formulaIds[def.key]);
    const formulaText = formulaEl ? formulaEl.textContent : '';

    // Build num display
    const numSpan = document.createElement('span');
    numSpan.className = 'def-num';
    numSpan.id = def.id;
    numSpan.textContent = totalWithBonus;

    let numNode;
    if (tipHtml) {
      const wrap = document.createElement('span');
      wrap.className = 'stat-with-bonus';
      wrap.innerHTML = `<span class="bonus-indicator"></span><div class="bonus-tooltip">${tipHtml}</div>`;
      wrap.prepend(numSpan);
      numNode = wrap;
    } else {
      numNode = numSpan;
    }

    const cog = makeCogBtn(def.key, computedBase, def.label + ' Threshold', (newBase, newTotal, key) => {
      // Bonuses are stored; the computed base still comes from recalcThresholds
      // Just re-render to show updated bonus total on top of computed
      renderDefenceThresholds();
    });

    const numWrap = document.createElement('div');
    numWrap.className = 'def-num-wrap';
    numWrap.appendChild(numNode);
    numWrap.appendChild(cog);

    card.innerHTML = `
      <div class="def-top">
        <div class="def-info">
          <div class="def-lbl">${def.label}</div>
          <div class="def-dmg">${def.dmg}</div>
        </div>
      </div>
      <div class="def-formula" id="${formulaIds[def.key]}">${formulaText}</div>
    `;
    // Insert numWrap into def-top
    card.querySelector('.def-top').appendChild(numWrap);
    container.appendChild(card);

    // Keep hidden formula elements for recalcThresholds to update
    if (!document.getElementById(formulaIds[def.key] + '-hidden')) {
      const hiddenFormula = document.createElement('span');
      hiddenFormula.id = formulaIds[def.key] + '-hidden';
      hiddenFormula.style.display = 'none';
      document.body.appendChild(hiddenFormula);
    }
  });
}

// ── WEAPON SKILLS ─────────────────────────────────────────────────
const PROF_CYCLE_LABELS = {
  basic: '✦ Basic',
  proficient: '✦✦ Proficient',
  mastery: '✦✦✦ Mastery'
};

let weaponSkills = []; // [{name, prof}]

// Get the proficiency level a character has for a weapon name (or null)
function getWeaponSkillFor(weaponName) {
  if (!weaponName) return null;
  // Exact match first
  const exact = weaponSkills.find(ws => ws.name.toLowerCase() === weaponName.toLowerCase());
  if (exact) return exact.prof;
  // Partial match (e.g. skill "Longsword" matches weapon "Long Sword")
  const partial = weaponSkills.find(ws =>
    weaponName.toLowerCase().includes(ws.name.toLowerCase()) ||
    ws.name.toLowerCase().includes(weaponName.toLowerCase().replace(/\s/g,''))
  );
  return partial ? partial.prof : null;
}

// Check if character has at least proficient level for a weapon
function hasWeaponProficiency(weaponName, level) {
  const prof = getWeaponSkillFor(weaponName);
  if (!prof || prof === 'none') return false;
  const LEVELS = ['proficient', 'mastery'];
  const charIdx = LEVELS.indexOf(prof);
  const reqIdx  = LEVELS.indexOf(level);
  return charIdx >= reqIdx;
}


// Add weapon skill to the character sheet
function addWeaponSkill(name, prof, source) {
  if (typeof weaponSkills === 'undefined') return;
  if (weaponSkills.find(ws => ws.name === name)) return; // no dupes
  weaponSkills.push({ name, prof: prof || 'proficient', source: source || '' });
}
function renderWeaponSkills() {
  const list = document.getElementById('weapon-skills-list');
  if (!list) return;
  if (weaponSkills.length === 0) {
    list.innerHTML = '<div style="padding:12px 14px;font-size:13px;color:var(--text3);">No weapon skills added. Click + Add Weapon to begin.</div>';
    return;
  }
  list.innerHTML = '';
  // Re-render weapon rows so prof/mastery traits update
  if (typeof weaponRows !== 'undefined') setTimeout(() => Object.keys(weaponRows).forEach(id => renderWeaponRow(parseInt(id))), 0);
  weaponSkills.forEach((ws, i) => {
    const row = document.createElement('div');
    row.className = 'weapon-skill-row';

    const nameEl = document.createElement('span');
    nameEl.className = 'ws-name';
    nameEl.textContent = ws.name;

    const badge = document.createElement('span');
    badge.className = 'ws-prof-badge ' + ws.prof;
    badge.textContent = PROF_CYCLE_LABELS[ws.prof];
    badge.title = 'Click to cycle proficiency level';
    badge.onclick = () => {
      const cycle = ['basic','proficient','mastery'];
      const idx = cycle.indexOf(ws.prof);
      ws.prof = cycle[(idx + 1) % cycle.length];
      try { renderWeaponSkills(); } catch(e) {}
    };

    const del = document.createElement('button');
    del.className = 'ws-del';
    del.textContent = '✕';
    del.title = 'Remove';
    del.onclick = () => { weaponSkills.splice(i, 1); renderWeaponSkills(); };

    row.appendChild(nameEl);
    row.appendChild(badge);
    row.appendChild(del);
    list.appendChild(row);
  });
}

// Add weapon skill modal
function openAddWeaponSkill() {
  const overlay = document.createElement('div');
  overlay.className = 'cog-overlay open';
  overlay.id = 'ws-add-overlay';
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

  overlay.innerHTML = `
    <div class="cog-modal ws-modal" onclick="event.stopPropagation()">
      <div class="cog-modal-title">
        <div>
          <div>Add Weapon Skill</div>
          <div class="cog-modal-sub">Choose a weapon and your level of skill</div>
        </div>
        <button class="cog-close" onclick="document.getElementById('ws-add-overlay').remove()">✕</button>
      </div>
      <div class="cog-base-row" style="flex-direction:column;align-items:stretch;gap:8px;">
        <label style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--text3);">Weapon</label>
        <div style="display:flex;gap:6px;">
          <select id="ws-preset-inp" class="cog-base-inp" style="flex:1;font-size:13px;padding:6px 8px;">
            <option value="">Select weapon…</option>
            ${(typeof WEAPON_LIBRARY !== 'undefined' ? WEAPON_LIBRARY : []).map(w => {
              const cat = w.weaponCat || '';
              return '<option value="' + w.name + '">' + (cat ? '[' + cat + '] ' : '') + w.name + ' (' + w.damage + ')</option>';
            }).join('')}
          </select>
          <span style="display:flex;align-items:center;color:var(--text3);font-size:11px;padding:0 4px;">or</span>
          <input id="ws-name-inp" class="cog-base-inp" type="text" placeholder="Custom weapon…"
            style="flex:1;font-size:13px;" onkeydown="if(event.key==='Enter')wsConfirmAdd()">
        </div>
      </div>
      <div style="margin-top:12px;">
        <div style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--text3);margin-bottom:10px;">Skill Level</div>
        <div style="display:flex;gap:10px;">
          <div id="ws-opt-basic" onclick="wsSelectProf('basic')"
            style="flex:1;padding:12px;border-radius:8px;border:2px solid var(--border);cursor:pointer;text-align:center;transition:all .15s;">
            <div style="font-family:'Cinzel',serif;font-size:11px;font-weight:700;color:var(--blue);margin-bottom:4px;">✦ Basic</div>
            <div style="font-size:10px;color:var(--text3);">Familiarity, no penalty</div>
          </div>
          <div id="ws-opt-proficient" onclick="wsSelectProf('proficient')"
            style="flex:1;padding:12px;border-radius:8px;border:2px solid var(--border);cursor:pointer;text-align:center;transition:all .15s;">
            <div style="font-family:'Cinzel',serif;font-size:11px;font-weight:700;color:var(--green);margin-bottom:4px;">✦✦ Proficient</div>
            <div style="font-size:10px;color:var(--text3);">Unlocks proficiency trait</div>
          </div>
          <div id="ws-opt-mastery" onclick="wsSelectProf('mastery')"
            style="flex:1;padding:12px;border-radius:8px;border:2px solid var(--border);cursor:pointer;text-align:center;transition:all .15s;">
            <div style="font-family:'Cinzel',serif;font-size:11px;font-weight:700;color:var(--red);margin-bottom:4px;">✦✦✦ Mastery</div>
            <div style="font-size:10px;color:var(--text3);">Unlocks both traits</div>
          </div>
        </div>
        <div id="ws-level-err" style="font-size:11px;color:var(--red);margin-top:6px;min-height:14px;"></div>
      </div>
      <button class="cog-apply" onclick="wsConfirmAdd()" style="margin-top:14px;">Add Weapon Skill</button>
    </div>
  `;
  document.body.appendChild(overlay);
  overlay.querySelector('#ws-preset-inp').focus();
  _wsSelectedProf = null;
}

let _wsSelectedProf = null;
function wsSelectProf(prof) {
  _wsSelectedProf = prof;
  // Highlight selected
  ['basic','proficient','mastery'].forEach(p => {
    const el = document.getElementById('ws-opt-' + p);
    if (el) el.style.borderColor = (p === prof) ? (p === 'basic' ? 'var(--blue)' : p === 'mastery' ? 'var(--red)' : 'var(--green)') : 'var(--border)';
  });
  const profEl  = document.getElementById('ws-opt-proficient');
  const mastEl  = document.getElementById('ws-opt-mastery');
  const errEl   = document.getElementById('ws-level-err');
  if (profEl) profEl.style.borderColor = prof === 'proficient' ? 'var(--green)' : 'var(--border)';
  if (profEl) profEl.style.background  = prof === 'proficient' ? 'rgba(74,158,110,0.1)' : 'transparent';
  if (mastEl) mastEl.style.borderColor = prof === 'mastery'    ? 'var(--red)' : 'var(--border)';
  if (mastEl) mastEl.style.background  = prof === 'mastery'    ? 'rgba(192,80,106,0.1)' : 'transparent';
  if (errEl) errEl.textContent = '';
}

function wsConfirmAdd() {
  const presetSel = document.getElementById('ws-preset-inp');
  const nameInp   = document.getElementById('ws-name-inp');
  const name = (presetSel?.value.trim() || nameInp?.value.trim() || '');
  const errEl = document.getElementById('ws-level-err');
  if (!name) {
    if (presetSel) presetSel.focus();
    return;
  }
  if (!_wsSelectedProf) {
    if (errEl) errEl.textContent = 'Please select a skill level — Proficient or Mastery.';
    return;
  }
  if (weaponSkills.find(s => s.name.toLowerCase() === name.toLowerCase())) {
    if (errEl) errEl.textContent = 'You already have a skill for this weapon.';
    return;
  }
  weaponSkills.push({ name, prof: _wsSelectedProf });
  const overlay = document.getElementById('ws-add-overlay');
  if (overlay) overlay.remove();
  try { renderWeaponSkills(); } catch(e) {}
}

// Init weapon skills
try { renderWeaponSkills(); } catch(e) {}
// Init weapon speed
setTimeout(() => { try { if (typeof recalcWeaponSpeed === 'function') recalcWeaponSpeed(); } catch(e) {} }, 150);
// Init defence thresholds display (called after recalcThresholds in Init)
setTimeout(() => { try { renderDefenceThresholds(); } catch(e) {} }, 100);


// ── INLINE EQUIPPED ITEMS (Stats page) — category layout ────────
// Category definitions for grouped equipped display
const EQUIP_DISPLAY_CATS = [
  { key:'weapon',    label:'Weapons',          icon:'⚔',  cols:['name','desc','traits','qty','wt','val'] },
  { key:'belt',      label:'Belt',             icon:'🎗',  cols:['name','desc','qty','wt','val'] },
  { key:'armour',    label:'Armour',           icon:'🛡',  cols:['name','desc','defence','qty','wt','val','stealth'] },
  { key:'shield',    label:'Shields',          icon:'🪬',  cols:['name','desc','defence','qty','wt','val'] },
  { key:'container', label:'Containers',       icon:'🎒',  cols:['name','desc','magic','qty','wt','val'] },
  { key:'jewellery', label:'Jewellery',        icon:'💍',  cols:['name','desc','qty','wt','val'] },
  { key:'clothing',  label:'Clothing',         icon:'👕',  cols:['name','desc','qty','wt','val'] },
  { key:'trinket',   label:'Trinkets',         icon:'✨',  cols:['name','desc','qty','wt','val'] },
  { key:'other',     label:'Other Items',      icon:'📦',  cols:['name','desc','qty','wt','val'] },
];

function gatherEquippedItems() {
  const byCategory = {};
  EQUIP_DISPLAY_CATS.forEach(cat => byCategory[cat.key] = []);

  if (typeof armourRows !== 'undefined') {
    Object.entries(armourRows).forEach(([id, a]) => {
      if (!a.equipped) return;
      // Distinguish armour vs shield by checking ARMOUR_LIBRARY shields
      // Detect shields: items in SHIELD_LIBRARY, OR items whose name includes 'shield' or 'buckler'
      const shieldNames = (typeof SHIELD_LIBRARY !== 'undefined' ? SHIELD_LIBRARY : []).map(s=>s.name.toLowerCase());
      const isShield = shieldNames.includes(a.name.toLowerCase()) ||
                       a.name.toLowerCase().includes('shield') ||
                       a.name.toLowerCase().includes('buckler');
      const cat = isShield ? 'shield' : 'armour';
      byCategory[cat].push({ id:parseInt(id), _type:cat, ...a });
    });
  }
  if (typeof weaponRows !== 'undefined') {
    // Show weapons by hand slot for display ordering
    const seen = new Set();
    ['left','right'].forEach(hand => {
      const wid = handSlots[hand];
      if (wid !== null && !seen.has(wid)) {
        seen.add(wid);
        const w = weaponRows[wid];
        if (w && w.equipped) byCategory['weapon'].push({ id:wid, _type:'weapon', _hand: w.equippedHand || hand, ...w });
      }
    });
    // Belt slot
    const beltWid = handSlots.belt;
    if (beltWid !== null && !seen.has(beltWid)) {
      seen.add(beltWid);
      const bw = weaponRows[beltWid];
      if (bw && bw.equipped) byCategory['belt'].push({ id:beltWid, _type:'belt', _hand:'belt', ...bw });
    }
    // Any equipped weapons not in tracked slots (legacy)
    Object.entries(weaponRows).forEach(([id, w]) => {
      if (w.equipped && !seen.has(parseInt(id))) byCategory['weapon'].push({ id:parseInt(id), _type:'weapon', _hand: w.equippedHand || '?', ...w });
    });
  }
  if (typeof invEquipped !== 'undefined') {
    Object.entries(invEquipped).forEach(([id, isEq]) => {
      if (!isEq) return;
      const tr = document.getElementById('inv-' + id);
      if (!tr) return;
      const nameInp = tr.querySelector('input.inv-cell:not(.num)');
      const numInps = tr.querySelectorAll('input.num');
      const notesInp = tr.querySelectorAll('input.inv-cell:not(.num)')[1];
      // Read type from the type select
      const typeSel = tr.querySelector('.inv-type-sel');
      const rawType = (typeSel?.value || 'General').toLowerCase();
      const catKey = rawType === 'magic' ? 'jewellery'
                   : rawType === 'gear'  ? 'other'
                   : rawType === 'potion'? 'other'
                   : 'other';
      byCategory[catKey].push({
        id:parseInt(id), _type:'other',
        name: nameInp?.value || '—',
        qty:  numInps[0]?.value || 1,
        wt:   numInps[1]?.value || 0,
        val:  numInps[2]?.value || '',
        desc: notesInp?.value || '',
      });
    });
  }
  if (typeof containerItems !== 'undefined') {
    Object.entries(containerItems).forEach(([id, ci]) => {
      if (ci.equipped) byCategory['container'].push({ id:parseInt(id), _type:'container', ...ci });
    });
  }
  return byCategory;
}

function buildEquipRow(item, catKey) {
  const totalWt = ((item.wt||0) * (item.qty||1)).toFixed(2).replace(/\.?0+$/, '') + ' kg';
  let defHtml = '', stealthHtml = '', unequipCall = '';

  if (catKey === 'armour' || catKey === 'shield') {
    defHtml = `<span style="color:var(--green);font-weight:700;">${item.minor||0}</span><span style="color:var(--text3);margin:0 2px;">/</span><span style="color:var(--amber);font-weight:700;">${item.moderate||0}</span><span style="color:var(--text3);margin:0 2px;">/</span><span style="color:var(--red);font-weight:700;">${item.major||0}</span>`;
    stealthHtml = (catKey==='armour') ? (item.stealth ? `<span class="stealth-badge-eq">⚠ Disadv.</span>` : `<span style="font-size:10px;color:var(--green);">✓</span>`) : '';
    unequipCall = `armourToggleEquip(${item.id});renderEquippedInline()`;
  } else if (catKey === 'weapon') {
    unequipCall = `weaponToggleEquip(${item.id})`;
  } else if (catKey === 'belt') {
    unequipCall = `weaponToggleEquip(${item.id})`;
  } else if (catKey === 'container') {
    unequipCall = `containerToggleEquip(${item.id})`;
  } else {
    unequipCall = `invToggleEquip(${item.id})`;
  }

  const traitHtml = catKey === 'weapon'
    ? (item.traits||[]).map(t=>`<span class="wm-browse-trait" title="${t.desc||''}">${t.name}</span>`).join('') || '—'
    : '';
  const magicHtml = catKey === 'container' && item.magicBag
    ? `<span style="font-size:9px;color:var(--salmon);font-family:Cinzel,serif;font-weight:700;">✦ Weightless</span>` : '';
  const descCell = item.desc || item.notes || '';

  // Build columns dynamically based on category
  const isClickableWeapon = catKey === 'weapon';
  let cells = '';
  if (isClickableWeapon) {
    const safeName = (item.name||'').replace(/"/g,'&quot;');
    const safeDmg  = (item.damage||'1d6').replace(/"/g,'&quot;');
    cells = '<td><span class="eq-name eq-weapon-roll-btn" title="Click to roll attack" data-wname="' + safeName + '" data-wdmg="' + safeDmg + '" style="cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px;">' + item.name + '</span></td>';
  } else {
    cells = '<td><span class="eq-name">' + item.name + '</span></td>';
  }
  cells += `<td><span class="eq-desc">${descCell || '—'}</span></td>`;

  if (catKey === 'belt') {
    const beltTraitHtml = (item.traits||[]).map(t=>`<span class="wm-browse-trait" title="${t.desc||''}">${t.name}</span>`).join('') || '—';
    cells += `<td class="eq-def-cell">${beltTraitHtml}</td>`;
  } else if (catKey === 'weapon') {
    const handLabel = item._hand === 'both' ? '⚔ Both' : item._hand === 'left' ? '🫲 Left' : item._hand === 'right' ? '🫱 Right' : '—';
    cells += `<td class="eq-meta" style="text-align:center;font-family:'Cinzel',serif;font-size:10px;font-weight:700;color:var(--accent2);">${handLabel}</td>`;
  } else if (catKey === 'armour' || catKey === 'shield') {
    cells += `<td class="eq-def-cell">${defHtml}</td>`;
    if (catKey === 'armour') cells += `<td style="text-align:center;">${stealthHtml}</td>`;
  } else if (catKey === 'container') {
    cells += `<td>${magicHtml}</td>`;
  }

  cells += `<td class="eq-meta" style="text-align:center;">${item.qty||1}</td>`;
  cells += `<td class="eq-meta" style="text-align:center;">${totalWt}</td>`;
  cells += `<td class="eq-meta" style="text-align:center;">${item.val||'—'}</td>`;
  if (catKey === 'weapon') cells += `<td class="eq-def-cell">${traitHtml}</td>`;
  cells += `<td style="text-align:center;"><button class="eq-unequip-btn" onclick="${unequipCall}">✦ Unequip</button></td>`;

  return cells;
}

function renderEquippedInline() {
  const c = document.getElementById('equipped-inline-list');
  if (!c) return;
  c.innerHTML = '';

  const byCategory = gatherEquippedItems();
  const hasAny = EQUIP_DISPLAY_CATS.some(cat => byCategory[cat.key].length > 0);

  if (!hasAny) {
    c.innerHTML = '<div class="equipped-empty-msg">No items equipped — use the Equip button in the Inventory tab</div>';
    syncArmourToEquipped();
    return;
  }

  EQUIP_DISPLAY_CATS.forEach(catDef => {
    const items = byCategory[catDef.key];
    if (!items.length) return;

    // Category header
    const header = document.createElement('div');
    header.className = 'equip-cat-section-header';
    header.innerHTML = `<span style="font-size:14px;">${catDef.icon}</span><span class="equip-cat-section-label">${catDef.label}</span><span style="font-size:10px;color:var(--text3);">(${items.length})</span>`;
    c.appendChild(header);

    // Per-category table
    const table = document.createElement('table');
    table.className = 'equipped-table';
    table.style.marginBottom = '14px';

    // Build thead based on category
    let thCells = '<th>Name</th><th>Description</th>';
    if (catDef.key === 'weapon')    thCells += '<th style="text-align:center;">Hand</th><th>Traits</th>';
    if (catDef.key === 'belt')      thCells += '<th>Traits</th>';
    if (catDef.key === 'armour' || catDef.key === 'shield') thCells += '<th>Defence</th>';
    if (catDef.key === 'armour')    thCells += '<th style="text-align:center;">Stealth</th>';
    if (catDef.key === 'container') thCells += '<th></th>';
    thCells += '<th style="text-align:center;">Qty</th><th style="text-align:center;">Weight</th><th style="text-align:center;">Value</th>';
    if (catDef.key === 'weapon') thCells += '<th>Traits</th>';
    thCells += '<th></th>';

    table.innerHTML = `<thead><tr>${thCells}</tr></thead>`;
    const tbody = document.createElement('tbody');

    items.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = buildEquipRow(item, catDef.key);
      tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    c.appendChild(table);
  });

  syncArmourToEquipped();
}
// Patch setSlot to also refresh inline list
const _origSetSlot = setSlot;
setSlot = function(slotKey, itemName) {
  _origSetSlot(slotKey, itemName);
  renderEquippedInline();
};

// Patch switchTopTab to no longer call renderEquippedSlotsList for equipment tab
const _origSwitchTopTab = switchTopTab;
switchTopTab = function(name, btn) {
  _origSwitchTopTab(name, btn);
};

// Initial render
setTimeout(() => { try { renderEquippedInline(); } catch(e) {} }, 80);


// Patch openSlotPopup to work without a visible doll
const _origOpenSlotPopup = openSlotPopup;
openSlotPopup = function(e, slotKey) {
  e.stopPropagation();
  // Close all others
  document.querySelectorAll('.slot-popup.open').forEach(p => {
    if (p.id !== 'popup-' + slotKey) p.classList.remove('open');
  });
  const popup = document.getElementById('popup-' + slotKey);
  if (!popup) return;
  if (popup.classList.contains('open')) { popup.classList.remove('open'); return; }

  const names = getInventoryNames();
  popup.innerHTML = '';

  if (names.length === 0) {
    const em = document.createElement('div');
    em.className = 'slot-popup-item disabled';
    em.textContent = 'No items in inventory';
    popup.appendChild(em);
  } else {
    names.forEach(name => {
      const alreadyEquipped = isItemEquipped(name) && equippedSlots[slotKey] !== name;
      const item = document.createElement('div');
      item.className = 'slot-popup-item' + (alreadyEquipped ? ' disabled' : '');
      const tw = isTwoHanded(name) ? ' ⟦2H⟧' : '';
      item.textContent = name + tw;
      if (equippedSlots[slotKey] === name) item.style.fontWeight = '700';
      if (!alreadyEquipped) {
        item.onclick = (ev) => { ev.stopPropagation(); setSlot(slotKey, name); popup.classList.remove('open'); };
      }
      popup.appendChild(item);
    });
  }
  if (equippedSlots[slotKey]) {
    const unequip = document.createElement('div');
    unequip.className = 'slot-popup-item unequip';
    unequip.textContent = '✕ Unequip';
    unequip.onclick = (ev) => { ev.stopPropagation(); setSlot(slotKey, null); popup.classList.remove('open'); };
    popup.appendChild(unequip);
  }

  // Position popup at click site
  popup.style.position = 'fixed';
  popup.style.top = 'auto';
  popup.style.bottom = 'auto';
  popup.style.left = 'auto';
  popup.style.transform = 'none';
  document.body.appendChild(popup);

  const x = e.clientX || (e.target ? e.target.getBoundingClientRect().left : 200);
  const y = e.clientY || (e.target ? e.target.getBoundingClientRect().bottom : 200);
  const vw = window.innerWidth, vh = window.innerHeight;
  const pw = 180, ph = 240;
  popup.style.left = Math.min(x, vw - pw - 12) + 'px';
  popup.style.top = (y + 8 + ph > vh ? y - ph - 8 : y + 8) + 'px';
  popup.classList.add('open');
};


// ── WEAPON SKILL PRESET & CUSTOM ADD ─────────────────────────────
// Patch conditions to also render inline on stats page
const _origRenderConditions = renderConditions;
renderConditions = function() {
  _origRenderConditions();
  // Mirror conditions tags into inline display
  const inline = document.getElementById('conditions-inline');
  if (!inline) return;
  inline.innerHTML = '';
  const sel = document.createElement('select');
  sel.className = 'cond-sel';
  sel.style.cssText = 'font-size:11px;padding:3px 6px;';
  sel.innerHTML = '<option value="">+ Condition</option>' + 
    ['Blinded','Charmed','Deafened','Exhausted','Frightened','Grappled','Incapacitated','Paralyzed','Poisoned','Prone','Restrained','Stunned']
    .map(x=>`<option>${x}</option>`).join('');
  sel.onchange = () => { if(sel.value){activeConds.add(sel.value);sel.value='';renderConditions();} };
  inline.appendChild(sel);
  const tags = document.createElement('div');
  tags.className = 'cond-inline';
  activeConds.forEach(x => {
    const t = document.createElement('span');
    t.className = 'cond-tag';
    t.textContent = x;
    t.onclick = () => { activeConds.delete(x); renderConditions(); };
    tags.appendChild(t);
  });
  inline.appendChild(tags);
};


// ── WORDS OF POWER ───────────────────────────────────────────────
let wordsOfPower = [];

// WOP_LIBRARY — moved to data/wop_library.js

function renderWordsOfPower() {
  const makeWopContent = (list) => {
    if (!list) return;
    list.innerHTML = '';
    wordsOfPower.forEach((w, i) => {
      const tag = document.createElement('span');
      tag.className = 'wop-tag';
      const entry = WOP_LIBRARY.find(x => x.word === w);
      const label = entry ? w + ' (' + entry.english + ')' : w;
      tag.innerHTML = label + ' <span class="wop-del" onclick="removeWordOfPower(' + i + ')">✕</span>';
      list.appendChild(tag);
    });
  };
  makeWopContent(document.getElementById('words-of-power-list'));
  makeWopContent(document.getElementById('words-of-power-list-magic'));
}


function removeWordOfPower(i) {
  wordsOfPower.splice(i, 1);
  renderWordsOfPower();
}


// ── TEXT FIELD COG ────────────────────────────────────────────────
// Simple cog that opens a text/suggestion input rather than a number
const textFieldValues = { species:'', background:'' };

const TEXT_FIELD_SUGGESTIONS = {
  species: ['Human','Elf','High Elf','Wood Elf','Dark Elf','Dwarf','Mountain Dwarf',
            'Hill Dwarf','Halfling','Gnome','Half-Elf','Half-Orc','Tiefling',
            'Dragonborn','Aasimar','Genasi','Tabaxi','Kenku','Lizardfolk','Warforged'],
  background: ['Acolyte','Criminal','Entertainer','Folk Hero','Guild Artisan',
               'Hermit','Noble','Outlander','Sage','Sailor','Soldier','Urchin','Other'],
};

function openTextCog(fieldKey, label) {
  const suggestions = TEXT_FIELD_SUGGESTIONS[fieldKey] || [];
  const current = textFieldValues[fieldKey] || '';

  // Reuse cog overlay
  const overlay = document.createElement('div');
  overlay.className = 'cog-overlay open';
  overlay.id = 'text-cog-overlay';
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };

  const opts = suggestions.map(s =>
    `<option value="${s}">${s}</option>`
  ).join('');

  overlay.innerHTML = `
    <div class="cog-modal" onclick="event.stopPropagation()" style="max-width:360px;">
      <div class="cog-modal-title">
        <div>Edit: ${label}</div>
        <button class="cog-close" onclick="document.getElementById('text-cog-overlay').remove()">✕</button>
      </div>
      <div class="cog-base-row" style="flex-direction:column;align-items:stretch;gap:8px;">
        <label style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--text3);">${label}</label>
        <input id="text-cog-inp" class="cog-base-inp" type="text"
          value="${current}" placeholder="Type or pick below…"
          list="text-cog-datalist"
          style="font-size:15px;font-family:inherit;width:100%;text-align:left;"
          onkeydown="if(event.key==='Enter')applyTextCog('${fieldKey}')">
        <datalist id="text-cog-datalist">${opts}</datalist>
      </div>
      <button class="cog-apply" onclick="applyTextCog('${fieldKey}')">Apply</button>
    </div>
  `;
  document.body.appendChild(overlay);
  const inp = document.getElementById('text-cog-inp');
  if (inp) { inp.focus(); inp.select(); }
}

function applyTextCog(fieldKey) {
  const inp = document.getElementById('text-cog-inp');
  const val = inp ? inp.value.trim() : '';
  textFieldValues[fieldKey] = val;
  // Update display
  const valEl = document.getElementById(fieldKey + '-val');
  if (valEl) {
    valEl.textContent = val || '— Not set —';
    valEl.className = 'cog-field-val' + (val ? '' : ' empty');
  }
  const overlay = document.getElementById('text-cog-overlay');
  if (overlay) overlay.remove();
}


// ══ WEAPON ROWS ═════════════════════════════════════════════════════
let weaponRowId = 0;

const weaponRows = {};

function addWeaponRow(data) {
  const id = weaponRowId++;
  weaponRows[id] = { ...data, equipped: data.equipped || false, attackSpeed: data.attackSpeed || '', damage: data.damage || '' };
  const tbody = document.getElementById('inv-weapons');
  if (!tbody) return;
  const tr = document.createElement('tr');
  tr.id = 'wrow-' + id;
  tr.className = 'weapon-row';
  tbody.appendChild(tr);
  renderWeaponRow(id);
  calcWeaponEnc();
  try { updateInvSectionVisibility(); } catch(e) {}
}

function renderWeaponRow(id) {
  const tr = document.getElementById('wrow-' + id);
  if (!tr) return;
  const d = weaponRows[id];
  const totalWt = ((d.wt||0) * (d.qty||1)).toFixed(2).replace(/\.?0+$/, '') + ' kg';

  // Base traits
  let traitHtml = (d.traits||[]).map((t, i) =>
    `<span class="trait-pill" title="${t.desc || ''}">${t.name}${t.desc?`<div class="trait-tooltip">${t.desc}</div>`:''}<span class="trait-del" onclick="event.stopPropagation();removeTrait(${id},${i})">✕</span></span>`
  ).join('');

  // Skill-gated: Proficiency trait (needs at least Proficient)
  if (d.proficiency) {
    const hasProficient = typeof hasWeaponProficiency === 'function' && hasWeaponProficiency(d.name, 'proficient');
    if (hasProficient) {
      traitHtml += `<span class="trait-pill trait-skill proficient" title="Proficiency skill: ${d.proficiency}">✦ ${d.proficiency}<div class="trait-tooltip"><strong>Proficiency:</strong> ${d.proficiency}</div></span>`;
    } else {
      traitHtml += `<span class="trait-pill trait-locked" title="Learn ${d.name} (Proficient) to unlock: ${d.proficiency}">🔒 ${d.proficiency}<div class="trait-tooltip"><strong>Locked:</strong> Requires ${d.name} — Proficient<br>${d.proficiency}</div></span>`;
    }
  }

  // Skill-gated: Mastery trait (needs Mastery level)
  if (d.mastery) {
    const hasMastery = typeof hasWeaponProficiency === 'function' && hasWeaponProficiency(d.name, 'mastery');
    if (hasMastery) {
      traitHtml += `<span class="trait-pill trait-skill mastery" title="Mastery skill: ${d.mastery}">✦✦ ${d.mastery}<div class="trait-tooltip"><strong>Mastery:</strong> ${d.mastery}</div></span>`;
    } else {
      const hasExpertise = typeof hasWeaponProficiency === 'function' && hasWeaponProficiency(d.name, 'proficient');
      if (hasExpertise) {
        traitHtml += `<span class="trait-pill trait-locked" title="Reach Mastery in ${d.name} to unlock: ${d.mastery}">🔒 ${d.mastery}<div class="trait-tooltip"><strong>Locked:</strong> Requires ${d.name} — Master<br>${d.mastery}</div></span>`;
      }
    }
  }

  traitHtml += `<button class="add-trait-btn" onclick="editWeaponTraits(${id})">+ Trait</button>`;

  const wHand = d.equippedHand || (d.equipped ? 'both' : null);
  const wEquipHtml = d.equipped
    ? `<button class="armour-equip-btn equipped" onclick="weaponToggleEquip(${id})" title="Click to unequip">✦ ${wHand === 'both' ? 'Both Hands' : wHand === 'left' ? '🫲 Left' : wHand === 'right' ? '🫱 Right' : wHand === 'belt' ? '🎗 Belt' : 'Equipped'}</button>`
    : `<button class="armour-equip-btn unequipped" onclick="weaponToggleEquip(${id})">Equip</button>`;

  tr.innerHTML = `
    <td><input class="weapon-name-inp" type="text" value="${(d.name||'').replace(/"/g,'&quot;')}" placeholder="Weapon name…" onchange="weaponRows[${id}].name=this.value;refreshSlotDropdowns();renderWeaponRow(${id})"></td>
    <td><textarea class="weapon-desc-inp" rows="2" placeholder="Description…" onchange="weaponRows[${id}].desc=this.value">${d.desc||''}</textarea></td>
    <td style="text-align:center;"><input class="weapon-num-inp" type="number" min="0" value="${d.attackSpeed||''}" placeholder="—" onchange="weaponRows[${id}].attackSpeed=this.value" style="width:32px;" title="Attack Speed"></td>
    <td style="text-align:center;"><input class="weapon-num-inp" type="number" min="1" value="${d.qty||1}" onchange="weaponRows[${id}].qty=parseInt(this.value)||1;updateWeaponWt(${id})" style="width:36px;"></td>
    <td class="weapon-wt-cell" id="wwt-${id}">${totalWt}</td>
    <td style="text-align:center;"><input class="weapon-num-inp" type="text" value="${d.val||''}" placeholder="—" onchange="weaponRows[${id}].val=this.value" style="width:54px;"></td>
    <td><div class="trait-list">${traitHtml}</div></td>
    <td style="text-align:center;">${wEquipHtml}</td>
    <td><button class="btn-del" onclick="delWeaponRow(${id})">✕</button></td>
  `;
}


function isWeaponTwoHanded(id) {
  const d = weaponRows[id];
  if (!d) return false;
  return (d.traits || []).some(t => {
    const name = (typeof t === 'string' ? t : t.name || '').toLowerCase();
    return name.includes('two-handed') || name.includes('two handed');
  });
}

function getHandSlotForWeapon(id) {
  if (handSlots.left === id) return 'left';
  if (handSlots.right === id) return 'right';
  return null;
}

function equipWeaponToHand(id, hand) {
  // Unequip from current slot first
  const currentHand = getHandSlotForWeapon(id);
  if (currentHand) {
    handSlots[currentHand] = null;
    if (isWeaponTwoHanded(id)) handSlots[currentHand === 'left' ? 'right' : 'left'] = null;
  }

  const twoHanded = isWeaponTwoHanded(id);

  if (hand === 'left' || hand === 'right') {
    // Clear the slot(s) we're about to use
    const other = hand === 'left' ? 'right' : 'left';
    // If occupying both hands, clear both
    if (twoHanded && hand !== 'belt') {
      // Unequip whatever was in both hand slots
      [handSlots.left, handSlots.right].forEach(occupantId => {
        if (occupantId !== null && occupantId !== id) {
          weaponRows[occupantId].equipped = false;
          renderWeaponRow(occupantId);
        }
      });
      handSlots.left = id;
      handSlots.right = id;
    } else {
      // Clear only the target slot (left, right, or belt)
      const occupant = handSlots[hand];
      if (occupant !== null && occupant !== id) {
        weaponRows[occupant].equipped = false;
        renderWeaponRow(occupant);
      }
      handSlots[hand] = id;
    }
    weaponRows[id].equipped = true;
    weaponRows[id].equippedHand = twoHanded ? 'both' : hand;
  }

  Object.keys(weaponRows).forEach(wid => renderWeaponRow(parseInt(wid)));
  if (typeof renderEquippedInline === 'function') renderEquippedInline();
  if (typeof recalcWeaponSpeed === 'function') recalcWeaponSpeed();
}

function unequipWeaponFromHand(id) {
  const twoHanded = isWeaponTwoHanded(id);
  if (handSlots.left  === id) handSlots.left  = null;
  if (handSlots.right === id) handSlots.right = null;
  if (handSlots.belt  === id) handSlots.belt  = null;
  weaponRows[id].equipped = false;
  weaponRows[id].equippedHand = null;
  Object.keys(weaponRows).forEach(wid => renderWeaponRow(parseInt(wid)));
  if (typeof renderEquippedInline === 'function') renderEquippedInline();
  if (typeof recalcWeaponSpeed === 'function') recalcWeaponSpeed();
}

function openHandPickerForWeapon(id) {
  if (weaponRows[id].equipped) { unequipWeaponFromHand(id); return; }

  const twoHanded = isWeaponTwoHanded(id);
  if (twoHanded) {
    equipWeaponToHand(id, 'left');
    return;
  }

  // One-handed: show picker using DOM (avoid template literal issues)
  document.getElementById('hand-picker-overlay')?.remove();

  const leftFree    = handSlots.left  === null;
  const rightFree   = handSlots.right === null;
  const leftLabel   = handSlots.left  !== null ? (weaponRows[handSlots.left]?.name  || 'Occupied') : 'Empty';
  const rightLabel  = handSlots.right !== null ? (weaponRows[handSlots.right]?.name || 'Occupied') : 'Empty';
  const weaponName  = weaponRows[id]?.name || 'Weapon';

  const overlay = document.createElement('div');
  overlay.className = 'cog-overlay open';
  overlay.id = 'hand-picker-overlay';
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };

  const modal = document.createElement('div');
  modal.className = 'cog-modal';
  modal.style.maxWidth = '340px';
  modal.onclick = e => e.stopPropagation();

  // Title
  const title = document.createElement('div');
  title.className = 'cog-modal-title';
  title.innerHTML = '<div><div>Equip to Hand</div><div class="cog-modal-sub">' + weaponName + '</div></div>';
  const closeBtn = document.createElement('button');
  closeBtn.className = 'cog-close';
  closeBtn.textContent = '✕';
  closeBtn.onclick = () => overlay.remove();
  title.appendChild(closeBtn);
  modal.appendChild(title);

  // Hand options row
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:10px;margin-top:4px;';

  function makeHandBtn(hand, free, occupant, emoji) {
    const btn = document.createElement('div');
    btn.style.cssText = 'flex:1;padding:16px 10px;border-radius:8px;border:2px solid ' +
      (free ? 'var(--accent)' : 'var(--border)') +
      ';cursor:' + (free ? 'pointer' : 'not-allowed') +
      ';text-align:center;background:' + (free ? 'rgba(128,96,176,0.08)' : 'var(--bg3)') +
      ';opacity:' + (free ? '1' : '0.6') + ';transition:all .15s;';
    btn.innerHTML = '<div style="font-size:22px;margin-bottom:6px;">' + emoji + '</div>' +
      '<div style="font-family:Cinzel,serif;font-size:11px;font-weight:700;color:' +
      (free ? 'var(--accent2)' : 'var(--text3)') + ';">' + (hand === 'belt' ? 'Belt' : hand.charAt(0).toUpperCase() + hand.slice(1) + ' Hand') + '</div>' +
      '<div style="font-size:10px;color:var(--text3);margin-top:3px;">' + occupant + '</div>';
    if (free) {
      btn.onclick = () => {
        equipWeaponToHand(id, hand);
        overlay.remove();
      };
    }
    return btn;
  }

  row.appendChild(makeHandBtn('left',  leftFree,  leftLabel,  '🫲'));
  row.appendChild(makeHandBtn('right', rightFree, rightLabel, '🫱'));

  const beltFree  = handSlots.belt === null;
  const beltLabel = handSlots.belt !== null ? (weaponRows[handSlots.belt]?.name || 'Occupied') : 'Empty';
  row.appendChild(makeHandBtn('belt', beltFree, beltLabel, '🎗'));

  modal.appendChild(row);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
}


function weaponToggleEquip(id) {
  openHandPickerForWeapon(id);
}

function updateWeaponWt(id) {
  const d = weaponRows[id];
  const el = document.getElementById('wwt-' + id);
  if (el) el.textContent = ((d.wt||0) * (d.qty||1)).toFixed(2).replace(/\.?0+$/, '') + ' kg';
  calcWeaponEnc();
}

function calcWeaponEnc() {
  let t = 0;
  Object.values(weaponRows).forEach(d => t += (d.wt||0) * (d.qty||1));
  const el = document.getElementById('enc-display');
  if (el) el.textContent = 'Encumbrance: ' + t.toFixed(1) + ' kg';
}

function delWeaponRow(id) {
  const tr = document.getElementById('wrow-' + id);
  if (tr) tr.remove();
  delete weaponRows[id];
  calcWeaponEnc();
  try { updateInvSectionVisibility(); } catch(e) {}
  if (typeof recalcWeaponSpeed === 'function') recalcWeaponSpeed();
  if (typeof renderEquippedInline === 'function') renderEquippedInline();
}

function removeTrait(weaponId, traitIdx) {
  if (!weaponRows[weaponId]) return;
  weaponRows[weaponId].traits.splice(traitIdx, 1);
  renderWeaponRow(weaponId);
}

function editWeaponTraits(weaponId) {
  openAddWeaponRow(weaponId);
}

// (Default longsword removed — weapons come from background and shop)

function openAddWeaponRow(editId) {
  if (editId == null) {
    if (typeof openUnifiedAddModal === 'function') {
      uiCurrentType = 'weapon';
      wmSelectedTraits = [];
      document.querySelectorAll('.unified-type-btn').forEach(b => b.classList.toggle('active', b.dataset.type === 'weapon'));
      uiSwitchTab('browse');
      renderUnifiedBrowse();
      document.getElementById('unified-add-modal').classList.add('open');
    }
    return;
  }
  wmEditingId = editId;
  wmSelectedTraits = [...(weaponRows[editId]?.traits || [])];
  const existing = weaponRows[editId];
  const wmModal = document.getElementById('add-weapon-modal');
  if (!wmModal) return;
  if (document.getElementById('wm-name')) document.getElementById('wm-name').value = existing?.name || '';
  if (document.getElementById('wm-desc')) document.getElementById('wm-desc').value = existing?.desc || '';
  if (document.getElementById('wm-qty'))  document.getElementById('wm-qty').value  = existing?.qty  || 1;
  if (document.getElementById('wm-wt'))   document.getElementById('wm-wt').value   = existing?.wt   || '';
  if (document.getElementById('wm-val'))  document.getElementById('wm-val').value  = existing?.val  || '';
  if (typeof renderPresetTraits === 'function') renderPresetTraits();
  if (typeof renderWmTraitPreview === 'function') renderWmTraitPreview();
  wmModal.classList.add('open');
  if (typeof wmSwitchTab === 'function') wmSwitchTab('custom');
}


// Build trait lookup map from PRESET_TRAITS

// TRAIT_LOOKUP populated in equipment.js

function getTraitsForLibraryWeapon(traitNames) {
  return traitNames.map(n => ({ name:n, desc: TRAIT_LOOKUP[n] || '' }));
}

// ── Weapon modal tab switching ────────────────────────────────────
let wmCurrentTab = 'browse';

function wmSwitchTab(tab) {
  wmCurrentTab = tab;
  document.getElementById('wm-tab-browse').classList.toggle('active', tab==='browse');
  document.getElementById('wm-tab-custom').classList.toggle('active', tab==='custom');
  document.getElementById('wm-panel-browse').style.display = tab==='browse' ? 'flex' : 'none';
  document.getElementById('wm-panel-custom').style.display = tab==='custom' ? 'flex' : 'none';
  document.getElementById('wm-submit-btn').style.display   = tab==='custom' ? 'inline-flex' : 'none';
  if (tab==='browse') renderWeaponBrowse();
}

function renderWeaponBrowse() {
  const c = document.getElementById('wm-browse-list');
  if (!c) return;
  const q = (document.getElementById('wm-search')?.value || '').toLowerCase();
  c.innerHTML = '';
  const filtered = q
    ? WEAPON_LIBRARY.filter(w => w.name.toLowerCase().includes(q) || w.desc.toLowerCase().includes(q))
    : WEAPON_LIBRARY;

  if (filtered.length === 0) {
    c.innerHTML = '<div style="padding:12px;color:var(--text3);text-align:center;">No weapons found</div>';
    return;
  }

  filtered.forEach(w => {
    const item = document.createElement('div');
    item.className = 'wm-browse-item';
    const traitHtml = w.traits.map(t =>
      `<span class="wm-browse-trait" title="${TRAIT_LOOKUP[t]||''}">${t}</span>`
    ).join('');
    item.innerHTML = `
      <div style="flex:1;min-width:0;">
        <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:3px;">
          <span class="wm-browse-name">${w.name}</span>
          <span class="wm-browse-val">${w.val}</span>
          <span class="wm-browse-wt">${w.wt} kg</span>
        </div>
        <div class="wm-browse-desc">${w.desc}</div>
        ${traitHtml ? `<div class="wm-browse-traits" style="margin-top:5px;">${traitHtml}</div>` : ''}
      </div>
      <button class="add-btn" style="flex-shrink:0;padding:5px 12px;font-size:11px;" onclick="addWeaponFromLibrary('${w.name.replace(/'/g,"\'")}')">Add</button>
    `;
    c.appendChild(item);
  });
}

function addWeaponFromLibrary(name) {
  const weapon = WEAPON_LIBRARY.find(w => w.name === name);
  if (!weapon) return;
  addWeaponRow({
    name: weapon.name, desc: weapon.desc, qty: 1,
    wt: weapon.wt, val: weapon.val,
    attackSpeed: weapon.attackSpeed || '',
    damage: weapon.damage || '',
    traits: getTraitsForLibraryWeapon(weapon.traits),
    proficiency: weapon.proficiency || '',
    mastery: weapon.mastery || '',
  });
  document.getElementById('add-weapon-modal').classList.remove('open');
}

// openAddWeaponRow tab init is handled inside the function itself


// ══ ARMOUR ROWS ═════════════════════════════════════════════════════
let armourRowId = 0;
let armourRows = {}; // id → { name, desc, qty, wt, val, minor, moderate, major, stealth, equipped }


let amStealthDisadvantage = false;
let amEditingId = null;


function closeAddArmourModal() {
  document.getElementById('add-armour-modal').classList.remove('open');
}

function amSwitchTab(tab) {
  document.getElementById('am-tab-browse').classList.toggle('active', tab==='browse');
  document.getElementById('am-tab-custom').classList.toggle('active', tab==='custom');
  document.getElementById('am-panel-browse').style.display = tab==='browse' ? 'flex' : 'none';
  document.getElementById('am-panel-custom').style.display = tab==='custom' ? 'flex' : 'none';
  document.getElementById('am-submit-btn').style.display   = tab==='custom' ? 'inline-flex' : 'none';
}

function amToggleStealth() {
  amStealthDisadvantage = !amStealthDisadvantage;
  updateAmStealthUI();
}
function updateAmStealthUI() {
  const toggle = document.getElementById('am-stealth-toggle');
  const label  = document.getElementById('am-stealth-label');
  if (!toggle) return;
  if (amStealthDisadvantage) {
    toggle.className = 'stealth-toggle disadvantage';
    toggle.textContent = '⚠';
    label.textContent = 'Stealth disadvantage';
    label.style.color = 'var(--red)';
  } else {
    toggle.className = 'stealth-toggle';
    toggle.textContent = '✓';
    label.textContent = 'No stealth penalty';
    label.style.color = 'var(--text3)';
  }
}

function renderArmourBrowse() {
  const c = document.getElementById('am-browse-list');
  if (!c) return;
  const q = (document.getElementById('am-search')?.value || '').toLowerCase();
  c.innerHTML = '';
  const filtered = q ? ARMOUR_LIBRARY.filter(a => a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q)) : ARMOUR_LIBRARY;
  if (!filtered.length) { c.innerHTML = '<div style="padding:12px;color:var(--text3);text-align:center;">No armour found</div>'; return; }

  filtered.forEach(a => {
    const item = document.createElement('div');
    item.className = 'wm-browse-item';
    const defStr = `<span style="color:var(--green);font-weight:700;">${a.minor}</span><span style="color:var(--text3);margin:0 2px;">/</span><span style="color:var(--amber);font-weight:700;">${a.moderate}</span><span style="color:var(--text3);margin:0 2px;">/</span><span style="color:var(--red);font-weight:700;">${a.major}</span>`;
    const stealthBadge = a.stealth
      ? `<span style="font-size:9px;padding:1px 6px;border-radius:20px;background:rgba(204,51,34,0.12);color:var(--red);border:1px solid var(--red-bdr);font-family:'Cinzel',serif;font-weight:700;">Stealth ⚠</span>`
      : `<span style="font-size:9px;padding:1px 6px;border-radius:20px;background:rgba(74,153,64,0.1);color:var(--green);border:1px solid var(--green-bdr);font-family:'Cinzel',serif;font-weight:700;">No Penalty</span>`;
    item.innerHTML = `
      <div style="flex:1;min-width:0;">
        <div style="display:flex;align-items:baseline;gap:10px;margin-bottom:3px;">
          <span class="wm-browse-name">${a.name}</span>
          <span class="wm-browse-val">${a.val}</span>
          <span class="wm-browse-wt">${a.wt} kg</span>
        </div>
        <div class="wm-browse-desc">${a.desc}</div>
        <div style="display:flex;align-items:center;gap:10px;margin-top:5px;font-family:'Cinzel',serif;font-size:11px;">
          <span>AV: ${defStr}</span>
          ${stealthBadge}
        </div>
      </div>
      <button class="add-btn" style="flex-shrink:0;padding:5px 12px;font-size:11px;" onclick="addArmourFromLibrary('${a.name.replace(/'/g,"\'")}')">Add</button>
    `;
    c.appendChild(item);
  });
}

function addArmourFromLibrary(name) {
  const a = ARMOUR_LIBRARY.find(x => x.name === name);
  if (!a) return;
  addArmourRow({ name:a.name, desc:a.desc, qty:1, wt:a.wt, val:a.val, minor:a.minor, moderate:a.moderate, major:a.major, stealth:a.stealth, equipped:false });
  closeAddArmourModal();
}

function submitArmourRow() {
  const name = document.getElementById('am-name').value.trim();
  if (!name) { document.getElementById('am-name').focus(); return; }
  const data = {
    name, qty:parseInt(document.getElementById('am-qty').value)||1,
    wt:parseFloat(document.getElementById('am-wt').value)||0,
    val:document.getElementById('am-val').value.trim(),
    desc:document.getElementById('am-desc').value.trim(),
    minor:parseInt(document.getElementById('am-def-minor').value)||0,
    moderate:parseInt(document.getElementById('am-def-moderate').value)||0,
    major:parseInt(document.getElementById('am-def-major').value)||0,
    stealth:amStealthDisadvantage, equipped:false
  };
  if (amEditingId != null) {
    Object.assign(armourRows[amEditingId], data);
    renderArmourTableRow(amEditingId);
  } else {
    addArmourRow(data);
  }
  closeAddArmourModal();
  try { updateInvSectionVisibility(); } catch(e) {}
}

function addArmourRow(data) {
  const id = armourRowId++;
  armourRows[id] = { ...data, equipped: false };
  const tbody = document.getElementById('inv-armour');
  if (!tbody) return;
  const tr = document.createElement('tr');
  tr.id = 'arow-' + id;
  tr.className = 'armour-row-tr';
  tbody.appendChild(tr);
  renderArmourTableRow(id);
  recalcThresholds();
  try { updateInvSectionVisibility(); } catch(e) {}
}

function renderArmourTableRow(id) {
  const tr = document.getElementById('arow-' + id);
  if (!tr) return;
  const d = armourRows[id];
  const totalWt = ((d.wt||0)*(d.qty||1)).toFixed(2).replace(/\.?0+$/,'') + ' kg';
  const stealthHtml = d.stealth
    ? `<div class="stealth-toggle disadvantage" onclick="armourToggleStealth(${id})" title="Stealth disadvantage — click to change">⚠</div>`
    : `<div class="stealth-toggle" onclick="armourToggleStealth(${id})" title="No stealth penalty — click to change">✓</div>`;
  const equipHtml = d.equipped
    ? `<button class="armour-equip-btn equipped" onclick="armourToggleEquip(${id})">✦ Equipped</button>`
    : `<button class="armour-equip-btn unequipped" onclick="armourToggleEquip(${id})">Equip</button>`;

  tr.innerHTML = `
    <td><input class="armour-name-inp" type="text" value="${d.name.replace(/"/g,'&quot;')}" placeholder="Armour name…" onchange="armourRows[${id}].name=this.value"></td>
    <td><textarea class="armour-desc-inp" rows="2" placeholder="Description…" onchange="armourRows[${id}].desc=this.value">${d.desc||''}</textarea></td>
    <td>
      <div class="armour-def-row">
        <input class="armour-def-inp minor"    type="number" min="0" value="${d.minor||0}"    onchange="armourRows[${id}].minor=parseInt(this.value)||0;recalcThresholds()" style="width:34px;">
        <span class="armour-def-sep">/</span>
        <input class="armour-def-inp moderate" type="number" min="0" value="${d.moderate||0}" onchange="armourRows[${id}].moderate=parseInt(this.value)||0;recalcThresholds()" style="width:34px;">
        <span class="armour-def-sep">/</span>
        <input class="armour-def-inp major"    type="number" min="0" value="${d.major||0}"    onchange="armourRows[${id}].major=parseInt(this.value)||0;recalcThresholds()" style="width:34px;">
      </div>
    </td>
    <td style="text-align:center;"><input class="armour-num-inp" type="number" min="1" value="${d.qty||1}" onchange="armourRows[${id}].qty=parseInt(this.value)||1;updateArmourWt(${id})" style="width:36px;"></td>
    <td style="text-align:center;font-family:'Cinzel',serif;font-size:12px;color:var(--text3);" id="awt-${id}">${totalWt}</td>
    <td style="text-align:center;"><input class="armour-num-inp" type="text" value="${d.val||''}" placeholder="—" onchange="armourRows[${id}].val=this.value" style="width:54px;"></td>
    <td style="text-align:center;">${stealthHtml}</td>
    <td style="text-align:center;">${equipHtml}</td>
    <td><button class="btn-del" onclick="delArmourRow(${id})">✕</button></td>
  `;
}

function armourToggleStealth(id) {
  armourRows[id].stealth = !armourRows[id].stealth;
  renderArmourTableRow(id);
}

function armourToggleEquip(id) {
  const wasEquipped = armourRows[id].equipped;
  // Unequip others first (only one armour at a time, shields separate - simple toggle)
  armourRows[id].equipped = !wasEquipped;
  renderArmourTableRow(id);
  recalcThresholds();
}

function updateArmourWt(id) {
  const d = armourRows[id];
  const el = document.getElementById('awt-' + id);
  if (el) el.textContent = ((d.wt||0)*(d.qty||1)).toFixed(2).replace(/\.?0+$/,'') + ' kg';
}

function delArmourRow(id) {
  const tr = document.getElementById('arow-' + id);
  if (tr) tr.remove();
  delete armourRows[id];
  recalcThresholds();
  try { updateInvSectionVisibility(); } catch(e) {}
  if (typeof renderEquippedInline === 'function') renderEquippedInline();
}

// Patch recalcThresholds to use armourRows equipped items for AV
const _origGetEquippedArmourPerThreshold2 = getEquippedArmourPerThreshold;
getEquippedArmourPerThreshold = function() {
  // Start with the old system's values
  const base = _origGetEquippedArmourPerThreshold2();
  // Add from our new armourRows where equipped=true
  Object.values(armourRows).forEach(a => {
    if (a.equipped) {
      base.minor    += (a.minor    || 0);
      base.moderate += (a.moderate || 0);
      base.major    += (a.major    || 0);
    }
  });
  return base;
};

// (Default armour removed — armour comes from background and shop)


// ══ UNIFIED ADD ITEM MODAL ══════════════════════════════════════════
const UI_TYPES = [
  { type:'weapon',    label:'Weapon',    icon:'⚔',  hasBrowse:true,  hasDefence:false, hasStealth:false },
  { type:'armour',    label:'Armour',    icon:'🛡',  hasBrowse:true,  hasDefence:true,  hasStealth:true  },
  { type:'shield',    label:'Shield',    icon:'🪬',  hasBrowse:true,  hasDefence:true,  hasStealth:false },
  { type:'jewellery', label:'Jewellery', icon:'💍',  hasBrowse:false, hasDefence:false, hasStealth:false },
  { type:'clothing',  label:'Clothing',  icon:'👕',  hasBrowse:false, hasDefence:false, hasStealth:false },
  { type:'container', label:'Container', icon:'🎒',  hasBrowse:false, hasDefence:false, hasStealth:false },
  { type:'trinket',   label:'Trinket',   icon:'✨',  hasBrowse:false, hasDefence:false, hasStealth:false },
  { type:'other',     label:'Other',     icon:'📦',  hasBrowse:false, hasDefence:false, hasStealth:false },
];

// Shield library


let uiCurrentType = 'weapon';
let uiCurrentTab  = 'browse';
let uiAmStealth   = false;

function openUnifiedAddModal() {
  uiCurrentType = 'weapon';
  uiCurrentTab  = 'browse';
  uiAmStealth   = false;
  wmSelectedTraits = [];
  document.querySelectorAll('.unified-type-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.type === 'weapon')
  );
  uiSwitchTab('browse');
  renderUnifiedBrowse();
  document.getElementById('unified-add-modal').classList.add('open');
  setTimeout(() => document.getElementById('ui-search')?.focus(), 80);
}

function closeUnifiedAddModal() {
  document.getElementById('unified-add-modal').classList.remove('open');
}

function unifiedSelectType(type) {
  uiCurrentType = type;
  uiAmStealth = false;
  wmSelectedTraits = [];
  document.querySelectorAll('.unified-type-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.type === type)
  );
  const typeDef = UI_TYPES.find(t => t.type === type);
  const hasBrowse = typeDef?.hasBrowse !== false;

  // Hide browse tab if type has no library
  document.getElementById('ui-tab-browse').style.display = hasBrowse ? '' : 'none';
  if (!hasBrowse && uiCurrentTab === 'browse') uiSwitchTab('custom');
  else if (uiCurrentTab === 'browse') renderUnifiedBrowse();
  else buildUnifiedCustomForm();

  const inp = document.getElementById('ui-search');
  if (inp) { inp.value = ''; inp.placeholder = 'Search ' + (typeDef?.label || type) + '…'; }
}

function uiSwitchTab(tab) {
  uiCurrentTab = tab;
  document.getElementById('ui-tab-browse').classList.toggle('active', tab==='browse');
  document.getElementById('ui-tab-custom').classList.toggle('active', tab==='custom');
  document.getElementById('ui-panel-browse').style.display = tab==='browse' ? 'flex' : 'none';
  document.getElementById('ui-panel-custom').style.display = tab==='custom' ? 'block' : 'none';
  document.getElementById('ui-submit-btn').style.display   = tab==='custom' ? 'inline-flex' : 'none';
  if (tab==='browse') renderUnifiedBrowse();
  else buildUnifiedCustomForm();
}

function renderUnifiedBrowse() {
  const c = document.getElementById('ui-browse-list');
  if (!c) return;
  const q = (document.getElementById('ui-search')?.value || '').toLowerCase();

  const makeAddBtn = (onclick) =>
    `<button class="add-btn" style="flex-shrink:0;padding:5px 12px;font-size:11px;" onclick="${onclick}">Add</button>`;

  if (uiCurrentType === 'weapon') {
    const filtered = q ? WEAPON_LIBRARY.filter(w =>
      w.name.toLowerCase().includes(q) || w.desc.toLowerCase().includes(q)) : WEAPON_LIBRARY;
    c.innerHTML = '';
    filtered.forEach(w => {
      const div = document.createElement('div'); div.className = 'wm-browse-item';
      const traits = w.traits.map(t=>`<span class="wm-browse-trait" title="${TRAIT_LOOKUP[t]||''}">${t}</span>`).join('');
      div.innerHTML = `<div style="flex:1;min-width:0;"><div style="display:flex;align-items:baseline;gap:10px;margin-bottom:3px;"><span class="wm-browse-name">${w.name}</span><span class="wm-browse-val">${w.val}</span><span class="wm-browse-wt">${w.wt} kg</span></div><div class="wm-browse-desc">${w.desc}</div>${traits?`<div class="wm-browse-traits" style="margin-top:4px;">${traits}</div>`:''}</div>${makeAddBtn(`addWeaponFromLibrary('${w.name.replace(/'/g,"\'")}');closeUnifiedAddModal()`)}`;
      c.appendChild(div);
    });
    if (!filtered.length) c.innerHTML = '<div style="padding:12px;color:var(--text3);text-align:center;">No weapons found</div>';

  } else if (uiCurrentType === 'armour') {
    const armourOnly = ARMOUR_LIBRARY.filter(a => !['Buckler','Round Shield','Heater Shield','Tower Shield','Targe','Magic Shield +1'].includes(a.name));
    const filtered = q ? armourOnly.filter(a => a.name.toLowerCase().includes(q)) : armourOnly;
    c.innerHTML = '';
    filtered.forEach(a => {
      const div = document.createElement('div'); div.className = 'wm-browse-item';
      const def = `<span style="color:var(--green);font-weight:700;">${a.minor}</span>/<span style="color:var(--amber);font-weight:700;">${a.moderate}</span>/<span style="color:var(--red);font-weight:700;">${a.major}</span>`;
      const sb = a.stealth ? `<span style="font-size:9px;padding:1px 6px;border-radius:20px;background:rgba(204,51,34,0.12);color:var(--red);border:1px solid var(--red-bdr);font-family:'Cinzel',serif;font-weight:700;">Stealth ⚠</span>` : `<span style="font-size:9px;padding:1px 6px;border-radius:20px;background:rgba(74,153,64,0.1);color:var(--green);border:1px solid var(--green-bdr);font-family:'Cinzel',serif;font-weight:700;">No Penalty</span>`;
      div.innerHTML = `<div style="flex:1;min-width:0;"><div style="display:flex;align-items:baseline;gap:10px;margin-bottom:3px;"><span class="wm-browse-name">${a.name}</span><span class="wm-browse-val">${a.val}</span><span class="wm-browse-wt">${a.wt} kg</span></div><div class="wm-browse-desc">${a.desc}</div><div style="display:flex;align-items:center;gap:10px;margin-top:4px;font-family:'Cinzel',serif;font-size:11px;"><span>AV: ${def}</span>${sb}</div></div>${makeAddBtn(`addArmourFromLibrary('${a.name.replace(/'/g,"\'")}');closeUnifiedAddModal()`)}`;
      c.appendChild(div);
    });
    if (!filtered.length) c.innerHTML = '<div style="padding:12px;color:var(--text3);text-align:center;">No armour found</div>';

  } else if (uiCurrentType === 'shield') {
    const filtered = q ? SHIELD_LIBRARY.filter(s => s.name.toLowerCase().includes(q)) : SHIELD_LIBRARY;
    c.innerHTML = '';
    filtered.forEach(s => {
      const div = document.createElement('div'); div.className = 'wm-browse-item';
      const def = `<span style="color:var(--green);font-weight:700;">${s.minor}</span>/<span style="color:var(--amber);font-weight:700;">${s.moderate}</span>/<span style="color:var(--red);font-weight:700;">${s.major}</span>`;
      div.innerHTML = `<div style="flex:1;min-width:0;"><div style="display:flex;align-items:baseline;gap:10px;margin-bottom:3px;"><span class="wm-browse-name">${s.name}</span><span class="wm-browse-val">${s.val}</span><span class="wm-browse-wt">${s.wt} kg</span></div><div class="wm-browse-desc">${s.desc}</div><div style="margin-top:4px;font-family:'Cinzel',serif;font-size:11px;">AV: ${def}</div></div>${makeAddBtn(`addArmourFromLibraryShield('${s.name.replace(/'/g,"\'")}');closeUnifiedAddModal()`)}`;
      c.appendChild(div);
    });
    if (!filtered.length) c.innerHTML = '<div style="padding:12px;color:var(--text3);text-align:center;">No shields found</div>';
  }
}

function addArmourFromLibraryShield(name) {
  const s = SHIELD_LIBRARY.find(x => x.name === name);
  if (!s) return;
  addArmourRow({ name:s.name, desc:s.desc, qty:1, wt:s.wt, val:s.val, minor:s.minor, moderate:s.moderate, major:s.major, stealth:false, equipped:false });
}

function buildUnifiedCustomForm() {
  const container = document.getElementById('ui-custom-content');
  if (!container) return;
  const typeDef = UI_TYPES.find(t => t.type === uiCurrentType);
  const label = typeDef?.label || uiCurrentType;

  if (uiCurrentType === 'weapon') {
    // Weapon form with traits
    wmSelectedTraits = [];
    container.innerHTML = `
      <div class="modal-form" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end;">
          <div class="modal-field"><label class="modal-label">Name</label><input class="modal-input" id="ui-f-name" type="text" placeholder="${label} name…"></div>
          <div style="display:grid;grid-template-columns:52px 60px 76px;gap:7px;">
            <div class="modal-field"><label class="modal-label">Qty</label><input class="modal-input" id="ui-f-qty" type="number" min="1" value="1"></div>
            <div class="modal-field"><label class="modal-label">Wt (kg)</label><input class="modal-input" id="ui-f-wt" type="number" min="0" step="0.1" placeholder="0"></div>
            <div class="modal-field"><label class="modal-label">Value</label><input class="modal-input" id="ui-f-val" type="text" placeholder="15 gp"></div>
          </div>
        </div>
        <div class="modal-field"><label class="modal-label">Description</label><textarea class="modal-textarea" id="ui-f-desc" rows="2" placeholder="Damage, range, properties…"></textarea></div>
        <div class="modal-field"><label class="modal-label">Traits <span style="font-weight:400;color:var(--text3);text-transform:none;letter-spacing:0;font-size:10px;">— click to select</span></label><div class="preset-trait-grid" id="ui-preset-traits"></div></div>
        <div class="modal-field"><label class="modal-label">Custom Trait</label><div style="display:flex;gap:7px;"><input class="modal-input" id="ui-trait-name" type="text" placeholder="Name…" style="flex:1;"><input class="modal-input" id="ui-trait-desc" type="text" placeholder="Description…" style="flex:2;"><button class="add-btn sec" onclick="uiAddCustomTrait()" style="flex-shrink:0;">+ Add</button></div></div>
        <div id="ui-wm-trait-preview" style="display:flex;flex-wrap:wrap;gap:5px;min-height:20px;"></div>
      </div>`;
    const pc = document.getElementById('ui-preset-traits');
    PRESET_TRAITS.forEach(t => {
      const chip = document.createElement('span');
      chip.className = 'preset-trait-chip'; chip.textContent = t.name; chip.title = t.desc;
      chip.onclick = () => {
        const i = wmSelectedTraits.findIndex(s=>s.name===t.name);
        if (i>=0) wmSelectedTraits.splice(i,1); else wmSelectedTraits.push({name:t.name,desc:t.desc});
        pc.querySelectorAll('.preset-trait-chip').forEach((c2,idx) =>
          c2.classList.toggle('selected', wmSelectedTraits.some(s=>s.name===PRESET_TRAITS[idx].name)));
        renderUiWmPreview();
      };
      pc.appendChild(chip);
    });

  } else if (uiCurrentType === 'armour' || uiCurrentType === 'shield') {
    // Armour/Shield form with AV + optional stealth
    uiAmStealth = false;
    const showStealth = uiCurrentType === 'armour';
    container.innerHTML = `
      <div class="modal-form" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end;">
          <div class="modal-field"><label class="modal-label">Name</label><input class="modal-input" id="ui-f-name" type="text" placeholder="${label} name…"></div>
          <div style="display:grid;grid-template-columns:52px 60px 76px;gap:7px;">
            <div class="modal-field"><label class="modal-label">Qty</label><input class="modal-input" id="ui-f-qty" type="number" min="1" value="1"></div>
            <div class="modal-field"><label class="modal-label">Wt</label><input class="modal-input" id="ui-f-wt" type="number" min="0" step="0.1" placeholder="0"></div>
            <div class="modal-field"><label class="modal-label">Value</label><input class="modal-input" id="ui-f-val" type="text" placeholder="50 gp"></div>
          </div>
        </div>
        <div class="modal-field"><label class="modal-label">Description</label><textarea class="modal-textarea" id="ui-f-desc" rows="2" placeholder="${label} type, material…"></textarea></div>
        <div>
          <label class="modal-label" style="display:block;margin-bottom:6px;">Defence AV Bonus</label>
          <div style="display:flex;gap:12px;">
            <div class="modal-field" style="flex:1;"><label class="modal-label" style="color:var(--green);">Minor</label><input class="modal-input" id="ui-f-minor" type="number" min="0" value="0"></div>
            <div class="modal-field" style="flex:1;"><label class="modal-label" style="color:var(--amber);">Moderate</label><input class="modal-input" id="ui-f-mod" type="number" min="0" value="0"></div>
            <div class="modal-field" style="flex:1;"><label class="modal-label" style="color:var(--red);">Major</label><input class="modal-input" id="ui-f-maj" type="number" min="0" value="0"></div>
          </div>
        </div>
        ${showStealth ? `<div class="modal-field"><label class="modal-label">Stealth</label><div style="display:flex;align-items:center;gap:10px;"><div class="stealth-toggle" id="ui-f-stealth" onclick="uiToggleStealth()" title="Click to toggle">✓</div><span id="ui-f-stealth-label" style="font-size:12px;color:var(--text3);">No stealth penalty</span></div></div>` : ''}
      </div>`;

  } else {
    // Simple form for jewellery, clothing, container, trinket, other
    container.innerHTML = `
      <div class="modal-form" style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:grid;grid-template-columns:1fr auto;gap:10px;align-items:end;">
          <div class="modal-field"><label class="modal-label">Name</label><input class="modal-input" id="ui-f-name" type="text" placeholder="${label} name…"></div>
          <div style="display:grid;grid-template-columns:52px 60px 76px;gap:7px;">
            <div class="modal-field"><label class="modal-label">Qty</label><input class="modal-input" id="ui-f-qty" type="number" min="1" value="1"></div>
            <div class="modal-field"><label class="modal-label">Wt (kg)</label><input class="modal-input" id="ui-f-wt" type="number" min="0" step="0.1" placeholder="0"></div>
            <div class="modal-field"><label class="modal-label">Value</label><input class="modal-input" id="ui-f-val" type="text" placeholder="—"></div>
          </div>
        </div>
        <div class="modal-field"><label class="modal-label">Description</label><textarea class="modal-textarea" id="ui-f-desc" rows="2" placeholder="Properties, notes…"></textarea></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
          <div class="modal-field"><label class="modal-label">Capacity (kg) <span style="font-weight:400;color:var(--text3);text-transform:none;letter-spacing:0;font-size:10px;">— leave blank for unlimited</span></label><input class="modal-input" id="ui-f-capacity" type="number" min="0" step="0.5" placeholder="e.g. 25"></div>
          <div class="modal-field"><label class="modal-label">Magic Bag</label><div style="display:flex;align-items:center;gap:8px;margin-top:4px;"><div class="magic-bag-toggle" id="ui-f-magic-toggle" onclick="uiToggleMagicBag()" title="Exclude contents from encumbrance">✦ Exclude weight from carry</div></div></div>
        </div>
      </div>`;
  }
  setTimeout(() => document.getElementById('ui-f-name')?.focus(), 80);
}

function uiAddCustomTrait() {
  const n = document.getElementById('ui-trait-name')?.value.trim();
  const d = document.getElementById('ui-trait-desc')?.value.trim();
  if (!n) return;
  if (!wmSelectedTraits.find(t=>t.name===n)) wmSelectedTraits.push({name:n, desc:d||''});
  document.getElementById('ui-trait-name').value = '';
  document.getElementById('ui-trait-desc').value = '';
  renderUiWmPreview();
}
function renderUiWmPreview() {
  const c = document.getElementById('ui-wm-trait-preview');
  if (!c) return;
  c.innerHTML = '';
  wmSelectedTraits.forEach((t,i) => {
    const pill = document.createElement('span');
    pill.className = 'trait-pill';
    pill.innerHTML = `${t.name}<span class="trait-del" onclick="wmSelectedTraits.splice(${i},1);renderUiWmPreview()">✕</span>${t.desc?`<div class="trait-tooltip">${t.desc}</div>`:''}`;
    c.appendChild(pill);
  });
}

function uiToggleStealth() {
  uiAmStealth = !uiAmStealth;
  const toggle = document.getElementById('ui-f-stealth');
  const label  = document.getElementById('ui-f-stealth-label');
  if (!toggle) return;
  toggle.className = 'stealth-toggle' + (uiAmStealth ? ' disadvantage' : '');
  toggle.textContent = uiAmStealth ? '⚠' : '✓';
  if (label) { label.textContent = uiAmStealth ? 'Stealth disadvantage' : 'No stealth penalty'; label.style.color = uiAmStealth ? 'var(--red)' : 'var(--text3)'; }
}

function submitUnifiedCustom() {
  const name = document.getElementById('ui-f-name')?.value.trim();
  if (!name) { document.getElementById('ui-f-name')?.focus(); return; }
  const qty  = parseInt(document.getElementById('ui-f-qty')?.value) || 1;
  const wt   = parseFloat(document.getElementById('ui-f-wt')?.value) || 0;
  const val  = document.getElementById('ui-f-val')?.value.trim() || '';
  const desc = document.getElementById('ui-f-desc')?.value.trim() || '';

  if (uiCurrentType === 'weapon') {
    addWeaponRow({ name, desc, qty, wt, val, traits:[...wmSelectedTraits] });
  } else if (uiCurrentType === 'armour' || uiCurrentType === 'shield') {
    addArmourRow({
      name, desc, qty, wt, val,
      minor:    parseInt(document.getElementById('ui-f-minor')?.value) || 0,
      moderate: parseInt(document.getElementById('ui-f-mod')?.value)   || 0,
      major:    parseInt(document.getElementById('ui-f-maj')?.value)   || 0,
      stealth:  uiAmStealth, equipped: false
    });
  } else {
    // jewellery, clothing, container, trinket, other → general inventory
    const typeMap = { jewellery:'Magic', clothing:'Gear', trinket:'Magic', other:'General' };
    addInvRow(name, qty, wt, val, desc, typeMap[uiCurrentType] || 'General');
  }
  closeUnifiedAddModal();
}

// ── STEALTH → EQUIPPED ITEMS ───────────────────────────────────────
function syncArmourToEquipped() {
  // Stealth warnings now shown inline in the equipped table rows — nothing extra needed
  document.querySelectorAll('.stealth-equip-banner').forEach(el => el.remove());
}

const _origArmourToggleStealth = armourToggleStealth;
armourToggleStealth = function(id) { _origArmourToggleStealth(id); renderEquippedInline(); };
const _origArmourToggleEquip = armourToggleEquip;
armourToggleEquip = function(id) { _origArmourToggleEquip(id); renderEquippedInline(); };
const _origSetSlotUnified = setSlot;
setSlot = function(slotKey, itemName) { _origSetSlotUnified(slotKey, itemName); syncArmourToEquipped(); };


// ══ CONTAINER ITEMS ═════════════════════════════════════════════════
let containerRowId = 0;
let containerItems = {}; // id → { name, capacity, wt, val, contents:[{name,qty,wt}] }

function addContainerItem(data) {
  const id = containerRowId++;
  containerItems[id] = {
    name:      data.name      || 'Container',
    capacity:  parseFloat(data.capacity) || 0,  // max weight in kg (0 = unlimited)
    wt:        parseFloat(data.wt)       || 0,  // empty weight
    val:       data.val  || '',
    desc:      data.desc || '',
    contents:  [],
    collapsed: false,
    magicBag:  data.magicBag || false,
    equipped:  false,
  };
  renderContainerItem(id);
  updateContainerSectionVisibility();
  calcTotalEnc();
}

function renderContainerItem(id) {
  const list = document.getElementById('container-items-list');
  if (!list) return;
  const d = containerItems[id];
  const existing = document.getElementById('ci-item-' + id);
  if (existing) existing.remove();

  const contentsWt = d.contents.reduce((s,c) => s + ((c.wt||0)*(c.qty||1)), 0);
  const capacity   = d.capacity || 0;
  const pct        = capacity > 0 ? Math.min(100, (contentsWt / capacity) * 100) : 0;
  const over       = capacity > 0 && contentsWt > capacity;
  const barColour  = over ? 'var(--red)' : pct > 80 ? 'var(--amber)' : 'var(--green)';

  const capacityRow = `
    <div class="container-capacity-row">
      ${capacity > 0 ? `
        <div class="cap-bar-wrap" title="${contentsWt.toFixed(2)} / ${capacity} kg">
          <div class="cap-bar-fill" style="width:${pct.toFixed(1)}%;background:${barColour};"></div>
        </div>
        <span style="font-family:'Cinzel',serif;font-size:10px;font-weight:700;white-space:nowrap;color:${over?'var(--red)':'var(--text2)'};">
          ${contentsWt.toFixed(2)} / ${capacity} kg
        </span>` : `
        <span style="font-family:'Cinzel',serif;font-size:10px;color:var(--text3);">
          ${contentsWt > 0 ? contentsWt.toFixed(2)+' kg contents' : 'Empty'}
        </span>`}
      <div style="flex:1;"></div>
      <div class="magic-bag-toggle${d.magicBag?' active':''}" onclick="event.stopPropagation();toggleMagicBag(${id})"
        title="Toggle: exclude contents weight from encumbrance (e.g. Bag of Holding)">
        <span class="mb-dot"></span>
        <span>${d.magicBag ? '✦ Weightless contents' : 'Weight counts'}</span>
      </div>
      <div style="display:flex;align-items:center;gap:5px;">
        <span class="cap-label">Cap&nbsp;(kg)</span>
        <input class="cap-inp" type="number" min="0" step="0.5"
          value="${capacity > 0 ? capacity : ''}" placeholder="∞"
          onclick="event.stopPropagation()"
          onchange="containerItems[${id}].capacity=parseFloat(this.value)||0;renderContainerItem(${id});calcTotalEnc()">
      </div>
    </div>`;

  const rowsHtml = d.contents.length > 0 ? d.contents.map((c, ci) => `
    <tr>
      <td><input class="ci-cell" type="text" value="${c.name||''}" placeholder="Item…"
        onchange="containerItems[${id}].contents[${ci}].name=this.value"></td>
      <td><input class="ci-num" type="number" min="1" value="${c.qty||1}"
        onchange="containerItems[${id}].contents[${ci}].qty=parseInt(this.value)||1;renderContainerItem(${id});calcTotalEnc()"></td>
      <td><input class="ci-num" type="number" min="0" step="0.1" value="${c.wt||''}" placeholder="0"
        onchange="containerItems[${id}].contents[${ci}].wt=parseFloat(this.value)||0;renderContainerItem(${id});calcTotalEnc()"></td>
      <td><input class="ci-cell" type="text" value="${c.notes||''}" placeholder="Notes…"
        onchange="containerItems[${id}].contents[${ci}].notes=this.value"></td>
      <td style="text-align:right;"><button class="btn-del" onclick="removeContainerContent(${id},${ci})">✕</button></td>
    </tr>`).join('') :
    `<tr><td colspan="5" style="color:var(--text3);font-size:11px;padding:6px 8px;">Empty — add items below</td></tr>`;

  const el = document.createElement('div');
  el.className = 'container-item';
  el.id = 'ci-item-' + id;
  el.innerHTML = `
    <div class="container-item-head" onclick="toggleContainerBody(${id})">
      <span style="font-size:16px;">${d.magicBag ? '✨' : '🎒'}</span>
      <input class="container-item-name-inp" type="text" value="${d.name}" placeholder="Container name…"
        onclick="event.stopPropagation()"
        onchange="containerItems[${id}].name=this.value;updateContainerSectionVisibility()">
      ${d.magicBag ? `<span style="font-size:9px;padding:1px 7px;border-radius:20px;background:rgba(232,136,112,0.12);color:var(--salmon);border:1px solid rgba(232,136,112,0.35);font-family:'Cinzel',serif;font-weight:700;">✦ Magic</span>` : ''}
      ${d.val ? `<span style="font-size:10px;color:var(--accent2);font-family:'Cinzel',serif;">${d.val}</span>` : ''}
      ${d.wt > 0 ? `<span style="font-size:10px;color:var(--text3);">${d.wt} kg empty</span>` : ''}
      <div style="flex:1;"></div>
      <button class="${d.equipped?'armour-equip-btn equipped':'armour-equip-btn unequipped'}"
        onclick="event.stopPropagation();containerToggleEquip(${id})"
        style="font-size:9px;padding:3px 8px;">
        ${d.equipped?'✦ Equipped':'Equip'}
      </button>
      <button class="btn-del" onclick="event.stopPropagation();delContainerItem(${id})">✕</button>
    </div>
    ${capacityRow}
    <div class="container-item-body" id="ci-body-${id}" style="display:${d.collapsed?'none':'block'}">
      <table class="container-inner-table">
        <thead><tr>
          <th style="width:30%;">Item</th>
          <th style="width:10%;text-align:center;">Qty</th>
          <th style="width:15%;text-align:center;">Wt (kg)</th>
          <th style="width:30%;">Notes</th>
          <th style="width:15%;"></th>
        </tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="container-add-row">
        <input class="container-add-inp" id="ci-add-name-${id}" type="text" placeholder="Add item to container…"
          onkeydown="if(event.key==='Enter')addContainerContent(${id})">
        <button class="btn-sm" onclick="addContainerContent(${id})">+ Add</button>
      </div>
    </div>
  `;
  list.appendChild(el);
  calcTotalEnc();
}

function toggleMagicBag(id) {
  containerItems[id].magicBag = !containerItems[id].magicBag;
  renderContainerItem(id);
  calcTotalEnc();
}

function containerToggleEquip(id) {
  containerItems[id].equipped = !containerItems[id].equipped;
  renderContainerItem(id);
  renderEquippedInline();
}
function toggleContainerBody(id) {
  containerItems[id].collapsed = !containerItems[id].collapsed;
  const body = document.getElementById('ci-body-' + id);
  if (body) body.style.display = containerItems[id].collapsed ? 'none' : 'block';
}

function addContainerContent(containerId) {
  // Open a popup to pick or create an item
  const overlay = document.createElement('div');
  overlay.className = 'cog-overlay open';
  overlay.id = 'container-add-overlay';
  overlay.onclick = e => { if (e.target === overlay) overlay.remove(); };

  const allItems = (typeof PREMADE_ITEMS !== 'undefined') ? PREMADE_ITEMS.filter(p => p.cat !== 'Weapon' && p.cat !== 'Armour' && p.cat !== 'Container') : [];
  const optionsHtml = allItems.map(p => '<option value="' + p.name + '">' + p.name + ' (' + (p.val||'') + ')</option>').join('');

  overlay.innerHTML = `
    <div class="cog-modal" style="max-width:400px;" onclick="event.stopPropagation()">
      <div class="cog-modal-title">
        <div>Add Item to Container</div>
        <button class="cog-close" onclick="document.getElementById('container-add-overlay').remove()">✕</button>
      </div>
      <div style="margin-bottom:10px;">
        <div style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--text3);margin-bottom:4px;">Select Item</div>
        <select id="container-pick-sel" class="cog-base-inp" style="width:100%;font-size:13px;padding:6px 8px;">
          <option value="">Choose an item...</option>
          ${optionsHtml}
        </select>
      </div>
      <div style="margin-bottom:10px;">
        <div style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--text3);margin-bottom:4px;">Or Custom Item</div>
        <input id="container-pick-custom" class="cog-base-inp" type="text" placeholder="Custom item name..." style="width:100%;font-size:13px;">
      </div>
      <div style="display:flex;gap:8px;">
        <div style="flex:1;">
          <div style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--text3);margin-bottom:4px;">Weight (kg)</div>
          <input id="container-pick-wt" class="cog-base-inp" type="number" min="0" step="0.1" value="0" style="width:100%;">
        </div>
        <div style="flex:1;">
          <div style="font-size:10px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:var(--text3);margin-bottom:4px;">Qty</div>
          <input id="container-pick-qty" class="cog-base-inp" type="number" min="1" value="1" style="width:100%;">
        </div>
      </div>
      <button class="cog-apply" style="margin-top:14px;" onclick="confirmContainerAdd(${containerId})">Add to Container</button>
    </div>`;
  document.body.appendChild(overlay);

  // Auto-fill weight when selecting a premade item
  overlay.querySelector('#container-pick-sel').onchange = function() {
    const p = allItems.find(x => x.name === this.value);
    if (p) document.getElementById('container-pick-wt').value = p.wt || 0;
  };
}

function confirmContainerAdd(containerId) {
  const sel = document.getElementById('container-pick-sel');
  const custom = document.getElementById('container-pick-custom');
  const name = (sel?.value || custom?.value || '').trim();
  if (!name) return;
  const wt = parseFloat(document.getElementById('container-pick-wt')?.value) || 0;
  const qty = parseInt(document.getElementById('container-pick-qty')?.value) || 1;
  const premade = (typeof PREMADE_ITEMS !== 'undefined') ? PREMADE_ITEMS.find(p => p.name === name) : null;
  const notes = premade ? (premade.notes || '') : '';
  containerItems[containerId].contents.push({ name, qty, wt, notes });
  document.getElementById('container-add-overlay')?.remove();
  renderContainerItem(containerId);
  calcTotalEnc();
}

function removeContainerContent(containerId, contentIdx) {
  containerItems[containerId].contents.splice(contentIdx, 1);
  renderContainerItem(containerId);
  calcTotalEnc();
}

function delContainerItem(id) {
  const el = document.getElementById('ci-item-' + id);
  if (el) el.remove();
  delete containerItems[id];
  updateContainerSectionVisibility();
  calcTotalEnc();
}

function updateContainerSectionVisibility() {
  const section = document.getElementById('inv-section-containers');
  const count   = document.getElementById('inv-count-containers');
  const n = Object.keys(containerItems).length;
  if (section) section.style.display = n === 0 ? 'none' : '';
  if (count) count.textContent = n > 0 ? `(${n})` : '';
}

// Magic bag toggle state for container modal
let uiMagicBag = false;
function uiToggleMagicBag() {
  uiMagicBag = !uiMagicBag;
  const btn = document.getElementById('ui-f-magic-toggle');
  if (btn) btn.classList.toggle('active', uiMagicBag);
}

// Patch submitUnifiedCustom to handle container type
const _origSubmitUnified = submitUnifiedCustom;
submitUnifiedCustom = function() {
  if (uiCurrentType === 'container') {
    const name = document.getElementById('ui-f-name')?.value.trim();
    if (!name) { document.getElementById('ui-f-name')?.focus(); return; }
    addContainerItem({
      name,
      desc:     document.getElementById('ui-f-desc')?.value.trim() || '',
      wt:       parseFloat(document.getElementById('ui-f-wt')?.value) || 0,
      val:      document.getElementById('ui-f-val')?.value.trim() || '',
      capacity: parseFloat(document.getElementById('ui-f-capacity')?.value) || 0,
      magicBag: uiMagicBag,
    });
    uiMagicBag = false;
    closeUnifiedAddModal();
  } else {
    _origSubmitUnified();
  }
};


// ══ EQUIP FROM INVENTORY PICKER ════════════════════════════════════
let eqPickerCat = 'all';

const EQ_PICKER_CATS = [
  { key:'all',       label:'All' },
  { key:'weapon',    label:'⚔ Weapons' },
  { key:'armour',    label:'🛡 Armour' },
  { key:'shield',    label:'🪬 Shields' },
  { key:'container', label:'🎒 Containers' },
  { key:'belt',      label:'🎗 Belt' },
  { key:'other',     label:'📦 Other' },
];

function openEquipFromInventory() {
  eqPickerCat = 'all';
  renderEqPickerTabs();
  renderEqPickerList();
  document.getElementById('eq-picker-overlay').classList.add('open');
}

function closeEquipPicker() {
  document.getElementById('eq-picker-overlay').classList.remove('open');
}

function renderEqPickerTabs() {
  const c = document.getElementById('eq-picker-tabs');
  if (!c) return;
  c.innerHTML = '';
  EQ_PICKER_CATS.forEach(cat => {
    const btn = document.createElement('button');
    btn.className = 'eq-picker-tab' + (eqPickerCat === cat.key ? ' active' : '');
    btn.textContent = cat.label;
    btn.onclick = () => { eqPickerCat = cat.key; renderEqPickerTabs(); renderEqPickerList(); };
    c.appendChild(btn);
  });
}

function renderEqPickerList() {
  const c = document.getElementById('eq-picker-list');
  if (!c) return;
  c.innerHTML = '';

  const allItems = [];

  // Weapons
  if (typeof weaponRows !== 'undefined') {
    Object.entries(weaponRows).forEach(([id, w]) => {
      allItems.push({ id:parseInt(id), _type:'weapon', _cat:'weapon', name:w.name,
        meta: [(w.attackSpeed?'Spd '+w.attackSpeed:''), (w.damage||''), (w.desc||'')].filter(Boolean).join(' · '),
        equipped:w.equipped,
        toggle: () => { closeEquipPicker(); weaponToggleEquip(parseInt(id)); } });
    });
  }
  // Armour / shield
  if (typeof armourRows !== 'undefined') {
    Object.entries(armourRows).forEach(([id, a]) => {
      // Detect shields: items in SHIELD_LIBRARY, OR items whose name includes 'shield' or 'buckler'
      const shieldNames = (typeof SHIELD_LIBRARY !== 'undefined' ? SHIELD_LIBRARY : []).map(s=>s.name.toLowerCase());
      const isShield = shieldNames.includes(a.name.toLowerCase()) ||
                       a.name.toLowerCase().includes('shield') ||
                       a.name.toLowerCase().includes('buckler');
      const cat = isShield ? 'shield' : 'armour';
      allItems.push({ id:parseInt(id), _type:cat, _cat:cat, name:a.name, meta:a.desc||'', equipped:a.equipped,
        toggle: () => { armourToggleEquip(parseInt(id)); renderEquippedInline(); renderEqPickerList(); } });
    });
  }
  // Containers
  if (typeof containerItems !== 'undefined') {
    Object.entries(containerItems).forEach(([id, ci]) => {
      allItems.push({ id:parseInt(id), _type:'container', _cat:'container', name:ci.name, meta:ci.desc||'', equipped:ci.equipped,
        toggle: () => { containerToggleEquip(parseInt(id)); renderEqPickerList(); } });
    });
  }
  // General inv
  if (typeof invEquipped !== 'undefined') {
    // Walk all inv rows
    document.querySelectorAll('#inv-other tr[id^="inv-"]').forEach(tr => {
      const rawId = parseInt(tr.id.replace('inv-',''));
      const nameInp = tr.querySelector('input.inv-cell:not(.num)');
      const numInps = tr.querySelectorAll('input.num');
      const notesInp = tr.querySelectorAll('input.inv-cell:not(.num)')[1];
      if (!nameInp) return;
      allItems.push({ id:rawId, _type:'other', _cat:'other',
        name: nameInp.value||'—',
        meta: notesInp?.value||'',
        equipped: !!invEquipped[rawId],
        toggle: () => { invToggleEquip(rawId); renderEqPickerList(); }
      });
    });
  }

  const filtered = eqPickerCat === 'all' ? allItems : allItems.filter(i => i._cat === eqPickerCat);

  if (!filtered.length) {
    c.innerHTML = '<div style="padding:14px;color:var(--text3);text-align:center;">No items in this category</div>';
    return;
  }

  filtered.forEach(item => {
    const div = document.createElement('div');
    div.className = 'eq-picker-item';
    const equippedBadge = item.equipped
      ? `<span class="eq-picker-badge equipped">✦ Equipped</span>` : '';
    div.innerHTML = `
      <span style="font-size:16px;">${item._type==='weapon'?'⚔':item._type==='armour'?'🛡':item._type==='shield'?'🪬':item._type==='container'?'🎒':'📦'}</span>
      <span class="eq-picker-name">${item.name}</span>
      <span class="eq-picker-meta">${item.meta}</span>
      ${equippedBadge}
      <button class="${item.equipped?'eq-unequip-btn':'armour-equip-btn unequipped'}" style="font-size:10px;padding:4px 10px;flex-shrink:0;"
        onclick="this.closest('.eq-picker-item')._toggle()">
        ${item.equipped ? '✦ Unequip' : 'Equip'}
      </button>
    `;
    div.querySelector('button')._toggleRef = item.toggle;
    div.querySelector('button').onclick = function() {
      div._toggle();
    };
    div._toggle = () => {
      item.toggle();
    };
    // Re-attach cleanly
    div.querySelector('button').onclick = () => item.toggle();
    c.appendChild(div);
  });
}


// ═══════════════════════════════════════════════════════════════
// AUTH · ROSTER · WIZARD
// ═══════════════════════════════════════════════════════════════
// API-BASED AUTH & CHARACTER STORAGE
// ═══════════════════════════════════════════════════════════════
let _currentUser = null;
let _characters = []; // [{id, name, ...charData}]
let _useLocalMode = false;

function _getLocalDB() {
  try { return JSON.parse(localStorage.getItem('grimoire_users') || '{}'); }
  catch(e) { return {}; }
}
function _saveLocalDB(db) { localStorage.setItem('grimoire_users', JSON.stringify(db)); }

// ── API helpers ──────────────────────────────────────────────
async function api(method, url, body) {
  try {
    const opts = { method, headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin' };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  } catch(e) {
    // If server is unavailable, fall back gracefully
    if (e.name === 'TypeError' || e.message.includes('Failed to fetch')) {
      console.warn('Server unavailable — falling back to local mode');
      throw new Error('Server unavailable');
    }
    throw e;
  }
}

// ── Compatibility shims (for code that still calls these) ────
function getSession() { return _currentUser; }
function setSession(u) { _currentUser = u; }

function showScreen(name) {
  // Hide wizard edge arrows
  const el = document.getElementById('wz-edge-left');
  const er = document.getElementById('wz-edge-right');
  if (el) el.style.display = 'none';
  if (er) er.style.display = 'none';
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  const s = document.getElementById('screen-' + name);
  if (s) { s.classList.remove('hidden'); }
  // Hide character sheet bottom nav on non-sheet screens
  const mbn = document.getElementById('mobile-bottom-nav');
  if (mbn) mbn.style.display = 'none';
  // Hide main app when showing screens
  const mainApp = document.getElementById('main-app');
  if (mainApp) mainApp.style.display = 'none';
  if (name === 'roster') renderRoster();
}

// ── AUTH ─────────────────────────────────────────────────────
async function doLogin() {
  const u = document.getElementById('login-username').value.trim();
  const p = document.getElementById('login-password').value;
  const err = document.getElementById('login-err');
  if (!u || !p) { err.textContent = 'Please enter username and password.'; return; }
  try {
    const data = await api('POST', '/api/login', { username: u, password: p });
    _currentUser = data.username;
    err.textContent = '';
    showScreen('roster');
  } catch(e) {
    // Fallback to localStorage if server unavailable
    if (e.message === 'Server unavailable') {
      const db = _getLocalDB();
      if (!db[u]) { err.textContent = 'Account not found.'; return; }
      if (db[u].password !== btoa(p)) { err.textContent = 'Incorrect password.'; return; }
      _currentUser = u; _useLocalMode = true;
      localStorage.setItem('grimoire_session', u);
      err.textContent = '';
      showScreen('roster');
    } else { err.textContent = e.message; }
  }
}

async function doRegister() {
  const u = document.getElementById('reg-username').value.trim();
  const p = document.getElementById('reg-password').value;
  const c = document.getElementById('reg-confirm').value;
  const err = document.getElementById('register-err');
  if (!u || !p) { err.textContent = 'Please fill in all fields.'; return; }
  if (p !== c) { err.textContent = 'Passwords do not match.'; return; }
  if (p.length < 4) { err.textContent = 'Password must be at least 4 characters.'; return; }
  try {
    const data = await api('POST', '/api/register', { username: u, password: p });
    _currentUser = data.username;
    err.textContent = '';
    showScreen('roster');
  } catch(e) {
    if (e.message === 'Server unavailable') {
      const db = _getLocalDB();
      if (db[u]) { err.textContent = 'Username already taken.'; return; }
      db[u] = { password: btoa(p), characters: [] };
      _saveLocalDB(db);
      _currentUser = u; _useLocalMode = true;
      localStorage.setItem('grimoire_session', u);
      err.textContent = '';
      showScreen('roster');
    } else { err.textContent = e.message; }
  }
}

async function doLogout() {
  try { await api('POST', '/api/logout'); } catch(e) {}
  _currentUser = null;
  _characters = [];
  _useLocalMode = false;
  localStorage.removeItem('grimoire_session');
  showScreen('login');
}

// ── ROSTER ──────────────────────────────────────────────────
async function renderRoster() {
  if (!_currentUser) {
    // Check server session
    try {
      const sess = await api('GET', '/api/session');
      if (sess.authenticated) {
        _currentUser = sess.username;
      } else {
        showScreen('login');
        return;
      }
    } catch(e) { showScreen('login'); return; }
  }

  document.getElementById('roster-username').textContent = _currentUser;
  const grid = document.getElementById('char-grid');
  grid.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text3);">Loading characters...</div>';

  try {
    if (_useLocalMode) {
      const db = _getLocalDB();
      _characters = (db[_currentUser]?.characters || []).map((c, i) => ({...c, id: i, _localIdx: i}));
    } else {
      _characters = await api('GET', '/api/characters');
    }
  } catch(e) {
    // Fallback to local
    const db = _getLocalDB();
    if (db[_currentUser]) {
      _characters = (db[_currentUser].characters || []).map((c, i) => ({...c, id: i, _localIdx: i}));
      _useLocalMode = true;
    } else {
      grid.innerHTML = '<div style="padding:20px;text-align:center;color:var(--red);">Failed to load characters</div>';
      return;
    }
  }

  grid.innerHTML = '';

  _characters.forEach((char, idx) => {
    const card = document.createElement('div');
    card.className = 'char-card';
    card.innerHTML = `
      <div class="char-card-lvl">Lv ${char.level || 1}</div>
      <div class="char-card-portrait">${char.portrait ? `<img src="${char.portrait}" style="width:52px;height:64px;object-fit:cover;border-radius:4px;">` : '🧙'}</div>
      <div class="char-card-name">${char.name || 'Unnamed'}</div>
      <div class="char-card-meta">${char.class || 'Adventurer'} · ${char.species || 'Unknown'}</div>
      <span class="char-card-del" onclick="event.stopPropagation();deleteChar(${idx})">✕ Delete</span>
    `;
    card.onclick = () => loadCharacter(idx);
    grid.appendChild(card);
  });

  const newCard = document.createElement('div');
  newCard.className = 'char-new-card';
  newCard.innerHTML = '<span class="new-icon">+</span><span class="new-label">New Character</span>';
  newCard.onclick = () => openWizard();
  grid.appendChild(newCard);
}

function deleteChar(idx) {
  const char = _characters[idx];
  if (!char) return;
  const charId = char.id;

  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:9999;display:flex;align-items:center;justify-content:center;';
  overlay.innerHTML = `
    <div style="background:rgba(24,20,12,0.96);border:1px solid var(--border2);border-radius:12px;padding:28px 32px;max-width:360px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,0.7);">
      <div style="font-family:'Cinzel',serif;font-size:13px;font-weight:700;color:var(--accent2);margin-bottom:10px;">Delete Character?</div>
      <div style="font-size:13px;color:var(--text2);margin-bottom:20px;font-family:'IM Fell English',Georgia,serif;">${char.name || 'Unnamed'} will be permanently removed.</div>
      <div style="display:flex;gap:10px;justify-content:center;">
        <button onclick="this.closest('div[style*=fixed]').remove()" style="padding:9px 20px;background:transparent;border:1px solid var(--border2);border-radius:6px;color:var(--text3);font-family:'Cinzel',serif;font-size:10px;font-weight:700;letter-spacing:1px;cursor:pointer;">Cancel</button>
        <button id="confirm-del-btn" style="padding:9px 20px;background:rgba(204,51,34,0.2);border:1px solid var(--red-bdr);border-radius:6px;color:var(--red);font-family:'Cinzel',serif;font-size:10px;font-weight:700;letter-spacing:1px;cursor:pointer;">Delete</button>
      </div>
    </div>`;
  document.body.appendChild(overlay);
  overlay.querySelector('#confirm-del-btn').onclick = async () => {
    overlay.remove();
    try {
      if (_useLocalMode) {
        const db = _getLocalDB();
        if (db[_currentUser]) { db[_currentUser].characters.splice(char._localIdx !== undefined ? char._localIdx : idx, 1); _saveLocalDB(db); }
      } else {
        await api('DELETE', '/api/characters/' + charId);
      }
    } catch(e) { console.error('Delete error:', e); }
    renderRoster();
  };
}

function loadCharacter(idx) {
  const char = _characters[idx];
  if (!char) return;
  window._activeCharId = char.id;
  window._activeCharIdx = idx;
  enterSheet();
  setTimeout(() => {
    try { applyCharacterToSheet(char); } catch(e) { console.error('Load error:', e); }
  }, 50);
}

function goToRoster() {
  document.getElementById('main-app').style.display = 'none';
  // Hide mobile bottom nav
  const mbn = document.getElementById('mobile-bottom-nav');
  if (mbn) mbn.style.display = 'none';
  showScreen('roster');
}

// Save current character to server
async function enterSheet() {
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  document.getElementById('main-app').style.display = '';
  // Show mobile bottom nav
  const mbn = document.getElementById('mobile-bottom-nav');
  if (mbn) mbn.style.display = '';
}

function applyCharacterToSheet(char) {
  try {
  // ── CLEAR ──────────────────────────────────────────────────
  try { clearInventory(); } catch(e) {}

  // ── IDENTITY ───────────────────────────────────────────────
  const nameInp = document.querySelector('.stats-name-inp');
  if (nameInp) { nameInp.value = char.name || ''; if (typeof updateNameDisplay === 'function') updateNameDisplay(char.name || ''); }
  
  const lvlInp = document.getElementById('level-inp');
  if (lvlInp) { lvlInp.value = char.level || 1; }

  const genderSel = document.getElementById('gender-select');
  if (genderSel) { genderSel.value = char.gender || 'male'; if (typeof setGenderFromSelect === 'function') setGenderFromSelect(char.gender || 'male'); }

  const speciesEl = document.getElementById('species-val');
  if (speciesEl) {
    speciesEl.textContent = char.species + (char.animalKin ? ' (' + char.animalKin + ')' : '') || '—';
    if (typeof textFieldValues !== 'undefined') textFieldValues.species = char.species || '';
  }

  const bgEl = document.getElementById('background-val');
  if (bgEl) {
    bgEl.textContent = char.background || '—';
    if (typeof textFieldValues !== 'undefined') textFieldValues.background = char.background || '';
  }

  // ── ATTRIBUTES ─────────────────────────────────────────────
  if (char.attrs && typeof attrVals !== 'undefined') {
    Object.assign(attrVals, char.attrs);
    try { renderAttributes(); } catch(e) {}
  }

  // ── PERCEPTION ─────────────────────────────────────────────
  if (char.perc && typeof percVals !== 'undefined') {
    Object.assign(percVals, char.perc);
    try { renderPerception(); } catch(e) {}
  }

  // ── COMBAT STATS ───────────────────────────────────────────
  if (char.combat && typeof combatVals !== 'undefined') {
    Object.assign(combatVals, char.combat);
    try { renderCombat(); } catch(e) {}
  }

  // ── VITALS (HP/MP from CON/INT + level) ────────────────────
  try { recalcVitals(); } catch(e) {}

  // ── ATTR → COMBAT LINKS (Spell Power from WIL, Mana Regen from INT)
  try {
    if (typeof attrSpellPowerBase !== 'undefined') attrSpellPowerBase = 0;
    if (typeof attrManaRegenBase !== 'undefined') attrManaRegenBase = 0;
    if (typeof recalcAttrCombatLinks === 'function') recalcAttrCombatLinks();
  } catch(e) {}

  // ── CHARACTER POINTS ───────────────────────────────────────
  const cpEl = document.getElementById('cp-remaining');
  if (cpEl) cpEl.textContent = (char.cpTotal || 40) - (char.cpSpent || 0);
  const cpTotalEl = document.getElementById('cp-total');
  if (cpTotalEl) cpTotalEl.textContent = char.cpTotal || 40;

  // ── ARMOUR PROFICIENCY ─────────────────────────────────────
  if (char.armourProfs && typeof armourActive !== 'undefined') {
    // armourProfs can be strings or objects {key, level, source}
    const armourKeys = char.armourProfs.map(a => typeof a === 'string' ? a : a.key);
    ['light','medium','heavy','shield'].forEach(k => { armourActive[k] = armourKeys.includes(k); });
    if (typeof armourProfLocked !== 'undefined') armourProfLocked = false;
    try { renderArmour(); } catch(e) {}
  }

  // ── WEAPON SKILLS ──────────────────────────────────────────
  try {
    if (typeof characterSkills !== 'undefined') {
      // Clear existing weapon skills rendered on sheet
      if (typeof weaponSkills !== 'undefined') weaponSkills.length = 0;
    }
  } catch(e) {}

  // Background free weapon picks (choose-mode, Basic)
  if (char.bgWeaponPicks && char.bgWeaponPicks.length) {
    char.bgWeaponPicks.forEach(name => {
      if (typeof addWeaponSkill === 'function') addWeaponSkill(name, 'basic', 'Background (free)');
    });
  }

  // Background free armour picks (choose-mode, Basic) — from custom background armourChoices
  if (char.bgArmourPicks && char.bgArmourPicks.length && typeof armourActive !== 'undefined') {
    char.bgArmourPicks.forEach(key => { armourActive[key] = true; });
    try { renderArmour(); } catch(e) {}
  }

  // Total mana bonus from custom background
  if (char.bgTotalManaBonus && char.bgTotalManaBonus > 0) {
    const mpEl = document.getElementById('mp-max');
    if (mpEl) {
      const cur = parseInt(mpEl.value) || parseInt(mpEl.textContent) || 0;
      if (mpEl.tagName === 'INPUT') mpEl.value = cur + char.bgTotalManaBonus;
      else mpEl.textContent = cur + char.bgTotalManaBonus;
    }
    // Also store it so recalcVitals can account for it
    if (typeof window._bgTotalManaBonus !== 'undefined') window._bgTotalManaBonus = char.bgTotalManaBonus;
    window._bgTotalManaBonus = char.bgTotalManaBonus;
  }

  // Wizard weapon skills
  if (char.weaponSkills && char.weaponSkills.length) {
    char.weaponSkills.forEach(ws => {
      if (typeof addWeaponSkill === 'function') addWeaponSkill(ws.name, ws.prof || 'proficient', ws.source || 'Character Creation');
    });
  }
  try { if (typeof renderWeaponSkills === 'function') renderWeaponSkills(); } catch(e) {}

  // ── SKILLS ─────────────────────────────────────────────────
  if (typeof characterSkills !== 'undefined') characterSkills.length = 0;
  if (char.skills && char.skills.length) {
    char.skills.forEach(sk => {
      if (typeof addSkillEntry === 'function') {
        addSkillEntry(sk.name, sk.prof || 'proficient', sk.source || '');
      } else if (typeof characterSkills !== 'undefined') {
        characterSkills.push({ name: sk.name, prof: sk.prof, source: sk.source || '' });
      }
    });
  }
  try { if (typeof renderSkills === 'function') renderSkills(); } catch(e) {}

  // ── FEATURES ───────────────────────────────────────────────
  try {
    if (char.features && char.features.length) {
      char.features.forEach(f => {
        if (typeof addFeature === 'function') addFeature(f.name || '', f.src || f.source || '', f.desc || '');
      });
    }
  } catch(e) { console.warn('Features error:', e.message); }

  // ── TRAITS ─────────────────────────────────────────────────
  try {
    if (char.traits && char.traits.length) {
      char.traits.forEach(t => {
        if (typeof addTrait === 'function') addTrait(t.name || '', t.desc || '', t.cat || t.source || '');
      });
    }
  } catch(e) { console.warn('Traits error:', e.message); }

  // ── LANGUAGES ──────────────────────────────────────────────
  if (char.languages && char.languages.length && typeof activeLangs !== 'undefined') {
    activeLangs.clear();
    char.languages.forEach(l => activeLangs.add(l));
    try { if (typeof renderLangTags === 'function') renderLangTags(); } catch(e) {}
  }

  // ── WORDS OF POWER ─────────────────────────────────────────
  if (char.wordsOfPower && typeof wordsOfPower !== 'undefined') {
    wordsOfPower.length = 0;
    char.wordsOfPower.forEach(w => wordsOfPower.push(w));
    try { if (typeof renderWordsOfPower === 'function') renderWordsOfPower(); } catch(e) {}
  }

  // ── SPELLS ─────────────────────────────────────────────────
  try {
    if (char.spells && char.spells.length) {
      char.spells.forEach(s => {
        if (typeof addSpell === 'function') addSpell(s.name, s.level, s.school||'', s.cast||'', s.desc || s.name, s.manaCast||'', s.manaPerTurn||0, s.ongoing||false);
      });
    }
  } catch(e) { console.warn('Spells error:', e.message); }

  // ── INVENTORY: Background starting items ───────────────────
  try { if (char.background && typeof addInvRow === 'function') {
    const allBgs = [];
    if (typeof WZ_BACKGROUNDS !== 'undefined') allBgs.push(...WZ_BACKGROUNDS);
    if (typeof WZ_ANIMAL_BACKGROUNDS !== 'undefined') allBgs.push(...WZ_ANIMAL_BACKGROUNDS);
    const bgData = allBgs.find(b => b.name === char.background);
    if (bgData && bgData.grants && bgData.grants.startingItems) {
      bgData.grants.startingItems.forEach(itemName => {
        _addItemToInventory(itemName, 1, 'Starting equipment');
      });
    }
  } } catch(e) { console.warn('BG items error:', e.message); }

  // ── INVENTORY: Starter pack as container with contents ─────
  try {
    if (char.starterPackItems && char.starterPackItems.length && typeof addContainerItem === 'function') {
      // Determine pack name from charData
      const packName = char.starterPack || 'Starter Pack';
      
      // Find the Backpack item data for weight/value (first item is usually Backpack)
      const backpackData = (typeof PREMADE_ITEMS !== 'undefined') ? PREMADE_ITEMS.find(p => p.name === 'Backpack') : null;
      
      addContainerItem({
        name: packName,
        capacity: 20,
        wt: backpackData ? backpackData.wt : 1.5,
        val: backpackData ? backpackData.val : '2 gp',
        desc: 'Starting equipment pack',
      });
      
      const packId = containerRowId - 1;
      const pack = containerItems[packId];
      if (pack) {
        // Add each pack item as container content (skip 'Backpack' itself)
        char.starterPackItems.forEach(itemName => {
          if (itemName === 'Backpack' || itemName === 'Satchel' || itemName === 'Chest') return;
          const premade = (typeof PREMADE_ITEMS !== 'undefined') ? PREMADE_ITEMS.find(p => p.name === itemName) : null;
          pack.contents.push({
            name: itemName,
            qty: 1,
            wt: premade ? premade.wt || 0 : 0,
            notes: premade ? (premade.notes || '') : ''
          });
        });
        renderContainerItem(packId);
      }
    }
  } catch(e) { console.warn('Starter pack error:', e.message); }

  // ── INVENTORY: Shop purchases ──────────────────────────────
  try {
    if (char.shopItems && char.shopItems.length && typeof addInvRow === 'function') {
      char.shopItems.forEach(item => {
        _addItemToInventory(item.name, item.qty, 'Purchased');
      });
    }
  } catch(e) { console.warn('Shop items error:', e.message); }

  // ── GOLD ───────────────────────────────────────────────────
  const goldVal = char.goldRemaining || 0;
  const goldInp = document.getElementById('gold-val') || document.getElementById('gold-inp') || document.getElementById('currency-gold');
  if (goldInp) goldInp.value = goldVal;

  // ── PORTRAIT ───────────────────────────────────────────────
  if (char.portrait) {
    const img = document.getElementById('portrait-img');
    const ph  = document.getElementById('portrait-placeholder');
    if (img) { img.src = char.portrait; img.style.display = ''; }
    if (ph)  ph.style.display = 'none';
  }

  // ── XP ─────────────────────────────────────────────────────
  if (char.bonusXP) {
    const xpInp = document.getElementById('xp-cur');
    if (xpInp) { xpInp.value = (parseInt(xpInp.value) || 0) + char.bonusXP; }
  }
  try { if (typeof updateXPBar === 'function') updateXPBar(); } catch(e) {}

  // ── NOTES ──────────────────────────────────────────────────
  const notesTA = document.getElementById('character-notes-inp');
  if (notesTA) notesTA.value = char.characterNotes || '';

  // ── FINAL REFRESH ──────────────────────────────────────────
  try { if (typeof recalcThresholds === 'function') recalcThresholds(); } catch(e) {}
  try { if (typeof recalcWeaponSpeed === 'function') recalcWeaponSpeed(); } catch(e) {}
  try { if (typeof renderMovement === 'function') renderMovement(); } catch(e) {}
  try { if (typeof renderConditions === 'function') renderConditions(); } catch(e) {}
  try { if (typeof calcTotalEnc === 'function') calcTotalEnc(); } catch(e) {}
  try { if (typeof updateInvSectionVisibility === 'function') updateInvSectionVisibility(); } catch(e) {}
  try { if (typeof renderEquippedInline === 'function') setTimeout(() => renderEquippedInline(), 100); } catch(e) {}
  try { if (typeof renderDefenceThresholds === 'function') setTimeout(() => renderDefenceThresholds(), 120); } catch(e) {}
  try { if (typeof renderSpellFilters === 'function') renderSpellFilters(); } catch(e) {}

  } catch(e) { console.error('applyCharacterToSheet error:', e); }
}

// ── Shared item-to-inventory helper ──────────────────────────
function _addItemToInventory(itemName, qty, note) {
  // Look up item in all libraries
  const weapon = (typeof WEAPON_LIBRARY !== 'undefined') ? WEAPON_LIBRARY.find(w => w.name === itemName) : null;
  const armour = (typeof ARMOUR_LIBRARY !== 'undefined') ? ARMOUR_LIBRARY.find(a => a.name === itemName) : null;
  const shield = (typeof SHIELD_LIBRARY !== 'undefined') ? SHIELD_LIBRARY.find(s => s.name === itemName) : null;
  const premade = (typeof PREMADE_ITEMS !== 'undefined') ? PREMADE_ITEMS.find(p => p.name === itemName) : null;
  const cat = premade ? premade.cat : '';

  if (weapon && typeof addWeaponRow === 'function') {
    const traits = (weapon.traits || []).map(t => ({
      name: t,
      desc: (typeof TRAIT_LOOKUP !== 'undefined' && TRAIT_LOOKUP[t]) || ''
    }));
    for (let i = 0; i < qty; i++) {
      addWeaponRow({
        name: weapon.name, desc: weapon.desc || note, qty: 1,
        wt: weapon.wt || 0, val: weapon.val || '',
        attackSpeed: weapon.attackSpeed || '', damage: weapon.damage || '',
        traits: traits, proficiency: weapon.proficiency || '', mastery: weapon.mastery || ''
      });
    }
  } else if ((armour || shield) && typeof addArmourRow === 'function') {
    const a = armour || shield;
    for (let i = 0; i < qty; i++) {
      addArmourRow({
        name: a.name, desc: a.desc || note, qty: 1,
        wt: a.wt || 0, val: a.val || '',
        minor: a.minor || 0, moderate: a.moderate || 0, major: a.major || 0,
        stealth: a.stealth || false
      });
    }
  } else if (cat === 'Container' && typeof addContainerItem === 'function') {
    const p = premade || {};
    for (let i = 0; i < qty; i++) {
      addContainerItem({
        name: itemName, desc: p.notes || note,
        wt: p.wt || 0, val: p.val || '', capacity: 0
      });
    }
  } else {
    // General items (Gear, Potion, Magic, etc.)
    const p = premade || {};
    addInvRow(itemName, qty, p.wt||'', p.val||'', p.notes || note, p.cat || 'Gear', 0, 0, 0);
  }
}


// ═══════════════════════════════════════════════════════════════
// CHARACTER CREATION WIZARD v2 — Point-Buy System
// ═══════════════════════════════════════════════════════════════

// Points granted per level (cumulative)
function wzCPForLevel(level) {
  return 40 + Math.max(0, (level - 1)) * 15; // 40 at Lv1, +15 per level
}

// ── ESCALATING COSTS ─────────────────────────────────────────────
// Attributes: flat 10 CP per step at all values
function wzAttrCost(from, to) {
  // Flat 10 CP per step in either direction.
  // Symmetric: going to -4 costs the same as going to +4.
  if (to === from) return 0;
  const dir = to > from ? 1 : -1;
  let cost = 0;
  for (let v = from; v !== to; v += dir) {
    cost += dir * 10; // +10 per step up, -10 per step down
  }
  return cost;
}

// Perception: base 5 CP, increases exponentially (floor(5 * 1.5^n))
// +1=5, +2=8, +3=11, +4=17, +5=25. Negative steps cost 2 each.
function wzPercCost(from, to) {
  if (to === from) return 0;
  const dir = to > from ? 1 : -1;
  function stepCost(level) {
    if (level <= 0) return 2;
    return Math.floor(5 * Math.pow(1.5, level - 1));
  }
  let cost = 0;
  for (let v = from; v !== to; v += dir) {
    const next = v + dir;
    if (dir > 0) cost += stepCost(next);
    else cost -= stepCost(v);
  }
  return cost;
}

const WZ_ATTR_DEFS = [
  { key:'str', label:'Strength',      desc:'Physical power, melee damage' },
  { key:'agi', label:'Agility',       desc:'Speed, defence, finesse' },
  { key:'con', label:'Constitution',  desc:'Health pool, endurance' },
  { key:'int', label:'Intelligence',  desc:'Mana pool, spell potency' },
  { key:'wil', label:'Willpower',     desc:'Resistance, mental fortitude' },
];

const WZ_PERC_DEFS = [
  { key:'hearing', label:'Hearing', desc:'Detect sounds, ambushes' },
  { key:'sight',   label:'Sight',   desc:'Spot hidden things, read' },
  { key:'smell',   label:'Smell',   desc:'Track, detect poison' },
  { key:'arcane',  label:'Arcane',  desc:'Sense magic, identify' },
];

const WZ_COMBAT_SPENDABLE = [
  { key:'action',     label:'Action',     desc:'Extra actions per turn. Cost doubles each time.', costs:[10,20,40], min:1, max:4 },
  { key:'reaction',   label:'Reaction',   desc:'Extra reactions per round. Cost doubles each time.', costs:[10,20],   min:1, max:3 },
  { key:'initiative', label:'Initiative', desc:'Turn order bonus',             costs:[2,3,4,5,7,9,12,15,19,24], min:-5, max:5 },
  { key:'spellpower', label:'Spell Power',desc:'Scales with WIL. Sets spell save DC (10 + SP)',   costs:[2,3,4,6,8,11,14,18,23,29], min:0,  max:10 },
  { key:'manaregen',  label:'Mana Regen', desc:'Scales with INT. MP recovered per turn',        costs:[3,4,6,8,11,14,18,23,29,37], min:0, max:10 },
];

// Get incremental cost for combat stat from current val to current+1
function wzCombatCostForStep(statDef, currentVal) {
  const base = statDef.min;
  const idx  = currentVal - base; // how many steps above min we are
  const costs = statDef.costs || [3];
  return costs[Math.min(idx, costs.length-1)];
}
// Get refund for going down one step
function wzCombatRefundForStep(statDef, currentVal) {
  return wzCombatCostForStep(statDef, currentVal - 1);
}

// Feature presets

const WZ_ARMOUR_PROFS = [
  { key:'light',  label:'Light Armour',  cost:2 },
  { key:'medium', label:'Medium Armour', cost:4 },
  { key:'heavy',  label:'Heavy Armour',  cost:7 },
  { key:'shield', label:'Shields',       cost:2 },
];

// Weapon skill proficiency costs (escalating)
const WZ_WEAPON_SKILL_COST = 5;
const WZ_WEAPON_PROF_COSTS = { none:0, proficient:5, mastery:15 };
const WZ_WEAPON_PROF_LABELS = { none:'— None', proficient:'✦ Proficient', mastery:'✦✦ Master' };
const WZ_WEAPON_PROF_ORDER  = ['proficient','mastery'];

// Words of power — expensive
