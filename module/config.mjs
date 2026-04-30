// ═══════════════════════════════════════════════════════════════
// CONFIG — Shared constants for Words of Power
// ═══════════════════════════════════════════════════════════════

export const WOP = {};

WOP.attributes = {
  str: "WOP.AttrStr",
  agi: "WOP.AttrAgi",
  con: "WOP.AttrCon",
  int: "WOP.AttrInt",
  wil: "WOP.AttrWil",
};

WOP.perception = {
  hearing: "WOP.PercHearing",
  sight: "WOP.PercSight",
  smell: "WOP.PercSmell",
  arcane: "WOP.PercArcane",
};

WOP.combatStats = {
  walkspeed: { label: "WOP.CombatWalkSpeed", default: 9 },
  action: { label: "WOP.CombatAction", default: 1 },
  reaction: { label: "WOP.CombatReaction", default: 1 },
  weaponspeed: { label: "WOP.CombatWeaponSpeed", default: 1 },
  initiative: { label: "WOP.CombatInitiative", default: 0 },
  spellpower: { label: "WOP.CombatSpellPower", default: 0 },
  manaregen: { label: "WOP.CombatManaRegen", default: 0 },
};

WOP.defenceThresholds = {
  minor: { label: "WOP.ThreshMinor", base: 10 },
  moderate: { label: "WOP.ThreshModerate", base: 13 },
  major: { label: "WOP.ThreshMajor", base: 16 },
};

WOP.damageScale = {
  1: "Minor",
  2: "Moderate",
  3: "Major",
  4: "Severe",
  5: "Critical",
};

WOP.spellTiers = {
  1: { label: "Tier 1", manaRange: [1, 5] },
  2: { label: "Tier 2", manaRange: [6, 12] },
  3: { label: "Tier 3", manaRange: [13, 25] },
  4: { label: "Tier 4", manaRange: [26, 50] },
  5: { label: "Tier 5", manaRange: [51, 999] },
};

WOP.schools = [
  "Evocation", "Conjuration", "Abjuration", "Transmutation",
  "Enchantment", "Divination", "Necromancy", "Illusion",
];

WOP.wordsOfPower = [
  { word: "Ignis", english: "Fire" },
  { word: "Aqua", english: "Water" },
  { word: "Terra", english: "Earth" },
  { word: "Ventus", english: "Wind" },
  { word: "Lux", english: "Light" },
  { word: "Umbra", english: "Shadow" },
  { word: "Vita", english: "Life" },
  { word: "Mortis", english: "Death" },
  { word: "Arcanum", english: "Arcane" },
  { word: "Tempus", english: "Time" },
  { word: "Corpus", english: "Body" },
  { word: "Mens", english: "Mind" },
  { word: "Spatium", english: "Space" },
  { word: "Ferrum", english: "Iron" },
  { word: "Sanguis", english: "Blood" },
  { word: "Spiritus", english: "Spirit" },
  { word: "Bestia", english: "Beast" },
  { word: "Glacies", english: "Ice" },
  { word: "Fulgur", english: "Lightning" },
  { word: "Toxicum", english: "Poison" },
  { word: "Sonus", english: "Sound" },
  { word: "Gravitas", english: "Gravity" },
  { word: "Nexus", english: "Bond" },
  { word: "Chaos", english: "Chaos" },
  { word: "Ordo", english: "Order" },
];

WOP.armourProficiencies = [
  { key: "light", label: "Light", icon: "🧥" },
  { key: "medium", label: "Medium", icon: "⛓" },
  { key: "heavy", label: "Heavy", icon: "🛡" },
  { key: "shield", label: "Shield", icon: "🔰" },
];

WOP.conditions = [
  "Blinded", "Charmed", "Deafened", "Exhausted", "Frightened",
  "Grappled", "Incapacitated", "Paralyzed", "Poisoned", "Prone",
  "Restrained", "Stunned",
];

WOP.sizes = {
  tiny: "WOP.SizeTiny",
  small: "WOP.SizeSmall",
  medium: "WOP.SizeMedium",
  large: "WOP.SizeLarge",
  huge: "WOP.SizeHuge",
};

WOP.weaponProperties = [
  "finesse", "light", "heavy", "reach", "thrown",
  "versatile", "two-handed", "loading",
];

WOP.languages = [
  "Common", "Elvish", "Dwarvish", "Orcish", "Gnomish", "Halfling",
  "Draconic", "Infernal", "Celestial", "Abyssal", "Deep Speech",
  "Undercommon", "Sylvan", "Primordial", "Giant", "Goblin",
  "Thieves Cant", "Sign Language", "Ancient Elvish", "Old Imperial",
  "Draconic Runes", "Celestial Script",
];
