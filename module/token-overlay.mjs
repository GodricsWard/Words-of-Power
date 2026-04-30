// ═══════════════════════════════════════════════════════════════
// TOKEN ACTION OVERLAY — Words of Power
//
// Displays remaining actions (bottom-left) and reactions
// (bottom-right) as pips directly on the token canvas.
//
// ── How it works ────────────────────────────────────────────────
//  • Each token stores flags:
//      flags.words-of-power.showActionBar   (bool)
//      flags.words-of-power.actionsLeft     (number)
//      flags.words-of-power.reactionsLeft   (number)
//
//  • Right-clicking a token shows "Show Action Bar" in the menu.
//    Toggling it redraws immediately.
//
//  • The overlay is drawn as a PIXI.Container named _rotActionOverlay
//    appended to the token's mesh container. It redraws on any
//    token refresh/update.
//
//  • At the start of each new combat round every token's remaining
//    counts reset to their actor's max action / reaction values.
// ═══════════════════════════════════════════════════════════════

const FLAG_NS   = "words-of-power";
const F_SHOW    = "showActionBar";
const F_ACTIONS = "actionsLeft";
const F_REACT   = "reactionsLeft";

// ── Colour palette ───────────────────────────────────────────────
const COL_ACTION   = 0x4A80D8;   // blue
const COL_REACTION = 0xD8A84A;   // gold
const COL_SPENT    = 0x333344;   // dark grey
const COL_OUTLINE  = 0x000000;
const PIP_R        = 5;           // pip radius px
const PIP_GAP      = 3;           // gap between pips

/* ── Helper: get flag value with fallback ───────────────────── */
function getFlag(token, key, fallback) {
  const v = token.document.getFlag(FLAG_NS, key);
  return v !== undefined ? v : fallback;
}

/* ── Helper: actor max values ───────────────────────────────── */
function actorMaxActions(token)   { return token.actor?.system?.combat?.action   ?? 1; }
function actorMaxReactions(token) { return token.actor?.system?.combat?.reaction ?? 1; }

/* ── Draw the PIXI overlay onto a token ────────────────────── */
export function drawActionOverlay(token) {
  // Remove old overlay
  const existing = token._rotActionOverlay;
  if (existing) { existing.destroy({ children: true }); token._rotActionOverlay = null; }

  const show = getFlag(token, F_SHOW, false);
  if (!show || !token.actor) return;

  const maxA  = actorMaxActions(token);
  const maxR  = actorMaxReactions(token);
  const leftA = getFlag(token, F_ACTIONS, maxA);
  const leftR = getFlag(token, F_REACT,   maxR);

  // Build PIXI container
  const container = new PIXI.Container();
  container.name  = "_rotActionOverlay";

  const W = token.w;
  const H = token.h;

  // ── Draw a row of pips ───────────────────────────────────────
  // anchor: "left" starts from bottom-left, "right" ends at bottom-right
  function drawPips(max, remaining, color, anchor) {
    if (max <= 0) return;
    const totalWidth = max * (PIP_R * 2) + (max - 1) * PIP_GAP;
    const startX = anchor === "left"
      ? PIP_R + 3
      : W - totalWidth - PIP_R - 3 + PIP_R;
    const y = H - PIP_R - 4;

    for (let i = 0; i < max; i++) {
      const x    = startX + i * (PIP_R * 2 + PIP_GAP);
      const filled = i < remaining;
      const g    = new PIXI.Graphics();

      // Outline
      g.lineStyle(1.5, COL_OUTLINE, 0.8);
      g.beginFill(filled ? color : COL_SPENT, filled ? 0.9 : 0.5);
      g.drawCircle(x, y, PIP_R);
      g.endFill();

      container.addChild(g);
    }
  }

  drawPips(maxA, leftA, COL_ACTION,   "left");
  drawPips(maxR, leftR, COL_REACTION, "right");

  // Mount to token
  token.addChild(container);
  token._rotActionOverlay = container;
}

/* ── Refresh overlay (called on flag changes / token redraws) ── */
export function refreshActionOverlay(token) {
  drawActionOverlay(token);
}

