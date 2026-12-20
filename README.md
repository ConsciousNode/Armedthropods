# Armedthropods: After Man

A real-time strategy game in one HTML file. Long after the people are gone, critters have grown into the ruins and
bolted the old world's machines onto their bodies. Four factions fight over minerals, cybers (salvaged e-waste) and
moisture:

- **The Hive Compact**: wasps, bees and ants, led by the Asian giant hornet
- **The Silk Dominion**: spiders, scorpions and mites, led by the goliath birdeater
- **The Carapace Union**: beetles, led by the bombardier beetle
- **The Brine Conglomerate**: octopuses, crabs, snails (and one slug) on cybernetic legs
- **The Cordyceps Convocation**: the one faction that refused the machine. A fungus that catches its army from
  everyone else's, keeps their spore prints, and grows copies that fade with every copy

**Status:** shot 5 (art and audio) delivered, audited and playable: **https://consciousnode.github.io/Armedthropods/**
Five factions (the Cordyceps Convocation is new), an AI with six strategies, five heroes, five 4-mission campaigns
with choices that change later missions, compare mode for two players' campaign records, skirmish vs AI, multiplayer
over tabs or WebRTC with copy-paste codes, replays. Press `?` for the keys and Tab for the seat. Shot 5 adds procedural art for every unit and
generative per-faction sound (off until your first click; Mute, sliders and Reduced Motion in the HUD). Audit notes: `AUDIT.md`.

The game is being built by Gemini Neon in two shots: first the whole game except the story campaigns (factions,
economy, tech trees, skirmish AI, multiplayer, replays), then the four campaigns. It follows the studio's Xinu rules:
one file, no dependencies, works offline, everything generated in code.

## Files
| file | what |
| --- | --- |
| `specs/v1/` | the shot 1 spec, exactly as sent, with its manifest and attachment |
| `PREREG-v1.md` | what counts as complete, written before the build exists |
| `index.html` | the game: shot 5 (art and audio) as delivered by Gemini Neon, published unpatched after AUDIT 5 |
| `versions/` | shot 1 as delivered, v1.0.1 (labelled audit patch), and shots 2, 3 and 4 |
| `delivery/shot1/` … `delivery/shot5/` | each delivery exactly as received: tests, browser tests, results, report, story, keys |
| `AUDIT.md`, `audit/` | the audit and its independent checks |

Builds are committed as delivered, then audited, then published (patched and labelled if needed) as `index.html`
for GitHub Pages.

MIT licence. Made by ConsciousNode SoftWorks: Kham's idea and design, spec by Kehai Interim, built by Gemini Neon.

## About the name

> "I'd meant to say, I've never heard of the book After Man, the name was pure coincidence, but I'm not mad at landing on something so perfect"
>
> Kham, 2026-12-10

The subtitle is a coincidence. *After Man: A Zoology of the Future* (1981) is a speculative evolution book by
the Scottish geologist and palaeontologist Dougal Dixon, about the animals that might live on Earth 50 million years
after humans are gone. This game is not based on it and has no connection to the book or its author, but it is a
beautiful book about critters inheriting the world, and we recommend it as reading:

- [After Man on Wikipedia](https://en.wikipedia.org/wiki/After_Man)
- [Dougal Dixon's website](https://www.dougal-dixon.co.uk)
