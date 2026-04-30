// ═══════════════════════════════════════════════════════════════
// SPELL CALCULATOR & CHARACTER WIZARD — Native Foundry Apps
// Full spell cost parity with the website's spell_system.js
// ═══════════════════════════════════════════════════════════════

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/* ── Spell cost formulas (mirrored from spell_system.js) ─────── */
function aoeShapeCost(m) { return m <= 0 ? 0 : Math.max(1, Math.round(Math.pow(2, (m - 1.5) / 3))); }
function lineCost(m)     { return m <= 0 ? 0 : Math.max(1, Math.round(Math.pow(2, (m - 3) / 3))); }

const AOE_SHAPES = {
  cone:      { label: "Cone",      sizeLabel: "Length (m)",  hint: "Triangular — width = half length. 1 mana at 1.5 m, doubles every 3 m.",     cost: aoeShapeCost },
  sphere:    { label: "Sphere",    sizeLabel: "Radius (m)",  hint: "Sphere from impact point. 1 mana at 1.5 m, doubles every 3 m.",              cost: aoeShapeCost },
  cube:      { label: "Cube",      sizeLabel: "Side (m)",    hint: "Cubic area at target. 1 mana at 1.5 m, doubles every 3 m.",                  cost: aoeShapeCost },
  cylinder:  { label: "Cylinder",  sizeLabel: "Radius (m)",  hint: "Vertical column, height = radius. 1 mana at 1.5 m, doubles every 3 m.",      cost: aoeShapeCost },
  line:      { label: "Line",      sizeLabel: "Length (m)",  hint: "Narrow beam, 1.5 m wide. 1 mana at 3 m.",                                    cost: lineCost },
  emanation: { label: "Emanation", sizeLabel: "Radius (m)",  hint: "Radiates outward from caster. 1 mana at 3 m.",                               cost: lineCost },
};

const DELIVERY_HINTS = {
  targeted: "Single target, range-based. 1 mana per 3 m.",
  area:     "Area of effect — choose shape and size.",
  self:     "Affects only the caster. No range cost.",
};

const TIER_RANGES = { 1: [1, 5], 2: [6, 12], 3: [13, 25], 4: [26, 50], 5: [51, 999] };
function getTierFromMana(m) {
  for (const [t, [lo, hi]] of Object.entries(TIER_RANGES)) { if (m >= lo && m <= hi) return parseInt(t); }
  return m <= 0 ? 1 : 5;
}

/* Word of Power mana bonus table (from spell_system.js sccGetWopBonus) */
const WOP_BONUS = {
  Fire:9, Frost:7, Lightning:8, Water:7, Wind:6, Earth:6, Light:7, Shadow:8,
  Life:7, Death:8, Mind:9, Illusion:7, Transform:8, Teleport:10, Slow:9,
  Bind:6, Push:5, Bleed:6, Shatter:6, Shield:5, Heal:7, Spirit:9,
  Poison:7, Silence:6, "Arcane Force":11,
};

