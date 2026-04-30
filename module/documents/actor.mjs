// ═══════════════════════════════════════════════════════════════
// ACTOR DOCUMENT — Words of Power
// Defence = base + AGI + equipped armour AV (calculated here)
// ═══════════════════════════════════════════════════════════════

const CMImpl = foundry.documents.ChatMessage;
const RollImpl = foundry.dice.Roll;

// Lazy import to avoid circular deps — resolved at call time
function _emitReaction(args) {
  return import("./reaction-prompt.mjs").then(m => m.emitReactionPrompt(args));
}

/* ── Roll Dialog ────────────────────────────────────────────── */
async function rollDialog(baseFormula, label, { showDialog = false } = {}) {
  if (!showDialog) return { formula: baseFormula, mode: "normal" };
  const content = `
    <form class="wop-roll-dialog">
      <div class="form-group"><label>Roll Mode</label>
        <select name="mode">
          <option value="normal">Normal</option>
          <option value="advantage">Advantage (2d20kh)</option>
          <option value="disadvantage">Disadvantage (2d20kl)</option>
        </select>
      </div>
      <div class="form-group"><label>Bonus / Penalty</label>
        <input type="number" name="bonus" value="0" />
      </div>
    </form>`;
  const result = await foundry.applications.api.DialogV2.prompt({
    window: { title: `${label} — Roll Options` }, content,
    ok: { label: "Roll", icon: "fas fa-dice-d20",
      callback: (event, button, html) => {
        const form = html.querySelector("form");
        return { mode: form.querySelector('[name="mode"]').value, bonus: parseInt(form.querySelector('[name="bonus"]').value) || 0 };
      },
    },
  });
  if (!result) return null;
  let diceExpr = result.mode === "advantage" ? "2d20kh" : result.mode === "disadvantage" ? "2d20kl" : "1d20";
  let formula = baseFormula.replace("1d20", diceExpr);
  if (result.bonus !== 0) formula += ` + ${result.bonus}`;
  return { formula, mode: result.mode };
}


export class WopActor extends foundry.documents.Actor {

  prepareData() { super.prepareData(); }

  prepareDerivedData() {
    // Let data model calculate base values (HP, mana, base defence, etc.)
    super.prepareDerivedData();

    const system = this.system;
    const agi = system.attributes?.agi ?? 0;

    // Override defence thresholds: add equipped armour AV
    let avMinor = 0, avModerate = 0, avMajor = 0;
    for (const item of this.items) {
      if (item.type === "armour" && item.system.equipped) {
        // Use getters if available, fall back to raw av field
        const baseAv = item.system.av ?? 0;
        avMinor += (typeof item.system.avMinor === "number") ? item.system.avMinor : baseAv;
        avModerate += (typeof item.system.avModerate === "number") ? item.system.avModerate : baseAv;
        avMajor += (typeof item.system.avMajor === "number") ? item.system.avMajor : baseAv;
      }
    }
    system.defence.minor = 10 + agi + avMinor;
    system.defence.moderate = 13 + agi + avModerate;
    system.defence.major = 16 + agi + avMajor;

    // Store AV totals for display
    system._equippedAV = { minor: avMinor, moderate: avModerate, major: avMajor };

    // Weapon speed from equipped weapons + AGI
    let totalSpeed = 0; let equippedCount = 0;
    for (const item of this.items) {
      if (item.type === "weapon" && item.system.equipped) { totalSpeed += item.system.attackSpeed; equippedCount++; }
    }
    system.combat.weaponspeed = Math.max(1, equippedCount > 0 ? totalSpeed + agi : agi);

    // Climb & swim from skills
    const skills = this.items.filter(i => i.type === "skill");
    const climbSkill = skills.find(s => s.name.toLowerCase() === "climbing");
    const swimSkill = skills.find(s => s.name.toLowerCase() === "swimming");
    const walkBase = system.combat.walkspeed;
    system.movement.climb = climbSkill ? (climbSkill.system.isMastery ? walkBase : Math.round(walkBase / 2 * 10) / 10) : 0;
    system.movement.swim = swimSkill ? (swimSkill.system.isMastery ? walkBase : Math.round(walkBase / 2 * 10) / 10) : 0;

    // Carry capacity
    const str = system.attributes?.str ?? 0;
    system.encumbrance = { max: Math.max(1, 10 + str * 2), value: this._calcCarryWeight() };

    // Mana drain from active spells
    let manaDrain = 0;
    for (const item of this.items) {
      if (item.type === "spell" && item.system.ongoing && item.system._active) {
        manaDrain += item.system.manaPerTurn;
      }
    }
    system._manaDrain = manaDrain;
    system._manaNet = (system.combat.manaregen ?? 0) - manaDrain;
  }

