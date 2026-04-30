// ═══════════════════════════════════════════════════════════════
// SPELL SYSTEM: Spell Calculator, Spell Picker, Spell Browse
// ═══════════════════════════════════════════════════════════════

function aoeShapeCost(m) {
  if (m <= 0) return 0;
  return Math.max(1, Math.round(Math.pow(2, (m - 1.5) / 3)));
}

const AOE_SHAPES = {
  cone:      { label:'Cone',      sizeLabel:'Length (m)',  hint:'Triangular area — width = half length. 1 mana at 1.5 m, doubles every 3 m.',     cost: aoeShapeCost },
  sphere:    { label:'Sphere',    sizeLabel:'Radius (m)',  hint:'Sphere expanding from impact point. 1 mana at 1.5 m, doubles every 3 m.',        cost: aoeShapeCost },
  cube:      { label:'Cube',      sizeLabel:'Side (m)',    hint:'Cubic area at target point. 1 mana at 1.5 m, doubles every 3 m.',                cost: aoeShapeCost },
  cylinder:  { label:'Cylinder',  sizeLabel:'Radius (m)',  hint:'Vertical column, height = radius. 1 mana at 1.5 m, doubles every 3 m.',          cost: aoeShapeCost },
  line:      { label:'Line',      sizeLabel:'Length (m)',  hint:'Narrow beam, 1.5 m wide. 1 mana at 3 m.',                                        cost: m => Math.max(1, Math.round(Math.pow(2, (m - 3) / 3))) },
  emanation: { label:'Emanation', sizeLabel:'Radius (m)',  hint:'Radiates from caster outward. 1 mana at 3 m.',                                   cost: m => Math.max(1, Math.round(Math.pow(2, (m - 3) / 3))) },
};

const DELIVERY_HINTS = {
  targeted:  'Single target, range-based. 1 mana per 3 m.',
  area:      'Area of effect — choose shape and size. +1 mana per 3 m of shape dimension.',
  self:      'Affects only the caster. No range cost.',
};

function sccSetOpt(group, val, btn) {
  sccState[group] = val;
  const container = btn.closest('[id$="-btns"]');
  if (container) container.querySelectorAll('.scc-opt').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');

  if (group === 'effect') {
    const buffSec = document.getElementById('scc-buff-section');
    const illusionSec = document.getElementById('scc-illusion-section');
    if (buffSec) buffSec.style.display = val === 'buff' ? '' : 'none';
    if (illusionSec) illusionSec.style.display = val === 'illusion' ? '' : 'none';
  }
  if (group === 'delivery') {
    const hint         = document.getElementById('scc-delivery-hint');
    const aoeSection   = document.getElementById('scc-aoe-section');
    const rangeRow     = document.getElementById('scc-range-row');
    const areaRangeRow = document.getElementById('scc-area-range-row');
    if (hint)         hint.textContent = DELIVERY_HINTS[val] || '';
    if (rangeRow)     rangeRow.style.display     = (val === 'self' || val === 'area') ? 'none' : '';
    if (aoeSection)   aoeSection.style.display   = val === 'area' ? '' : 'none';
    if (areaRangeRow) areaRangeRow.style.display = val === 'area' ? '' : 'none';
    if (val !== 'area') {
      sccState.shape = 'none';
      document.querySelectorAll('#scc-shape-btns .scc-opt').forEach(b => b.classList.remove('active'));
    } else {
      sccState.shape = 'cone';
      const coneBtn = document.querySelector('#scc-shape-btns .scc-opt[data-val="cone"]');
      if (coneBtn) { document.querySelectorAll('#scc-shape-btns .scc-opt').forEach(b=>b.classList.remove('active')); coneBtn.classList.add('active'); }
      const shapeHint = document.getElementById('scc-shape-hint');
      if (shapeHint) shapeHint.textContent = AOE_SHAPES['cone'].hint;
    }
  }
  sccUpdate();
}

function sccSetShape(shape, btn) {
  sccState.shape = shape;
  document.querySelectorAll('#scc-shape-btns .scc-opt').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const def = AOE_SHAPES[shape];
  const sizeLabel = document.getElementById('scc-shape-size-label');
  const shapeHint = document.getElementById('scc-shape-hint');
  if (sizeLabel && def) sizeLabel.textContent = def.sizeLabel;
  if (shapeHint && def) shapeHint.textContent = def.hint;
  sccUpdate();
}

