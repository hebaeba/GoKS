# GoKifuStudio / Go棋譜Studio

**GoKS-v1.2 (internal version 1.2.0)**

GoKifuStudio is a Windows PC application for editing Go game records, analyzing positions with KataGo, and playing games. It supports Japanese and English and both Normal View and Simple View. The executable is `GoKS.exe`.

## Changes in GoKS-v1.2

The game clock now speaks Japanese and English. See “Human game clock” for setup.

Choose Black first in Handicap or in the Match game type. Black plays first without setup stones and gives White 0.5 points of komi.

For a new even game, komi defaults to 6.5 points on boards from 8×8 through 19×19 and zero on boards from 4×4 through 7×7. Imported records retain their specified komi.

Suggested komi is 9 points on a 7×7 board and 4 points on a 6×6 board. On 5×5 and 4×4 boards, White is usually wiped out. To use these suggested values, select an even game and enter the komi manually.

Under Engine, click Show PC information to see Windows, CPU, GPU, driver and backend details. Leave Automatic selected and click Set up suggested or selected engine. Confirm to install KataGo v1.19.0 and a model. Check latest KataGo only queries GitHub.

Automatic selection uses the GPU name and CPU features. Check compatibility and speed on your PC. You can also select manually. The CPU shortcut selects Eigen AVX2 when AVX2 and FMA are available, otherwise Eigen. Human setup uses the same selector. Register CUDA and TensorRT manually.

Users reported successful runs with ONNX DirectML on a GeForce RTX 4080 SUPER and ROCm gfx103X on the integrated AMD Radeon Graphics of a Ryzen 9 7950X. We have no hardware test reports yet for ONNX OpenVINO or ROCm gfx110X, gfx1151 or gfx120X. If startup fails, try Eigen CPU.

After initial tuning, stop analysis and run Speed test three times. The estimate divides visits by five seconds on a fixed four-move 19×19 position. Restarting the engine resets the rolling three-run median. Use the same model and search settings. Compare human-style results separately.

Under Analysis, open Focus analysis and click Pick moves. Enable the next recorded move option to follow the game as you navigate. Click empty intersections to toggle rings, then click Done to resume play. Moves share 50% of search and are cleared on position changes. When shading is enabled, pick inside the region.

In full-game analysis, enable next-move focus to follow the selected main line or variation. The last position uses ordinary analysis. Both focus modes require KataGo v1.19 or newer.

Human setup uses the same backend selector. Check model status after startup. In Match, choose 20 kyu through 9 dan and modern or pre-AI (2016) opening style independently for each player. The CFG option leaves both settings unchanged.

## Getting started

Extract the complete Windows ZIP and run `GoKS.exe`. No KataGo engine is included. You can edit game records and play human-versus-human games without an engine.

To register KataGo for CPU use, choose **CPU engine automatic setup** in the Engine menu. After you confirm, GoKS downloads KataGo Eigen v1.19.0 and a model and installs them in a versioned engine folder beside `GoKS.exe`. Progress is shown for each stage, and the engine is registered automatically on completion (there is no need to click Add to List). If an installation of the same variant is present, it is backed up before replacement. If the destination is not writable, move GoKS into a writable folder or register the engine manually.

The CPU engine version used by automatic setup is fixed and does not update automatically. For a newer engine, download the Windows ZIP from the official KataGo releases and extract it into a different folder, such as `katago-new`. Put the .gz model in that folder's `models` subfolder and register it under a different name in Engine List. For a model-only update, download a Network File from the official models list and save it in `models` under another filename. Use New to register the existing engine (`katago.exe`) with the new compressed model.

