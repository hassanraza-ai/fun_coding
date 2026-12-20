# Keyboard recordings

CodeRush uses [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) keyboard recordings from Freesound. The picker lists these six recordings in the order used in `switches.wav`.

| Sound | Recording | Contributor |
| --- | --- | --- |
| Rainy 75 | [Typing on a rainy 75](https://freesound.org/s/815614/) | Techrul |
| HHKB Topre | [Keyboard Typing 2 (HHKB, Topre)](https://freesound.org/s/546033/) | grcekh |
| Cherry MX Brown | [Mechanical Keyboard Cherry MX Brown](https://freesound.org/s/400167/) | majod |
| WhiteFox | [Keyboard Typing 10 (WhiteFox, Mechanical)](https://freesound.org/s/546167/) | grcekh |
| Technics | [Unidentified Technics keyboard](https://freesound.org/s/665075/) | zrrion |
| Buckling spring | [Typing on a keyboard](https://freesound.org/s/489423/) | SamsterBirdies |

To rebuild, save each high-quality MP3 preview as its numeric ID followed by `.mp3` in one directory. Run `python scripts/keypacks.py /path/to/directory` from the project root with FFmpeg, NumPy and SciPy installed.

The script filters background noise and identifies isolated keystrokes using the attack, decay and frequency balance. It selects 26 distinct strokes for each keyboard, fades the tails and balances levels. The output contains 156 mono clips at 24 kHz, each with 2,160 frames of audio and 240 frames of padding. The browser shuffles the 26 strokes of the chosen keyboard.

The Classic option and game cues use [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) under CC0. See the [project notes](../README.md#customize-the-arena).