function sccSyncSlider()  {
  const sp = (typeof combatVals !== 'undefined' ? (combatVals['spellpower'] || 0) : 0);
  const spMax = Math.max(1, sp);
  let v = parseInt(document.getElementById('scc-power').value) || 0;
  v = Math.min(v, spMax);
  document.getElementById('scc-power').value = v;
  document.getElementById('scc-power-range').value = v;
}
function sccSyncSlider2() {
  const v = parseFloat(document.getElementById('scc-range').value) || 0;
  document.getElementById('scc-range-range').value = Math.min(v, 60);
}
function sccSyncAreaRangeSlider()    { const v=parseFloat(document.getElementById('scc-area-range-range')?.value)||0; const i=document.getElementById('scc-area-range-inp'); if(i)i.value=v; }
function sccSyncAreaRangeSliderInv() { const v=parseFloat(document.getElementById('scc-area-range-inp')?.value)||0; const s=document.getElementById('scc-area-range-range'); if(s)s.value=Math.min(v,60); }
function sccSyncShapeSlider()    { const v = parseFloat(document.getElementById('scc-shape-size-range').value)||0; const i=document.getElementById('scc-shape-size'); if(i)i.value=v; }
function sccSyncShapeSliderInv() { const v = parseFloat(document.getElementById('scc-shape-size').value)||0; const s=document.getElementById('scc-shape-size-range'); if(s)s.value=Math.min(v,30); }

function sccGetWopBonus() {
  const sel   = document.getElementById('scc-wop-select');
  const word  = sel?.value || '';
  const hint  = document.getElementById('scc-wop-hint');
  if (!word) { if (hint) hint.textContent = ''; return { cast:0, label:'' }; }
  const entry = WOP_LIBRARY.find(w => w.word === word);
  if (!entry) return { cast:0, label:'' };
  const EL_BONUS = {
    'Fire':9,'Frost':7,'Lightning':8,'Water':7,'Wind':6,'Earth':6,'Light':7,'Shadow':8,
    'Life':7,'Death':8,'Mind':9,'Illusion':7,'Transform':8,'Teleport':10,'Slow':9,
    'Bind':6,'Push':5,'Bleed':6,'Shatter':6,'Shield':5,'Heal':7,'Spirit':9,
    'Poison':7,'Silence':6,'Arcane Force':11
  };
  const bonus = EL_BONUS[entry.english] || 4;
  if (hint) hint.textContent = entry.word + ' (' + entry.english + ') — amplifies the spell\'s effect.';
  return { cast: bonus, label: entry.word + ' (+' + bonus + ' mana)' };
}