/* ── Full mana breakdown calculation ────────────────────────── */
function calcSpell(s, sp) {
  const lines = [];
  let total = 0;

  // 1. Power
  if (s.power > 0) {
    const label = s.effect === "damage" ? `Power (${s.power} dmg)` : s.effect === "save" ? `Power (DC ${10 + s.power})` : `Power (${s.power} utility)`;
    lines.push({ label, val: s.power, blue: true });
    total += s.power;
  }

  // 2. Range — 1 mana per 3 m (targeted only)
  if (s.delivery === "targeted" && s.range > 0) {
    const rc = Math.ceil(s.range / 3);
    lines.push({ label: `Range ${s.range} m`, val: rc });
    total += rc;
  }

  // 3. AoE shape (area delivery)
  if (s.delivery === "area" && s.shape && s.shape !== "none") {
    const shapeDef = AOE_SHAPES[s.shape];
    if (shapeDef && s.shapeSize > 0) {
      const sc = shapeDef.cost(s.shapeSize);
      lines.push({ label: `${shapeDef.label} ${s.shapeSize} m`, val: sc });
      total += sc;
    }
  }

  // 4. Area placement range
  if (s.delivery === "area" && s.areaRange > 0) {
    const arc = Math.ceil(s.areaRange / 3);
    lines.push({ label: `Placement ${s.areaRange} m`, val: arc });
    total += arc;
  }

  // 5. Buff costs
  if (s.effect === "buff") {
    if (s.buffAttr   > 0) { const c = s.buffAttr   * 10; lines.push({ label: `+${s.buffAttr} Attribute`,    val: c }); total += c; }
    if (s.buffPerc   > 0) { const c = s.buffPerc   * 3;  lines.push({ label: `+${s.buffPerc} Perception`,   val: c }); total += c; }
    if (s.buffAction > 0) { const c = s.buffAction * 10; lines.push({ label: `+${s.buffAction} Action`,     val: c }); total += c; }
    if (s.buffDef    > 0) { const c = s.buffDef    * 3;  lines.push({ label: `+${s.buffDef} Defence`,       val: c }); total += c; }
    if (s.buffMove   > 0) { const c = Math.ceil(s.buffMove); lines.push({ label: `+${s.buffMove} m Move`, val: c }); total += c; }
    if (s.buffDice   > 0) { const c = s.buffDice   * 3;  lines.push({ label: `+${s.buffDice}d4 Dice`,       val: c }); total += c; }
  }

  // 6. Illusion costs
  if (s.effect === "illusion" && s.illusionSize > 0) {
    const mult      = s.illusionType === "invisible" ? 3 : s.illusionType === "moving" ? 2 : 1;
    const typeLabel = s.illusionType === "invisible" ? "Invisibility ×3" : s.illusionType === "moving" ? "Moving ×2" : "Static ×1";
    const ic        = s.illusionSize * mult;
    lines.push({ label: `Illusion (${typeLabel})`, val: ic });
    total += ic;
  }

  // 7. Word of Power bonus
  if (s.wopWord) {
    const wopEntry = (CONFIG.WOP.wordsOfPower ?? []).find(w => w.word === s.wopWord);
    const english  = wopEntry?.english ?? "";
    const bonus    = WOP_BONUS[english] ?? 4;
    if (bonus > 0) {
      lines.push({ label: `${s.wopWord} (+${bonus} mana)`, val: bonus });
      total += bonus;
    }
  }

  // Rule checks
  const dmgBreach  = s.effect === "damage" && s.power > sp && sp > 0;
  const saveBreach = s.effect === "save"   && s.power > sp && sp > 0;

  // Ongoing per-turn cost = ceil(total / 2), min 1
  const ongoingCost = total > 0 ? Math.max(1, Math.ceil(total / 2)) : 0;

  return { lines, total, ongoingCost, dmgBreach, saveBreach, tier: getTierFromMana(total) };
}

/* ── Spell Calculator App ───────────────────────────────────── */
export class SpellCalculatorApp extends HandlebarsApplicationMixin(ApplicationV2) {

  constructor(actor, options = {}) {
    super(options);
    this.actor = actor;
    this._state = {
      name: "", school: "Evocation",
      delivery: "targeted", effect: "damage",
      shape: "cone",
      power: 0, range: 0, shapeSize: 0, areaRange: 0,
      ongoing: false,
      wopWord: "",
      buffAttr: 0, buffPerc: 0, buffAction: 0, buffDef: 0, buffMove: 0, buffDice: 0,
      illusionSize: 0, illusionType: "static",
    };
  }

  static DEFAULT_OPTIONS = {
    id: "wop-spell-calculator",
    classes: ["wop", "spell-calc"],
    window: { title: "Spell Cost Calculator", resizable: true },
    position: { width: 700, height: 720 },
    actions: {
      setDelivery: SpellCalculatorApp.#setDelivery,
      setEffect:   SpellCalculatorApp.#setEffect,
      setShape:    SpellCalculatorApp.#setShape,
      setIllusionType: SpellCalculatorApp.#setIllusionType,
      toggleOngoing: SpellCalculatorApp.#toggleOngoing,
      addSpell:    SpellCalculatorApp.#addSpell,
    },
    form: { submitOnChange: false },
  };

