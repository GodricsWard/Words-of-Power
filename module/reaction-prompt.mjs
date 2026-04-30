// ═══════════════════════════════════════════════════════════════
// REACTION PROMPT — Words of Power
//
// When a weapon attack or spell is made against a player-owned
// character, a popup appears on that player's client asking
// whether they wish to spend a reaction.
//
// ── Flow ────────────────────────────────────────────────────────
//  1. Attacker calls rollAttack() / castSpell() with a target.
//  2. After the roll, emitReactionPrompt() fires a socket message
//     addressed to every user who owns the target actor.
//  3. Each recipient's client receives the socket payload and
//     shows a DialogV2 confirm popup.
//  4. If the player clicks "Spend Reaction":
//       • Their reactionsLeft flag is decremented.
//       • A chat message is posted: "X spends a reaction".
//  5. If they click "No Reaction" (or have 0 left):
//       • A brief chat message notes they did not react.
//
// ── Socket payload shape ─────────────────────────────────────────
//  {
//    type:          "reactionPrompt",
//    targetActorId: string,   // actor who was attacked
//    targetTokenId: string,   // token on the canvas
//    sceneId:       string,
//    attackerName:  string,   // display name of attacker
//    attackLabel:   string,   // e.g. "Longsword — Attack" or "Fireball"
//    rollTotal:     number,
//    breachLevel:   string,   // "Miss" | "Minor" | "Moderate" | "Major" | "Critical!"
//  }
// ═══════════════════════════════════════════════════════════════

const SOCKET_NAME = "system.words-of-power";
const FLAG_NS     = "words-of-power";
const F_REACT     = "reactionsLeft";

/* ─────────────────────────────────────────────────────────────── */
/*  EMITTER  (called on the attacker's client)                     */
/* ─────────────────────────────────────────────────────────────── */

/**
 * Emit a reaction-prompt socket message to all owners of the target.
 * Also handles the case where the attacker *is* the target owner —
 * we show the dialog locally in that case rather than via socket.
 */
export function emitReactionPrompt({ targetToken, attackerName, attackLabel, rollTotal, breachLevel }) {
  if (!targetToken?.actor) return;

  const actor    = targetToken.actor;
  const ownership = actor.ownership ?? {};

  // Find user IDs who "own" this actor (ownership level 3) and are active
  const ownerIds = game.users
    .filter(u => !u.isGM && u.active && (ownership[u.id] === 3 || ownership.default === 3))
    .map(u => u.id);

  // If nobody owns it (e.g. unowned NPC), silently skip
  if (!ownerIds.length) return;

  const payload = {
    type:          "reactionPrompt",
    emitterId:     game.user.id,
    targetActorId: actor.id,
    targetTokenId: targetToken.document.id,
    sceneId:       canvas.scene?.id ?? "",
    attackerName,
    attackLabel,
    rollTotal,
    breachLevel,
    ownerIds,       // so each client only reacts if they are an owner
  };

  // If the current user is one of the owners, handle it locally too
  if (ownerIds.includes(game.user.id)) {
    _handleReactionPrompt(payload);
  }

  // Broadcast to everyone else; they will filter by ownerIds
  game.socket.emit(SOCKET_NAME, payload);
}

/* ─────────────────────────────────────────────────────────────── */
/*  RECEIVER  (called on every client via socket listener)         */
/* ─────────────────────────────────────────────────────────────── */

/** Register the socket listener. Call once during system init. */
export function registerReactionSocket() {
  game.socket.on(SOCKET_NAME, (payload) => {
    if (payload?.type !== "reactionPrompt") return;
    // Only handle if this user is one of the intended owners
    if (!payload.ownerIds.includes(game.user.id)) return;
    // The emitter already called _handleReactionPrompt locally, so skip echo.
    if (payload.emitterId === game.user.id) return;
    _handleReactionPrompt(payload);
  });
}

/* ─────────────────────────────────────────────────────────────── */
/*  DIALOG  (shown on the target owner's client)                   */
/* ─────────────────────────────────────────────────────────────── */

