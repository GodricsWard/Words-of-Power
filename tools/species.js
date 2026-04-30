// Species, Backgrounds, Animal Folk Backgrounds

const WZ_SPECIES = [
  {
    "name": "Human",
    "bonuses": {},
    "percGrants": {},
    "attrGrants": {},
    "cpBonus": 15,
    "extra": "Varied: +15 CP at start.",
    "racialTraits": [
      {
        "name": "Varied",
        "desc": "+15 bonus Character Points at creation. Humans are the most varied of all peoples."
      }
    ],
    "icon": "🧑",
    "lore": "The most widespread and adaptable of all peoples. Humans lack the longevity of elves or the hardiness of dwarves, but their ambition and versatility more than compensate. They build empires, forge alliances, and adapt to any climate or culture. What they lack in innate gifts, they make up for in sheer determination.",
    "animalKin": []
  },
  {
    "name": "Elf",
    "bonuses": {},
    "percGrants": {
      "sight": 1,
      "hearing": 1,
      "smell": 1
    },
    "attrGrants": {},
    "cpBonus": 0,
    "extra": "Keen Senses: +1 Sight, Hearing, and Smell perception.",
    "forcedTraits": [
      {
        "name": "Beautiful",
        "cat": "Physical",
        "desc": "Strikingly attractive. +2 on persuasion and first impressions. People stare and remember your face. Granted by Elven heritage."
      }
    ],
    "racialTraits": [
      {
        "name": "Keen Senses",
        "desc": "+1 to Sight, Hearing, and Smell perception. Elven senses are supernaturally sharp — they perceive details others miss entirely."
      },
      {
        "name": "Beautiful",
        "desc": "Strikingly attractive. +2 on persuasion and first impressions. Granted by Elven heritage. Added as a free Physical trait."
      }
    ],
    "icon": "🧝",
    "lore": "Tall, graceful, and long-lived, elves are the eldest of the mortal races. They see the world through centuries of memory, lending them wisdom but also a certain aloofness. Their senses are supernaturally sharp — sight, hearing, and smell all refined beyond mortal limits — and they move with a fluid elegance that other races find unsettling. Most elves are strikingly beautiful by human standards, an inheritance of their ageless blood."
  },
  {
    "name": "Dwarf",
    "bonuses": {},
    "percGrants": {},
    "attrGrants": {},
    "cpBonus": 0,
    "extra": "Heavyset (forced). Hardy.",
    "forcedTraits": [
      {
        "name": "Heavyset",
        "cat": "Physical",
        "desc": "Broad, dense-boned, and built like a barrel. +2 on checks to resist being knocked prone or pushed. Disadvantage on Acrobatics. Granted by Dwarven heritage."
      }
    ],
    "racialTraits": [
      {
        "name": "Heavyset",
        "desc": "Broad, dense-boned, and built like a barrel. +2 on checks to resist being knocked prone or pushed. Disadvantage on Acrobatics. Added as a free Physical trait."
      },
      {
        "name": "Hardy",
        "desc": "+2 on checks against exhaustion from travel, labour, and deprivation. Dwarves endure what others cannot."
      }
    ],
    "icon": "⛏",
    "lore": "Stout, proud, and immovable as the mountains they carve their halls from. Dwarves live for centuries, mastering crafts that lesser races can barely comprehend. Their constitutions are legendary — poisons that would fell an ox barely slow a dwarf. They value honour, clan, and the ring of hammer on anvil above all else.\n",
    "animalKin": []
  },
  {
    "name": "Halfling",
    "bonuses": {},
    "percGrants": {},
    "attrGrants": {},
    "cpBonus": 0,
    "extra": "Incorruptable Spirit.",
    "racialTraits": [
      {
        "name": "Incorruptable Spirit",
        "desc": "Advantage on WIL saves against corruption, domination, and magical compulsion. The halfling heart is so full of simple, good things that darkness cannot find purchase."
      },
      {
        "name": "Nimble",
        "desc": "Can move through the space of any creature one size larger."
      }
    ],
    "icon": "🍀",
    "lore": "Small in stature but large in spirit, halflings are cheerful, resourceful folk who prefer comfort over glory. They have an uncanny knack for avoiding danger — a supernatural luck that has saved many a halfling from certain death. They make excellent thieves, scouts, and surprisingly fierce fighters when cornered.",
    "animalKin": []
  },
  {
    "name": "Half-Elf",
    "bonuses": {},
    "percGrants": {
      "sight": 1
    },
    "attrGrants": {},
    "cpBonus": 5,
    "extra": "Perceptive: +1 Sight. +5 CP.",
    "racialTraits": [
      {
        "name": "Perceptive",
        "desc": "+1 to Sight perception. The elven heritage surfaces in sharp, watchful eyes that read people and situations with quiet precision."
      },
      {
        "name": "Adaptable",
        "desc": "+5 bonus Character Points. Half-elves adapt to any role with ease."
      }
    ],
    "icon": "🌗",
    "lore": "Children of two worlds, half-elves inherit the adaptability of their human parent and the grace of their elven one. They never fully belong to either culture, which grants them a unique perspective — and a restless drive to prove themselves. Their versatility is their greatest strength, excelling wherever they choose to focus."
  },
  {
    "name": "Half-Orc",
    "bonuses": {},
    "percGrants": {
      "smell": 1
    },
    "attrGrants": {},
    "cpBonus": 0,
    "extra": "Comfortable in the Dark. Keen Nose.",
    "racialTraits": [
      {
        "name": "Keen Nose",
        "desc": "+1 to Smell perception. The orcish blood sharpens your nose — you smell rain before it falls, sense fear on the wind, and track by scent in the dark."
      },
      {
        "name": "Comfortable in the Dark",
        "desc": "+2 on WIL saves against fear and morale effects at night or underground. In daylight, −1 on WIL saves against fear and morale. You are calmer after sundown, restless during the day."
      }
    ],
    "icon": "💀",
    "lore": "Born of violence or forbidden love, half-orcs carry the raw physical power of their orcish blood tempered by human resilience. Society often fears them, but those who earn a half-orc’s loyalty gain an ally of terrifying ferocity. They are nearly impossible to kill — sheer stubbornness keeps them standing when others would fall."
  },
  {
    "name": "Animal Folk",
    "bonuses": {},
    "percGrants": {},
    "attrGrants": {},
    "cpBonus": 0,
    "extra": "Talking Beast. Choose your animal folk for unique bonuses.",
    "racialTraits": [
      {
        "name": "Talking Beast",
        "desc": "You are an animal gifted with speech, reason, and a soul. All Animal Folk are at minimum Small size — even mice and ravens stand as tall as a halfling, while bears and horses are as large as any human. You speak Common and can communicate with all animals of your broad type. Choose your animal folk below for movement, weapons, senses, and unique abilities."
      }
    ],
    "animalKin": [
      {
        "name": "Wolf",
        "traits": [
          {
            "name": "Pack Tactics",
            "desc": "When an ally is adjacent to the same enemy you are attacking, you gain +1 to hit. Wolves fight together — always."
          },
          {
            "name": "Endurance Runner",
            "desc": "+2 on CON saves against exhaustion from travel. You can maintain a loping pace indefinitely. Where others sprint and tire, you simply keep going."
          },
          {
            "name": "Territorial",
            "desc": "After spending a rest in a location, you are aware of any creature that enters within 30 m for the next 24 hours. You mark and remember your ground."
          }
        ]
      },
      {
        "name": "Bear",
        "traits": [
          {
            "name": "Mighty",
            "desc": "+2 STR. Raw physical power in a furred frame."
          },
          {
            "name": "Thick Hide",
            "desc": "+1 to Minor defence threshold at all times. Dense muscle and fat act as natural armour."
          },
          {
            "name": "Hibernate",
            "desc": "During a long rest, you may enter deep sleep to recover all HP instead of the normal amount. You cannot be woken by anything short of taking damage or loud noise within 1.5 m."
          }
        ]
      },
      {
        "name": "Fox",
        "traits": [
          {
            "name": "Quick",
            "desc": "+1 AGI. Light-footed and hard to pin down."
          },
          {
            "name": "Den Maker",
            "desc": "Given 10 minutes and loose earth or snow, you can create a hidden shelter for up to two Small or one Medium creature. The entrance is concealed — +4 to checks to find it."
          },
          {
            "name": "Cache",
            "desc": "You can hide small objects (up to 1 kg) in natural environments and find them again unerringly, even months later. You may have up to 5 caches active at once."
          }
        ]
      },
      {
        "name": "Badger",
        "traits": [
          {
            "name": "Tough",
            "desc": "+1 CON. Stubborn and hard to put down."
          },
          {
            "name": "Loose Skin",
            "desc": "Advantage on checks to escape grapples. Your thick, loose hide slides and shifts — a predator that grabs you finds it has a mouthful of skin and nothing else."
          },
          {
            "name": "Cornered Fury",
            "desc": "When below 50% HP, you have advantage on WIL saves against fear and morale. A cornered badger does not break."
          }
        ]
      },
      {
        "name": "Hawk",
        "traits": [
          {
            "name": "Patient Hunter",
            "desc": "You can remain perfectly still and alert for hours without fatigue. While stationary and watching, you automatically succeed on Sight perception checks against moving targets within line of sight."
          },
          {
            "name": "Light Frame",
            "desc": "You weigh far less than your size suggests. Advantage on checks to avoid triggering pressure plates, thin ice, or unstable surfaces. Fall damage is halved."
          }
        ]
      },
      {
        "name": "Mouse",
        "traits": [
          {
            "name": "Nimble",
            "desc": "+2 AGI. Tiny and impossibly quick."
          },
          {
            "name": "Squeeze",
            "desc": "Can fit through any gap wider than your skull — about 3 cm. If your head fits, your body follows."
          },
          {
            "name": "Wall Runner",
            "desc": "Climb speed equals your walk speed. You can scale any surface with texture — rough stone, wood, rope, fabric. Smooth glass and wet metal stop you."
          }
        ]
      },
      {
        "name": "Stag",
        "traits": [
          {
            "name": "Noble Bearing",
            "desc": "+2 on checks to inspire, rally, or lead. There is something in the way you carry yourself that makes others listen."
          },
          {
            "name": "Crown of Bone",
            "desc": "Your antlers regrow each spring. They serve as natural weapons during the antlered season (spring through autumn). In winter they shed and you lose access to gore attacks but gain +1 to Movement as the weight lifts."
          },
          {
            "name": "Strong Swimmer",
            "desc": "Swim speed equals walk speed. Stags cross rivers that would drown smaller creatures without breaking stride."
          }
        ]
      },
      {
        "name": "Otter",
        "traits": [
          {
            "name": "Tool User",
            "desc": "You can use rocks and hard objects as improvised tools to crack, pry, and break things. +2 on checks to break open containers, shells, locks, or barriers using brute improvisation."
          },
          {
            "name": "Aquatic Agility",
            "desc": "+2 on acrobatics and combat checks while in water. Underwater, you fight as naturally as others fight on land."
          },
          {
            "name": "Deep Lungs",
            "desc": "Can hold breath for 10 minutes. You are comfortable underwater in a way that unsettles land-dwellers."
          }
        ]
      },
      {
        "name": "Lion",
        "traits": [
          {
            "name": "Commanding Presence",
            "desc": "+2 on intimidation and persuasion. You do not ask — you expect, and others comply."
          },
          {
            "name": "Roar",
            "desc": "Once per rest, spend your Action to roar: all enemy creatures within 9 m must make a WIL save (DC 10 + your WIL) or become Shaken for 1 round. This triggers a Morale check for enemy groups."
          },
          {
            "name": "Ambush Predator",
            "desc": "If you attack a creature that has not yet acted this encounter, you gain advantage on the attack roll. Lions do not chase — they wait, and then it is over."
          }
        ]
      },
      {
        "name": "Hare",
        "traits": [
          {
            "name": "Explosive Speed",
            "desc": "+1 AGI. When you use a Reaction to flee, you may move double your Movement speed instead of your normal Movement."
          },
          {
            "name": "Freeze",
            "desc": "While motionless, you are nearly invisible in natural environments. +4 on stealth checks while stationary outdoors. Many predators cannot see what does not move."
          },
          {
            "name": "Zigzag",
            "desc": "When moving, ranged attacks against you have −1 to hit. You never run in a straight line."
          }
        ]
      },
      {
        "name": "Raven",
        "traits": [
          {
            "name": "Clever",
            "desc": "+1 INT. Sharp mind behind dark eyes. You solve problems that stump other creatures."
          },
          {
            "name": "Mimic",
            "desc": "Can perfectly replicate any voice or sound you have heard within the last 24 hours. The imitation is flawless — even the original speaker cannot tell the difference."
          },
          {
            "name": "Never Forget",
            "desc": "You remember every face and every slight. +2 on checks to recall details about people, places, and events you have personally witnessed. You know who wronged you and you do not forget."
          }
        ]
      },
      {
        "name": "Boar",
        "traits": [
          {
            "name": "Enduring",
            "desc": "+1 CON. Built to take punishment and keep going."
          },
          {
            "name": "Rooter",
            "desc": "You can find food anywhere. Advantage on foraging checks in any terrain. You eat roots, grubs, fungi, and things other creatures would not touch. You never go hungry."
          },
          {
            "name": "Thick Skull",
            "desc": "Advantage on saves against being stunned or knocked unconscious. +2 on knockdown contests when charging. Your skull is solid bone and gristle — headfirst is the only way you know."
          }
        ]
      },
      {
        "name": "Cat",
        "traits": [
          {
            "name": "Silent",
            "desc": "You make no sound when you move. +2 on stealth checks at all times, not just when hiding — even walking normally, you are quiet."
          },
          {
            "name": "Always Land",
            "desc": "No fall damage from heights under 6 m. From greater heights, halve fall damage. You twist in the air instinctively."
          },
          {
            "name": "Reflexes",
            "desc": "Once per encounter, when an attack hits you, you may force the attacker to reroll. You take the second result. Cats do not get hit — they simply are not where the blow lands."
          }
        ]
      },
      {
        "name": "Owl",
        "traits": [
          {
            "name": "Sound Hunter",
            "desc": "You can pinpoint the exact location of any creature within 18 m by sound alone, even in total darkness or fog. Invisible or hidden creatures cannot hide from your ears."
          },
          {
            "name": "Head Swivel",
            "desc": "You can rotate your head nearly 360 degrees. You cannot be flanked. Creatures do not gain bonuses for attacking you from behind or the side."
          },
          {
            "name": "Nocturnal",
            "desc": "At night or in darkness, you gain +1 to all attack rolls and perception checks. In bright daylight, you are sluggish — −1 to Initiative."
          }
        ]
      },
      {
        "name": "Horse",
        "traits": [
          {
            "name": "Powerful",
            "desc": "+1 STR. You are built for strength and distance."
          },
          {
            "name": "Beast of Burden",
            "desc": "You can carry a rider and their equipment without penalty. Your carrying capacity is doubled compared to other creatures of your size."
          },
          {
            "name": "Sleep Standing",
            "desc": "You can rest while standing. You are never caught prone while sleeping and can begin moving immediately when woken. +2 on checks to avoid being surprised while resting."
          }
        ]
      }
    ],
    "icon": "🐾",
    "lore": "No one knows where the Animal Folk truly came from. The origin has been lost to the ages — buried beneath myth, legend, and the comfortable amnesia of centuries. Some say a god breathed reason into beasts. Others claim they are the descendants of druids who went too far, or the remnants of an age when the boundary between man and animal had not yet hardened. Whatever the truth, the Animal Folk are here, and they have been here longer than most kingdoms. They are animals — true animals in shape and instinct — yet gifted with speech, thought, and souls as bright as any human’s. Even the smallest among them stand taller than nature intended: a Talking Mouse is the size of a halfling, a Raven can look a man in the eye. Wolves debate philosophy by firelight, badgers keep meticulous accounts, and great bears serve as judges and counsellors. They build no cities, but they keep laws. They forge no steel, but they fight with fang and claw and a courage that shames many a knight."
  },
  {
    "name": "Nephilim",
    "bonuses": {},
    "percGrants": {},
    "attrGrants": {},
    "cpBonus": 0,
    "extra": "Towering. Nephilim Sense: detect fiends and undead within 18 m.",
    "forcedTraits": [
      {
        "name": "Towering",
        "cat": "Physical",
        "desc": "The remnants of divine blood have made you physically imposing — head and shoulders above most people. +2 on intimidation. −2 on stealth in crowds. Granted by Nephilim heritage."
      }
    ],
    "racialTraits": [
      {
        "name": "Towering",
        "desc": "The remnants of divine blood have made you physically imposing — head and shoulders above most people. +2 on intimidation. −2 on stealth in crowds. Added as a free Physical trait."
      },
      {
        "name": "Nephilim Sense",
        "desc": "Your divine heritage makes you stand out to creatures of darkness — fiends and undead can sense your presence within 18 m, and you can sense theirs. A faint pressure behind your eyes, a taste of ash or ozone. You cannot hide from each other."
      }
    ],
    "icon": "🌟",
    "lore": "The Nephilim are what remains when divine blood thins through mortal generations. Once, their ancestors were giants among men — the offspring of angels and mortals, towering figures of terrible beauty and power. But the heavens withdrew, and what was left was not divinity but its echo: raw physical might in a mortal frame. Nephilim stand a full head above most humans, broad-shouldered and dense-boned, with a presence that makes crowds part and dogs whimper. Their divine heritage lingers in subtler ways too — fiends and undead can sense a Nephilim’s presence, and a Nephilim can sense theirs, a faint pressure behind the eyes like a coming storm. They are not holy. They are not chosen. They are simply big, strong, and aware of the darkness in ways others are not."
  },
  {
    "name": "Other/Custom",
    "bonuses": {},
    "percGrants": {},
    "attrGrants": {},
    "cpBonus": 0,
    "extra": "Customise freely in the sheet.",
    "racialTraits": [
      {
        "name": "Custom",
        "desc": "Work with your GM to define your racial abilities."
      }
    ],
    "icon": "❓",
    "lore": "A unique species of your own design. Work with your GM to define your racial traits, abilities, and place in the world."
  }
];

