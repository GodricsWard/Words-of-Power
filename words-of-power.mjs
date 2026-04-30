// ═══════════════════════════════════════════════════════════════
// WORDS OF POWER — Foundry VTT v14 System
// ═══════════════════════════════════════════════════════════════

import { CharacterData, NpcData } from "./module/data-models.mjs";
import { WeaponData, ArmourData, GearData, SpellData, TraitData, SkillData, WeaponSkillData } from "./module/item-data-models.mjs";
import { WopActorSheet } from "./module/actor-sheet.mjs";
import { WopItemSheet } from "./module/item-sheet.mjs";
import { WopActor } from "./module/documents/actor.mjs";
import { WopItem } from "./module/documents/item.mjs";
import { WOP } from "./module/config.mjs";
import { CharacterWizardApp, SpellCalculatorApp } from "./module/wizard-app.mjs";
import {
  drawActionOverlay,
  refreshActionOverlay,
  onRenderTokenHUD,
  getTokenContextOptions,
  resetActionsForRound,
} from "./module/token-overlay.mjs";
import { registerReactionSocket } from "./module/reaction-prompt.mjs";

/* ── Init Hook ──────────────────────────────────────────────── */
Hooks.once("init", () => {
  console.log("Words of Power | Initialising system");

  // Expose config
  CONFIG.WOP = WOP;
  CONFIG.WOP.apps = { CharacterWizardApp, SpellCalculatorApp };

  // Handlebars helpers
  Handlebars.registerHelper("abs", v => Math.abs(v));
  Handlebars.registerHelper("add", (a, b) => (a || 0) + (b || 0));
  Handlebars.registerHelper("subtract", (a, b) => (a || 0) - (b || 0));
  Handlebars.registerHelper("multiply", (a, b) => (a || 0) * (b || 0));
  Handlebars.registerHelper("array", (...args) => args.slice(0, -1));
  Handlebars.registerHelper("lookup", (obj, key) => obj?.[key]);
  Handlebars.registerHelper("join", (arr, sep) => (arr || []).join(sep));
  Handlebars.registerHelper("or", (...args) => args.slice(0, -1).some(Boolean));
  Handlebars.registerHelper("and", (...args) => args.slice(0, -1).every(Boolean));
  Handlebars.registerHelper("not", (v) => !v);

  // Register Data Models
  Object.assign(CONFIG.Actor.dataModels, {
    character: CharacterData,
    npc: NpcData,
  });

  Object.assign(CONFIG.Item.dataModels, {
    weapon: WeaponData,
    armour: ArmourData,
    gear: GearData,
    spell: SpellData,
    trait: TraitData,
    skill: SkillData,
    weaponskill: WeaponSkillData,
  });

  // Register Document classes
  CONFIG.Actor.documentClass = WopActor;
  CONFIG.Item.documentClass = WopItem;

  // Token resource bars
  CONFIG.Actor.trackableAttributes = {
    character: {
      bar: ["health", "mana"],
      value: ["level"],
    },
    npc: {
      bar: ["health", "mana"],
      value: ["level"],
    },
  };

  // Register Sheets
  foundry.documents.collections.Actors.unregisterSheet("core", foundry.appv1.sheets.ActorSheet);
  foundry.documents.collections.Actors.registerSheet("words-of-power", WopActorSheet, {
    makeDefault: true,
    label: "WOP.SheetActor",
  });
  foundry.documents.collections.Items.unregisterSheet("core", foundry.appv1.sheets.ItemSheet);
  foundry.documents.collections.Items.registerSheet("words-of-power", WopItemSheet, {
    makeDefault: true,
    label: "WOP.SheetItem",
  });

  // Register system settings
  game.settings.register("words-of-power", "critDamage", {
    name: "WOP.SettingCritDamage",
    hint: "WOP.SettingCritDamageHint",
    scope: "world",
    config: true,
    type: Number,
    default: 5,
  });

  // Initiative formula (1d20 + AGI)
  CONFIG.Combat.initiative = {
    formula: "1d20 + @agi",
    decimals: 2,
  };

  console.log("Words of Power | System initialised");
});