function sccUpdate() {
  const sp = (typeof combatVals !== 'undefined' ? (combatVals['spellpower'] || 0) : 0);
  const spMax = Math.max(1, sp);

  const sldr = document.getElementById('scc-power-range');
  if (sldr && parseInt(sldr.max) !== spMax) sldr.max = spMax;

  const powerSlider = Math.min(parseFloat(document.getElementById('scc-power-range')?.value) || 0, spMax);
  const rangeSlider = parseFloat(document.getElementById('scc-range-range')?.value) || 0;

  const powerInp = document.getElementById('scc-power');
  const rangeInp = document.getElementById('scc-range');
  if (powerInp) { powerInp.max = spMax; powerInp.value = powerSlider; }
  if (rangeInp) rangeInp.value = rangeSlider;

  const power    = powerSlider;
  const rangem   = rangeSlider;
  const delivery = sccState.delivery;
  const effect   = sccState.effect;
  const mpRegen  = (typeof combatVals !== 'undefined' ? (combatVals['manaregen'] || 0) : 0);
  const mpCur    = parseInt(document.getElementById('mp-cur')?.value) || 0;

  const lines = [];
  let totalMana = 0;

  // 1. Power cost
  if (power > 0) {
    lines.push({ label: 'Power (' + power + (effect==='damage'?' dmg':' SP') + ')', val: power, blue:true });
    totalMana += power;
  }

  // 2. Range cost — 1 mana per 3m
  let rangeCost = 0;
  if (delivery !== 'self' && delivery !== 'area' && rangem > 0) {
    rangeCost = Math.ceil(rangem / 3);
    lines.push({ label: 'Range ' + rangem + 'm', val: rangeCost });
    totalMana += rangeCost;
  }

  // 3. AoE shape cost — exponential
  const shape = sccState.shape;
  if (delivery === 'area' && shape && shape !== 'none') {
    const sizeVal  = parseFloat(document.getElementById('scc-shape-size')?.value) || 0;
    const shapeDef = AOE_SHAPES[shape];
    if (shapeDef && sizeVal > 0) {
      const shapeCost = shapeDef.cost(sizeVal);
      lines.push({ label: shapeDef.label + ' ' + sizeVal + 'm', val: shapeCost });
      totalMana += shapeCost;
    }
  }

  // 4. Area placement range cost (if area spell placed at distance)
  if (delivery === 'area') {
    const areaRangem = parseFloat(document.getElementById('scc-area-range-inp')?.value) || 0;
    if (areaRangem > 0) {
      const areaRangeCost = Math.ceil(areaRangem / 3);
      lines.push({ label: 'AoE Placement ' + areaRangem + 'm', val: areaRangeCost });
      totalMana += areaRangeCost;
    }
  }

  // 4b. Buff costs
  if (effect === 'buff') {
    const buffAttr    = parseInt(document.getElementById('scc-buff-attr')?.value)    || 0;
    const buffPerc    = parseInt(document.getElementById('scc-buff-perc')?.value)    || 0;
    const buffAction  = parseInt(document.getElementById('scc-buff-action')?.value)  || 0;
    const buffDef     = parseInt(document.getElementById('scc-buff-defence')?.value) || 0;
    const buffMove    = parseFloat(document.getElementById('scc-buff-move')?.value)  || 0;
    const buffNewMove = parseFloat(document.getElementById('scc-buff-newmove')?.value)|| 0;
    const buffDice    = parseInt(document.getElementById('scc-buff-dice')?.value)    || 0;
    const walkSpeed   = (typeof combatVals !== 'undefined' ? (combatVals['walkspeed'] || 9) : 9);

    if (buffAttr   > 0) { const c = buffAttr * 10;   lines.push({ label: '+' + buffAttr + ' Attribute',    val: c }); totalMana += c; }
    if (buffPerc   > 0) { const c = buffPerc * 3;    lines.push({ label: '+' + buffPerc + ' Perception',   val: c }); totalMana += c; }
    if (buffAction > 0) { const c = buffAction * 10; lines.push({ label: '+' + buffAction + ' Action',     val: c }); totalMana += c; }
    if (buffDef    > 0) { const c = buffDef * 3;     lines.push({ label: '+' + buffDef + ' Defence',       val: c }); totalMana += c; }
    if (buffMove   > 0) { const c = Math.ceil(buffMove); lines.push({ label: '+' + buffMove + 'm Move',    val: c }); totalMana += c; }
    if (buffNewMove> 0) { const c = Math.ceil(walkSpeed);lines.push({ label: buffNewMove + 'm New Move Type',val: c }); totalMana += c; }
    if (buffDice   > 0) { const c = buffDice * 3;    lines.push({ label: '+' + buffDice + 'd4 Dice Bonus', val: c }); totalMana += c; }
  }

  // 5. Illusion cost
  if (effect === 'illusion') {
    const sizeEl = document.getElementById('scc-illusion-size');
    const typeEl = document.getElementById('scc-illusion-type');
    const sizeCost = parseInt(sizeEl?.value) || 0;
    const illType  = typeEl?.value || 'static';
    const mult     = illType === 'invisible' ? 3 : illType === 'moving' ? 2 : 1;
    if (sizeCost > 0) {
      const illusionCost = sizeCost * mult;
      const typeLabel    = illType === 'invisible' ? 'Invisibility ×3' : illType === 'moving' ? 'Moving ×2' : 'Static ×1';
      lines.push({ label: 'Illusion (' + typeLabel + ')', val: illusionCost });
      totalMana += illusionCost;
    }
  }

  // 6. Word of Power bonus
  const wopB = sccGetWopBonus();
  if (wopB.label) { lines.push({ label: wopB.label, val: wopB.cast }); totalMana += wopB.cast; }

  // ── Rule checks ───────────────────────────────────────────────
  const maxDamage  = sp;
  const maxSaveDC  = 10 + sp;
  const dmgBreach  = effect === 'damage' && power > maxDamage;
  const saveBreach = effect === 'save'   && power > sp;

  const pwrHint = document.getElementById('scc-power-hint');
  const pwrMax  = document.getElementById('scc-power-max-hint');
  if (effect === 'damage') {
    if (pwrHint) pwrHint.textContent = power + ' fixed damage' + (dmgBreach ? '  ⚠ exceeds Spell Power cap (' + sp + ')' : '');
    if (pwrMax)  pwrMax.textContent  = 'Max: ' + maxDamage + ' (= Spell Power)';
  } else if (effect === 'save') {
    if (pwrHint) pwrHint.textContent = 'Save DC: ' + (10+power) + (saveBreach ? '  ⚠ exceeds cap (DC '+maxSaveDC+')' : '');
    if (pwrMax)  pwrMax.textContent  = 'Max DC: ' + maxSaveDC + ' (= 10 + Spell Power)';
  } else {
    if (pwrHint) pwrHint.textContent = 'Utility strength: ' + power;
    if (pwrMax)  pwrMax.textContent  = '';
  }

  const ruleWarn = document.getElementById('scc-rule-warn');
  if (ruleWarn) {
    if (dmgBreach)       { ruleWarn.style.display='block'; ruleWarn.textContent='⚠ Damage ('+power+') exceeds Spell Power ('+sp+'). Max: '+maxDamage+'.'; }
    else if (saveBreach) { ruleWarn.style.display='block'; ruleWarn.textContent='⚠ Save DC ('+(10+power)+') exceeds cap (DC '+maxSaveDC+'). Reduce Power to '+sp+' or below.'; }
    else                 { ruleWarn.style.display='none'; }
  }

  // ── Breakdown ─────────────────────────────────────────────────
  const breakEl = document.getElementById('scc-breakdown');
  if (breakEl) {
    breakEl.innerHTML = '';
    if (!lines.length) {
      breakEl.innerHTML = '<div style="color:var(--text3);font-size:11px;">Adjust parameters above.</div>';
    } else {
      lines.forEach(l => {
        const d = document.createElement('div');
        d.className = 'scc-line';
        d.innerHTML = '<span class="scc-line-label">' + l.label + '</span><span class="scc-line-val' + (l.blue?' blue':'') + '">' + l.val + '</span>';
        breakEl.appendChild(d);
      });
    }
  }

  const totalEl = document.getElementById('scc-total-mana');
  if (totalEl) { totalEl.textContent = totalMana; totalEl.style.color = (dmgBreach||saveBreach)?'var(--red)':'var(--text)'; }

  const hpWarn = document.getElementById('scc-hp-warning');
  if (hpWarn) {
    if (totalMana > mpCur && mpCur >= 0 && totalMana > 0) {
      const hp = totalMana - mpCur;
      hpWarn.style.display='block'; hpWarn.style.color='var(--red)'; hpWarn.style.borderColor='rgba(232,88,88,0.35)'; hpWarn.style.background='rgba(232,88,88,0.10)';
      hpWarn.textContent = hp + ' HP consumed — mana pool only has ' + mpCur + ' mana.';
    } else if (totalMana > mpRegen && totalMana <= mpCur) {
      hpWarn.style.display='block'; hpWarn.style.color='var(--amber)'; hpWarn.style.borderColor='rgba(232,160,48,0.35)'; hpWarn.style.background='rgba(232,160,48,0.08)';
      hpWarn.textContent = 'Costs more than regen (' + mpRegen + '/turn). Drains ' + Math.max(0,totalMana-mpRegen) + ' from pool.';
    } else { hpWarn.style.display='none'; }
  }

  const regenNote = document.getElementById('scc-regen-note');
  if (regenNote) {
    if      (!totalMana)             { regenNote.textContent=''; }
    else if (totalMana<=mpRegen)     { regenNote.textContent='✓ Covered by mana regen ('+mpRegen+'/turn)'; regenNote.style.color='var(--green)'; }
    else if (totalMana<=mpCur)       { regenNote.textContent='Drains '+(totalMana-mpRegen)+' from mana pool'; regenNote.style.color='var(--amber)'; }
    else                             { regenNote.textContent='Insufficient mana — HP consumed'; regenNote.style.color='var(--red)'; }
  }
}