  _calcCarryWeight() {
    let total = 0;
    for (const item of this.items) { total += (item.system.weight ?? 0) * (item.system.quantity ?? 1); }
    return Math.round(total * 10) / 10;
  }

  /* ── Get weapon skill for a weapon ────────────────────────── */
  _getWeaponSkill(weapon) {
    const wName = weapon.name.toLowerCase();
    for (const ws of this.items) {
      if (ws.type !== "weaponskill") continue;
      const wsName = ws.name.toLowerCase();
      if (wName.includes(wsName) || wsName.includes(wName) || wsName === wName + "s" || wsName + "s" === wName) return ws;
    }
    return null;
  }

  /* ── Attack vs targeted token ─────────────────────────────── */
  async rollAttack(itemId, { event } = {}) {
    const weapon = this.items.get(itemId);
    if (!weapon || weapon.type !== "weapon") return;

    const str = this.system.attributes.str ?? 0;
    const agi = this.system.attributes.agi ?? 0;
    const atkBase = weapon.system.isFinesse ? Math.max(str, agi) : str;

    const ws = this._getWeaponSkill(weapon);
    const wsHitBonus = ws ? ws.system.bonusHit : -1;
    const wsProfLabel = ws ? ws.system.proficiency : "untrained";

    const totalMod = atkBase + wsHitBonus;
    const baseFormula = `1d20 + ${totalMod}`;
    const showDialog = event?.shiftKey ?? false;

    const rollResult = await rollDialog(baseFormula, `${weapon.name} Attack`, { showDialog });
    if (!rollResult) return;

    const roll = new RollImpl(rollResult.formula, this.getRollData());
    await roll.evaluate();
    const rollTotal = roll.total;
    const isCrit = roll.dice[0]?.results?.some(r => r.result === 20 && r.active) ?? false;

    const targets = game.user.targets;
    let damageHtml = "";

    if (targets.size > 0) {
      const targetToken = targets.first();
      const targetActor = targetToken.actor;
      if (targetActor) {
        const def = targetActor.system.defence;

        // Damage: crit = 5+STR, major = 3+STR, moderate = 2+STR, minor = 1+STR
        let totalDmg = 0;
        let breachLevel = "Miss";
        if (isCrit) { totalDmg = 5 + str; breachLevel = "Critical!"; }
        else if (rollTotal >= def.major) { totalDmg = 3 + str; breachLevel = "Major"; }
        else if (rollTotal >= def.moderate) { totalDmg = 2 + str; breachLevel = "Moderate"; }
        else if (rollTotal >= def.minor) { totalDmg = 1 + str; breachLevel = "Minor"; }

        const breachColor = breachLevel === "Miss" ? "#8b7355" : breachLevel === "Minor" ? "#2d5a27" : breachLevel === "Moderate" ? "#b8860b" : "#8b0000";

        const breakdownParts = [];
        if (isCrit) breakdownParts.push("5 crit");
        else if (breachLevel === "Major") breakdownParts.push("3 major");
        else if (breachLevel === "Moderate") breakdownParts.push("2 moderate");
        else if (breachLevel === "Minor") breakdownParts.push("1 minor");
        if (str !== 0) breakdownParts.push(`${str >= 0 ? "+" : ""}${str} STR`);

        const tokenId = targetToken.id;
        const sceneId = canvas.scene?.id || "";
        const applyBtn = totalDmg > 0 ? `<button type="button" class="wop-apply-dmg" data-token-id="${tokenId}" data-scene-id="${sceneId}" data-damage="${totalDmg}"><i class="fas fa-heart-crack"></i> Apply ${totalDmg} damage to ${targetToken.name}</button>` : "";

        damageHtml = `
          <div class="wop-attack-result">
            <div class="attack-vs">vs <strong>${targetToken.name}</strong> — Defence ${def.minor}/${def.moderate}/${def.major}</div>
            <div class="attack-breach" style="color:${breachColor};font-weight:700;font-size:16px;">${breachLevel}</div>
            ${totalDmg > 0 ? `<div class="attack-damage">${totalDmg} damage <span style="font-size:11px;color:#8b7355;">(${breakdownParts.join(" ")})</span></div>` : `<div class="attack-damage" style="color:#8b7355;">No damage</div>`}
            ${applyBtn}
          </div>`;
      }
    } else {
      damageHtml = `<div class="wop-attack-result"><div class="attack-vs" style="color:#8b7355;font-style:italic;">No target selected — select a token to auto-calculate damage</div></div>`;
    }

    const modeTag = rollResult.mode === "advantage" ? " (Advantage)" : rollResult.mode === "disadvantage" ? " (Disadvantage)" : "";
    const profTag = `<span style="font-size:10px;color:#8b7355;"> [${wsProfLabel}${wsHitBonus >= 0 ? "+" : ""}${wsHitBonus}]</span>`;

    await roll.toMessage({
      speaker: CMImpl.getSpeaker({ actor: this }),
      flavor: `${weapon.name} — Attack${modeTag}${profTag}${damageHtml}`,
    });

    // Prompt target's owner to spend a reaction (player characters only)
    if (targets.size > 0) {
      const targetToken = targets.first();
      if (targetToken?.actor?.type === "character") {
        _emitReaction({
          targetToken,
          attackerName: this.name,
          attackLabel:  weapon.name,
          rollTotal,
          breachLevel,
        });
      }
    }

    return roll;
  }

