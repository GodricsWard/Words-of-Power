// ═══════════════════════════════════════════════════════════════
// ITEM SHEET — Per-type tabs, editable fields, rollable
// ═══════════════════════════════════════════════════════════════

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

export class WopItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {

  static DEFAULT_OPTIONS = {
    classes: ["wop", "sheet", "item"],
    position: { width: 520, height: 520 },
    window: { resizable: true },
    actions: {
      rollDamage: WopItemSheet.#onRollDamage,
    },
    form: { submitOnChange: true },
  };

  static PARTS = {
    header: { template: "systems/words-of-power/templates/item/item-header.hbs" },
    tabs: { template: "systems/words-of-power/templates/actor/tabs.hbs" },
    description: { template: "systems/words-of-power/templates/item/tab-description.hbs", scrollable: [""] },
    details: { template: "systems/words-of-power/templates/item/tab-details.hbs", scrollable: [""] },
  };

  static TABS = [
    { tab: "description", label: "Description", icon: "fas fa-scroll" },
    { tab: "details", label: "Details", icon: "fas fa-list" },
  ];

  tabGroups = { primary: "description" };

  _getTabs() {
    return this.constructor.TABS.reduce((tabs, { tab, ...config }) => {
      tabs[tab] = {
        ...config, id: tab, group: "primary",
        active: this.tabGroups.primary === tab,
        cssClass: this.tabGroups.primary === tab ? "active" : "",
      };
      return tabs;
    }, {});
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const item = this.document;
    const enrichHTML = foundry.applications.ux.TextEditor.implementation.enrichHTML;

    context.system = item.system;
    context.type = item.type;
    context.isEditable = this.isEditable;
    context.tabs = this._getTabs();
    context.enrichedDescription = await enrichHTML(item.system.description ?? "", { async: true });

    // Type-specific context
    context.isWeapon = item.type === "weapon";
    context.isArmour = item.type === "armour";
    context.isGear = item.type === "gear";
    context.isSpell = item.type === "spell";
    context.isTrait = item.type === "trait";
    context.isSkill = item.type === "skill";
    context.isWeaponSkill = item.type === "weaponskill";

    if (item.type === "spell") {
      context.schools = CONFIG.WOP.schools;
      context.wordsOfPower = CONFIG.WOP.wordsOfPower;
    }
    if (item.type === "trait") {
      context.traitCategories = ["Virtue", "Flaw", "Temperament", "Drive", "Quirk", "Physical", "Racial"];
    }

    return context;
  }

  async _preparePartContext(partId, context, options) {
    context = await super._preparePartContext(partId, context, options);
    context.tab = context.tabs[partId];
    return context;
  }

  static async #onRollDamage(event, target) {
    const actor = this.document.actor;
    if (!actor || this.document.type !== "weapon") return;
    await actor.rollDamage(this.document.id, { critical: event.shiftKey });
  }
}
