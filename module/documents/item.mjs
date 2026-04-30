// ═══════════════════════════════════════════════════════════════
// ITEM DOCUMENT — Words of Power
// ═══════════════════════════════════════════════════════════════

export class WopItem extends foundry.documents.Item {

  /** @override */
  prepareDerivedData() {
    super.prepareDerivedData();
  }

  /**
   * Post this item's details to chat.
   */
  async toChat() {
    const content = await foundry.applications.handlebars.renderTemplate(
      "systems/words-of-power/templates/chat/item-card.hbs",
      { item: this, system: this.system }
    );
    await foundry.documents.ChatMessage.create({
      speaker: foundry.documents.ChatMessage.getSpeaker({ actor: this.actor }),
      content,
    });
  }

  /**
   * Toggle equipped state for weapons and armour.
   */
  async toggleEquipped() {
    if (!["weapon", "armour", "gear"].includes(this.type)) return;
    return this.update({ "system.equipped": !this.system.equipped });
  }
}
