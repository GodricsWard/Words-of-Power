// ═══════════════════════════════════════════════════════════════
// ACTOR DATA MODELS — Character & NPC
// ═══════════════════════════════════════════════════════════════

const fields = foundry.data.fields;

/* ── Shared schema fragments ────────────────────────────────── */
function attributeField(initial = 0) {
  return new fields.NumberField({ required: true, integer: true, initial });
}

function resourceField(initial = 0, max = 0) {
  return new fields.SchemaField({
    value: new fields.NumberField({ required: true, integer: true, min: 0, initial }),
    max: new fields.NumberField({ required: true, integer: true, min: 0, initial: max }),
  });
}

function attributeSchema() {
  return new fields.SchemaField({
    str: attributeField(0),
    agi: attributeField(0),
    con: attributeField(0),
    int: attributeField(0),
    wil: attributeField(0),
  });
}

function perceptionSchema() {
  return new fields.SchemaField({
    hearing: attributeField(0),
    sight: attributeField(0),
    smell: attributeField(0),
    arcane: attributeField(0),
  });
}

function combatSchema() {
  return new fields.SchemaField({
    walkspeed: new fields.NumberField({ required: true, integer: false, initial: 9 }),
    action: new fields.NumberField({ required: true, integer: true, min: 0, initial: 1 }),
    reaction: new fields.NumberField({ required: true, integer: true, min: 0, initial: 1 }),
    weaponspeed: new fields.NumberField({ required: true, integer: true, min: 0, initial: 1 }),
    initiative: attributeField(0),
    spellpower: attributeField(0),
    manaregen: attributeField(0),
  });
}

function defenceSchema() {
  return new fields.SchemaField({
    minor: new fields.NumberField({ required: true, integer: true, initial: 10 }),
    moderate: new fields.NumberField({ required: true, integer: true, initial: 13 }),
    major: new fields.NumberField({ required: true, integer: true, initial: 16 }),
  });
}

function movementSchema() {
  return new fields.SchemaField({
    walk: new fields.NumberField({ required: true, integer: false, initial: 9 }),
    climb: new fields.NumberField({ required: true, integer: false, initial: 0 }),
    swim: new fields.NumberField({ required: true, integer: false, initial: 0 }),
    hjump: new fields.NumberField({ required: true, integer: false, initial: 0.6 }),
    ljump: new fields.NumberField({ required: true, integer: false, initial: 2.0 }),
  });
}

function armourProfSchema() {
  return new fields.SchemaField({
    light: new fields.BooleanField({ initial: false }),
    medium: new fields.BooleanField({ initial: false }),
    heavy: new fields.BooleanField({ initial: false }),
    shield: new fields.BooleanField({ initial: false }),
  });
}

/* ── Character Data Model ───────────────────────────────────── */
export class CharacterData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      // Identity
      biography: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      species: new fields.StringField({ required: true, initial: "Human" }),
      background: new fields.StringField({ required: false, blank: true, initial: "" }),
      level: new fields.NumberField({ required: true, integer: true, min: 1, initial: 1 }),
      xp: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      cp: new fields.NumberField({ required: true, integer: true, initial: 0 }),
      size: new fields.StringField({ required: true, initial: "medium" }),

      // Resources
      health: resourceField(3, 3),
      mana: resourceField(0, 0),

      // Core stats
      attributes: attributeSchema(),
      perception: perceptionSchema(),
      combat: combatSchema(),
      defence: defenceSchema(),
      movement: movementSchema(),
      armourProf: armourProfSchema(),

      // Languages
      languages: new fields.ArrayField(new fields.StringField()),

      // Words of Power known
      wordsOfPower: new fields.ArrayField(new fields.StringField()),

      // Currency
      currency: new fields.SchemaField({
        gp: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        sp: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        cp: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      }),

      // Notes
      notes: new fields.HTMLField({ required: false, blank: true, initial: "" }),
    };
  }

  /* ── Derived data ─────────────────────────────────────────── */
  prepareDerivedData() {
    const a = this.attributes;

    // HP and Mana max are set manually (via edit mode or wizard)
    // Only clamp current value to not exceed max
    this.health.value = Math.min(this.health.value, this.health.max);
    this.mana.value = Math.min(this.mana.value, this.mana.max);

    // Spell Power = WIL
    this.combat.spellpower = a.wil;

    // Mana Regen = INT
    this.combat.manaregen = a.int;

    // Initiative = AGI (can be modified by traits)
    this.combat.initiative = a.agi;

    // Defence thresholds: base + AGI (armour is added by the Actor document)
    this.defence.minor = 10 + a.agi;
    this.defence.moderate = 13 + a.agi;
    this.defence.major = 16 + a.agi;

    // Movement derivatives
    this.movement.walk = this.combat.walkspeed;
    const str = a.str;
    this.movement.hjump = Math.max(0, 0.6 + str / 4);
    this.movement.ljump = Math.max(0, 2.0 + str / 3);

    // Spell save DC = 10 + SP
    this.spellDC = 10 + this.combat.spellpower;
  }
}

/* ── NPC Data Model ─────────────────────────────────────────── */
export class NpcData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      biography: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      species: new fields.StringField({ required: true, initial: "Human" }),
      level: new fields.NumberField({ required: true, integer: true, min: 1, initial: 1 }),
      size: new fields.StringField({ required: true, initial: "medium" }),
      cr: new fields.NumberField({ required: true, integer: false, min: 0, initial: 1 }),

      health: resourceField(3, 3),
      mana: resourceField(0, 0),

      attributes: attributeSchema(),
      perception: perceptionSchema(),
      combat: combatSchema(),
      defence: defenceSchema(),
      movement: movementSchema(),
      armourProf: armourProfSchema(),

      languages: new fields.ArrayField(new fields.StringField()),

      morale: new fields.NumberField({ required: true, integer: true, initial: 0 }),
      notes: new fields.HTMLField({ required: false, blank: true, initial: "" }),
    };
  }

  prepareDerivedData() {
    const a = this.attributes;
    this.health.value = Math.min(this.health.value, this.health.max);
    this.mana.value = Math.min(this.mana.value, this.mana.max);
    this.combat.spellpower = a.wil;
    this.combat.manaregen = a.int;
    this.combat.initiative = a.agi;
    this.defence.minor = 10 + a.agi;
    this.defence.moderate = 13 + a.agi;
    this.defence.major = 16 + a.agi;
    this.movement.walk = this.combat.walkspeed;
    this.movement.hjump = Math.max(0, 0.6 + a.str / 4);
    this.movement.ljump = Math.max(0, 2.0 + a.str / 3);
    this.spellDC = 10 + this.combat.spellpower;
  }
}
