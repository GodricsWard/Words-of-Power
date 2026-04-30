// ═══════════════════════════════════════════════════════════════
// ITEM DATA MODELS — Weapon, Armour, Gear, Spell, Trait, Skill
// ═══════════════════════════════════════════════════════════════

const fields = foundry.data.fields;

/* ── Weapon ─────────────────────────────────────────────────── */
export class WeaponData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      damage: new fields.StringField({ required: true, initial: "1d6" }),
      damageType: new fields.StringField({ required: true, initial: "slashing" }),
      attackSpeed: new fields.NumberField({ required: true, integer: true, initial: 1 }),
      range: new fields.NumberField({ required: true, integer: false, min: 0, initial: 0 }),
      maxRange: new fields.NumberField({ required: true, integer: false, min: 0, initial: 0 }),
      properties: new fields.ArrayField(new fields.StringField()),
      weight: new fields.NumberField({ required: true, integer: false, min: 0, initial: 1 }),
      value: new fields.StringField({ required: false, initial: "1 gp" }),
      equipped: new fields.BooleanField({ initial: false }),
      proficient: new fields.BooleanField({ initial: false }),
      quantity: new fields.NumberField({ required: true, integer: true, min: 0, initial: 1 }),
    };
  }

  get isTwoHanded() {
    return this.properties.includes("two-handed");
  }

  get isFinesse() {
    return this.properties.includes("finesse");
  }

  get isRanged() {
    return this.range > 0;
  }
}

/* ── Armour ─────────────────────────────────────────────────── */
export class ArmourData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      category: new fields.StringField({ required: true, initial: "light" }),
      av: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      bonusMinor: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      bonusModerate: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      bonusMajor: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      stealthDisadv: new fields.BooleanField({ initial: false }),
      weight: new fields.NumberField({ required: true, integer: false, min: 0, initial: 5 }),
      value: new fields.StringField({ required: false, initial: "10 gp" }),
      equipped: new fields.BooleanField({ initial: false }),
      quantity: new fields.NumberField({ required: true, integer: true, min: 0, initial: 1 }),
    };
  }

  /** Effective AV per threshold = base AV + individual bonus */
  get avMinor() { return this.av + this.bonusMinor; }
  get avModerate() { return this.av + this.bonusModerate; }
  get avMajor() { return this.av + this.bonusMajor; }
}

/* ── Gear ───────────────────────────────────────────────────── */
export class GearData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      category: new fields.StringField({ required: false, initial: "Gear" }),
      weight: new fields.NumberField({ required: true, integer: false, min: 0, initial: 0.5 }),
      value: new fields.StringField({ required: false, initial: "1 gp" }),
      quantity: new fields.NumberField({ required: true, integer: true, min: 0, initial: 1 }),
      equipped: new fields.BooleanField({ initial: false }),
      uses: new fields.SchemaField({
        value: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
        max: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      }),
      notes: new fields.StringField({ required: false, blank: true, initial: "" }),
    };
  }
}

/* ── Spell ──────────────────────────────────────────────────── */
export class SpellData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      tier: new fields.NumberField({ required: true, integer: true, min: 1, max: 5, initial: 1 }),
      school: new fields.StringField({ required: true, initial: "Evocation" }),
      castTime: new fields.StringField({ required: true, initial: "1 Action" }),
      delivery: new fields.StringField({ required: true, initial: "targeted" }),
      effect: new fields.StringField({ required: true, initial: "damage" }),
      power: new fields.NumberField({ required: true, integer: true, min: 0, initial: 1 }),
      range: new fields.NumberField({ required: true, integer: false, min: 0, initial: 0 }),
      shape: new fields.StringField({ required: false, initial: "none" }),
      shapeSize: new fields.NumberField({ required: true, integer: false, min: 0, initial: 0 }),
      manaCast: new fields.NumberField({ required: true, integer: true, min: 0, initial: 1 }),
      manaPerTurn: new fields.NumberField({ required: true, integer: true, min: 0, initial: 0 }),
      ongoing: new fields.BooleanField({ initial: false }),
      _active: new fields.BooleanField({ initial: false }),
      words: new fields.ArrayField(new fields.StringField()),
      reagents: new fields.StringField({ required: false, blank: true, initial: "" }),
    };
  }

  get tierLabel() {
    return `Tier ${this.tier}`;
  }
}

/* ── Trait ──────────────────────────────────────────────────── */
export class TraitData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      category: new fields.StringField({ required: true, initial: "Virtue" }),
      source: new fields.StringField({ required: false, blank: true, initial: "" }),
      isRacial: new fields.BooleanField({ initial: false }),
      isForced: new fields.BooleanField({ initial: false }),
      statBonuses: new fields.ObjectField({ required: false }),
    };
  }
}

/* ── Skill ──────────────────────────────────────────────────── */
export class SkillData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      descBasic: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      descProficient: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      descMastery: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      proficiency: new fields.StringField({ required: true, initial: "untrained" }),
      source: new fields.StringField({ required: false, blank: true, initial: "" }),
      attribute: new fields.StringField({ required: false, initial: "" }),
    };
  }

  get isUntrained() { return this.proficiency === "untrained"; }
  get isBasic() { return this.proficiency === "basic" || this.proficiency === "proficient" || this.proficiency === "mastery"; }
  get isProficient() { return this.proficiency === "proficient" || this.proficiency === "mastery"; }
  get isMastery() { return this.proficiency === "mastery"; }
}

/* ── Weapon Skill ──────────────────────────────────────────── */
export class WeaponSkillData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      description: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      proficiency: new fields.StringField({ required: true, initial: "untrained" }),
      // Abilities unlocked at each proficiency tier
      abilityBasic: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      abilityProficient: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      abilityMastery: new fields.HTMLField({ required: false, blank: true, initial: "" }),
      // Mechanical flags the system reads
      bonusHit: new fields.NumberField({ required: true, integer: true, initial: -1 }),
      bonusSpeed: new fields.NumberField({ required: true, integer: true, initial: -1 }),
    };
  }

  /** Called after field values are set */
  prepareDerivedData() {
    // Auto-calculate bonuses from proficiency
    switch (this.proficiency) {
      case "untrained": this.bonusHit = -1; this.bonusSpeed = -1; break;
      case "basic":     this.bonusHit = 0;  this.bonusSpeed = 0;  break;
      case "proficient":this.bonusHit = 1;  this.bonusSpeed = 0;  break;
      case "mastery":   this.bonusHit = 2;  this.bonusSpeed = 0;  break;
    }
  }

  get isUntrained() { return this.proficiency === "untrained"; }
  get isBasic() { return this.proficiency === "basic"; }
  get isProficient() { return this.proficiency === "proficient" || this.proficiency === "mastery"; }
  get isMastery() { return this.proficiency === "mastery"; }

  /** Active abilities at current proficiency */
  get activeAbilities() {
    const abilities = [];
    if (this.proficiency !== "untrained" && this.abilityBasic) abilities.push({ tier: "Basic", html: this.abilityBasic });
    if (this.isProficient && this.abilityProficient) abilities.push({ tier: "Proficient", html: this.abilityProficient });
    if (this.isMastery && this.abilityMastery) abilities.push({ tier: "Mastery", html: this.abilityMastery });
    return abilities;
  }
}