/* ── Ready Hook ─────────────────────────────────────────────── */
Hooks.once("ready", async () => {
  console.log("Words of Power | System ready");

  // Register the cross-client reaction prompt socket
  registerReactionSocket();

  // Migrate old armour items that have av as an object {minor, moderate, major}
  // to the new format: av (number) + bonusMinor/bonusModerate/bonusMajor
  for (const actor of game.actors) {
    const updates = [];
    for (const item of actor.items) {
      if (item.type !== "armour") continue;
      const rawAv = item._source?.system?.av;
      if (rawAv !== null && rawAv !== undefined && typeof rawAv === "object") {
        const baseAv = rawAv.minor ?? 0;
        updates.push({
          _id: item.id,
          "system.av": baseAv,
          "system.bonusMinor": 0,
          "system.bonusModerate": Math.max(0, (rawAv.moderate ?? 0) - baseAv),
          "system.bonusMajor": Math.max(0, (rawAv.major ?? 0) - baseAv),
        });
      }
    }
    if (updates.length) {
      console.log(`Words of Power | Migrating ${updates.length} armour items on ${actor.name}`);
      await actor.updateEmbeddedDocuments("Item", updates);
    }
  }

  // Also migrate world-level items
  for (const item of game.items) {
    if (item.type !== "armour") continue;
    const rawAv = item._source?.system?.av;
    if (rawAv !== null && rawAv !== undefined && typeof rawAv === "object") {
      const baseAv = rawAv.minor ?? 0;
      await item.update({
        "system.av": baseAv,
        "system.bonusMinor": 0,
        "system.bonusModerate": Math.max(0, (rawAv.moderate ?? 0) - baseAv),
        "system.bonusMajor": Math.max(0, (rawAv.major ?? 0) - baseAv),
      });
    }
  }
});

/* ── Combat Round Advancement: Mana Drain/Regen ────────────── */
/*
 * This hook fires when the combat round advances.
 * Behaviour:
 *   - ONLY the GM sees a dialog to review and confirm mana changes.
 *   - Players see a read-only chat card with the same information.
 *   - On GM confirmation the changes are applied to actor data sheets.
 */