const WZ_BACKGROUNDS = [
  {
    "name": "Peasant Farmer",
    "icon": "🌾",
    "skills": [
      "Farming",
      "Animal Husbandry"
    ],
    "feature": "Salt of the Earth: advantage with commoners. Hardy constitution from years of labour.",
    "lore": "You tilled fields, mended fences, and survived harsh winters on scraps. The land made you tough.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 1,
      "features": [
        {
          "name": "Hardy Labourer",
          "desc": "Advantage on CON saves against exhaustion and harsh weather."
        }
      ],
      "startingWealth": 5
    }
  },
  {
    "name": "Blacksmith",
    "icon": "🔨",
    "skills": [
      "Blacksmithing",
      "Weaponsmithing"
    ],
    "feature": "Master of the Forge: can repair metal equipment and identify weapon quality at a glance.",
    "lore": "The ring of hammer on anvil was your lullaby. You shaped steel before you could read.",
    "grants": {
      "armourProfs": [
        "light",
        "medium"
      ],
      "weaponChoices": 2,
      "features": [
        {
          "name": "Forge Mastery",
          "desc": "Repair metal weapons and armour during a rest. Identify weapon quality and material on sight."
        }
      ],
      "startingWealth": 15
    }
  },
  {
    "name": "Apothecary",
    "icon": "⚗",
    "skills": [
      "Herbalism",
      "Disease Diagnosis"
    ],
    "feature": "Herbalist: can identify plants and brew basic remedies from foraged ingredients.",
    "lore": "You ground herbs, mixed tinctures, and treated the sick when no priest would come. The line between medicine and poison is thinner than most realise.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Herbalist",
          "desc": "Identify plants and their properties. Brew healing poultices (restore 1 HP, 10 min) and antidotes during rests."
        }
      ],
      "combatBonus": {},
      "startingWealth": 12
    }
  },
  {
    "name": "Merchant",
    "icon": "💰",
    "skills": [
      "Negotiation",
      "Appraising"
    ],
    "feature": "Trade Contacts: know the value of everything and have contacts in every market town.",
    "lore": "You bought low, sold high, and survived bandit-infested roads with nothing but wits and a loaded cart. Gold is a language you speak fluently.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Trade Contacts",
          "desc": "Know fair prices for any goods. Have trade contacts in major settlements. Advantage on haggling checks."
        }
      ],
      "startingWealth": 30
    }
  },
  {
    "name": "Stable Hand",
    "icon": "🐎",
    "skills": [
      "Horse Riding",
      "Animal Husbandry"
    ],
    "feature": "Horse Whisperer: advantage on all checks involving horses and mounts.",
    "lore": "You mucked stables, broke wild colts, and slept in hay lofts. Horses trust you more than people do.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 1,
      "features": [
        {
          "name": "Horse Whisperer",
          "desc": "Advantage on checks to ride, calm, and care for horses and mounts. Start with a riding horse."
        }
      ],
      "startingWealth": 8
    }
  },
  {
    "name": "Scribe",
    "icon": "📜",
    "skills": [
      "Reading & Writing",
      "Calligraphy"
    ],
    "feature": "Literate: can read and write in two additional languages. Excellent memory for texts.",
    "lore": "Ink-stained fingers and candlelit nights spent copying manuscripts in draughty scriptoriums. You know things most people have forgotten.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Literate",
          "desc": "Read and write two additional languages. Advantage on checks to decipher texts, codes, and ancient scripts."
        }
      ],
      "combatBonus": {},
      "startingWealth": 10
    }
  },
  {
    "name": "Sailor",
    "icon": "⚓",
    "skills": [
      "Sailing",
      "Navigation"
    ],
    "feature": "Sea Legs: advantage on checks aboard ships. Free passage on merchant vessels.",
    "lore": "You hauled ropes, climbed rigging in storms, and survived on hardtack and grog. The sea is a cruel teacher but an honest one.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 2,
      "features": [
        {
          "name": "Sea Legs",
          "desc": "Advantage on balance and athletics checks aboard ships. Can navigate by stars. Free passage on merchant vessels."
        }
      ],
      "percBonus": {
        "sight": 1
      },
      "startingWealth": 10
    }
  },
  {
    "name": "Beggar",
    "icon": "🏚",
    "skills": [
      "Concealment",
      "Pickpocketing"
    ],
    "feature": "Invisible: people look right through you. Advantage on stealth in crowds and urban areas.",
    "lore": "You survived on scraps and charity in the gutters of a cruel city. Nobody notices a beggar — which makes you the perfect spy.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Invisible",
          "desc": "Advantage on stealth checks in urban areas. People tend to ignore and underestimate you."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 2
    }
  },
  {
    "name": "Hunter",
    "icon": "🏹",
    "skills": [
      "Hunting",
      "Tracking"
    ],
    "feature": "Tracker: advantage on checks to track creatures. Expert with ranged weapons.",
    "lore": "You stalked game through silent forests and learned to read tracks like a scholar reads books. Patience and a steady hand keep food on the table.",
    "grants": {
      "armourProfs": [
        "light"
      ],
      "weaponChoices": 2,
      "features": [
        {
          "name": "Tracker",
          "desc": "Advantage on checks to track creatures. Can determine creature type, number, and age of tracks."
        }
      ],
      "percBonus": {
        "sight": 1
      },
      "startingWealth": 8
    }
  },
  {
    "name": "Miner",
    "icon": "⛏",
    "skills": [
      "Stonecutting",
      "Orienteering"
    ],
    "feature": "Stonecunning: advantage on checks to identify minerals, detect structural weaknesses, and navigate underground.",
    "lore": "You spent years in the dark, swinging a pick by torchlight. Collapsing tunnels, bad air, and cave-ins — you survived them all.",
    "grants": {
      "armourProfs": [
        "light"
      ],
      "weaponChoices": 1,
      "features": [
        {
          "name": "Stonecunning",
          "desc": "Advantage on checks underground: navigation, identifying minerals, detecting unstable structures. Darkvision 9 m."
        }
      ],
      "startingWealth": 8
    }
  },
  {
    "name": "Servant",
    "icon": "🏠",
    "skills": [
      "Concealment",
      "Cooking"
    ],
    "feature": "Below Notice: you know how to be invisible in a household. Advantage on eavesdropping and gathering information in estates.",
    "lore": "You served nobles, heard their secrets, and learned that power lives in the shadows behind thrones.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Below Notice",
          "desc": "Advantage on checks to eavesdrop, gather information, and move unnoticed in noble households and estates."
        }
      ],
      "startingWealth": 5
    }
  },
  {
    "name": "Executioner",
    "icon": "🪓",
    "skills": [
      "Anatomy",
      "Interrogation"
    ],
    "feature": "Death’s Hand: advantage on intimidation. Knowledge of anatomy grants +1 to attack rolls against humanoids.",
    "lore": "Hooded and feared, you carried out the sentences of lords and magistrates. You know exactly where to cut.",
    "grants": {
      "armourProfs": [
        "light"
      ],
      "weaponChoices": 2,
      "features": [
        {
          "name": "Death’s Hand",
          "desc": "Advantage on intimidation checks. Knowledge of anatomy: once per rest, upgrade one hit against a humanoid by one damage threshold."
        }
      ],
      "startingWealth": 12
    }
  },
  {
    "name": "Knight",
    "icon": "🛡",
    "skills": [
      "Cavalry Combat",
      "Horse Riding"
    ],
    "feature": "Sworn Oath: a code of chivalry grants authority and respect. Heavy armour training.",
    "lore": "You swore oaths before lords and gods, trained in lance and sword since childhood, and ride into battle armoured head to toe. Honour is your shield; duty is your blade.",
    "grants": {
      "armourProfs": [
        "light",
        "medium",
        "heavy",
        "shield"
      ],
      "weaponChoices": 3,
      "features": [
        {
          "name": "Sworn Oath",
          "desc": "Recognised authority over common soldiers. Advantage on persuasion with nobles and military. Must uphold your code or lose these benefits."
        }
      ],
      "startingWealth": 25
    }
  },
  {
    "name": "Man-at-Arms",
    "icon": "⚔",
    "skills": [
      "Tactics",
      "Wound Treatment"
    ],
    "feature": "Veteran: hardened by war. Second Wind restores HP once per rest.",
    "lore": "A professional soldier — not a noble knight but the backbone of every army. You’ve held shield walls, stormed fortifications, and buried comrades.",
    "grants": {
      "armourProfs": [
        "light",
        "medium",
        "heavy",
        "shield"
      ],
      "weaponChoices": 3,
      "features": [
        {
          "name": "Second Wind",
          "desc": "Once per rest, as a bonus action, regain 2 HP."
        },
        {
          "name": "Veteran",
          "desc": "Cannot be frightened by mundane combat situations."
        }
      ],
      "combatBonus": {
        "reaction": 1
      },
      "startingWealth": 15
    }
  },
  {
    "name": "Hedge Wizard",
    "icon": "🧙",
    "skills": [
      "Arcane Theory",
      "Reading & Writing"
    ],
    "feature": "Self-Taught Magic: learned spellcraft from stolen books and whispered secrets. Strong but unpredictable.",
    "lore": "No tower, no master, no formal training — just a stolen grimoire, raw talent, and an insatiable hunger to understand the arcane.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Wild Magic",
          "desc": "When you cast a spell and roll maximum on a d20, a random magical side effect occurs (GM decides). Can be beneficial or chaotic."
        }
      ],
      "combatBonus": {
        "spellpower": 2,
        "manaregen": 2
      },
      "startingWealth": 8
    }
  },
  {
    "name": "Priest",
    "icon": "✝",
    "skills": [
      "Theology",
      "Wound Treatment"
    ],
    "feature": "Divine Calling: channel divine power to heal and protect. Shelter of the Faithful.",
    "lore": "Ordained by your faith, you carry the light of your god into dark places. Your prayers have real power — the wounded rise, the cursed are cleansed, and the unholy flee.",
    "grants": {
      "armourProfs": [
        "light",
        "medium",
        "shield"
      ],
      "weaponChoices": 1,
      "features": [
        {
          "name": "Channel Divinity",
          "desc": "Once per rest, channel divine energy: Turn Undead (WIL save, 9 m) or Heal (restore 3 HP to a creature you touch)."
        },
        {
          "name": "Shelter of the Faithful",
          "desc": "Temples of your faith provide free healing and shelter."
        }
      ],
      "combatBonus": {
        "spellpower": 1,
        "manaregen": 1
      },
      "startingWealth": 10
    }
  },
  {
    "name": "Thief",
    "icon": "🗡",
    "skills": [
      "Lockpicking",
      "Pickpocketing"
    ],
    "feature": "Light Fingers: sneak attack damage, cunning action, and lockpicking expertise.",
    "lore": "Back alleys, rooftops, and the spaces between shadows — that’s where you thrive. You take what you need and vanish before anyone notices.",
    "grants": {
      "armourProfs": [
        "light"
      ],
      "weaponChoices": 2,
      "features": [
        {
          "name": "Sneak Attack",
          "desc": "Once per turn, deal +1 damage threshold when you have advantage or an ally is within 1.5 m of your target."
        },
        {
          "name": "Cunning Action",
          "desc": "Dash, Disengage, or Hide as a bonus action each turn."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 12
    }
  },
  {
    "name": "Ranger",
    "icon": "🏹",
    "skills": [
      "Tracking",
      "Foraging"
    ],
    "feature": "Favoured Terrain: advantage in your chosen terrain. Expert tracker and ambusher.",
    "lore": "You walk the border between civilisation and wilderness, keeping watch over lands that others fear to tread. Beast and bandit alike fall to your arrows.",
    "grants": {
      "armourProfs": [
        "light",
        "medium"
      ],
      "weaponChoices": 2,
      "features": [
        {
          "name": "Favoured Terrain",
          "desc": "Choose a terrain (forest, mountain, swamp, desert, urban). Advantage on stealth, tracking, navigation, and foraging in that terrain."
        }
      ],
      "percBonus": {
        "sight": 1
      },
      "startingWealth": 10
    }
  },
  {
    "name": "Berserker",
    "icon": "🪓",
    "skills": [
      "Climbing",
      "Swimming"
    ],
    "feature": "Rage: devastating fury that makes you hit harder and shrug off blows.",
    "lore": "Rage is not madness — it is clarity. When the blood sings and the world narrows to the enemy before you, nothing can stop you. Pain becomes fuel.",
    "grants": {
      "armourProfs": [
        "light",
        "medium",
        "shield"
      ],
      "weaponChoices": 2,
      "features": [
        {
          "name": "Rage",
          "desc": "Once per rest, enter rage for 1 minute: +1 damage threshold to melee attacks, resistance to physical damage, advantage on STR checks. Cannot cast spells while raging."
        }
      ],
      "startingWealth": 8
    }
  },
  {
    "name": "Bard",
    "icon": "🎵",
    "skills": [
      "Singing",
      "Public Speaking"
    ],
    "feature": "Bardic Inspiration: your words and music bolster allies in battle.",
    "lore": "A song can start a war or end one. You wield words like weapons and music like magic — because in this world, they are.",
    "grants": {
      "armourProfs": [
        "light"
      ],
      "weaponChoices": 1,
      "features": [
        {
          "name": "Bardic Inspiration",
          "desc": "Once per rest, as a bonus action, grant a creature within 18 m Inspiration: they may add +2 to one attack, check, or save within 10 minutes."
        }
      ],
      "combatBonus": {
        "manaregen": 1
      },
      "startingWealth": 12
    }
  },
  {
    "name": "Monk",
    "icon": "🥋",
    "skills": [
      "Acrobatics",
      "Climbing"
    ],
    "feature": "Martial Arts: unarmed strikes are deadly. Unarmoured defence from discipline.",
    "lore": "Years of meditation, fasting, and training have forged your body into a living weapon. You need no armour and no blade — only focus.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 1,
      "features": [
        {
          "name": "Martial Arts",
          "desc": "Your unarmed strikes deal 2 Moderate damage. When unarmoured, your Minor defence threshold increases by your WIL modifier."
        },
        {
          "name": "Flurry",
          "desc": "When you attack unarmed, make one bonus unarmed strike."
        }
      ],
      "startingWealth": 5
    }
  },
  {
    "name": "Witch",
    "icon": "🌙",
    "skills": [
      "Herbalism",
      "Alchemy"
    ],
    "feature": "Covencrafted: brew potions, curse enemies, and commune with spirits.",
    "lore": "Your magic comes from the old ways — whispered pacts with forest spirits, moon-brewed potions, and curses scratched into bark. The Church calls you heretic; the villages call you saviour.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Brew Potion",
          "desc": "During a rest, brew one potion from foraged ingredients: Healing (restore 2 HP), Antidote, or Darkvision (1 hour)."
        },
        {
          "name": "Hex",
          "desc": "Once per rest, place a curse on a creature within 9 m: disadvantage on one attribute's checks for 1 hour. WIL save."
        }
      ],
      "combatBonus": {
        "spellpower": 1,
        "manaregen": 1
      },
      "percBonus": {
        "arcane": 1
      },
      "startingWealth": 8
    }
  },
  {
    "name": "Paladin",
    "icon": "🛡",
    "skills": [
      "Theology",
      "Horse Riding"
    ],
    "feature": "Divine Smite: channel divine wrath through your weapon. Lay on Hands heals the wounded.",
    "lore": "Chosen by your god to be a weapon of righteousness, you are both warrior and priest. Your blade burns with holy fire, and your touch mends broken flesh.",
    "grants": {
      "armourProfs": [
        "light",
        "medium",
        "heavy",
        "shield"
      ],
      "weaponChoices": 2,
      "features": [
        {
          "name": "Divine Smite",
          "desc": "Once per rest, on a hit, add 3 Major radiant damage."
        },
        {
          "name": "Lay on Hands",
          "desc": "Pool of 5 HP per rest. Touch a creature to heal from the pool."
        }
      ],
      "combatBonus": {
        "spellpower": 1
      },
      "startingWealth": 20
    }
  },
  {
    "name": "Necromancer",
    "icon": "💀",
    "skills": [
      "Arcane Theory",
      "Anatomy"
    ],
    "feature": "Death Magic: raise the dead and drain life force. Feared by all.",
    "lore": "You study the boundary between life and death — and you’ve learned to cross it. The dead serve you, spirits answer your call, and the living give you a wide berth.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Deathsight",
          "desc": "You can see recently deceased spirits for up to 1 hour after death and communicate with them briefly."
        },
        {
          "name": "Undead Affinity",
          "desc": "Undead you summon gain +1 HP and +1 to attack rolls."
        }
      ],
      "combatBonus": {
        "spellpower": 2,
        "manaregen": 1
      },
      "percBonus": {
        "arcane": 1
      },
      "startingWealth": 10
    }
  },
  {
    "name": "Alchemist",
    "icon": "⚗",
    "skills": [
      "Alchemy",
      "Forensics"
    ],
    "feature": "Transmuter: create volatile substances, acids, and explosives from common materials.",
    "lore": "Where wizards wave their hands, you pour reagents. Your magic comes in bottles — and some of them explode.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Alchemy",
          "desc": "During a rest, craft one of: Acid Flask (throw, 2 Moderate acid, 9 m), Smoke Bomb (3 m obscuring cloud), or Healing Draught (restore 2 HP)."
        },
        {
          "name": "Volatile Mixtures",
          "desc": "Your thrown alchemical items have +3 m range."
        }
      ],
      "combatBonus": {
        "spellpower": 1
      },
      "startingWealth": 15
    }
  },
  {
    "name": "Inquisitor",
    "icon": "👁",
    "skills": [
      "Interrogation",
      "Forensics"
    ],
    "feature": "Detect Heresy: sense lies, magic, and the unholy. Authority to question anyone.",
    "lore": "You serve a higher authority — church, crown, or secret order. Your mandate is to root out corruption, heresy, and dark magic wherever it festers.",
    "grants": {
      "armourProfs": [
        "light",
        "medium"
      ],
      "weaponChoices": 2,
      "features": [
        {
          "name": "Detect Heresy",
          "desc": "Once per rest, sense the presence of undead, fiends, or active magic within 18 m."
        },
        {
          "name": "Authority",
          "desc": "Advantage on intimidation and interrogation checks. Common folk and clergy cooperate with your investigations."
        }
      ],
      "percBonus": {
        "arcane": 1
      },
      "startingWealth": 15
    }
  },
  {
    "name": "Outlaw",
    "icon": "🎯",
    "skills": [
      "Concealment",
      "Hunting"
    ],
    "feature": "Wanted: you live outside the law. Expert at evading pursuit and striking from hiding.",
    "lore": "Whether you robbed the rich, killed the wrong lord, or simply refused to bow — the law wants your head. The forests and back roads are your home now.",
    "grants": {
      "armourProfs": [
        "light"
      ],
      "weaponChoices": 2,
      "features": [
        {
          "name": "Evasion",
          "desc": "When targeted by an area effect, take half damage on a failed AGI save, no damage on success."
        },
        {
          "name": "Ambusher",
          "desc": "Advantage on attack rolls against surprised creatures. +2 Initiative when attacking from hiding."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 8
    }
  },
  {
    "name": "Courtier",
    "icon": "👑",
    "skills": [
      "Politics",
      "Public Speaking"
    ],
    "feature": "Political Animal: master of court intrigue, favours, and manipulation.",
    "lore": "You navigated the deadliest battlefield of all — the royal court. Every smile is a weapon, every whisper a dagger. You survived by being smarter than everyone in the room.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Political Animal",
          "desc": "Advantage on persuasion, deception, and insight checks in political or noble settings. You have a network of contacts in the aristocracy."
        }
      ],
      "startingWealth": 25
    }
  },
  {
    "name": "Custom",
    "icon": "📝",
    "skills": [],
    "feature": "Define your own background freely.",
    "lore": "A unique origin of your own design. Work with your GM to define your starting skills, features, and place in the world.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [],
      "startingWealth": 10
    }
  }
];

