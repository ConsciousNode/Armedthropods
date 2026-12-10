# ARMEDTHROPODS: AFTER MAN — Keyboard Controls (`KEYS.md`)

Every command-card action, build/train/research/ability order, camera pan, unit selection, and Accessible Tactical Seat target can be reached from the keyboard (`ARCore.KEYMAP`, tested by T22).

## Global & Camera Controls
| Key | Action |
| :--- | :--- |
| `Tab` | Toggle Accessible Tactical Seat panel (N2) |
| `?` | Open / close in-game Keyboard Reference modal |
| `W` | Select next Idle Worker (reserved globally across all command cards) |
| `0` | Select Main Base and center camera on it |
| `[` / `]` | Cycle backward / forward through your units |
| `1`–`9` | Recall control group `1`–`9` (double-tap to center camera) |
| `Ctrl+1`–`9` | Assign current selection to control group `1`–`9` |
| `Space` | Jump camera to the latest alert |
| `Arrow Keys` | Pan camera |
| `Esc` | Cancel active command mode, close Build submenu, or close modal |

## Keyboard Cell Cursor & Seat Targeting (N2, N3)
| Key | Action |
| :--- | :--- |
| `Shift + Arrow Keys` | Move the on-map keyboard cell cursor (centers camera and updates tile/grid readout) |
| `Enter` | Confirm current command at cell cursor (Place Building, Attack-Move, Patrol, Set Rally, or Move) |
| `G` | Order selected workers to Gather nearest deposit at the cell cursor |
| `Alt + 1`–`9` | Issue Attack (for visible enemies) or Gather (for visible deposits) toward numbered item `1`–`9` in the Tactical Seat |

## Unit & Building Command Card Hotkeys
| Key | Action |
| :--- | :--- |
| `A` | Attack-Move |
| `P` | Patrol |
| `H` | Hold Position |
| `S` | Stop |
| `B` | Open / close Worker Build submenu |
| `Q` / `E` | Primary / Secondary unit ability (when available) |
| `C` | Set Rally Point (selected building) |
| `X` | Cancel construction or last item in train/research queue (75% refund) |

### Dynamic Unique Hotkeys (F5, T22)
Within any Build submenu, Train card, or Research card, every button is assigned a **unique single-letter hotkey** derived from its name (avoiding reserved global key `W` and any already-used letter on the same card). Pressing that letter executes the button if affordable and tech-unlocked, or displays the exact missing requirement/resource if unavailable.
