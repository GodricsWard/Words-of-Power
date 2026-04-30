# Words of Power

A late medieval fantasy TTRPG system for [Foundry VTT](https://foundryvtt.com/), featuring melee exchanges, mana-based magic, and deep character customisation.

## Installation

### Via Foundry (recommended)
1. In Foundry, go to **Game Systems → Install System**
2. Paste the manifest URL into the **Manifest URL** field:
   ```
   https://raw.githubusercontent.com/GodricsWard/WOPVTT/main/system.json
   ```
3. Click **Install**

### Manual
1. Download the latest `words-of-power.zip` from [Releases](../../releases/latest)
2. Extract into your Foundry `Data/systems/` folder so the path reads `Data/systems/words-of-power/`
3. Restart Foundry

## Compatibility

| Foundry Version | Status |
|-----------------|--------|
| v14             | ✅ Verified |

## Features

- Attribute-based d20 system (STR, AGI, INT, WIL, CHA, CON)
- Tiered defence system (Minor / Moderate / Major thresholds)
- Mana-based spellcasting with sustained spell drain
- Weapon skill proficiency and finesse weapons
- Token action/reaction pip overlay
- Reaction prompts on incoming attacks
- Roll with Advantage / Disadvantage / Flat Bonus

## Development

To work on this system locally, clone the repo directly into your Foundry `Data/systems/` directory:

```bash
cd /path/to/FoundryVTT/Data/systems
git clone https://github.com/GodricsWard/WOPVTT.git
```

Then restart Foundry — it will pick up the system automatically.

## License

All rights reserved © Chris