/* ── Token HUD right-click context menu entry ───────────────── */
export function getTokenContextOptions(options) {
  options.push({
    name: "Show Action Bar",
    icon: "<i class='fas fa-circle-bolt'></i>",
    condition: (li) => {
      // li is the li element; token id stored as data attribute on the target
      const tokenId = li?.dataset?.tokenId ?? li?.closest?.("[data-token-id]")?.dataset?.tokenId;
      if (!tokenId) return true;
      const token = canvas.tokens?.get(tokenId);
      return !!token?.actor;
    },
    callback: async (li) => {
      const tokenId = li?.dataset?.tokenId ?? li?.closest?.("[data-token-id]")?.dataset?.tokenId;
      if (!tokenId) return;
      const token = canvas.tokens?.get(tokenId);
      if (!token) return;
      const current = getFlag(token, F_SHOW, false);
      await token.document.setFlag(FLAG_NS, F_SHOW, !current);
    },
  });
  return options;
}

/* ── Token HUD button (appears in the HUD sidebar) ─────────── */
export function onRenderTokenHUD(hud, html) {
  const token = hud.object;
  if (!token?.actor) return;

  const show    = getFlag(token, F_SHOW, false);
  const maxA    = actorMaxActions(token);
  const maxR    = actorMaxReactions(token);
  const leftA   = getFlag(token, F_ACTIONS, maxA);
  const leftR   = getFlag(token, F_REACT,   maxR);

  // ── Toggle button (top row of HUD) ──────────────────────────
  const toggleBtn = document.createElement("div");
  toggleBtn.classList.add("control-icon", "wop-action-toggle");
  if (show) toggleBtn.classList.add("active");
  toggleBtn.dataset.tooltip = show ? "Hide Action Bar" : "Show Action Bar";
  toggleBtn.innerHTML = `<i class="fas fa-circle-bolt"></i>`;
  toggleBtn.addEventListener("click", async (ev) => {
    ev.preventDefault();
    await token.document.setFlag(FLAG_NS, F_SHOW, !show);
    hud.render();   // re-render HUD to reflect new state
  });

  // Inject into the left HUD column
  const leftCol = html.querySelector(".col.left");
  if (leftCol) leftCol.prepend(toggleBtn);

  if (!show) return;

  // ── Action counter row (bottom of HUD) ──────────────────────
  const row = document.createElement("div");
  row.classList.add("wop-hud-action-row");
  row.innerHTML = `
    <div class="wop-hud-counter actions" data-tooltip="Actions remaining">
      <button class="wop-ctr-dec" data-type="actions" data-tooltip="Spend action">−</button>
      <span class="wop-ctr-val action-val">${leftA}<span class="wop-ctr-max">/${maxA}</span></span>
      <button class="wop-ctr-inc" data-type="actions" data-tooltip="Restore action">+</button>
      <i class="fas fa-circle-bolt wop-ctr-icon action-icon"></i>
    </div>
    <div class="wop-hud-counter reactions" data-tooltip="Reactions remaining">
      <i class="fas fa-rotate-left wop-ctr-icon reaction-icon"></i>
      <button class="wop-ctr-dec" data-type="reactions" data-tooltip="Spend reaction">−</button>
      <span class="wop-ctr-val reaction-val">${leftR}<span class="wop-ctr-max">/${maxR}</span></span>
      <button class="wop-ctr-inc" data-type="reactions" data-tooltip="Restore reaction">+</button>
    </div>`;

  // Wire up +/- buttons
  row.querySelectorAll(".wop-ctr-dec, .wop-ctr-inc").forEach(btn => {
    btn.addEventListener("click", async (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const type = btn.dataset.type;
      const isInc = btn.classList.contains("wop-ctr-inc");
      if (type === "actions") {
        const newVal = Math.max(0, Math.min(maxA, leftA + (isInc ? 1 : -1)));
        await token.document.setFlag(FLAG_NS, F_ACTIONS, newVal);
      } else {
        const newVal = Math.max(0, Math.min(maxR, leftR + (isInc ? 1 : -1)));
        await token.document.setFlag(FLAG_NS, F_REACT, newVal);
      }
      hud.render();
    });
  });

  // Append below HUD
  const hudEl = html.closest ? html.closest("#token-hud") : html.querySelector?.("#token-hud") ?? html;
  html.appendChild(row);
}

/* ── Reset action / reaction counts on new combat round ─────── */
export async function resetActionsForRound(combat) {
  for (const combatant of combat.combatants) {
    const token = combatant.token;
    if (!token) continue;
    const actor = combatant.actor;
    if (!actor) continue;
    const maxA = actor.system?.combat?.action   ?? 1;
    const maxR = actor.system?.combat?.reaction ?? 1;
    await token.setFlag(FLAG_NS, F_ACTIONS, maxA);
    await token.setFlag(FLAG_NS, F_REACT,   maxR);
  }
}