function sccAddToSpellList() {
  const power   = parseFloat(document.getElementById('scc-power')?.value) || 0;
  const rangem  = parseFloat(document.getElementById('scc-range')?.value) || 0;
  const areaVal = parseFloat(document.getElementById('scc-shape-size')?.value) || 0;
  const total   = parseInt(document.getElementById('scc-total-mana')?.textContent) || 0;
  const delivery = sccState.delivery;
  const effect   = sccState.effect;
  const shape    = sccState.shape;
  const wopWord  = document.getElementById('scc-wop-select')?.value || '';
  const shapeLabel = (shape && shape!=='none' && AOE_SHAPES[shape]) ? AOE_SHAPES[shape].label+' '+areaVal+'m' : '';
  const deliveryLabel = { targeted:'Targeted', area:'Area', self:'Self' }[delivery] || delivery;
  const effectLabel   = { damage:'Damage', save:'Save/Control', utility:'Utility' }[effect] || effect;

  const desc = [
    effect==='damage' ? 'Deals '+power+' fixed damage' : effect==='save' ? 'Forces save vs DC '+(10+power) : 'Utility strength '+power,
    delivery!=='self' && rangem>0 ? 'Range: '+rangem+'m' : '',
    shapeLabel ? 'AoE: '+shapeLabel : '',
    wopWord ? 'Word: '+wopWord : '',
  ].filter(Boolean).join('. ') + '.';

  const castLabel = [wopWord||deliveryLabel, shapeLabel||effectLabel].filter(Boolean).join(' · ');
  const spellName = document.getElementById('scc-name')?.value.trim() || 'New Spell';
  // Determine tier from mana cost
  let tier = 'Tier 1';
  if (typeof TIER_MANA_RANGE !== 'undefined') {
    for (const [t, [lo, hi]] of Object.entries(TIER_MANA_RANGE)) {
      if (total >= lo && total <= hi) { tier = t; break; }
    }
  }
  const ongoingPerTurn = Math.max(1, Math.floor(total / 2));
  const isOngoing = document.getElementById('scc-ongoing-check')?.checked || false;
  addSpell(spellName, tier, 'Evocation', castLabel, desc, total, isOngoing ? ongoingPerTurn : 0, isOngoing, delivery, effect, power, rangem, shape, areaVal);
}