  static PARTS = { body: { template: "systems/words-of-power/templates/apps/spell-calculator.hbs" } };

  async _prepareContext(options) {
    const s         = this._state;
    const sp        = this.actor?.system?.combat?.spellpower ?? 0;
    const manaRegen = this.actor?.system?.combat?.manaregen   ?? 0;
    const manaCur   = this.actor?.system?.mana?.value         ?? 0;
    const manaMax   = this.actor?.system?.mana?.max           ?? 0;

    const { lines, total, ongoingCost, dmgBreach, saveBreach, tier } = calcSpell(s, sp);

    // Mana warnings (mirrored from sccUpdate)
    let manaWarning = "";
    let manaWarningClass = "";
    if (total > 0) {
      if (total > manaCur) {
        const hp = total - manaCur;
        manaWarning      = `${hp} HP consumed — mana pool only has ${manaCur} mana.`;
        manaWarningClass = "danger";
      } else if (total > manaRegen) {
        manaWarning      = `Costs more than regen (${manaRegen}/turn). Drains ${total - manaRegen} from pool.`;
        manaWarningClass = "warn";
      }
    }

    // Regen note
    let regenNote = "";
    let regenNoteClass = "";
    if (total > 0) {
      if      (total <= manaRegen) { regenNote = `✓ Covered by mana regen (${manaRegen}/turn)`;                  regenNoteClass = "good"; }
      else if (total <= manaCur)   { regenNote = `Drains ${total - manaRegen} from mana pool`;                   regenNoteClass = "warn"; }
      else                         { regenNote = "Insufficient mana — HP consumed";                              regenNoteClass = "danger"; }
    }

    // Power hint
    let powerHint = "";
    if (s.effect === "damage") {
      powerHint = `${s.power} fixed damage${dmgBreach ? `  ⚠ exceeds Spell Power cap (${sp})` : ""}`;
    } else if (s.effect === "save") {
      powerHint = `Save DC: ${10 + s.power}${saveBreach ? `  ⚠ exceeds cap (DC ${10 + sp})` : ""}`;
    } else {
      powerHint = `Utility strength: ${s.power}`;
    }

    // Shape size label for active shape
    const activeShape  = AOE_SHAPES[s.shape];
    const shapeSizeLabel = activeShape?.sizeLabel ?? "Size (m)";
    const shapeHint      = activeShape?.hint      ?? "";

    return {
      state: s, sp, manaRegen, manaCur, manaMax,
      lines, total, ongoingCost, tier,
      dmgBreach, saveBreach,
      manaWarning, manaWarningClass, regenNote, regenNoteClass,
      powerHint,
      shapeSizeLabel, shapeHint,
      deliveryHint: DELIVERY_HINTS[s.delivery] ?? "",
      shapes: Object.entries(AOE_SHAPES).map(([k, v]) => ({ key: k, label: v.label, active: s.shape === k })),
      schools: CONFIG.WOP.schools ?? [],
      wordsOfPower: CONFIG.WOP.wordsOfPower ?? [],
      illusionTypes: [
        { key: "static",    label: "Static ×1"       },
        { key: "moving",    label: "Moving ×2"       },
        { key: "invisible", label: "Invisibility ×3" },
      ],
    };
  }

  /** Sync all [data-field] inputs on re-render */
  _onRender(context, options) {
    super._onRender(context, options);
    for (const el of this.element.querySelectorAll("[data-field]")) {
      el.addEventListener("input", (e) => {
        const f = e.target.dataset.field;
        const t = e.target.type;
        this._state[f] = t === "checkbox" ? e.target.checked
                       : (t === "number" || t === "range") ? (parseFloat(e.target.value) || 0)
                       : e.target.value;
        this.render();
      });
    }
  }

