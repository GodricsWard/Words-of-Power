// ═══════════════════════════════════════════════════════════════
// ACTOR SHEET — Words of Power
// ═══════════════════════════════════════════════════════════════

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

export class WopActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {

  static DEFAULT_OPTIONS = {
    classes: ["wop", "sheet", "actor"],
    position: { width: 740, height: 820 },
    window: { resizable: true },
    actions: {
      roll: WopActorSheet.#onRoll,
      toggleEdit: WopActorSheet.#onToggleEdit,
      openWizard: WopActorSheet.#onOpenWizard,
      openSpellCalc: WopActorSheet.#onOpenSpellCalc,
      castSpell: WopActorSheet.#onCastSpell,
      toggleSpellActive: WopActorSheet.#onToggleSpellActive,
      endRound: WopActorSheet.#onEndRound,
      toggleEquip: WopActorSheet.#onToggleEquip,
      toggleArmourProf: WopActorSheet.#onToggleArmourProf,
      toggleLanguage: WopActorSheet.#onToggleLanguage,
      itemCreate: WopActorSheet.#onItemCreate,
      itemEdit: WopActorSheet.#onItemEdit,
      itemDelete: WopActorSheet.#onItemDelete,
      itemChat: WopActorSheet.#onItemChat,
    },
    form: { submitOnChange: true },
    dragDrop: [{ dragSelector: ".item-row[data-item-id]", dropSelector: null }],
  };

  static TABS = [
    { tab: "main", label: "Main", icon: "fas fa-dice-d20" },
    { tab: "inventory", label: "Inventory", icon: "fas fa-suitcase" },
    { tab: "spells", label: "Spells", icon: "fas fa-wand-sparkles" },
    { tab: "traits", label: "Traits & Skills", icon: "fas fa-user-tag" },
    { tab: "bio", label: "Biography", icon: "fas fa-scroll" },
  ];

  static PARTS = {
    header: { template: "systems/words-of-power/templates/actor/header.hbs" },
    tabs: { template: "systems/words-of-power/templates/actor/tabs.hbs" },
    main: { template: "systems/words-of-power/templates/actor/tab-main.hbs", scrollable: [""] },
    inventory: { template: "systems/words-of-power/templates/actor/tab-inventory.hbs", scrollable: [""] },
    spells: { template: "systems/words-of-power/templates/actor/tab-spells.hbs", scrollable: [""] },
    traits: { template: "systems/words-of-power/templates/actor/tab-traits.hbs", scrollable: [""] },
    bio: { template: "systems/words-of-power/templates/actor/tab-bio.hbs", scrollable: [""] },
  };

  tabGroups = { primary: "main" };
  _editMode = false;