  /* ── Standalone Damage Roll ──────────────────────────────── */
  async rollDamage(itemId, { critical = false } = {}) {
    const weapon = this.items.get(itemId);
    if (!weapon || weapon.type !== "weapon") return;
    const str = this.system.attributes.str ?? 0;
    const strSign = str >= 0 ? `+${str}` : `${str}`;
    const dmgFormula = critical
      ? `${weapon.system.damage} + 5${str !== 0 ? ` ${strSign}` : ""}`
      : `${weapon.system.damage}${str !== 0 ? ` ${strSign}` : ""}`;
    const label = `${weapon.name} — ${critical ? "Critical " : ""}Damage`;
    const roll = new RollImpl(dmgFormula, this.getRollData());
    await roll.evaluate();
    await roll.toMessage({ speaker: CMImpl.getSpeaker({ actor: this }), flavor: label });
    return roll;
  }

  /* ── Attribute / Perception Rolls ─────────────────────────── */
  async rollAttribute(attrKey, { event } = {}) {
    const value = this.system.attributes[attrKey] ?? 0;
    const label = game.i18n.localize(`WOP.Attr${attrKey.charAt(0).toUpperCase() + attrKey.slice(1)}`);
    const result = await rollDialog(`1d20 + ${value}`, label, { showDialog: event?.shiftKey ?? false });
    if (!result) return;
    const modeTag = result.mode === "advantage" ? " (Advantage)" : result.mode === "disadvantage" ? " (Disadvantage)" : "";
    const roll = new RollImpl(result.formula, this.getRollData());
    await roll.evaluate();
    await roll.toMessage({ speaker: CMImpl.getSpeaker({ actor: this }), flavor: `${label} Check${modeTag}` });
    return roll;
  }