  static #setDelivery(e, t) { this._state.delivery = t.dataset.value; if (this._state.delivery !== "area") { this._state.shape = "cone"; } this.render(); }
  static #setEffect(e, t)   { this._state.effect   = t.dataset.value; this.render(); }
  static #setShape(e, t)    { this._state.shape     = t.dataset.value; this.render(); }
  static #setIllusionType(e,t){ this._state.illusionType = t.dataset.value; this.render(); }
  static #toggleOngoing()   { this._state.ongoing   = !this._state.ongoing; this.render(); }

  static async #addSpell() {
    if (!this.actor) return;
    const s   = this._state;
    const sp  = this.actor.system?.combat?.spellpower ?? 0;
    const { total, ongoingCost, dmgBreach, saveBreach } = calcSpell(s, sp);

    if (dmgBreach || saveBreach) {
      ui.notifications.warn("Cannot add spell — damage or save DC exceeds Spell Power cap.");
      return;
    }

    const school = s.school || "Evocation";
    const words  = s.wopWord ? [s.wopWord] : [];

    await this.actor.createEmbeddedDocuments("Item", [{
      name: s.name || "New Spell",
      type: "spell",
      system: {
        description: "",
        tier:        getTierFromMana(total),
        school,
        castTime:    "1 Action",
        delivery:    s.delivery,
        effect:      s.effect,
        power:       s.power,
        range:       s.range,
        shape:       s.shape,
        shapeSize:   s.shapeSize,
        manaCast:    total,
        manaPerTurn: s.ongoing ? ongoingCost : 0,
        ongoing:     s.ongoing,
        words,
        reagents:    "",
      },
    }]);
    ui.notifications.info(`Spell "${s.name || "New Spell"}" added to ${this.actor.name}.`);
    this.close();
  }
}


/* ── Character Wizard ───────────────────────────────────────── */

const COMBAT_DEFS = [
  { key: "action",   label: "Action",   desc: "Extra actions per turn",     costs: [10, 20, 40], min: 1, max: 4 },
  { key: "reaction", label: "Reaction", desc: "Extra reactions per round",   costs: [10, 20],     min: 1, max: 3 },
];
const ARMOUR_PROF_DEFS = [
  { key: "light",  label: "Light Armour",  cost: 2 },
  { key: "medium", label: "Medium Armour", cost: 4 },
  { key: "heavy",  label: "Heavy Armour",  cost: 7 },
  { key: "shield", label: "Shields",       cost: 2 },
];

export class CharacterWizardApp extends HandlebarsApplicationMixin(ApplicationV2) {
  constructor(actor, options = {}) {
    super(options);
    this.actor = actor;
    this._step = 1;
    this._wzState = {
      name: actor.name || "", species: actor.system.species || "", background: actor.system.background || "",
      level: actor.system.level || 1, walkspeed: actor.system.combat?.walkspeed || 9,
      attrs: { ...actor.system.attributes }, perc: { ...actor.system.perception },
      combat: { action: actor.system.combat?.action || 1, reaction: actor.system.combat?.reaction || 1 },
      languages: [...(actor.system.languages || ["Common"])], wordsOfPower: [...(actor.system.wordsOfPower || [])],
      armourProfs: Object.entries(actor.system.armourProf || {}).filter(([, v]) => v).map(([k]) => k),
    };
    this._cpTotal = 40 + Math.max(0, this._wzState.level - 1) * 15;
    this._recalcCP();
  }

  static DEFAULT_OPTIONS = {
    id: "wop-character-wizard", classes: ["wop", "character-wizard"],
    window: { title: "Character Wizard", resizable: true }, position: { width: 720, height: 700 },
    actions: {
      wizStep: CharacterWizardApp.#setStep, attrUp: CharacterWizardApp.#attrUp, attrDown: CharacterWizardApp.#attrDown,
      percUp: CharacterWizardApp.#percUp, percDown: CharacterWizardApp.#percDown,
      combatUp: CharacterWizardApp.#combatUp, combatDown: CharacterWizardApp.#combatDown,
      toggleWizArmour: CharacterWizardApp.#toggleWizArmour, toggleWizLang: CharacterWizardApp.#toggleWizLang,
      applyWizard: CharacterWizardApp.#applyWizard,
    },
    form: { submitOnChange: false },
  };
  static PARTS = { body: { template: "systems/words-of-power/templates/apps/character-wizard.hbs" } };