setTimeout(() => { if (typeof sccUpdate === 'function') sccUpdate(); }, 200);


// ══ MANA COST LEDGER ════════════════════════════════════════════
// (manaLedger declared early — see top of script)

function openManaCostLedger() {
  updateSccWopSelect && updateSccWopSelect();
  renderManaLedger();
  document.getElementById('mana-ledger-overlay').classList.add('open');
}
function closeManaCostLedger() {
  document.getElementById('mana-ledger-overlay').classList.remove('open');
}

function manaLedgerTotal() {
  return manaLedger.reduce((s, e) => s + (e.cost || 0), 0);
}

function renderManaLedger() {
  const list = document.getElementById('mana-ledger-list');
  const totalEl = document.getElementById('mana-ledger-total');
  const regenEl = document.getElementById('mana-ledger-regen');
  const netEl   = document.getElementById('mana-ledger-net');
  const noteEl  = document.getElementById('mana-ledger-note');
  if (!list) return;

  const regen = (typeof combatVals !== 'undefined' ? (combatVals['manaregen'] || 0) : 0);
  const total = manaLedgerTotal();
  const net   = regen - total;

  list.innerHTML = '';
  if (!manaLedger.length) {
    list.innerHTML = '<div style="font-size:11px;color:var(--text3);padding:4px 0;">No ongoing costs — add an effect below.</div>';
  } else {
    manaLedger.forEach((entry, i) => {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;align-items:center;gap:8px;padding:7px 10px;background:rgba(255,255,255,0.03);border:1px solid var(--border);border-radius:4px;';
      row.innerHTML =
        '<span style="flex:1;font-size:12px;color:var(--text2);">' + entry.name + '</span>' +
        '<span style="font-family:Cinzel,serif;font-size:14px;font-weight:700;color:var(--blue);">' + entry.cost + '</span>' +
        '<span style="font-size:10px;color:var(--text3);">/turn</span>' +
        '<button class="btn-del" onclick="removeManaLedgerEntry(' + i + ')">✕</button>';
      list.appendChild(row);
    });
  }

  if (totalEl) totalEl.textContent = total;
  if (regenEl) regenEl.textContent = regen;
  if (netEl) {
    netEl.textContent = (net >= 0 ? '+' : '') + net;
    netEl.style.color = net >= 0 ? 'var(--green)' : net >= -regen ? 'var(--amber)' : 'var(--red)';
  }
  if (noteEl) {
    if (!total)         { noteEl.textContent = ''; }
    else if (net >= 0)  { noteEl.textContent = '✓ Regen covers all ongoing costs.'; noteEl.style.color = 'var(--green)'; }
    else if (net >= -3) { noteEl.textContent = '⚠ Draining ' + Math.abs(net) + ' mana from pool each turn.'; noteEl.style.color = 'var(--amber)'; }
    else                { noteEl.textContent = '⚠ Spending ' + Math.abs(net) + ' more than regen — HP at risk!'; noteEl.style.color = 'var(--red)'; }
  }

  // Sync the stats page and spells page display
  updateManaPerTurnDisplay();
}