async function _handleReactionPrompt(payload) {
  const { targetActorId, targetTokenId, sceneId, attackerName, attackLabel, rollTotal, breachLevel } = payload;

  // Resolve the token document
  const scene      = sceneId ? game.scenes.get(sceneId) : game.scenes.active;
  const tokenDoc   = scene?.tokens?.get(targetTokenId);
  const actor      = game.actors.get(targetActorId);
  if (!actor) return;

  // Check remaining reactions
  const maxReact   = actor.system?.combat?.reaction ?? 1;
  const reactsLeft = tokenDoc ? (tokenDoc.getFlag(FLAG_NS, F_REACT) ?? maxReact) : maxReact;
  const hasReact   = reactsLeft > 0;

  // Colour-code the breach level
  const breachColors = {
    "Miss":      "#8b7355",
    "Minor":     "#2d5a27",
    "Moderate":  "#b8860b",
    "Major":     "#8b0000",
    "Critical!": "#5a0000",
  };
  const breachColor = breachColors[breachLevel] ?? "#333";

  const reactWarning = !hasReact
    ? `<p style="color:#8b0000;font-weight:700;font-size:12px;margin:8px 0 0;">
         ⚠ No reactions remaining this round!
       </p>`
    : `<p style="font-size:12px;color:#8b7355;margin:8px 0 0;">
         Reactions remaining: <strong>${reactsLeft} / ${maxReact}</strong>
       </p>`;

  const content = `
    <div class="wop-reaction-prompt">
      <div class="reaction-attack-info">
        <div class="reaction-attacker">
          <i class="fas fa-sword"></i> <strong>${attackerName}</strong> attacks with
          <strong>${attackLabel}</strong>
        </div>
        <div class="reaction-roll">
          Roll: <strong>${rollTotal}</strong> —
          <span class="reaction-breach" style="color:${breachColor};font-weight:700;">
            ${breachLevel}
          </span>
        </div>
      </div>
      <p class="reaction-question">
        Do you wish to spend a reaction?
      </p>
      ${reactWarning}
    </div>`;

  const spent = await foundry.applications.api.DialogV2.confirm({
    window: {
      title: `⚔ Incoming Attack — ${actor.name}`,
      icon:  "fas fa-shield-halved",
    },
    content,
    yes: {
      label:   hasReact ? "Spend Reaction" : "Spend Reaction (0 left!)",
      icon:    "fas fa-shield-halved",
      default: hasReact,
    },
    no: {
      label: "No Reaction",
      icon:  "fas fa-times",
    },
    rejectClose: false,   // closing counts as "No"
  });

  if (spent) {
    // Decrement the token flag
    if (tokenDoc) {
      const newVal = Math.max(0, reactsLeft - 1);
      await tokenDoc.setFlag(FLAG_NS, F_REACT, newVal);
    }

    await foundry.documents.ChatMessage.create({
      speaker: foundry.documents.ChatMessage.getSpeaker({ actor }),
      content: `<div class="wop-chat-card"><div class="card-body">
        <div style="display:flex;align-items:center;gap:8px;">
          <i class="fas fa-shield-halved" style="color:#D8A84A;font-size:16px;"></i>
          <div>
            <strong>${actor.name}</strong> spends a reaction
            in response to <strong>${attackerName}</strong>'s
            <strong>${attackLabel}</strong>.
            <div style="font-size:11px;color:#8b7355;margin-top:2px;">
              Reactions left: ${Math.max(0, reactsLeft - 1)} / ${maxReact}
            </div>
          </div>
        </div>
      </div></div>`,
    });
  } else {
    await foundry.documents.ChatMessage.create({
      speaker: foundry.documents.ChatMessage.getSpeaker({ actor }),
      content: `<div class="wop-chat-card"><div class="card-body">
        <div style="display:flex;align-items:center;gap:8px;">
          <i class="fas fa-times-circle" style="color:#8b7355;font-size:16px;"></i>
          <div>
            <strong>${actor.name}</strong> does not react to
            <strong>${attackerName}</strong>'s <strong>${attackLabel}</strong>.
          </div>
        </div>
      </div></div>`,
    });
  }
}
