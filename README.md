# CodeRush

[Play on GitHub Pages](https://hassanraza-ai.github.io/fun_coding/)

A typing game built around 1,000 algorithm problems. Practice ten programming languages in seven themed arenas. No account, build step or code execution is required.

## Play a timed session

1. Choose **Random** to shuffle all problems or limit the selection to a topic. **Roadmap** offers six guided sequences. To repeat just one program, choose **Challenges** and open its practice drill.
2. Pick a language, speed and game mode. Open the clock menu for eight presets or enter minutes and seconds from 00:10 to 60:00. **Apply** saves the duration. **Start now** begins immediately. You can also use the quick times on the home screen, then press **Enter** or **Start game**.
3. Type the code exactly, including case, punctuation and spaces. Mistakes count immediately and leave your place unchanged. When several targets are live, click one, press **Tab** or tap **Switch** to change targets without losing progress.
4. Watch the editor fill in the program. Long lines arrive in shorter parts. The editor supplies indentation and structural braces. When a target expires, the editor writes the missed code in place and moves on. Red underlines and an × in the gutter mark the auto-filled code. Use **Next missed block** in Files to jump between misses. **Files** pauses the session and lets you review the code. **Esc** pauses play, as does switching tabs.
5. Completing a program brings up the next one automatically. **Next** skips a program. The session countdown runs across all programs and ends with a report and file viewer. **Reset** discards this session and starts over with the same problem order and a full clock. Past results stay saved.

Random sessions shuffle without replacement. A guided session follows the selected route, then loops when the list runs out. Each completed session saves fully typed roadmap problems for that language in this browser. The next session starts with unfinished problems, followed by ones you already finished. Partial files remain available in recent reports.

| Roadmap | Focus |
| --- | --- |
| First steps | Short loops, strings and arrays |
| Interview essentials | Hashing through dynamic programming |
| Search & windows | Search ranges and sliding windows |
| Trees & graphs | Traversals, shortest paths and bridges |
| Dynamic programming | Recurrences through two-dimensional tables |
| Expert circuit | Advanced data structures, optimization and graphs |

Easy, Normal and Hard set base timers of 16, 11 and 7 seconds respectively. Up to three snippets can be on screen. Use the fullscreen button in the header for a larger arena. A larger in-page view is used if the browser cannot enter fullscreen.

## Customize the arena

Choose **Remix** on the play screen to cycle through these ten mechanics during a single round. Each one is also available separately.

- **Mosaic** keeps each identifier whole on one of up to three shuffled tiles. The full prompt stays visible and typed characters turn green. Type the tiles in any order. Each one fills its section of the original code. Choose a tile by its first key, tap or Tab. A dot in a tile represents a space. One deadline covers the whole puzzle.
- **Memory** shows the text for the first 32% of the block timer. After that the prompt closes. Use **Reveal** or Tab to see the text again. Finishing without a mistake or a reveal earns 40 extra points.
- **Race** puts you in the turquoise car. Each correct key advances it against an orange car set to your target WPM. Beat or match the pace for 30 extra points. If the other car crosses first, you can still finish for normal points before the block expires.
- **Boss** gives you a guardian with 45 health. Each character deals one damage, every fourth adds two, and each error costs three damage. Only a cleared block commits damage. Defeating a guardian pays 100 points and increases the next guardian’s health up to 70.
- **Pulse** presents one target in a countdown ring. Each correct key restores a quarter second, capped at 65% of the base timer.
- **Orbit** starts with 70% of the base time. Every four consecutive correct keys on a target restore up to 1.5 seconds, capped at the full ring.
- **Shield** starts with one charge. A timeout spends a charge for a fresh ring while keeping typed characters. Each error-free clear earns one charge, up to two. Each ring lasts 65% of the base time.
- **Surge** gives the full base time. Clearing a target within the first half of the countdown doubles the character points.
- **Volley** fans out three targets with one shared clock set to 160% of the base timer. Clear them in any order.
- **Relay** previews the next snippet while you type the center card. Three cards appear in sequence, each with 80% of the base timer. Preview time does not count against the next card.
- Clearing all three snippets in a Volley or Relay earns a 50-point bonus on the third clear.

Four classic modes use the full base timer per snippet. Try **Rain** (falling), **Drift** (side-to-side descent), **Rise** (ascending) and **Portals** (fixed locations). Turn motion off for stationary targets with timing bars. You can also switch scenes, set code size, change highlighting, disable spark effects, adjust audio volume and mute typing or all sounds.

Use the **headphones** in the header or **Settings → Click sound** to compare seven sound sets. The play button previews three strokes without switching. Choose a row to save it on this device. **Rainy 75** is the default. Button presses and correct keystrokes draw from the same shuffled set of 26 clicks. [Recording credits and rebuild instructions](assets/switches-CREDITS.md) cover the six sampled keyboards.

Wrong keys play a distinct bleep. Muting typing alone leaves error feedback on. Six more cues cover clears, errors, misses and the end of a round. The Classic set and these game cues come from [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds), released under CC0. The WAVs were sourced from [Calinou's conversion](https://github.com/Calinou/kenney-interface-sounds/tree/4596a49eaf5a533948d49a47467f606bcdea70ff). Run scripts/audio.py with that checkout as its argument and FFmpeg installed to rebuild the normalized mono WAV and sprite index.

Choose the mountain button on Play to preview themes. **Summit** uses an alpine lake with a light paper interface, **Reef** has drifting jellyfish and bubbles, and **Terminal** uses a green wireframe skyline. All three scenes are original animated SVGs. Sunset, Moonlight, Jade and Arcade retain the classic pixel art. Each theme works with every game.

## Train

The ten additions below address everyday practice, targeted feedback and accessible play. The linked sources informed the feature choices. The specific timing, goals, bonuses and review schedule are CodeRush design choices.

| Feature | How to use it | Design reference |
| --- | --- | --- |
| Daily challenge | Play one shared problem per local date. Complete the file with no auto-fills to earn the check. | [LeetCode daily challenge](https://leetcode.com/discuss/post/655704/) |
| Saved playlist | Save problems from their details, then play the collection in shuffled order. | [LeetCode My List](https://support.leetcode.com/hc/en-us/articles/360013577094-How-to-use-My-List) |
| Mistake retries | Retry the exact missed or mistyped blocks from a report. Train also offers the latest set for your language. | [Monkeytype practice feedback](https://github.com/monkeytypegame/monkeytype/discussions/8200) |
| Spaced review | Misses and mistakes enter a language-specific queue. A clean practice attempt schedules a review in 1, then 3, then 7 days. A fourth clean review retires the block. Errors reset it. | [Anki review scheduling](https://docs.ankiweb.net/manual/studying) |
| Key accuracy map | Check individual characters, including shifted symbols, with percentages and attempt counts. | [Keybr per-key feedback](https://github.com/aradzie/keybr.com/blob/master/README.md) |
| Weak key drills | Select one key or train up to three frequent errors in a set of real code samples. | [Typing.com problem keys](https://support.typing.com/en/articles/13786241) |
| Pace target | Set a goal from 5 to 250 WPM. Compare the live meter, Race opponent and final pace report with your goal. | [Monkeytype pace controls](https://dev.monkeytype.com/settings) |
| Daily goal and streak calendar | Choose a target of 1 to 180 minutes. Finished timed sessions with at least one correct key count toward practice time and consecutive days. | [Typing.com daily goals](https://support.typing.com/en/articles/9051073) |
| Achievements | Track nine milestones, including mastery, consistency and boss victories. | [Typing.com achievements](https://support.typing.com/en/articles/9047233) |
| Untimed study | Open any challenge or the timer menu to practice a full program without either countdown. These drills update reviews separately from scores and XP. | [W3C timing guidance](https://www.w3.org/WAI/WCAG21/Understanding/timing-adjustable.html) |

## Progression

**Challenges** opens a map of 16 topics. Follow suggested connections or choose any node. **All 1,000** includes 209 beginner, 616 intermediate and 175 advanced problems. Difficulty and typing speed are independent. Search by title or filter by topic, difficulty and progress. **Pick one** chooses among matching problems.

- Clear 1, 3 or every target position of one problem in a single language to earn 1, 2 or 3 stars. The highest rating across languages counts toward the 3,000-star map.
- Each clear grants 5 XP, plus 5 for an error-free clear and 15 the first time that snippet is cleared for that problem and language. Each level costs 250 XP.
- Progress is awarded at round end. Restarting or quitting discards the round.

## Scoring and reporting

- Auto-filled blocks earn zero points, XP and stars. An assisted file advances the session but does not count as solved for daily or roadmap progress. Keys actually typed before expiry still contribute to accuracy and WPM. Blocks whose own deadline has not arrived when the session ends remain unfinished. Shield consumes a spare charge before counting a timeout.
- Clearing a snippet earns 10 points per character plus 5 points per preceding clear in the current streak, capped at 50 bonus points. A wrong key or an expired snippet resets the streak. Unfinished snippets at the buzzer carry no penalty.
- Accuracy is correct keys divided by attempted keys. Before locking on, a wrong key is attributed to the oldest snippet. The game stores the expected character and a count, never a log of the wrong characters typed.
- WPM is correct characters divided by five and by the number of minutes played. Pace charts use five-second intervals through two minutes and up to 24 longer intervals for longer sessions. Partial progress contributes to WPM.
- Reports show each topic, snippet, elapsed time, key count, errors, points, best streak and a recommended retry. The timing section measures from appearance, including any time spent on other targets. Previous-round comparisons match the topic or problem, language, speed, game mode and duration.
- **My stats** shows totals, language breakdowns, most frequently missed keys and problems to practice. Expand a topic to see each problem. Clear rate counts clears divided by clears plus timeouts. Error-free rate measures clean clears among all clears.
- Totals persist beyond the latest detailed reports in this browser. The game saves up to 30 reports, trimming older ones when long sessions need more space. Existing players start with the available saved rounds and retain their all-time record. Earlier discarded rounds cannot be reconstructed. Clearing history removes reports, XP, stars and totals.

## Challenge bank

The language choices follow the [2026 Stack Overflow Developer Survey](https://survey.stackoverflow.co/2026/technology/data/languages) for general-purpose languages used in algorithm exercises, excluding markup, SQL and shell languages. Every language covers all six roadmaps and 16 topics.

| Language | Playable problems |
| --- | ---: |
| Python, JavaScript, C++, Java and TypeScript | 1,000 each |
| Go | 985 |
| Rust | 888 |
| C# | 541 |
| C | 487 |
| PHP | 162 |

The language menu shows these counts. Random sessions, the challenge list, the map and saved sessions use problems with a solution in your chosen language. Saved problems in other languages stay on your shelf. Daily challenges work across all ten languages.

See [program sources and licenses](programs/README.md) and the [additional references and CC BY-SA 4.0 credits](programs/languages/README.md). The code is designed for a judge environment and may reference provided types, libraries and helper APIs. CodeRush checks typing only.

The original 100 drills below also include hand-written examples and complexity notes. Their previous stars still count.

| Topic | Exercises |
| --- | --- |
| Arrays | Two Sum, Contains Duplicate, Running Sum, Maximum Subarray, Product Except Self, Group Anagrams |
| Strings | Valid Anagram, Longest Common Prefix, Is Subsequence, Length of Last Word, First Unique Character, Decode String |
| Math & bits | Single Number, Number of 1 Bits, Power of Two, Plus One, Counting Bits, Fast Power, Happy Number |
| Two pointers | Valid Palindrome, Move Zeroes, Reverse String, Remove Duplicates, Container With Most Water, 3Sum |
| Binary search | Binary Search, Search Insert Position, Integer Square Root, Find Peak Element, Minimum in Rotated Array, Split Array Largest Sum |
| Stacks | Valid Parentheses, Baseball Game, Daily Temperatures, Min Stack, Reverse Polish Notation, Largest Histogram Rectangle |
| Linked lists | Reverse Linked List, Middle of the List, Linked List Cycle, Merge Sorted Lists, Remove Nth From End, Reverse Nodes in k-Group |
| Sliding window | Maximum Average, Nearby Duplicate, Longest Unique Substring, Minimum Size Subarray, Character Replacement, Minimum Window |
| Intervals | Summary Ranges, Merge Intervals, Insert Interval, Non-overlapping Intervals, Burst Balloons with Arrows, Smallest Covering Interval |
| Greedy | Stock Profit, Assign Cookies, Lemonade Change, Jump Game, Jump Game II, Gas Station, Candy |
| Trees | Maximum Depth, Invert Binary Tree, Inorder Traversal, Same Tree, Validate BST, Maximum Path Sum |
| Backtracking | Binary Watch, Subsets, Permutations, Combination Sum, Generate Parentheses, Word Search, N-Queens |
| Heaps | Last Stone Weight, Kth Largest Element, Top K Frequent, Closest Points, Merge k Lists, Median from Stream |
| Graphs | Find Path in Graph, Flood Fill, Number of Islands, Course Schedule, Rotting Oranges, Is Graph Bipartite? |
| Dynamic programming | Climbing Stairs, Fibonacci Number, House Robber, Coin Change, Longest Increasing Subsequence, Edit Distance |
| Advanced graphs | Redundant Connection, Network Delay, Cheapest Flights, Connect All Points, Word Ladder, Swim in Rising Water, Critical Connections |

CodeRush is independent of LeetCode.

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
python tests/upgrade.py
python tests/remix.py
python tests/session.py
python tests/training.py
python tests/languages.py
```

- **challenges.js** combines **programs/bank.js** and **programs/languages/extra.js** with the original examples and legacy snippets in **challenges.js** and **more.js**. Keep identifiers and source positions stable for saved stars and file review.
- **program.js** splits the source into typing targets, records their line and column, and defines the roadmap and timer presets.
- **game.js** contains the timer, selection rules and scoring. It receives elapsed active seconds and has no browser dependencies.
- **app.js** renders play, library, settings and reports. **style.css**, **upgrade.css** and **session.css** contain responsive layouts. **progress.js** calculates analytics and mastery locally. **effects.js** handles audio and particles.
- **arcade.js** and **arcade.css** render the four new games and their previews. **worlds.js** and **worlds.css** supply the animated SVG scenes. **training.js** handles review scheduling, keyboard statistics, lesson selection and badges. **training.css** styles the training room.
- **scripts/landscape.py** draws the original scenery with Python and Pillow. Run once normally and once with `--portrait` to regenerate both PNGs. The site uses pre-rendered assets.
- **analytics-consent.js** and **analytics.html** contain the production-only privacy controls and measurement setup.
- GitHub Pages serves the root of **gh-pages**. After testing a change on **main**, publish the same commit with `git push origin main:gh-pages`. Verify the Pages build, game start, final report and privacy controls after deploying.

Space Grotesk, Inter and JetBrains Mono are bundled locally via Fontsource. Interface icons use Lucide. See the included licenses in **assets**.