function addManaLedgerEntry() {
  const nameEl = document.getElementById('mana-ledger-name');
  const costEl = document.getElementById('mana-ledger-cost');
  const name = nameEl?.value.trim();
  const cost = parseInt(costEl?.value) || 0;
  if (!name || cost <= 0) return;
  manaLedger.push({ name, cost });
  if (nameEl) nameEl.value = '';
  if (costEl) costEl.value = '1';
  renderManaLedger();
}

function removeManaLedgerEntry(i) {
  manaLedger.splice(i, 1);
  renderManaLedger();
}

function updateManaPerTurnDisplay() {
  const regen  = (typeof combatVals !== 'undefined' ? (combatVals['manaregen'] || 0) : 0);
  const spend  = manaLedgerTotal();
  const net    = regen - spend;
  const colour = net >= 0 ? 'var(--green)' : net >= -regen ? 'var(--amber)' : 'var(--red)';

  // Stats page
  const dispEl = document.getElementById('mana-per-turn-display');
  const netEl  = document.getElementById('mana-per-turn-net');
  if (dispEl) {
    dispEl.textContent = spend ? spend + ' mana' : '—';
    dispEl.style.color = spend ? colour : 'var(--text3)';
  }
  if (netEl) {
    netEl.textContent  = spend ? 'net ' + (net >= 0 ? '+' : '') + net + '/turn' : 'regen: +' + regen;
    netEl.style.color  = spend ? colour : 'var(--text3)';
  }

  // Spells page
  const spSpend = document.getElementById('spell-page-spend');
  const spNet   = document.getElementById('spell-page-net');
  if (spSpend) { spSpend.textContent = spend || '—'; spSpend.style.color = spend ? colour : 'var(--text3)'; }
  if (spNet)   { spNet.textContent   = spend ? 'net ' + (net>=0?'+':'') + net : ''; spNet.style.color = colour; }

  // Legacy compat
  const legEl = document.getElementById('mana-per-turn');
  if (legEl) legEl.textContent = spend;
}


// ══ SPELL LIBRARY & PICKER ═══════════════════════════════════════
// SPELL_LIBRARY — moved to data/spell_library.js

let spActiveTab = 'browse';

function openSpellPicker() {
  spActiveTab = 'browse';
  const browsePanel = document.getElementById('sp-panel-browse');
  const customPanel = document.getElementById('sp-panel-custom');
  const tabBrowse   = document.getElementById('sp-tab-browse');
  const tabCustom   = document.getElementById('sp-tab-custom');
  if (browsePanel) browsePanel.style.display = '';
  if (customPanel) customPanel.style.display = 'none';
  if (tabBrowse)   tabBrowse.classList.add('active');
  if (tabCustom)   tabCustom.classList.remove('active');
  renderSpellBrowse();
  const overlay = document.getElementById('spell-picker-overlay');
  if (overlay) overlay.classList.add('open');
}