  async rollPerception(percKey, { event } = {}) {
    const value = this.system.perception[percKey] ?? 0;
    const label = game.i18n.localize(`WOP.Perc${percKey.charAt(0).toUpperCase() + percKey.slice(1)}`);
    const result = await rollDialog(`1d20 + ${value}`, label, { showDialog: event?.shiftKey ?? false });
    if (!result) return;
    const modeTag = result.mode === "advantage" ? " (Advantage)" : result.mode === "disadvantage" ? " (Disadvantage)" : "";
    const roll = new RollImpl(result.formula, this.getRollData());
    await roll.evaluate();
    await roll.toMessage({ speaker: CMImpl.getSpeaker({ actor: this }), flavor: `${label} Perception${modeTag}` });
    return roll;
  }

  /* ── Spell Casting ────────────────────────────────────────── */
  async castSpell(itemId) {
    const spell = this.items.get(itemId);
    if (!spell || spell.type !== "spell") return;
    const manaCost = spell.system.manaCast;
    if (this.system.mana.value < manaCost) {
      ui.notifications.warn(`Not enough mana! Need ${manaCost}, have ${this.system.mana.value}.`);
      return;
    }
    await this.update({ "system.mana.value": this.system.mana.value - manaCost });

    const sp = this.system.combat.spellpower;
    const sustainInfo = spell.system.ongoing
      ? `<div class="spell-sustain-info"><i class="fas fa-sync"></i> <strong>Sustained</strong> — drains ${spell.system.manaPerTurn} mana per round. Dismiss from the Spells tab anytime.</div>`
      : "";

    if (spell.system.effect === "damage" && spell.system.power > 0) {
      // Damage spell — roll + sustain info
      const formula = `${spell.system.power}d6 + ${sp}`;
      const roll = new RollImpl(formula, this.getRollData());
      await roll.evaluate();
      await roll.toMessage({
        speaker: CMImpl.getSpeaker({ actor: this }),
        flavor: `${spell.name} — ${spell.system.tierLabel} ${spell.system.school} (${manaCost} mana)${sustainInfo}`,
      });

      // Prompt targeted player characters to spend a reaction
      const targets = game.user.targets;
      if (targets.size > 0) {
        const targetToken = targets.first();
        if (targetToken?.actor?.type === "character") {
          _emitReaction({
            targetToken,
            attackerName: this.name,
            attackLabel:  spell.name,
            rollTotal:    roll.total,
            breachLevel:  "Spell Hit",
          });
        }
      }
    } else {
      // Non-damage spell — post description + sustain info
      await CMImpl.create({
        speaker: CMImpl.getSpeaker({ actor: this }),
        content: `<div class="wop-chat-card"><div class="card-body">
          <h3 style="margin:0 0 4px;">${spell.name}</h3>
          <div style="font-size:11px;color:#8b7355;margin-bottom:4px;">${spell.system.tierLabel} ${spell.system.school} — ${manaCost} mana</div>
          ${spell.system.description ? `<div style="font-size:12px;">${spell.system.description}</div>` : ""}
          ${sustainInfo}
        </div></div>`,
      });
    }

    // Mark as active if ongoing
    if (spell.system.ongoing) {
      await spell.update({ "system._active": true });

      // Show updated drain summary
      const totalDrain = (this.system._manaDrain ?? 0) + spell.system.manaPerTurn;
      const netAfter = (this.system.combat.manaregen ?? 0) - totalDrain;
      ui.notifications.info(`${spell.name} sustained. Total drain: ${totalDrain}/round, net mana: ${netAfter >= 0 ? "+" : ""}${netAfter}/round.`);
    }
  }

  async toggleSpellActive(itemId) {
    const spell = this.items.get(itemId);
    if (!spell || spell.type !== "spell" || !spell.system.ongoing) return;
    const newState = !spell.system._active;
    await spell.update({ "system._active": newState });

    if (newState) {
      // Activating (re-sustaining without paying cast cost)
      ui.notifications.info(`${spell.name} re-sustained.`);
    } else {
      // Dismissing
      const remainingDrain = (this.system._manaDrain ?? 0) - spell.system.manaPerTurn;
      const netAfter = (this.system.combat.manaregen ?? 0) - remainingDrain;

      await CMImpl.create({
        speaker: CMImpl.getSpeaker({ actor: this }),
        content: `<div class="wop-chat-card"><div class="card-body">
          <div style="font-size:13px;"><strong>${this.name}</strong> dismisses <strong>${spell.name}</strong>.</div>
          <div style="font-size:11px;color:#8b7355;">Drain reduced by ${spell.system.manaPerTurn}/round. Net mana now: ${netAfter >= 0 ? "+" : ""}${netAfter}/round.</div>
        </div></div>`,
      });
      ui.notifications.info(`${spell.name} dismissed. Drain reduced by ${spell.system.manaPerTurn}/round.`);
    }
  }