Hooks.on("updateCombat", async (combat, changed, options, userId) => {
  // Only trigger when the round number changes
  if (!("round" in changed)) return;
  // Only the GM who triggered the update runs this
  if (!game.user.isGM || game.user.id !== userId) return;
  // Skip round 0 / backwards
  if (changed.round < 2) return;

  // ── 1. Gather mana data for every combatant ────────────────
  const combatantRows = [];
  for (const combatant of combat.combatants) {
    const actor = combatant.actor;
    if (!actor?.system?.mana) continue;

    const system      = actor.system;
    const drain       = system._manaDrain ?? 0;
    const regen       = system.combat?.manaregen ?? 0;
    const net         = regen - drain;
    const currentMana = system.mana.value;
    const maxMana     = system.mana.max;
    const netColor    = net >= 0 ? "#2d5a27" : net >= -regen ? "#b8860b" : "#8b0000";

    let suggestedMana = Math.min(maxMana, currentMana + net);
    let hpLoss = 0;
    if (suggestedMana < 0) { hpLoss = Math.abs(suggestedMana); suggestedMana = 0; }

    const activeSpells = actor.items.filter(
      i => i.type === "spell" && i.system.ongoing && i.system._active
    );

    combatantRows.push({
      actorId: actor.id, name: actor.name,
      currentMana, maxMana, regen, drain, net, netColor,
      suggestedMana, hpLoss,
      activeSpells: activeSpells.map(s => ({ name: s.name, cost: s.system.manaPerTurn })),
    });
  }

  if (!combatantRows.length) return;

  // ── 2. Post a read-only chat card for ALL players ──────────
  const chatPreviewLines = combatantRows.map(r => {
    const spellList = r.activeSpells.length
      ? r.activeSpells.map(s => `${s.name} (−${s.cost}/turn)`).join(", ")
      : "No active spells";
    const netSign  = r.net >= 0 ? "+" : "";
    const netStyle = `font-weight:700;color:${r.netColor}`;
    const hpWarn   = r.hpLoss > 0
      ? `<div style="color:#8b0000;font-weight:700;font-size:11px;margin-top:3px;">⚠ Mana deficit — ${r.hpLoss} HP damage pending GM confirmation</div>`
      : "";
    return `
      <div style="border:1px solid #c4a87c;border-radius:4px;padding:8px 10px;margin-bottom:6px;background:#faf3e3;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
          <strong style="font-size:13px;color:#3d1f00;">${r.name}</strong>
          <span style="font-size:11px;color:#8b7355;">Mana: ${r.currentMana}/${r.maxMana}</span>
        </div>
        <div style="font-size:11px;color:#8b7355;margin-bottom:4px;">Active: ${spellList}</div>
        <div style="font-size:12px;display:flex;gap:12px;flex-wrap:wrap;">
          <span>Drain: <strong style="color:#8b0000;">${r.drain}</strong></span>
          <span>Regen: <strong style="color:#2d5a27;">${r.regen}</strong></span>
          <span>Net: <strong style="${netStyle}">${netSign}${r.net}</strong>/turn</span>
        </div>
        <div style="font-size:12px;color:#8b7355;margin-top:3px;">
          → Mana: ${r.currentMana} → <strong>${r.suggestedMana}</strong>
        </div>
        ${hpWarn}
      </div>`;
  }).join("");

  await foundry.documents.ChatMessage.create({
    content: `<div class="wop-chat-card"><div class="card-body">
      <div style="font-family:var(--wop-font-title,Cinzel,serif);font-size:12px;color:#8b2500;font-weight:700;margin-bottom:8px;border-bottom:1px solid #c4a87c;padding-bottom:4px;">
        ⏳ Round ${changed.round} — Mana Update (pending GM)
      </div>
      ${chatPreviewLines}
      <div style="font-size:10px;color:#8b7355;font-style:italic;margin-top:4px;">GM is reviewing — changes not yet applied.</div>
    </div></div>`,
  });

  // ── 3. Show GM confirmation dialog ────────────────────────
  const dialogRows = combatantRows.map((r, i) => {
    const netSign  = r.net >= 0 ? "+" : "";
    const netStyle = `color:${r.netColor};font-weight:700;`;
    const spellHtml = r.activeSpells.length
      ? `<ul style="margin:3px 0;padding-left:16px;font-size:11px;color:#8b7355;">
           ${r.activeSpells.map(s => `<li>${s.name} — −${s.cost} mana/turn</li>`).join("")}
         </ul>`
      : `<p style="font-size:11px;color:#8b7355;margin:2px 0;">No active spells</p>`;
    const hpWarnHtml = r.hpLoss > 0
      ? `<p style="color:#8b0000;font-weight:700;font-size:12px;margin:4px 0;">⚠ Mana deficit: ${r.hpLoss} HP damage!</p>`
      : "";
    return `
      <div style="border:1px solid #c4a87c;border-radius:4px;padding:10px;margin-bottom:8px;background:#faf3e3;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <strong style="font-size:14px;color:#3d1f00;">${r.name}</strong>
          <span style="font-size:12px;color:#8b7355;">Mana: ${r.currentMana} / ${r.maxMana}</span>
        </div>
        ${spellHtml}
        <div style="font-size:13px;margin:6px 0;display:flex;gap:14px;flex-wrap:wrap;align-items:center;">
          <span>Drain: <strong style="color:#8b0000;">${r.drain}</strong>/turn</span>
          <span>Regen: <strong style="color:#2d5a27;">${r.regen}</strong>/turn</span>
          <span>Net: <strong style="${netStyle}">${netSign}${r.net}</strong>/turn</span>
        </div>
        ${hpWarnHtml}
        <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:6px;">
          <label style="font-size:12px;font-weight:600;min-width:90px;">Mana Change</label>
          <input type="number" name="mana_${i}" value="${r.net}"
                 style="width:70px;text-align:center;padding:4px;border:1px solid #c4a87c;border-radius:3px;font-size:13px;" />
          ${r.hpLoss > 0 ? `
          <label style="font-size:12px;font-weight:600;min-width:60px;color:#8b0000;">HP Loss</label>
          <input type="number" name="hp_${i}" value="${r.hpLoss}"
                 style="width:70px;text-align:center;padding:4px;border:1px solid #c4a87c;border-radius:3px;font-size:13px;color:#8b0000;" />` : ""}
        </div>
      </div>`;
  }).join("");

  const dialogContent = `
    <form class="wop-roll-dialog" style="max-height:500px;overflow-y:auto;">
      <p style="font-size:12px;color:#8b7355;margin:0 0 10px;font-style:italic;">
        Review mana changes for all combatants. Only the GM can submit — players see a preview in chat.
      </p>
      ${dialogRows}
    </form>`;

  const result = await foundry.applications.api.DialogV2.prompt({
    window: { title: `Round ${changed.round} — Mana Update (GM)` },
    content: dialogContent,
    ok: {
      label: "Apply All to Character Sheets",
      icon: "fas fa-check",
      callback: (event, button, html) => {
        const form = html.querySelector("form");
        return combatantRows.map((r, i) => ({
          actorId:    r.actorId,
          name:       r.name,
          currentMana: r.currentMana,
          maxMana:    r.maxMana,
          manaChange: parseInt(form.querySelector(`[name="mana_${i}"]`)?.value) || 0,
          hpLoss:     parseInt(form.querySelector(`[name="hp_${i}"]`)?.value) || 0,
        }));
      },
    },
  });

  if (!result) return;

  // ── 4. Apply changes directly to actor data ────────────────
  const confirmedLines = [];
  for (const entry of result) {
    const actor = game.actors.get(entry.actorId);
    if (!actor) continue;

    const finalMana = Math.max(0, Math.min(entry.maxMana, entry.currentMana + entry.manaChange));
    const update    = { "system.mana.value": finalMana };

    if (entry.hpLoss > 0) {
      update["system.health.value"] = Math.max(0, actor.system.health.value - entry.hpLoss);
    }

    await actor.update(update);

    const netSign  = entry.manaChange >= 0 ? "+" : "";
    const hpStr    = entry.hpLoss > 0
      ? ` | <span style="color:#8b0000;font-weight:700;">−${entry.hpLoss} HP</span>`
      : "";
    confirmedLines.push(
      `<strong>${entry.name}</strong>: Mana ${entry.currentMana} → ${finalMana} (${netSign}${entry.manaChange})${hpStr}`
    );
  }

  if (confirmedLines.length) {
    await foundry.documents.ChatMessage.create({
      content: `<div class="wop-chat-card"><div class="card-body">
        <div style="font-family:var(--wop-font-title,Cinzel,serif);font-size:12px;color:#2d5a27;font-weight:700;margin-bottom:6px;border-bottom:1px solid #c4a87c;padding-bottom:4px;">
          ✓ Round ${changed.round} — Mana Applied
        </div>
        <div style="font-size:13px;line-height:1.7;">${confirmedLines.join("<br>")}</div>
      </div></div>`,
    });
  }
});

