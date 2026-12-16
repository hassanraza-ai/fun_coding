# CodeRush

[Play on GitHub Pages](https://hassanraza-ai.github.io/fun_coding/)

A typing game built around 24 classic algorithm problems. Practice Python, JavaScript or C++ in a pixel-art arena. No account, build step or code execution is required.

## Play a round

1. Choose **Random mix**, a topic, or a specific problem from **Challenges**. Each problem has an example, a solution idea, complexity notes, typing fragments and a link to the full exercise on LeetCode.
2. Select a language, speed and round length (30, 60 or 120 seconds). Press **Enter** or **Start game**.
3. Type a snippet’s first character to lock on. Match case, punctuation and spaces. A mistake counts immediately. Type the right character to continue.
4. Press **Tab** or tap **Switch** to change targets. Your progress on each stays in place. **Esc** pauses play. Switching tabs also pauses the game.
5. Review your results and select a problem in the breakdown to practice it again.

Easy, Normal and Hard give each snippet 16, 11 and 7 seconds respectively. Up to three snippets can be on screen. Disable falling animation in Settings for stationary code with countdown bars.

## Scoring and reporting

- Clearing a snippet earns 10 points per character plus 5 points per preceding clear in the current streak, capped at 50 bonus points. A wrong key or an expired snippet resets the streak. Unfinished snippets at the buzzer carry no penalty.
- Accuracy is correct keys divided by attempted keys. Before locking on, a wrong key is attributed to the oldest snippet. The game stores the expected character and a count, never a log of the wrong characters typed.
- WPM is correct characters divided by five and by the number of minutes played. Five-second slices show pace, errors, clears and misses. Partial progress contributes to WPM.
- Reports show each topic, snippet, elapsed time, key count, errors, points, best streak and a recommended retry. **My stats** keeps the last 30 rounds on this browser and an all-time best score across modes. Clearing history removes both.

## Challenge bank

| Topic | Exercises |
| --- | --- |
| Arrays | Two Sum, Maximum Subarray, Product Except Self |
| Strings | Valid Anagram, Longest Common Prefix, Is Subsequence |
| Two pointers | Valid Palindrome, Move Zeroes, Container With Most Water |
| Binary search | Binary Search, Search Insert Position, Integer Square Root |
| Stacks | Valid Parentheses, Daily Temperatures, Min Stack |
| Trees | Maximum Depth, Invert Binary Tree, Inorder Traversal |
| Graphs | Number of Islands, Find Path in Graph, Course Schedule |
| Dynamic programming | Climbing Stairs, House Robber, Coin Change |

Prompts, examples and typing drills are independently written. Code fragments practice patterns from these problems and may use different variable names. They do not form complete programs. This project is independent of LeetCode.

## Privacy

Game history, settings and high scores stay in browser storage. The production page uses the same Google Analytics and Microsoft Clarity projects as the author's Gradient Academy and campus sites. A separate frame reports the canonical page to Google. Microsoft Clarity measures masked interactions for heatmaps and session replay, with text masking and its cookies disabled. Advertising features are off. There are no custom keystroke or score events. Analytics is disabled on localhost, on other hosts, when browser privacy signals request it, or when storage is unavailable.

Use **Privacy & analytics** in the live footer to see the current setting, opt out or allow analytics cookies. This preference is shared with other participating sites on hassanraza-ai.github.io. Clearing game history does not change it.

## Development and verification

Serve the repository root over HTTP with Python 3 and open the printed URL.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Run the game tests with Node 22.12 or newer. The optional UI test uses Python Playwright with Chromium, defaults to localhost and disables analytics. Set CHROMIUM to override the browser path and BASE_URL to check a deployment.

```sh
node --test tests/game.test.mjs
python tests/browser.py
```

- **challenges.js** holds the bank. Add an entry with a unique slug, problem notes and three pipe-separated sets of short ASCII fragments. Include at least five snippets with three distinct initial characters per language.
- **game.js** contains the timer, selection rules and scoring. It receives elapsed active seconds and has no browser dependencies.
- **app.js** renders play, library, settings and reports. **style.css** contains responsive layouts.
- **scripts/landscape.py** draws the original scenery with Python and Pillow. Run once normally and once with `--portrait` to regenerate both PNGs. The site uses pre-rendered assets.
- **analytics-consent.js** and **analytics.html** contain the production-only privacy controls and measurement setup.
- GitHub Pages serves the root of **gh-pages**. After testing a change on **main**, publish the same commit with `git push origin main:gh-pages`. Verify the Pages build, game start, final report and privacy controls after deploying.

Space Grotesk, Inter and JetBrains Mono are bundled locally via Fontsource. Interface icons use Lucide. See the included licenses in **assets**.