  _getTabs() {
    return this.constructor.TABS.reduce((tabs, { tab, ...config }) => {
      tabs[tab] = { ...config, id: tab, group: "primary", active: this.tabGroups.primary === tab, cssClass: this.tabGroups.primary === tab ? "active" : "" };
      return tabs;
    }, {});
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.document;
    const system = actor.system;
    const enrichHTML = foundry.applications.ux.TextEditor.implementation.enrichHTML;

    context.system = system;
    context.flags = actor.flags;
    context.isCharacter = actor.type === "character";
    context.isNpc = actor.type === "npc";
    context.isEditable = this.isEditable;
    context.editMode = this._editMode;
    context.tabs = this._getTabs();
    context.rollable = this.isEditable ? "rollable" : "";

    // Items by type
    context.weapons = []; context.armour = []; context.gear = [];
    context.spells = []; context.traits = []; context.skills = []; context.weaponskills = [];
    for (const item of actor.items) {
      switch (item.type) {
        case "weapon": context.weapons.push(item); break;
        case "armour": context.armour.push(item); break;
        case "gear": context.gear.push(item); break;
        case "spell": context.spells.push(item); break;
        case "trait": context.traits.push(item); break;
        case "skill": context.skills.push(item); break;
        case "weaponskill": context.weaponskills.push(item); break;
      }
    }
    context.spells.sort((a, b) => a.system.tier - b.system.tier);

    // Equipped items across all types
    context.equippedItems = [
      ...context.weapons.filter(i => i.system.equipped),
      ...context.armour.filter(i => i.system.equipped),
      ...context.gear.filter(i => i.system.equipped),
    ];

    context.attributeList = [
      { key: "str", label: "Strength", abbr: "STR", value: system.attributes.str },
      { key: "agi", label: "Agility", abbr: "AGI", value: system.attributes.agi },
      { key: "con", label: "Constitution", abbr: "CON", value: system.attributes.con },
      { key: "int", label: "Intelligence", abbr: "INT", value: system.attributes.int },
      { key: "wil", label: "Willpower", abbr: "WIL", value: system.attributes.wil },
    ];
    context.perceptionList = [
      { key: "hearing", label: "Hearing", value: system.perception.hearing },
      { key: "sight", label: "Sight", value: system.perception.sight },
      { key: "smell", label: "Smell", value: system.perception.smell },
      { key: "arcane", label: "Arcane", value: system.perception.arcane },
    ];
    context.defenceThresholds = [
      { key: "minor", label: "Minor", value: system.defence.minor, base: 10 },
      { key: "moderate", label: "Moderate", value: system.defence.moderate, base: 13 },
      { key: "major", label: "Major", value: system.defence.major, base: 16 },
    ];

    // Language checkboxes
    const ownedLangs = new Set(system.languages || []);
    context.languageOptions = CONFIG.WOP.languages.map(lang => ({ name: lang, checked: ownedLangs.has(lang) }));

    // Equipped armour summary
    context.equippedArmour = context.armour.filter(a => a.system.equipped);

    // Active spells (ongoing + _active)
    context.activeSpells = context.spells.filter(s => s.system.ongoing && s.system._active);
    context.manaDrain = system._manaDrain ?? 0;
    context.manaNet = system._manaNet ?? 0;

    context.enrichedBio = await enrichHTML(system.biography ?? "", { async: true });
    if (system.notes !== undefined) {
      context.enrichedNotes = await enrichHTML(system.notes ?? "", { async: true });
    }
    return context;
  }

  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options);
    context.tab = context.tabs[partId];
    return context;
  }

  _onRender(context, options) {
    super._onRender(context, options);
    for (const el of this.element.querySelectorAll(".item-row[data-item-id]")) {
      el.setAttribute("draggable", true);
      el.addEventListener("dragstart", (ev) => {
        const item = this.document.items.get(el.dataset.itemId);
        if (item) ev.dataTransfer.setData("text/plain", JSON.stringify(item.toDragData()));
      });
    }

    // Portrait click → Foundry FilePicker
    const portrait = this.element.querySelector(".profile-img");
    if (portrait && this.isEditable) {
      portrait.style.cursor = "pointer";
      portrait.addEventListener("click", (ev) => {
        ev.preventDefault();
        const fp = new foundry.applications.apps.FilePicker({
          type: "image",
          current: this.document.img,
          callback: (path) => this.document.update({ img: path }),
          top: this.position.top + 40,
          left: this.position.left + 10,
        });
        fp.render(true);
      });
    }
  }

  /* ── Drop handling: Words of Power go to WoP array ────────── */
  async _onDropItem(event, data) {
    const item = await foundry.documents.Item.fromDropData(data);
    if (!item) return super._onDropItem(event, data);

    // Words of Power: if gear with category "Word of Power", add to WoP array
    if (item.type === "gear" && item.system.category === "Word of Power") {
      const wordName = item.name.split("(")[0].trim(); // "Ignis (Fire)" → "Ignis"
      const current = [...(this.document.system.wordsOfPower || [])];
      if (!current.includes(wordName)) {
        current.push(wordName);
        await this.document.update({ "system.wordsOfPower": current });
        ui.notifications.info(`Learned Word of Power: ${wordName}`);
      } else {
        ui.notifications.warn(`Already knows ${wordName}.`);
      }
      return; // Don't create an embedded item
    }

    return super._onDropItem(event, data);
  }

  /* ── Roll handler ─────────────────────────────────────────── */
  // Left-click = normal roll. Shift+click = Roll Options dialog (advantage/disadvantage/bonus).
  static async #onRoll(event, target) {
    if (!target.classList.contains("rollable")) return;
    switch (target.dataset.type) {
      case "attribute": return this.document.rollAttribute(target.closest("[data-key]")?.dataset.key, { event });
      case "perception": return this.document.rollPerception(target.closest("[data-key]")?.dataset.key, { event });
      case "attack": return this.document.rollAttack(target.closest("[data-item-id]")?.dataset.itemId, { event });
      case "damage": return this.document.rollDamage(target.closest("[data-item-id]")?.dataset.itemId, { critical: event.ctrlKey });
    }
  }

  static async #onToggleEdit() { this._editMode = !this._editMode; this.render(); }
  static async #onOpenWizard() { new CONFIG.WOP.apps.CharacterWizardApp(this.document).render(true); }
  static async #onOpenSpellCalc() { new CONFIG.WOP.apps.SpellCalculatorApp(this.document).render(true); }

  static async #onCastSpell(event, target) {
    const id = target.closest("[data-item-id]")?.dataset.itemId;
    if (id) await this.document.castSpell(id);
  }

  static async #onToggleSpellActive(event, target) {
    const id = target.closest("[data-item-id]")?.dataset.itemId;
    if (id) await this.document.toggleSpellActive(id);
  }

  static async #onEndRound() {
    await this.document.processEndOfRound();
  }

  static async #onToggleEquip(event, target) {
    const item = this.document.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (item) await item.toggleEquipped();
  }

  /** Armour proficiency with cascade: heavy grants medium+light, medium grants light */
  static async #onToggleArmourProf(event, target) {
    const key = target.dataset.prof;
    if (!key) return;
    const current = { ...this.document.system.armourProf };
    const newVal = !current[key];
    const update = {};

    if (newVal) {
      // Turning ON: cascade downward
      update[`system.armourProf.${key}`] = true;
      if (key === "heavy") { update["system.armourProf.medium"] = true; update["system.armourProf.light"] = true; }
      if (key === "medium") { update["system.armourProf.light"] = true; }
    } else {
      // Turning OFF: cascade upward
      update[`system.armourProf.${key}`] = false;
      if (key === "light") { update["system.armourProf.medium"] = false; update["system.armourProf.heavy"] = false; }
      if (key === "medium") { update["system.armourProf.heavy"] = false; }
    }
    await this.document.update(update);
  }

  static async #onToggleLanguage(event, target) {
    const lang = target.dataset.lang;
    if (!lang) return;
    const current = [...(this.document.system.languages || [])];
    const idx = current.indexOf(lang);
    if (idx >= 0) current.splice(idx, 1);
    else current.push(lang);
    await this.document.update({ "system.languages": current });
  }

  static async #onItemCreate(event, target) {
    await this.document.createEmbeddedDocuments("Item", [{ name: `New ${target.dataset.type}`, type: target.dataset.type }]);
  }
  static async #onItemEdit(event, target) {
    const item = this.document.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (item) item.sheet.render(true);
  }
  static async #onItemDelete(event, target) {
    const item = this.document.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (!item) return;
    const confirm = await foundry.applications.api.DialogV2.confirm({
      window: { title: `Delete ${item.name}?` },
      content: `<p>Delete <strong>${item.name}</strong>?</p>`,
    });
    if (confirm) await item.delete();
  }
  static async #onItemChat(event, target) {
    const item = this.document.items.get(target.closest("[data-item-id]")?.dataset.itemId);
    if (item) await item.toChat();
  }
}