  _recalcCP() {
    let spent = 0;
    for (const v of Object.values(this._wzState.attrs)) spent += Math.abs(v) * 10;
    for (const v of Object.values(this._wzState.perc)) { for (let i = 1; i <= Math.abs(v); i++) { spent += v > 0 ? Math.floor(5 * Math.pow(1.5, i - 1)) : 2; } }
    for (const def of COMBAT_DEFS) { const val = this._wzState.combat[def.key]; for (let i = def.min; i < val; i++) { const idx = i - def.min; spent += def.costs[Math.min(idx, def.costs.length - 1)]; } }
    for (const p of this._wzState.armourProfs) { const def = ARMOUR_PROF_DEFS.find(d => d.key === p); if (def) spent += def.cost; }
    spent += this._wzState.languages.filter(l => l !== "Common").length * 3;
    this._cpSpent = spent;
  }

  async _prepareContext() {
    const s = this._wzState;
    const cpRemaining = this._cpTotal - this._cpSpent;
    const steps = [
      { num: 1, label: "Identity" }, { num: 2, label: "Attributes" },
      { num: 3, label: "Combat" }, { num: 4, label: "Languages" }, { num: 5, label: "Summary" },
    ];
    steps.forEach(st => { st.active = st.num === this._step; st.cssClass = st.active ? "active" : ""; });
    const combatStats = COMBAT_DEFS.map(def => {
      const val = s.combat[def.key]; const idx = val - def.min;
      return { ...def, value: val, nextCost: val < def.max ? def.costs[Math.min(idx, def.costs.length - 1)] : "—" };
    });
    const armourProfs = ARMOUR_PROF_DEFS.map(d => ({ ...d, owned: s.armourProfs.includes(d.key) }));
    const ownedLangs = new Set(s.languages);
    const languageOptions = CONFIG.WOP.languages.map(lang => ({ name: lang, checked: ownedLangs.has(lang), free: lang === "Common" }));
    return {
      step: this._step, steps, state: s, cpTotal: this._cpTotal, cpSpent: this._cpSpent, cpRemaining, cpNegative: cpRemaining < 0,
      attributeList: [
        { key: "str", label: "Strength",     desc: "Physical power, melee damage",     value: s.attrs.str },
        { key: "agi", label: "Agility",      desc: "Speed, defence, finesse",           value: s.attrs.agi },
        { key: "con", label: "Constitution", desc: "Health pool, mana pool",            value: s.attrs.con },
        { key: "int", label: "Intelligence", desc: "Mana regen, spell potency",         value: s.attrs.int },
        { key: "wil", label: "Willpower",    desc: "Spell power, mental fortitude",     value: s.attrs.wil },
      ],
      perceptionList: [
        { key: "hearing", label: "Hearing", value: s.perc.hearing, cost: Math.floor(5 * Math.pow(1.5, Math.max(0, s.perc.hearing))) },
        { key: "sight",   label: "Sight",   value: s.perc.sight,   cost: Math.floor(5 * Math.pow(1.5, Math.max(0, s.perc.sight)))   },
        { key: "smell",   label: "Smell",   value: s.perc.smell,   cost: Math.floor(5 * Math.pow(1.5, Math.max(0, s.perc.smell)))   },
        { key: "arcane",  label: "Arcane",  value: s.perc.arcane,  cost: Math.floor(5 * Math.pow(1.5, Math.max(0, s.perc.arcane)))  },
      ],
      combatStats, armourProfs, languageOptions,
    };
  }