function closeSpellPicker() {
  const overlay = document.getElementById('spell-picker-overlay');
  if (overlay) overlay.classList.remove('open');
}

function spSwitchTab(tab) {
  spActiveTab = tab;
  const browsePanel = document.getElementById('sp-panel-browse');
  const customPanel = document.getElementById('sp-panel-custom');
  const tabBrowse   = document.getElementById('sp-tab-browse');
  const tabCustom   = document.getElementById('sp-tab-custom');
  if (browsePanel) browsePanel.style.display = tab === 'browse' ? '' : 'none';
  if (customPanel) customPanel.style.display = tab === 'custom' ? '' : 'none';
  if (tabBrowse)   tabBrowse.classList.toggle('active', tab === 'browse');
  if (tabCustom)   tabCustom.classList.toggle('active', tab === 'custom');
  if (tab === 'custom' && typeof spCalcCost === 'function') spCalcCost();
}

function renderSpellBrowse() {
  const c      = document.getElementById('sp-browse-list');
  if (!c) return;
  const q      = (document.getElementById('sp-search')?.value || '').toLowerCase();
  const tier   = document.getElementById('sp-tier-filter')?.value   || '';
  const school = document.getElementById('sp-school-filter')?.value || '';
  const sp     = (typeof combatVals !== 'undefined' ? (combatVals['spellpower'] || 0) : 0);

  const filtered = SPELL_LIBRARY.filter(s =>
    (!q      || s.name.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q)) &&
    (!tier   || s.tier   === tier)   &&
    (!school || s.school === school)
  );

  c.innerHTML = '';
  if (!filtered.length) {
    c.innerHTML = '<div style="padding:14px;color:var(--text3);">No spells match.</div>';
    return;
  }

  const tierOrder = ['Tier 1','Tier 2','Tier 3','Tier 4','Tier 5'];
  const grouped   = {};
  filtered.forEach(s => { (grouped[s.tier] = grouped[s.tier] || []).push(s); });

  tierOrder.forEach(t => {
    if (!grouped[t]) return;
    const spReq    = (typeof TIER_SP_REQ !== 'undefined' ? TIER_SP_REQ[t] : 0) || 0;
    const unlocked = sp >= spReq;

    const hdr = document.createElement('div');
    hdr.style.cssText = 'font-family:Cinzel,serif;font-size:9px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:' + (unlocked?'#888':'#444') + ';padding:8px 4px 4px;border-bottom:1px solid #222;margin-bottom:4px;';
    hdr.textContent   = t + (unlocked ? '' : '  · Requires Spell Power ' + spReq);
    c.appendChild(hdr);

    grouped[t].forEach(s => {
      const div = document.createElement('div');
      div.className   = 'eq-picker-item';
      div.style.cssText += 'align-items:flex-start;opacity:' + (unlocked?'1':'0.45') + ';';

      let creatureInfo = '';
      if (s.summon && s.creature) {
        const cr = s.creature;
        let chipHtml = '';
        if (Array.isArray(cr.abilities)) {
          chipHtml = '<div class="sc-ability-chips" style="margin-top:4px;">' + cr.abilities.map(a => '<span class="sc-ability-chip">' + a.name + '<span class="chip-tip">' + a.desc + '</span></span>').join('') + '</div>';
        }
        creatureInfo =
          '<div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap;padding:4px 8px;background:rgba(160,112,208,0.06);border:1px solid rgba(160,112,208,0.2);border-radius:3px;align-items:center;">' +
            '<span style="font-size:10px;color:#a070d0;font-family:Cinzel,serif;font-weight:600;">' + cr.name + '</span>' +
            '<span style="font-size:9px;color:var(--text3);">' + (cr.size||'Medium') + '</span>' +
            '<span style="font-size:10px;color:var(--red);">HP:' + cr.hp + '</span>' +
            '<span style="font-size:10px;color:var(--green,#55c070);">Def:' + cr.def + '</span>' +
            '<span style="font-size:10px;color:var(--amber);">Atk:+' + cr.atk + '</span>' +
            '<span style="font-size:10px;color:var(--amber);">Dmg:' + cr.dmg + '</span>' +
            '<span style="font-size:10px;color:#50c8c8;">Mv:' + (cr.movement||9) + 'm</span>' +
            '<span style="font-size:10px;color:#50c8c8;">WpnSpd:' + (cr.weaponSpd||0) + '</span>' +
          '</div>' +
          chipHtml;
      }

      div.innerHTML =
        '<div style="flex:1;min-width:0;">' +
          '<div style="display:flex;align-items:baseline;gap:8px;margin-bottom:3px;">' +
            '<span style="font-size:13px;font-weight:600;color:var(--text);">' + s.name + '</span>' +
            '<span style="font-size:10px;color:var(--text3);">' + s.school + '</span>' +
            '<span style="font-size:10px;color:var(--text3);">' + s.cast + '</span>' +
            (s.summon ? '<span style="font-size:9px;color:#a070d0;font-weight:600;border:1px solid rgba(160,112,208,0.4);padding:1px 6px;border-radius:3px;">SUMMON</span>' : '') +
          '</div>' +
          '<div style="font-size:11px;color:var(--text3);line-height:1.4;">' + s.desc + '</div>' +
          '<div style="display:flex;gap:8px;margin-top:4px;flex-wrap:wrap;">' +
            '<span style="font-size:10px;color:var(--blue);font-family:Cinzel,serif;">' + s.manaCast + ' mana</span>' +
            (s.ongoing ? '<span style="font-size:10px;color:var(--amber);">+' + s.manaPerTurn + '/turn</span>' : '') +
          '</div>' +
          (s.words ? '<div style="font-size:9px;color:#5577aa;margin-top:3px;">Words: ' + s.words.join(', ') + '</div>' : '') +
          (s.reagents ? '<div style="font-size:9px;color:#557755;margin-top:1px;">Reagent: ' + s.reagents + '</div>' : '') +
          creatureInfo +
        '</div>' +
        '<button class="armour-equip-btn unequipped" style="font-size:10px;padding:4px 12px;flex-shrink:0;margin-left:10px;margin-top:2px;"' +
          (unlocked ? '' : ' disabled') + '>+ Add</button>';
      if (unlocked) {
        div.querySelector('button').onclick = () => {
          addSpell(s.name, s.tier, s.school, s.cast, s.desc, s.manaCast, s.manaPerTurn, s.ongoing, s.delivery||'', s.effect||'', s.power||0, s.rangem||0, s.shape||'none', s.shapeSize||0, s.summon ? s.creature : null);
          closeSpellPicker();
        };
      }
      c.appendChild(div);
    });
  });
}