[KataGo releases](https://github.com/lightvector/KataGo/releases) · [KataGo networks](https://katagotraining.org/networks/)

Open **Individual downloads** under Engine. Choose **Get CPU engine** to download KataGo Eigen v1.19.0 and extract the ZIP. Choose **Get CPU model** and place the downloaded .gz file, without decompressing it, in the extracted engine folder or its `models` subfolder. Under Engine List, choose New, enter an Engine name, and use Browse beside the Engine, Model, and Config CFG fields to select the files. Click Add to List. Config CFG may be left blank. Check the Startup radio button beside an engine name if you want GoKS.exe to start it automatically.

[CPU engine](https://github.com/lightvector/KataGo/releases/download/v1.19.0/katago-v1.19.0-eigen-windows-x64.zip) / [CPU model](https://media.katagotraining.org/uploaded/networks/models/kata1/kata1-b10c128-s1141046784-d204142634.txt.gz)

For instructions, open the included [Manual.html](Manual.html) and choose Japanese or English.

If this is the source ZIP, it does not include an executable. Run the Windows build using GitHub Actions and obtain the generated `GoKS-v1.2` artifact. Do not confuse the ready-to-use Windows ZIP from Releases with GitHub's automatically generated “Source code” archives.

## Changes in GoKS-v.1.1

In Engine, choose “Set up human-style engine automatically”. GoKS installs the selected KataGo package, the regular and human-style models, and a dedicated CFG in a katago-human-1.19.0-variant folder beside GoKS.exe, then registers Human-style KataGo in the engine list. You can use this option on a fresh installation.

In Match, select Human-style KataGo for Black or White, then choose a Human-style AI rank from 20 kyu to 9 dan before starting the game. Each side has its own setting. With the automatically installed CFG, “Use CFG setting” selects 1 dan.

In the tools panel, select the black or white setup stone and click an intersection. Click again with the same color to remove the stone, or click with the other color to replace it. Undo restores the previous position.

Analysis continues with valid candidates if an engine returns an invalid value for another candidate.

## Using older KataGo engines

GoKS can launch KataGo v1.2 and use [igoh120-s618909184-d292623510.txt.gz](https://github.com/lightvector/KataGo/releases/tag/v1.2-igoh120), a legacy model trained with a focus on problem 120 of Igo Hatsuyoron. Other older versions of KataGo may also work.

## Features

**GoKifuStudio (GoKS) features:**

- Viewing and editing game records, variations, comments, handicap and free handicap setups, and board symbols.
- Importing record and image files from file selection, drag and drop, and the clipboard.
- KataGo position and full-game analysis, principal variations, graphs, mistake rankings by win-rate or score loss, analysis restricted to shaded regions, and a button to clear all shading in the current position.
- Human versus AI, AI versus AI, and human versus human games, with pause, resume, takeback, and a game clock.
- Board position estimates and end-of-game territory scoring.
- Saving records and analysis, board images, printing, move-sequence GIFs, and temporary saved states.
- Customizing fonts, board, background, graphs, and stone sounds.
- Japanese and English language support.

## Text, appearance, and sound

Open Appearance & Sound from the left panel, or use View → Appearance & Sound in Simple View, to open a separate settings window. The window can be moved and resized.

| Setting | Available options |
|---|---|
| Standard text | Small 12 / Normal 14 / Large 16 / Extra Large 18px |
| Headings and prominent labels | 14 / 16 / 18 / 20px |
| Helper text | 12 / 12 / 14 / 16px |
| Standard button height | 24 / 26 / 28 / 30px, with 3px internal padding |
| Fonts | Select or enter the name of a font installed on the PC |
| Board numbers and symbols | 80 / 100 / 120%, scaled with the board size |
| Themes | Warm wood, paper-white, night; individual color adjustment |
| Board and stones | Plain, wood grain, custom image; shaded, flat, or image-based stones |
| Graphs | Colors, line widths of 1–4px in 0.5px steps, solid or dashed lines |
| Stone sounds | Three original synthesized sounds or WAV, volume 0–100% |

Text sizes and fonts are saved separately for Japanese and English. Larger text may wrap or require scrolling. If a selected font is unavailable, the system font is used. Font files are not distributed.

Changes are previewed. Revert or Close restores any unsaved settings. Reset defaults resets only the currently selected section, retaining the others. Text settings apply to the current language and to board numbers and symbols. Stone sounds can be configured separately for moves, navigation, and autoplay; hovering over a candidate variation is silent. Choose **Save** to keep the changes.

Choose from the Windows installed-font list, or enter a font family name and press Enter. You can enter a name manually even if the list is unavailable. For each of black and white stones, choose among three examples of shaded, flat, or image-based styles, or register your own images. The warm-wood theme adds a subtle grain while retaining the board color. Outer background applies to the space around the interface; Panel background applies to panels.

Images must be PNG/JPEG/WebP and at most 8 MB (resized to a maximum of 512px for storage). Sound files must be WAV and at most 1 MB. Depending on the environment, sound may not play before the first user interaction.

Importing a board image automatically switches the board texture to Image; importing a WAV sets the sound to WAV File. The filename is retained. Clearing the WAV restores the standard stone sound.

The bottom of the graph shows move numbers only. Tick labels are thinned to avoid overlap, but short ticks at every 25 moves and the final move number remain. For extremely narrow ranges, such as an empty board, the number of displayed labels is limited to what fits.

## Engine and games

The engine with the Startup radio button selected at the right of Engine List is launched when GoKS starts. The ↑ and ↓ controls beside the registered-engine count move the selected engine. If the registered engine or its files cannot be found, a warning is displayed. No engine is registered on the first launch.

Set up a game in New Game (Players / Conditions). Before starting, the settings and controls can be collapsed together. Once the game begins, the controls and a panel showing Black's and White's names, even game / Black first / handicap count, and komi appear. Pause and Takeback reuse the KataGo engines running the game; older engines without interruptible search support may need to restart when interrupted during thinking.

In a human-versus-KataGo game, the score-difference graph is from Black's perspective. In AI-versus-AI games, both win rate and score difference are shown from each AI's own perspective. Switching between Simple View and Normal View preserves the record and game. Keyboard controls are listed in the left panel under Key controls.

## Human game clock

For a human player, choose among Absolute, Byo-yomi, Fischer, Canadian, and Unlimited in the System field. AI players continue to use the usual time and visit limits.

| System | Default fields and values | Behavior |
|---|---|---|
| Absolute | Main time: 30 minutes | Running out of time loses the game. |
| Byo-yomi | Main time: 30 minutes; 30 seconds / 5 periods | After main time, moves within a period reset that period; fully used periods are lost. Using up the last period loses the game. |
| Fischer | Main time: 30 minutes; increment: 10 seconds / move | Ten seconds is added after each legal move or pass. Flagfall loses the game. No maximum is imposed. |
| Canadian | Main time: 0 minutes; block: 10 minutes; quota: 15 moves | From the start, play 15 moves within 10 minutes. Each completed quota grants a fresh 10 minutes / 15 moves without carrying over unused time. A nonzero main time precedes the block phase. |
| Unlimited | No fields | No flagfall. |

Only the input fields needed for the selected system are normally shown on one line. Seconds and number of periods appear together as `30 / 5`. Very narrow panels or large fonts may wrap to avoid overlap. In Byo-yomi, main time 0 starts directly in overtime; 0 periods means main time only.

An independent clock window opens at the start of the game. Reopen it with Game Clock. Closing the window does not stop the clock. Pausing the game, calculating estimates, and confirming moves pause the clock. Takeback does not return time already spent, and any increments or block renewals earned by undone moves are reversed; this may cause flagfall.

In Match, set Clock sound to Voice (UI language), Japanese, English or Beep. The default follows the interface language. Choose a local voice, adjust Pitch and use Preview to hear the one-minute call. The clock announces 4, 3, 2 and 1 minute remaining in main time and each timed period. It counts up from “one” with 10 seconds left to “ten” with 1 second left. Watch the clock for the actual deadline. If no matching local voice is available, each call becomes a beep. Clear Clock sound in the clock window to mute all calls.

In Beep mode, byo-yomi sounds a warning every second, with a stronger sound on the last second and final period. Other modes sound warnings during the final ten seconds. Uncheck Clock sound in the clock window to mute the warnings.

## Contents of the Windows distribution ZIP

| File or folder | Purpose |
|---|---|
| GoKS.exe | Main application (UI and assets are bundled into the executable) |
| README.md / README-en.md | Startup and overview |
| Manual.html | Offline user manual in Japanese and English |
| LICENSE.txt | MIT license for the application's original code |
| licenses.html / licenses-en.html / licenses/ | License details, including third-party materials |
| THIRD_PARTY_NOTICES.md | Bundled components, sources, and related notices |
| SHA256.txt | Executable checksum |

## License

The parts of the application owned by its author are licensed under MIT terms, allowing use, modification, and redistribution including commercial use. Retain the copyright and license notice and consult `LICENSE.txt` for the exact terms. KataGo, its models, DLLs, and other third-party materials are governed by their own terms.

## Development and bug reports

Source: https://github.com/hebaeba/GoKS

When reporting an issue, include the version, Windows environment, engine used, and steps to reproduce. Do not publish names, IP addresses, local paths, or tokens from logs, or game records you are not permitted to share.

Build using `.github/workflows/windows.yml` and `scripts/build-windows.ps1`. The `web/window-assets.json` manifest checks consistency of the independent windows. When updating source files, apply all files from the same revision together.