  _onRender() {
    super._onRender(...arguments);
    for (const i of this.element.querySelectorAll("[data-wz-field]")) {
      i.addEventListener("input", (e) => {
        const f = e.target.dataset.wzField;
        this._wzState[f] = e.target.type === "number" ? parseInt(e.target.value) || 0 : e.target.value;
        if (f === "level") { this._wzState.level = parseInt(e.target.value) || 1; this._cpTotal = 40 + Math.max(0, this._wzState.level - 1) * 15; this._recalcCP(); this.render(); }
      });
    }
  }

  static #setStep(e, t)     { this._step = parseInt(t.dataset.step) || 1; this.render(); }
  static #attrUp(e, t)      { const k = t.dataset.key; if (this._wzState.attrs[k] < 5)  { this._wzState.attrs[k]++;  this._recalcCP(); this.render(); } }
  static #attrDown(e, t)    { const k = t.dataset.key; if (this._wzState.attrs[k] > -5) { this._wzState.attrs[k]--;  this._recalcCP(); this.render(); } }
  static #percUp(e, t)      { const k = t.dataset.key; if (this._wzState.perc[k] < 5)   { this._wzState.perc[k]++;   this._recalcCP(); this.render(); } }
  static #percDown(e, t)    { const k = t.dataset.key; if (this._wzState.perc[k] > -2)  { this._wzState.perc[k]--;   this._recalcCP(); this.render(); } }
  static #combatUp(e, t)    { const k = t.dataset.key; const def = COMBAT_DEFS.find(d => d.key === k); if (def && this._wzState.combat[k] < def.max)   { this._wzState.combat[k]++; this._recalcCP(); this.render(); } }
  static #combatDown(e, t)  { const k = t.dataset.key; const def = COMBAT_DEFS.find(d => d.key === k); if (def && this._wzState.combat[k] > def.min)  { this._wzState.combat[k]--; this._recalcCP(); this.render(); } }

  static #toggleWizArmour(e, t) {
    const key = t.dataset.key; const profs = this._wzState.armourProfs; const has = profs.includes(key);
    if (has) {
      this._wzState.armourProfs = profs.filter(p => p !== key);
      if (key === "light")  this._wzState.armourProfs = this._wzState.armourProfs.filter(p => p !== "medium" && p !== "heavy");
      if (key === "medium") this._wzState.armourProfs = this._wzState.armourProfs.filter(p => p !== "heavy");
    } else {
      profs.push(key);
      if (key === "heavy"  && !profs.includes("medium")) profs.push("medium");
      if ((key === "heavy" || key === "medium") && !profs.includes("light")) profs.push("light");
    }
    this._recalcCP(); this.render();
  }

  static #toggleWizLang(e, t) {
    const lang = t.dataset.lang; if (!lang || lang === "Common") return;
    const langs = this._wzState.languages; const idx = langs.indexOf(lang);
    if (idx >= 0) langs.splice(idx, 1); else langs.push(lang);
    this._recalcCP(); this.render();
  }

  static async #applyWizard() {
    const s = this._wzState;
    const update = {
      name: s.name || this.actor.name,
      "system.species": s.species, "system.background": s.background,
      "system.level": s.level, "system.combat.walkspeed": s.walkspeed,
      "system.attributes.str": s.attrs.str, "system.attributes.agi": s.attrs.agi,
      "system.attributes.con": s.attrs.con, "system.attributes.int": s.attrs.int, "system.attributes.wil": s.attrs.wil,
      "system.perception.hearing": s.perc.hearing, "system.perception.sight": s.perc.sight,
      "system.perception.smell": s.perc.smell, "system.perception.arcane": s.perc.arcane,
      "system.combat.action": s.combat.action, "system.combat.reaction": s.combat.reaction,
      "system.languages": s.languages,
      "system.armourProf.light": s.armourProfs.includes("light"),
      "system.armourProf.medium": s.armourProfs.includes("medium"),
      "system.armourProf.heavy": s.armourProfs.includes("heavy"),
      "system.armourProf.shield": s.armourProfs.includes("shield"),
    };
    await this.actor.update(update);
    ui.notifications.info(`${s.name || this.actor.name} updated.`);
    this.close();
  }
}