const WZ_ANIMAL_BACKGROUNDS = [
  {
    "name": "Leader",
    "icon": "🐺",
    "skills": [
      "Tactics",
      "Public Speaking"
    ],
    "feature": "Born Leader: your presence steadies allies. +2 on rallying and command checks.",
    "lore": "You led the hunt, settled disputes with a growl, and bore the weight of every mouth that needed feeding. The pack followed because you were strongest, wisest, or simply the one willing to make the hard choices. Leadership is not a title among Animal Folk — it is a burden carried in the teeth.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Alpha’s Presence",
          "desc": "+2 on checks to rally, command, or intimidate. Allies within 6 m gain +1 on saves against fear."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 5
    }
  },
  {
    "name": "Den Mother",
    "icon": "🐻",
    "skills": [
      "Disease Diagnosis",
      "Herbalism"
    ],
    "feature": "Healer of the Warren: can stabilise dying creatures and treat illness with natural remedies.",
    "lore": "Every burrow, den, and nest needs someone who knows which herbs draw out poison and which mosses stop bleeding. You are the one they carried the wounded to, the one who sat up through fever-nights and nursed the broken back to health. Your paws are gentle, your patience endless, and your knowledge of the body — animal and otherwise — is unmatched.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Natural Healer",
          "desc": "During a rest, treat one creature using foraged materials: restore 2 HP or cure one disease/poison. No kit required."
        },
        {
          "name": "Gentle Paws",
          "desc": "+2 on Medicine checks. Can stabilise a dying creature without a check."
        }
      ],
      "startingWealth": 3
    }
  },
  {
    "name": "Scout",
    "icon": "🦅",
    "skills": [
      "Tracking",
      "Concealment"
    ],
    "feature": "Eyes of the Wild: expert at reconnaissance, tracking, and reading terrain.",
    "lore": "You ranged ahead of the pack, the flock, the herd — the first to smell danger on the wind and the last to be seen. Miles of wilderness are mapped in your memory. You know every hollow log, every game trail, every place where the earth is soft enough to hide.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Pathfinder",
          "desc": "+2 on navigation and tracking checks in wilderness. You cannot become lost except by magical means."
        },
        {
          "name": "Silent Movement",
          "desc": "+2 on stealth checks in natural terrain."
        }
      ],
      "percBonus": {
        "sight": 1
      },
      "startingWealth": 3
    }
  },
  {
    "name": "Storyteller",
    "icon": "🐦",
    "skills": [
      "Storytelling",
      "History"
    ],
    "feature": "Keeper of Tales: you carry the oral history of your people in song and story.",
    "lore": "Around the fire, when the hunt was done and the bellies full, it was your voice that filled the silence. You remember every story the elders told — the wars, the migrations, the winter that lasted three years, the name of the first Talking Beast. Words are your weapon, your gift, and your sacred duty.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Oral Tradition",
          "desc": "+2 on History and Lore checks about the natural world, ancient events, and Animal Folk culture."
        },
        {
          "name": "Inspiring Tale",
          "desc": "Once per rest, tell a story to grant one ally +2 on their next check. Takes 1 minute."
        }
      ],
      "startingWealth": 2
    }
  },
  {
    "name": "Lone Wanderer",
    "icon": "🐾",
    "skills": [
      "Foraging",
      "Orienteering"
    ],
    "feature": "Self-Reliant: you need no pack, no den, no flock. The road is home.",
    "lore": "Some animals are not made for packs. You left — or were driven out — and learned to survive alone. You sleep light, eat what you catch, and trust your own instincts above all counsel. The wilderness is vast and indifferent, and you have made peace with that.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Self-Reliant",
          "desc": "+2 on Survival checks when alone. You can forage enough food and water for yourself without a check in most environments."
        },
        {
          "name": "Light Sleeper",
          "desc": "You cannot be surprised while resting. +2 on perception checks during night watch."
        }
      ],
      "startingWealth": 2
    }
  },
  {
    "name": "War Beast",
    "icon": "⚔",
    "skills": [
      "Tactics",
      "Swimming"
    ],
    "feature": "Battle-Trained: you have fought alongside humanoid armies and know the discipline of war.",
    "lore": "You were not born to war, but war found you. Perhaps humans trained you as a mount, a guard beast, or a siege-breaker. Perhaps you volunteered, standing shoulder to shoulder with soldiers who smelled of iron and fear. Either way, you learned formation, discipline, and the terrible patience of the shield wall.",
    "grants": {
      "armourProfs": [
        "light",
        "medium"
      ],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Battle-Trained",
          "desc": "You can wear light and medium armour (modified for your form). +2 on checks to hold formation and resist fear in combat."
        },
        {
          "name": "War Cry",
          "desc": "Once per rest, let out a battle cry: allies within 9 m gain +1 on their next attack roll."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 8
    }
  },
  {
    "name": "Tunneller",
    "icon": "🦫",
    "skills": [
      "Orienteering",
      "Stonecutting"
    ],
    "feature": "Underground Expert: you built warrens, dug escape routes, and shaped the earth with your paws.",
    "lore": "The world below the roots is yours. You carved tunnels through clay and stone, shored up ceilings with packed earth, and built the sprawling warrens that sheltered your people through winter. You can feel hollow spaces through the ground and know instinctively when earth is about to give way.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Tunnelsense",
          "desc": "Can detect hollow spaces, underground water, and structural weaknesses within 9 m by pressing an ear to the ground."
        },
        {
          "name": "Earthworker",
          "desc": "+2 on checks to dig, mine, or evaluate underground structures."
        }
      ],
      "startingWealth": 3
    }
  },
  {
    "name": "Trickster",
    "icon": "🦊",
    "skills": [
      "Disguise",
      "Forgery"
    ],
    "feature": "Cunning and quick-witted: you survive by outsmarting everyone around you.",
    "lore": "Some animals talk their way out of traps. Others steal shiny things from under the noses of guards. You are that kind of creature — the one who wins not with strength but with wit, misdirection, and the confident assumption that everyone else is slower than you. They usually are.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Slippery",
          "desc": "+2 on checks to escape grapples, bonds, and traps."
        },
        {
          "name": "Misdirection",
          "desc": "Once per rest, as a reaction, redirect an attack targeting you to an adjacent creature (friend or foe). The attacker must re-roll against the new target."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 5
    }
  },
  {
    "name": "Elder",
    "icon": "🦉",
    "skills": [
      "Folklore",
      "History"
    ],
    "feature": "Wisdom of Years: you have lived long enough to know things others have forgotten.",
    "lore": "You are old — old enough to remember when the forest was different, when the river ran another way, when the humans were fewer and the wild places wider. The young come to you for counsel, and you give it — sometimes in riddles, because wisdom earned too cheaply is wisdom wasted.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Ancient Memory",
          "desc": "+2 on History and Lore checks. Once per day, recall a piece of obscure knowledge the GM provides — you simply remember it from long ago."
        },
        {
          "name": "Counsel",
          "desc": "Once per rest, advise an ally: they may reroll one failed INT or WIL check."
        }
      ],
      "startingWealth": 3
    }
  },
  {
    "name": "Messenger",
    "icon": "🕊",
    "skills": [
      "Sailing",
      "Navigation"
    ],
    "feature": "Swift and reliable: you carry words between settlements, flocks, and armies.",
    "lore": "Speed is your trade. You ran between dens, flew between aeries, swam between river-settlements — carrying news, warnings, and love letters in your memory (you have no pockets). You know every shortcut, every safe crossing, and exactly how long it takes to get anywhere.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Courier’s Speed",
          "desc": "+3 m to base movement speed. You can travel twice the normal distance per day without exhaustion checks."
        },
        {
          "name": "Perfect Recall",
          "desc": "You can memorise and perfectly repeat any message up to 500 words after hearing it once."
        }
      ],
      "startingWealth": 4
    }
  },
  {
    "name": "Companion",
    "icon": "🤝",
    "skills": [
      "Politics",
      "Negotiation"
    ],
    "feature": "Bonded Partner: you serve alongside a humanoid as a trusted equal — not a pet.",
    "lore": "You chose a humanoid companion — or they chose you. Not as master and beast, but as partners. You watch their blind spots, they open doors you cannot. In a world that sometimes forgets Talking Beasts have souls, this bond is your proof.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Bonded Partner",
          "desc": "Choose one humanoid ally. When within 6 m of your partner, you both gain +1 on perception checks. You can communicate complex ideas with your partner through gestures and sounds even in silence."
        },
        {
          "name": "Trusted",
          "desc": "+2 on persuasion checks with humanoids who have seen you work alongside your partner."
        }
      ],
      "startingWealth": 5
    }
  },
  {
    "name": "Beast-at-Arms",
    "icon": "⚔",
    "skills": [
      "Tactics",
      "Climbing"
    ],
    "feature": "Trained for humanoid warfare: you fight in formation and wear modified armour.",
    "lore": "You trained alongside soldiers — not as a beast on a leash, but as a comrade with a rank. You learned shield walls and flanking manoeuvres, and the quartermaster made you armour that actually fits. The soldiers joke less now. Especially after that night at the bridge.",
    "grants": {
      "armourProfs": [
        "light",
        "medium"
      ],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Formation Fighter",
          "desc": "+2 on checks to hold formation. When adjacent to a humanoid ally, you both gain +1 Minor defence."
        },
        {
          "name": "Modified Armour",
          "desc": "You own a set of armour custom-fitted for your animal form. No penalty for wearing it."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 10
    }
  },
  {
    "name": "City Beast",
    "icon": "🏘",
    "skills": [
      "Concealment",
      "Shadowing"
    ],
    "feature": "You live among humans in their cities — in the walls, under the bridges, in the market crowds.",
    "lore": "Not all Animal Folk live in the wild. Some make their homes in human cities, navigating a world built for hands and bipeds. You know every hidden run, every loose grate, every baker who leaves scraps out at dawn. The city is a forest of stone, and you know its paths better than any human.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Urban Navigator",
          "desc": "+2 on stealth and navigation checks in cities. You know hidden routes — sewers, rooftops, crawlspaces — that humanoids cannot use."
        },
        {
          "name": "Street Ears",
          "desc": "+2 on checks to gather information and eavesdrop in urban settings."
        }
      ],
      "startingWealth": 6
    }
  },
  {
    "name": "Merchant’s Beast",
    "icon": "💰",
    "skills": [
      "Negotiation",
      "Appraising"
    ],
    "feature": "You work the trade roads — guarding caravans, appraising goods, or running your own stall.",
    "lore": "A talking beast is a beast who can haggle. A thinking beast is one who chooses their own cargo. You found your way into commerce and discovered you have a knack for it. Humans underestimate a beast at the bargaining table — exactly once.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Appraiser",
          "desc": "+2 on checks to determine the value of goods, detect forgeries, and spot a bad deal."
        },
        {
          "name": "Trade Contacts",
          "desc": "You have merchant contacts in major settlements. Can arrange trade, lodging, and information through the commercial network."
        }
      ],
      "startingWealth": 15
    }
  },
  {
    "name": "Temple Guardian",
    "icon": "🕌",
    "skills": [
      "Theology",
      "Wound Treatment"
    ],
    "feature": "You serve a humanoid temple as a sacred protector — blessed by the priests, feared by the wicked.",
    "lore": "Some faiths hold that animals are closer to the divine than any human. The temple took you in — or you took the temple under your protection. You guard the sanctuary, comfort the grieving, and stand between holy ground and whatever darkness comes knocking.",
    "grants": {
      "armourProfs": [
        "light"
      ],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Sacred Guardian",
          "desc": "+2 on saves against undead, fiends, and dark magic while on consecrated ground."
        },
        {
          "name": "Sanctuary",
          "desc": "Temples of your faith provide free shelter and healing. Clergy treat you with reverence."
        }
      ],
      "percBonus": {
        "arcane": 1
      },
      "startingWealth": 4
    }
  },
  {
    "name": "Pit Fighter",
    "icon": "💥",
    "skills": [
      "Acrobatics",
      "Swimming"
    ],
    "feature": "You fought in the fighting pits — entertainment for humanoids, survival for you.",
    "lore": "They threw you in the ring because a Talking Beast fighting for its life makes for good theatre. You survived — first by instinct, then by skill, then by reputation. The crowd chants your name now. The scars are real, but so is the coin.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Pit Instincts",
          "desc": "+2 on Initiative. When you take damage for the first time in an encounter, gain +1 on your next attack."
        },
        {
          "name": "Crowd Favourite",
          "desc": "+2 on Performance and Intimidation in front of an audience. Free lodging in any town with a fighting pit."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 8
    }
  },
  {
    "name": "Ship’s Beast",
    "icon": "⚓",
    "skills": [
      "Sailing",
      "Navigation"
    ],
    "feature": "You served on a ship — ratcatcher, lookout, weather-nose, or lucky mascot.",
    "lore": "Sailors are a superstitious lot, and a Talking Beast aboard ship is considered either the finest luck or the worst omen. You proved yourself the former. Whether you climbed the rigging, sniffed out storms before they broke, or kept the hold free of vermin, you earned your berth.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Sea Legs",
          "desc": "+2 on balance and athletics checks aboard ships. Cannot be seasick."
        },
        {
          "name": "Weather Sense",
          "desc": "You can smell storms, fog, and changing winds before they arrive. +2 on Navigation checks at sea."
        }
      ],
      "percBonus": {
        "smell": 1
      },
      "startingWealth": 6
    }
  },
  {
    "name": "Aerial Messenger",
    "icon": "🕊",
    "skills": [
      "Navigation",
      "Weather Reading"
    ],
    "feature": "You carry words between cities — a living courier faster than any horse.",
    "lore": "The sky is your trade road. You have been trusted with things that would start wars.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Perfect Recall",
          "desc": "Memorise and repeat any message up to 500 words verbatim. Cannot be magically forced to forget a message you are carrying."
        },
        {
          "name": "Swift Wing",
          "desc": "+3m to fly speed if you have one. Travel twice normal overland distance per day without exhaustion."
        }
      ],
      "percBonus": {
        "sight": 1
      },
      "startingWealth": 8
    }
  },
  {
    "name": "City Watch Scout",
    "icon": "🐕",
    "skills": [
      "Tracking",
      "Interrogation"
    ],
    "feature": "You serve the city watch — your nose and ears are worth ten human guards.",
    "lore": "While the human watchmen stomp around with lanterns, you already know there are three people hiding in that alley. The captain knows it too.",
    "grants": {
      "armourProfs": [
        "light"
      ],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Keen Tracker",
          "desc": "+2 on checks to track, locate hiding creatures, or detect lies. Advantage on smell-based perception in your home district."
        },
        {
          "name": "Watch Authority",
          "desc": "Recognised as an officer of the law in your home city. Can demand cooperation and detain suspects."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 7
    }
  },
  {
    "name": "Contraband Detector",
    "icon": "🦡",
    "skills": [
      "Forensics",
      "Appraising"
    ],
    "feature": "You work customs — nothing gets through a port or gate without your say-so.",
    "lore": "Smugglers hide their goods in clever places. You find them in stupid ones too, because you can smell the difference between a barrel of cod and a barrel of cod with a false bottom.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Sniffer",
          "desc": "+3 on checks to detect concealed goods, poisons, and hidden compartments. Automatically detect fresh blood within 18m."
        },
        {
          "name": "Customs Authority",
          "desc": "Can legally search persons and cargo at borders and ports."
        }
      ],
      "percBonus": {
        "smell": 1
      },
      "startingWealth": 9
    }
  },
  {
    "name": "Military Scout",
    "icon": "🦅",
    "skills": [
      "Concealment",
      "Tracking"
    ],
    "feature": "You ranged ahead of armies — the eyes of the general, invisible to the enemy.",
    "lore": "An animal moving through open country looks like an animal. You spent years exploiting that assumption.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Aerial Reconnaissance",
          "desc": "Assess enemy numbers, formation, and equipment from altitude with a single check. Results treated as reliable military intelligence."
        },
        {
          "name": "Invisible in Plain Sight",
          "desc": "+3 on stealth checks in natural environments. Moving animals draw no attention."
        }
      ],
      "combatBonus": {
        "initiative": 2
      },
      "percBonus": {
        "sight": 1
      },
      "startingWealth": 8
    }
  },
  {
    "name": "Court Herald",
    "icon": "🐦",
    "skills": [
      "Public Speaking",
      "Heraldry"
    ],
    "feature": "You serve a noble house as herald — announcer, witness, and living record.",
    "lore": "Your voice carries further than any horn and your memory exceeds any scroll. Courts argue over precedent; you were there.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Living Record",
          "desc": "Recall the precise wording of any spoken declaration, oath, or legal statement you witnessed. Accepted as legal testimony in court."
        },
        {
          "name": "Noble Connections",
          "desc": "Known and respected by the noble household you serve. +2 on social checks with nobility and court officials."
        }
      ],
      "startingWealth": 12
    }
  },
  {
    "name": "Physician Assistant",
    "icon": "🐀",
    "skills": [
      "Disease Diagnosis",
      "Herbalism"
    ],
    "feature": "You serve a physician — diagnosing by scent what they cannot see.",
    "lore": "By the time the doctor has finished examining the patient, you already know what is wrong, because disease has a smell, and poison has a different one.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Disease Nose",
          "desc": "By smelling a patient for one minute, identify diseases, poisons, and infections to within one step of certainty, even before symptoms appear."
        },
        {
          "name": "Apothecary Knowledge",
          "desc": "+2 on Medicine checks. Know which plants and compounds interact dangerously."
        }
      ],
      "percBonus": {
        "smell": 2
      },
      "startingWealth": 7
    }
  },
  {
    "name": "River Pilot",
    "icon": "🦦",
    "skills": [
      "Navigation",
      "Sailing"
    ],
    "feature": "You guide vessels through rivers, shallows, and harbour approaches.",
    "lore": "You swam this river before the current dockmaster was born. Captains pay you in silver to stand at the bow and tell them when to turn.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "River Memory",
          "desc": "Know the full layout of any waterway you have navigated before. +3 on navigation checks on rivers and in harbours."
        },
        {
          "name": "Underwater Assessment",
          "desc": "Dive and physically inspect hull damage, underwater obstacles, and submerged structures."
        }
      ],
      "startingWealth": 10
    }
  },
  {
    "name": "Mine Surveyor",
    "icon": "🦡",
    "skills": [
      "Stonecutting",
      "Engineering"
    ],
    "feature": "You assess tunnels, shafts, and underground works for safety and ore.",
    "lore": "You press your ear to the rock and hear what is coming. The mine owners call you superstitious. The miners call you the reason they went home alive.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Tunnelsense",
          "desc": "Detect hollow spaces, water, gas pockets, and structural instability within 9m by pressing against the earth. Identify safe and unsafe routes underground."
        },
        {
          "name": "Ore Assessment",
          "desc": "+2 on checks to evaluate mineral quality, vein direction, and excavation viability."
        }
      ],
      "startingWealth": 9
    }
  },
  {
    "name": "Granary Warden",
    "icon": "🐱",
    "skills": [
      "Forensics",
      "Trapping"
    ],
    "feature": "You protect grain stores from pest and theft — the most important job in any city.",
    "lore": "More than one grain merchant has found a very confident beast waiting for them in a supposedly secure warehouse.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Night Patrol",
          "desc": "+2 on all perception checks in darkness or low light. Cannot be surprised at night."
        },
        {
          "name": "Vermin Authority",
          "desc": "Known and respected by merchants responsible for food storage. Free lodging in exchange for a patrol at any granary or warehouse."
        }
      ],
      "percBonus": {
        "sight": 1
      },
      "startingWealth": 5
    }
  },
  {
    "name": "Flood Engineer",
    "icon": "🦦",
    "skills": [
      "Engineering",
      "Carpentry"
    ],
    "feature": "You assess, maintain, and repair flood defences, dams, and waterways.",
    "lore": "You go where the engineers cannot — under the water, inside the dam. Every major flood defence in a fifty-mile stretch has your mark on it somewhere.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Waterworks",
          "desc": "+2 on checks relating to dams, flood barriers, canals, and underwater structures. Physically inspect submerged structures and report findings."
        },
        {
          "name": "Aquatic Movement",
          "desc": "Swim speed equals walk speed. Hold breath for 10 minutes. No penalty working in water."
        }
      ],
      "startingWealth": 8
    }
  },
  {
    "name": "Noble Companion",
    "icon": "🐕",
    "skills": [
      "Politics",
      "History"
    ],
    "feature": "You serve a noble household as trusted advisor and ear to the ground.",
    "lore": "The noble brings you to every meeting. You smell the nervousness behind the smile, hear the hesitation in the oath. They think you are a pet. You are the most dangerous person at the table.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Social Perception",
          "desc": "+3 on checks to detect deception, read emotions, and identify hidden relationships. Assess a person emotional state by scent."
        },
        {
          "name": "Noble Access",
          "desc": "Treated as household staff in your patron residence. Access to restricted areas, private meetings, and the social network of a noble house."
        }
      ],
      "percBonus": {
        "smell": 1
      },
      "startingWealth": 10
    }
  },
  {
    "name": "Plague Warden",
    "icon": "🐀",
    "skills": [
      "Disease Diagnosis",
      "Herbalism"
    ],
    "feature": "You walk into diseased areas ahead of human doctors — the first line of diagnosis.",
    "lore": "When plague comes to a city, they send you first. It is not pleasant work. You do it anyway, because someone has to.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Disease Immunity",
          "desc": "Advantage on saves against disease and infection. Can carry disease without being affected — requires careful management of contact."
        },
        {
          "name": "Epidemiologist",
          "desc": "+2 on checks to identify disease vectors and trace outbreaks to their source. Assessments treated as expert medical testimony."
        }
      ],
      "percBonus": {
        "smell": 1
      },
      "startingWealth": 11
    }
  },
  {
    "name": "Siege Scout",
    "icon": "🐗",
    "skills": [
      "Engineering",
      "Climbing"
    ],
    "feature": "You work with military engineers — moving heavy objects, testing ground, breaching walls.",
    "lore": "You tested the ground for hidden cellars before siege towers rolled forward. And once, memorably, you just ran directly at the postern gate, and the postern gate lost.",
    "grants": {
      "armourProfs": [
        "light",
        "medium"
      ],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Ground Assessment",
          "desc": "+2 on checks to evaluate terrain stability, detect underground tunnels, and assess structural weakness of walls and gates."
        },
        {
          "name": "Siege Strength",
          "desc": "Treat Strength as 2 points higher for moving heavy objects, breaking down doors, or breaching barriers."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 9
    }
  },
  {
    "name": "Legal Witness",
    "icon": "🐦‍⬛",
    "skills": [
      "Law",
      "History"
    ],
    "feature": "You serve as a living legal witness — your memory accepted in court as documentary evidence.",
    "lore": "You remember perfectly, and the law accepts your testimony as equivalent to a written record. People who want to quietly forget what they agreed to discover you have not.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Legal Memory",
          "desc": "Oral account of witnessed events accepted as documentary evidence in any court. +2 on checks to recall contracts, disputes, and official proceedings."
        },
        {
          "name": "Notarial Network",
          "desc": "Known to lawyers, magistrates, and merchants throughout your home region. Can call in favours and access legal information through professional contacts."
        }
      ],
      "startingWealth": 11
    }
  },
  {
    "name": "Falconer Companion",
    "icon": "🦅",
    "skills": [
      "Falconry",
      "Animal Husbandry"
    ],
    "feature": "You work alongside a human falconer — but you are the one who does the hunting.",
    "lore": "The human holds the perch and carries the hood. You do the actual work. It is an arrangement that suits you both, though the terminology rankles. The birds they call falconry prizes fetch enormous sums at noble courts, and you have become very particular about which households you consent to work with.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Hunter Sight",
          "desc": "+3 on checks to spot prey, targets, or small moving objects at distance. Can spot a running hare at 300m in clear conditions."
        },
        {
          "name": "Noble Sport",
          "desc": "Known in falconry circles at noble courts. Can request lodging and introductions at any estate that practices the sport."
        }
      ],
      "percBonus": {
        "sight": 2
      },
      "startingWealth": 9
    }
  },
  {
    "name": "Harbour Lookout",
    "icon": "🦜",
    "skills": [
      "Navigation",
      "Weather Reading"
    ],
    "feature": "You are posted at a harbour or lighthouse — the first to spot incoming ships.",
    "lore": "You have been watching this harbour for longer than the current harbour-master has been alive. You know every regular ship by its silhouette at two miles. You know when the sails are wrong, when the colours are borrowed, when the vessel is riding too low or too high in the water. The port authority pays you well. Pirates hate you.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Maritime Eye",
          "desc": "+3 on checks to identify ships, read maritime signals, and assess vessel condition or cargo load from a distance."
        },
        {
          "name": "Harbourmaster Contacts",
          "desc": "Known to port authorities in your home region. Can request information on ship movements, cargo manifests, and crew records."
        }
      ],
      "percBonus": {
        "sight": 2
      },
      "startingWealth": 8
    }
  },
  {
    "name": "Livestock Assessor",
    "icon": "🐕",
    "skills": [
      "Animal Husbandry",
      "Appraising"
    ],
    "feature": "You assess animals at market — illness, temperament, breeding quality, hidden defects.",
    "lore": "You can smell a lame animal that has been walked correctly to disguise the limp. You can tell whether a cow has been over-milked, whether a beast has been starved before sale to make it seem biddable, whether the prize bull is actually healthy. Merchants who try to cheat buyers at market do not enjoy your presence. Buyers pay well for it.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Animal Assessment",
          "desc": "+3 on checks to evaluate the health, temperament, and value of animals. Automatically detect attempts to disguise illness or injury in livestock."
        },
        {
          "name": "Market Reputation",
          "desc": "Known to honest livestock traders throughout your home region. Buyers trust your assessment; sellers with something to hide avoid you."
        }
      ],
      "percBonus": {
        "smell": 1
      },
      "startingWealth": 9
    }
  },
  {
    "name": "Road Surveyor",
    "icon": "🐎",
    "skills": [
      "Orienteering",
      "Cartography"
    ],
    "feature": "You travel trade routes and report conditions — road state, bridge safety, bandit activity.",
    "lore": "An animal who can describe the road ahead is worth more than any map. You have covered hundreds of miles of trade routes, noting every pothole, every washed-out bridge, every place where the road narrows dangerously. Merchant guilds and town councils commission your surveys. You choose your own cargo and your own contracts.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Road Memory",
          "desc": "Can accurately describe the condition of any road, bridge, or pass you have travelled in the past year. +2 on navigation checks on known routes."
        },
        {
          "name": "Self-Contracting",
          "desc": "As a respected trade-route surveyor, can negotiate your own terms. Merchant guilds provide lodging on any route you are currently surveying."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 12
    }
  },
  {
    "name": "Cavalry Advisor",
    "icon": "🐎",
    "skills": [
      "Cavalry Combat",
      "Tactics"
    ],
    "feature": "You serve as a military advisor on mounted tactics — your perspective being that of the horse.",
    "lore": "The cavalry commanders learned, eventually, to ask you before the battle rather than after. A beast who has stood in a charge, felt the ground, assessed the terrain, and smelled the enemy before them has tactical opinions worth hearing. You have saved several engagements that were about to go badly wrong, and only some of the credit went to the human officers.",
    "grants": {
      "armourProfs": [
        "light",
        "medium"
      ],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Mounted Tactics",
          "desc": "+2 on checks relating to cavalry assessment, terrain suitability for mounted action, and coordination between mounted and foot units."
        },
        {
          "name": "Warhorse Authority",
          "desc": "Mute horses and other cavalry mounts respond to your commands as readily as to their riders. You can calm, redirect, or halt a cavalry unit without a rider present."
        }
      ],
      "combatBonus": {
        "initiative": 2
      },
      "startingWealth": 10
    }
  },
  {
    "name": "Tunnelling Sapper",
    "icon": "🦡",
    "skills": [
      "Engineering",
      "Concealment"
    ],
    "feature": "You undermine walls, dig escape routes, and create hidden passages under fortifications.",
    "lore": "Siege engineers plan the tunnel. You dig it, and you tell them when to stop before the wall comes down on the wrong people. You have also dug out of more prisons than you care to count, which is a skill set that attracts a particular type of employer.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Undermining",
          "desc": "+3 on checks to dig tunnels, assess wall foundations for collapse, and identify the shortest route through earth or soft stone to a target location."
        },
        {
          "name": "Escape Artist",
          "desc": "+2 on checks to find or create exits from enclosed spaces. Can assess whether a wall, floor, or ceiling can be breached quietly, and estimate how long it will take."
        }
      ],
      "startingWealth": 8
    }
  },
  {
    "name": "Urban Intelligence",
    "icon": "🦊",
    "skills": [
      "Espionage",
      "Negotiation"
    ],
    "feature": "You gather market intelligence and information for merchants, guilds, or spymasters.",
    "lore": "An animal moving through a crowded fair hears a great deal and is noticed very little. You have turned this into a profession. Who is buying what, who is selling at a loss, which merchant is about to default, which house is quietly shifting assets before a scandal breaks — you know before almost anyone else, and you know how to sell that knowledge.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Market Ear",
          "desc": "+2 on checks to gather commercial and social intelligence in towns and cities. Can assess the financial health of a business by spending one hour observing it."
        },
        {
          "name": "Information Broker",
          "desc": "You have contacts who buy and sell information in major settlements. Can sell intelligence for coin and purchase specific information about persons, organisations, or events."
        }
      ],
      "combatBonus": {
        "initiative": 1
      },
      "startingWealth": 13
    }
  },
  {
    "name": "Sewer Warden",
    "icon": "🐀",
    "skills": [
      "Orienteering",
      "Tracking"
    ],
    "feature": "You maintain the city underground — sewers, tunnels, drainage channels, and hidden passages.",
    "lore": "The city smells different down here. You know this labyrinth better than its builders did, because the builders went home after they were paid and you stayed. You know which passages are safe, which are flooded, which have been recently used by people who should not be using them. City governments pay you. Criminal organisations would pay you more, and several have tried.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Underworld Navigation",
          "desc": "Cannot become lost in any underground or enclosed urban environment. Know the location of hidden passages, access tunnels, and maintenance routes throughout your home city."
        },
        {
          "name": "City Below",
          "desc": "+2 on checks to move unseen through the city by underground routes. Know which buildings connect to the sewer network."
        }
      ],
      "percBonus": {
        "smell": 1
      },
      "startingWealth": 5
    }
  },
  {
    "name": "Poison Assessor",
    "icon": "🐍",
    "skills": [
      "Herbalism",
      "Forensics"
    ],
    "feature": "You taste and smell poisons, venoms, and contaminated food on behalf of nobles and merchants.",
    "lore": "Poison tasters are traditionally human, and traditionally short-lived. You brought two advantages to the role: a far more sensitive palate, and a natural resistance to several venom families. The noble who employed you first has not been poisoned once in thirty years. You consider this a professional achievement.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Venom Tongue",
          "desc": "By tasting or smelling a substance, identify whether it contains poison, what type, and roughly how lethal. Advantage on saves against ingested and contact poisons."
        },
        {
          "name": "Taster Reputation",
          "desc": "Known to noble households and wealthy merchants as a reliable poison assessor. Can command premium rates and gain access to private households."
        }
      ],
      "percBonus": {
        "smell": 2
      },
      "startingWealth": 11
    }
  },
  {
    "name": "Night Magistrate",
    "icon": "🦉",
    "skills": [
      "Insight",
      "History"
    ],
    "feature": "You serve as a judge or arbitrator for night court — disputes that cannot wait for dawn.",
    "lore": "Most courts close at dusk. Not yours. You hold session by lantern and moonlight, hearing the cases that daylight judges have no patience for — the brawls, the theft accusations, the neighbours who have finally come to blows. Your rulings are terse, practical, and very rarely appealed. Partly because they are fair. Partly because disputing a ruling with a beast magistrate at two in the morning requires a particular kind of confidence.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Night Judgement",
          "desc": "+2 on checks to detect lies, assess guilt, and read character. Can sit as a magistrate in any jurisdiction that recognises your credentials."
        },
        {
          "name": "Legal Authority",
          "desc": "Your rulings on minor criminal and civil matters carry legal weight. Can issue binding arbitration in disputes both parties consent to bring before you."
        }
      ],
      "percBonus": {
        "sight": 1
      },
      "startingWealth": 10
    }
  },
  {
    "name": "Caravan Guard",
    "icon": "🐺",
    "skills": [
      "Tactics",
      "Sprinting"
    ],
    "feature": "You escort merchant caravans — your presence alone discourages most bandits.",
    "lore": "Bandits who have planned a roadside ambush do not always account for the possibility that the wagon they are targeting has an Animal Folk guard walking alongside it. Most reassess their plans. The few who do not reassess quickly. You work with reputable merchants only, and your terms are non-negotiable.",
    "grants": {
      "armourProfs": [
        "light"
      ],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Pack Instinct",
          "desc": "When guarding a group, you cannot be surprised. Advantage on perception checks while on watch duty. Automatically detect hidden observers within 18m."
        },
        {
          "name": "Deterrence",
          "desc": "Merchants known to employ you receive a premium on their goods — their reliability is assumed. Bandits with local knowledge will generally not target caravans you are known to guard."
        }
      ],
      "combatBonus": {
        "initiative": 2
      },
      "startingWealth": 9
    }
  },
  {
    "name": "Wilderness Guide",
    "icon": "🦌",
    "skills": [
      "Survival",
      "Navigation"
    ],
    "feature": "You lead expeditions through forests, wetlands, and wild places no human map covers.",
    "lore": "Explorers hire humans who have been into the wilderness once. Serious expeditions hire you. You know which berries are safe in which season, which paths are usable after the autumn rains, where the water is clean, and — just as importantly — which areas should not be entered, and why. You have brought everyone home. You intend to maintain that record.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [
        {
          "name": "Pathmaster",
          "desc": "+3 on navigation and survival checks in wilderness environments. Can find food, water, and safe shelter for a group of up to Spell Power members without a check in most environments."
        },
        {
          "name": "Environmental Alarm",
          "desc": "You can detect changes in woodland health, water quality, and ecological disturbance. Automatically notice when an environment has been disturbed by magic, disease, or significant human activity."
        }
      ],
      "percBonus": {
        "smell": 1
      },
      "startingWealth": 8
    }
  },
  {
    "name": "Custom",
    "icon": "📝",
    "skills": [],
    "feature": "Define your own background freely.",
    "lore": "A unique origin of your own design. Work with your GM to define your starting skills, features, and place in the world.",
    "grants": {
      "armourProfs": [],
      "weaponChoices": 0,
      "features": [],
      "startingWealth": 5
    }
  }
];