/* ── Chat Message: Apply Damage Button ─────────────────────── */
Hooks.on("renderChatMessage", (message, html) => {
  try {
    // v14: html is an HTMLElement, not jQuery
    const element = html instanceof HTMLElement ? html : html[0] ?? html;
    if (!element?.querySelectorAll) return;
    
    element.querySelectorAll(".wop-apply-dmg").forEach(btn => {
      btn.addEventListener("click", async (ev) => {
        const tokenId = btn.dataset.tokenId;
        const sceneId = btn.dataset.sceneId;
        const damage = parseInt(btn.dataset.damage) || 0;
        if (!tokenId || !damage) return;

        const scene = sceneId ? game.scenes.get(sceneId) : game.scenes.active;
        const token = scene?.tokens?.get(tokenId);
        const actor = token?.actor;
        if (!actor) {
          ui.notifications.warn("Could not find target token.");
          return;
        }

        const newHp = Math.max(0, actor.system.health.value - damage);
        await actor.update({ "system.health.value": newHp });
        ui.notifications.info(`${actor.name} takes ${damage} damage. HP: ${actor.system.health.value + damage} → ${newHp}`);

        btn.disabled = true;
        btn.textContent = `✓ Applied ${damage} to ${actor.name}`;
        btn.style.opacity = "0.5";
      });
    });
  } catch (err) {
    // Silently ignore errors on non-WOP chat messages
  }
});

/* ── Token Action Overlay Hooks ─────────────────────────────── */

// Draw / refresh overlay whenever a token is drawn or updated
Hooks.on("drawToken", (token) => drawActionOverlay(token));
Hooks.on("refreshToken", (token) => refreshActionOverlay(token));

// Redraw on flag changes (token document updates)
Hooks.on("updateToken", (tokenDoc, changes) => {
  const flags = changes?.flags?.["words-of-power"];
  if (!flags) return;
  const token = tokenDoc.object;
  if (token) drawActionOverlay(token);
});

// Inject HUD counter row + toggle button
Hooks.on("renderTokenHUD", (hud, html) => onRenderTokenHUD(hud, html));

// Right-click context menu: "Show Action Bar" toggle
Hooks.on("getTokenContextOptions", (html, options) => getTokenContextOptions(options));

// Reset action/reaction counts at the start of each new combat round
Hooks.on("updateCombat", async (combat, changed) => {
  // Only fire on a round increment (not the initial round-0 setup)
  if (!("round" in changed) || changed.round < 1) return;
  // Only the GM resets (they own the token documents)
  if (!game.user.isGM) return;
  await resetActionsForRound(combat);
});