  /* ── End of Round: Mana ───────────────────────────────────── */
  async processEndOfRound() {
    const system = this.system;
    const drain = system._manaDrain ?? 0;
    const regen = system.combat.manaregen ?? 0;
    const net = regen - drain;
    const currentMana = system.mana.value;
    const maxMana = system.mana.max;
    let suggestedMana = Math.min(maxMana, currentMana + net);
    let hpLoss = 0;

    if (suggestedMana < 0) { hpLoss = Math.abs(suggestedMana); suggestedMana = 0; }

    const activeSpells = this.items.filter(i => i.type === "spell" && i.system.ongoing && i.system._active);
    const spellLines = activeSpells.map(s => `<li>${s.name}: −${s.system.manaPerTurn}/turn</li>`).join("");

    const content = `
      <form class="wop-roll-dialog">
        <p><strong>${this.name} — End of Round</strong></p>
        ${spellLines ? `<ul style="margin:4px 0;padding-left:18px;font-size:12px;">${spellLines}</ul>` : "<p style='color:#8b7355;font-size:12px;'>No active spells</p>"}
        <p style="font-size:12px;">Drain: <strong>${drain}</strong> | Regen: <strong>${regen}</strong> | Net: <strong style="color:${net >= 0 ? "#2d5a27" : "#8b0000"}">${net >= 0 ? "+" : ""}${net}</strong></p>
        ${hpLoss > 0 ? `<p style="color:#8b0000;font-weight:700;font-size:12px;">⚠ Mana deficit: ${hpLoss} HP damage!</p>` : ""}
        <div class="form-group"><label>Mana Change</label><input type="number" name="manaChange" value="${net}" /></div>
        ${hpLoss > 0 ? `<div class="form-group"><label>HP Loss</label><input type="number" name="hpLoss" value="${hpLoss}" /></div>` : ""}
      </form>`;

    const result = await foundry.applications.api.DialogV2.prompt({
      window: { title: `${this.name} — End of Round` }, content,
      ok: { label: "Apply", icon: "fas fa-check",
        callback: (event, button, html) => {
          const form = html.querySelector("form");
          return { manaChange: parseInt(form.querySelector('[name="manaChange"]').value) || 0, hpLoss: parseInt(form.querySelector('[name="hpLoss"]')?.value) || 0 };
        },
      },
    });
    if (!result) return;

    const finalMana = Math.max(0, Math.min(maxMana, currentMana + result.manaChange));
    const update = { "system.mana.value": finalMana };
    if (result.hpLoss > 0) update["system.health.value"] = Math.max(0, system.health.value - result.hpLoss);
    await this.update(update);

    const hpMsg = result.hpLoss > 0 ? ` | <span style="color:#8b0000;">−${result.hpLoss} HP</span>` : "";
    await CMImpl.create({ speaker: CMImpl.getSpeaker({ actor: this }),
      content: `<div class="wop-chat-card"><div class="card-body"><strong>${this.name}</strong> — End of Round<br>Mana: ${currentMana} → ${finalMana} (${result.manaChange >= 0 ? "+" : ""}${result.manaChange})${hpMsg}</div></div>` });
  }

  getRollData() {
    const data = { ...super.getRollData() };
    if (this.system.attributes) { for (const [k, v] of Object.entries(this.system.attributes)) data[k] = v; }
    data.sp = this.system.combat?.spellpower ?? 0;
    data.lvl = this.system.level ?? 1;
    return data;
  }
}
