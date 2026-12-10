# Armedthropods: After Man

A real-time strategy game in one HTML file. Long after the people are gone, critters have grown into the ruins and
bolted the old world's machines onto their bodies. Four factions fight over minerals, cybers (salvaged e-waste) and
moisture:

- **The Hive Compact**: wasps, bees and ants, led by the Asian giant hornet
- **The Silk Dominion**: spiders, scorpions and mites, led by the goliath birdeater
- **The Carapace Union**: beetles, led by the bombardier beetle
- **The Brine Conglomerate**: octopuses, crabs, snails (and one slug) on cybernetic legs

**Status:** shot 1 delivered, audited and playable: **https://consciousnode.github.io/Armedthropods/** (skirmish vs AI,
2-player lockstep over two tabs or WebRTC, replays, unit roster). The campaigns come in shot 2.

The game is being built by Gemini Neon in two shots: first the whole game except the story campaigns (factions,
economy, tech trees, skirmish AI, multiplayer, replays), then the four campaigns. It follows the studio's Xinu rules:
one file, no dependencies, works offline, everything generated in code.

## Files
| file | what |
| --- | --- |
| `specs/v1/` | the shot 1 spec, exactly as sent, with its manifest and attachment |
| `PREREG-v1.md` | what counts as complete, written before the build exists |
| `index.html` | the game: shot 1 v1.0.1 (Neon's build plus a labelled audit patch) |
| `versions/` | shot 1 exactly as delivered |
| `delivery/shot1/` | the delivery exactly as received: tests, results, report, manifest |
| `AUDIT.md`, `audit/` | the audit and its independent checks |

Builds are committed as delivered, then audited, then published (patched and labelled if needed) as `index.html`
for GitHub Pages.

MIT licence. Made by ConsciousNode SoftWorks: Kham's idea and design, spec by Kehai Interim, built by Gemini Neon.
