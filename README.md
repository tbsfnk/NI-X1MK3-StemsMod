# Traktor X1 MK3 - Four-Deck Stems Control QML Mod

A QML mod for the Native Instruments Traktor Kontrol X1 MK3 with four-deck switching and stem volume/mute controls in mixer mode. Each side's selected deck is used by its mixer, transport, browse/load, loop, hotcue, and display controls.

## Features

- **Stems on A-D** - In mixer mode, all four knobs control stem volumes and the four EQ buttons toggle stem mutes. Each deck has fixed control bindings.
- **Screen feedback** - The displays show the selected deck and stem, EQ, key, or FX information for the current mode.
- **Shift EQ and key** - In mixer mode, hold Shift for high/mid/low EQ and EQ kills; the fourth knob adjusts key and the fourth button toggles key lock.
- **Four-deck control** - Each side's arrows cycle through available decks A-D, skipping deck and FX-unit conflicts with the other side.
- **No startup assignment** - The controller starts with deck A on the left and deck B on the right, including after a mapping reload.
- **Shared deck selection** - Stems, EQ, key, browse/load, loops, hotcues, play, cue, sync, LEDs, and deck displays follow the selected deck. FX unit selection follows it too.
- **Other controls preserved** - The arrow buttons replace FX assignment; the remaining controls retain their existing behavior.

## Compatibility

- **Traktor Pro 4**
- Native Instruments Kontrol X1 MK3

The four-deck changes and fixed A-D stem bindings are based on the locally installed X1 MK3 mapping. Automated checks cover their selection logic and wiring, not Traktor's CSI runtime or controller hardware. These changes still need hardware verification.

## Installation

> **⚠️ Disclaimer:** Use this mod at your own risk. I take no responsibility for any damage, data loss, or issues caused by installing or using this modification.

1. Close Traktor.
2. Back up the **entire** `C:\Program Files\Native Instruments\Traktor Pro 4\Resources64\qml` folder to a safe location. Keep an unmodified backup when updating an existing mod installation.
3. Merge this repository's `qml/` folder into `C:\Program Files\Native Instruments\Traktor Pro 4\Resources64\qml\`, overwriting the matching files. Do not delete or replace the destination folder as a whole: this repository contains only four overrides, not Traktor's complete QML files. Administrator permission may be required.
4. Start Traktor again. The controller defaults to A on the left and B on the right.

When updating, install all four QML files together. To uninstall, close Traktor and restore your unmodified QML backup.

## Usage

1. The X1 starts on **A (left)** and **B (right)** without a setup prompt.
2. On either side, press the **left arrow** for the previous deck or the **right arrow** for the next available deck. Selection wraps between A and D and also works while holding Shift. Decks that would duplicate the other side's deck or FX unit are skipped. The other side is unchanged.
3. All deck controls on that side now address the selected deck. The deck display shows the current assignment. Switching does not stop playback on the previous deck.
4. Switch to **Mixer Mode** for stem volumes and mutes. Hold **Shift** for EQ; the fourth knob and button then control key adjustment and key lock.

Stem controls require a stem track loaded on the selected deck, including C/D. After switching decks, move each knob through the current stem volume to satisfy soft takeover before adjusting it.

### Mixer Controls

Knobs and buttons are numbered from top to bottom on each side.

| Control | Without Shift | With Shift |
| --- | --- | --- |
| Knob 1 / button 1 | Stem 1 volume / mute | High EQ / kill high |
| Knob 2 / button 2 | Stem 2 volume / mute | Mid EQ / kill mid |
| Knob 3 / button 3 | Stem 3 volume / mute | Low EQ / kill low |
| Knob 4 / button 4 | Stem 4 volume / mute | Key adjustment / key lock |

The mode button retains the existing FX/mixer layer cycling. Shift behavior for transport, browse, loops, and hotcues remains unchanged.

### Effects

The arrows no longer toggle FX routing. Configure deck-to-FX routing in Traktor's mixer:

| Selected deck | Two-unit mode | Four-unit primary layer | Four-unit secondary layer |
| --- | --- | --- | --- |
| A | FX 1 | FX 1 | FX 3 |
| B | FX 2 | FX 2 | FX 4 |
| C | FX 1 | FX 3 | FX 1 |
| D | FX 2 | FX 4 | FX 2 |

Both sides always select different FX units on the current FX layer. In two-unit mode, one side must select A/C and the other B/D; for example, with B on the right, the left arrows cycle between A and C. In four-unit mode, only the other side's deck is skipped, on both primary and secondary layers. If switching from four to two units creates a conflict, the left deck stays selected and the right deck advances to the next compatible deck.

FX units are shared, not private per deck. Changing an FX unit affects every deck routed to it. Selecting a deck changes which FX unit the controls address, but does not alter routing or disconnect playing decks.

### Troubleshooting

- **Stems do not respond on C/D:** Install the current `X1MK3FXSectionSide.qml`, restart Traktor, and confirm that the selected deck contains a stem track. Enter mixer mode without Shift. Test mute buttons first; knobs may require soft takeover. The current mapping uses fixed stem volume, mute, and color paths for each of A-D rather than retargeting one shared adapter group.
- **A deck is skipped by the arrows:** This is intentional when its deck or FX unit conflicts with the other side. Use four-FX-unit mode to allow any deck except the one selected on the other side.
- **FX controls change parameters but have no audible effect:** Check the selected deck's FX routing in Traktor. Arrow presses no longer enable or disable that routing.
- **The startup assignment prompt still appears:** Confirm that the new `X1MK3DeviceSetup.qml` was copied into the QML folder of the Traktor installation you are running, then restart Traktor.

### Validation

Run the automated mapping logic checks with Node.js:

```powershell
node --test tests/deck-selection.test.js
```

The suite covers deck/FX exclusivity, FX-mode conflict repair, A/B reset, control bindings, and fixed stem targets and activation gates for all four decks.

After installation, verify A/B startup without setup, both arrow directions and wraparound, and deck/display changes in every mode. For each of A-D, check browse/load, play/cue/sync, hotcues, loops, all four stem volumes and mutes, Shift+EQ/key, and both FX layers where available. Confirm that ordinary deck switching leaves the other side and playback unchanged, arrows do not toggle FX routing, and changing from four to two FX units resolves conflicts as described above.

## File Structure

```text
qml/
|-- CSI/
|   `-- X1MK3/
|       |-- X1MK3DeviceSetup.qml
|       |-- X1MK3Deck.qml
|       `-- X1MK3FXSectionSide.qml
`-- Screens/
    `-- X1MK3/
        `-- FXScreen.qml
tests/
`-- deck-selection.test.js
```

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.
