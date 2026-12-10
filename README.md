# Armedthropods: After Man

A real-time strategy game in one HTML file. Long after the people are gone, critters have grown into the ruins and
bolted the old world's machines onto their bodies. Four factions fight over minerals, cybers (salvaged e-waste) and
moisture:

- **The Hive Compact**: wasps, bees and ants, led by the Asian giant hornet
- **The Silk Dominion**: spiders, scorpions and mites, led by the goliath birdeater
- **The Carapace Union**: beetles, led by the bombardier beetle
- **The Brine Conglomerate**: octopuses, crabs, snails (and one slug) on cybernetic legs

**Status:** shot 2 delivered, audited and playable (campaigns, an AI that attacks, game speed, the accessible
seat, full keyboard play): **https://consciousnode.github.io/Armedthropods/** 
Four 4-mission campaigns, skirmish vs AI, multiplayer over two tabs or WebRTC, replays, unit roster. Press `?` for
the keys and Tab for the seat. The art and audio pass comes later.

The game is being built by Gemini Neon in two shots: first the whole game except the story campaigns (factions,
economy, tech trees, skirmish AI, multiplayer, replays), then the four campaigns. It follows the studio's Xinu rules:
one file, no dependencies, works offline, everything generated in code.

## Files
| file | what |
| --- | --- |
| `specs/v1/` | the shot 1 spec, exactly as sent, with its manifest and attachment |
| `PREREG-v1.md` | what counts as complete, written before the build exists |
| `index.html` | the game: shot 2 as delivered by Gemini Neon |
| `versions/` | shot 1 as delivered and v1.0.1 (labelled audit patch) |
| `delivery/shot2/` | shot 2 exactly as received: tests, browser tests, results, report, story, keys |
| `delivery/shot1/` | the delivery exactly as received: tests, results, report, manifest |
| `AUDIT.md`, `audit/` | the audit and its independent checks |

Builds are committed as delivered, then audited, then published (patched and labelled if needed) as `index.html`
for GitHub Pages.

MIT licence. Made by ConsciousNode SoftWorks: Kham's idea and design, spec by Kehai Interim, built by Gemini Neon.