// Simple cost calculator for custom tab
let _spCalcProf = null;
function spCalcCost() {
  const tier     = document.getElementById('sp-custom-tier')?.value || 'Tier 1';
  const baseCost = (typeof TIER_MANA_BASE !== 'undefined' ? TIER_MANA_BASE[tier] : 0) || 0;
  const castEl   = document.getElementById('sc-result-cast');
  const turnEl   = document.getElementById('sc-result-turn');
  if (castEl) castEl.textContent = baseCost;
  if (turnEl) turnEl.textContent = 0;
}

function addSpellFromCustom() {
  const name   = document.getElementById('sp-custom-name')?.value.trim();
  if (!name) { document.getElementById('sp-custom-name')?.focus(); return; }
  const tier   = document.getElementById('sp-custom-tier')?.value   || 'Tier 1';
  const school = document.getElementById('sp-custom-school')?.value || 'Evocation';
  const cast   = document.getElementById('sp-custom-cast')?.value   || '';
  const desc   = document.getElementById('sp-custom-desc')?.value   || '';
  const cost   = parseInt(document.getElementById('sc-result-cast')?.textContent) || 0;
  const turn   = parseInt(document.getElementById('sc-result-turn')?.textContent) || 0;
  const ong    = document.getElementById('sc-ongoing')?.checked || false;
  addSpell(name, tier, school, cast, desc, cost, turn, ong);
  closeSpellPicker();
}

function openSpellCalc() {
  const overlay = document.getElementById('spell-calc-overlay');
  if (overlay) overlay.classList.add('open');
}
function closeSpellCalc() {
  const overlay = document.getElementById('spell-calc-overlay');
  if (overlay) overlay.classList.remove('open');
}

