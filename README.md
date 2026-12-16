# CodeRush

[Play on GitHub Pages](https://hassanraza-ai.github.io/fun_coding/)

A typing game built around 100 classic algorithm problems. Practice Python, JavaScript or C++ in a pixel-art arena. No account, build step or code execution is required.

## Play a round

1. Choose **Random mix**, a topic, or a specific problem from **Challenges**. Each problem has an example, a solution idea, complexity notes, typing fragments and a link to the full exercise on LeetCode.
2. Pick a game mode, language, speed and round length (30, 60 or 120 seconds). Press **Enter** or **Start game**.
3. Type a snippet’s first character to lock on. Match case, punctuation and spaces. A mistake counts immediately. Type the right character to continue.
4. Click a live snippet, press **Tab** or tap **Switch** to change targets. Your progress on each stays in place. **Esc** pauses play. Switching tabs also pauses the game.
5. Review your results and select a problem in the breakdown to practice it again.

Easy, Normal and Hard set base timers of 16, 11 and 7 seconds respectively. Up to three snippets can be on screen. Use the fullscreen button in the header for a larger arena. A larger in-page view is used if the browser cannot enter fullscreen.

## Customize the arena

Choose **Remix** on the play screen to cycle through these three mechanics during a single round. Each one is also available separately.

- **Pulse** presents one target in a countdown ring. Each correct key restores a quarter second, capped at 65% of the base timer.
- **Volley** fans out three targets with one shared clock set to 160% of the base timer. Clear them in any order.
- **Relay** previews the next snippet while you type the center card. Three cards appear in sequence, each with 80% of the base timer. Preview time does not count against the next card.
- Clearing all three snippets in a Volley or Relay earns a 50-point bonus on the third clear.

Four classic modes use the full base timer per snippet. Try **Rain** (falling), **Drift** (side-to-side descent), **Rise** (ascending) and **Portals** (fixed locations). Turn motion off for stationary targets with timing bars. You can also switch scenes, set code size, change highlighting, disable spark effects, adjust audio volume and mute typing or all sounds.

Button presses and correct keystrokes share the same shuffled set of 26 short mechanical clicks, each with a consistent key-down sound and a different accent. Wrong keys play a distinct bleep. Muting typing alone leaves error feedback on. Six more cues cover clears, errors, misses and the end of a round. All sounds come from [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds), released under CC0. The WAVs were sourced from [Calinou's conversion](https://github.com/Calinou/kenney-interface-sounds/tree/4596a49eaf5a533948d49a47467f606bcdea70ff). Run scripts/audio.py with that checkout as its argument and FFmpeg installed to rebuild the normalized mono WAV and sprite index.

## Progression

**Challenges** opens a map of 16 topics. Follow suggested connections or choose any node. **All 100** includes 41 beginner, 45 intermediate and 14 advanced problems. Difficulty and typing speed are independent. Search by title or filter by topic, difficulty and progress. **Pick one** chooses among matching problems.

- Clear 1, 3 or every distinct snippet of one problem in a single language to earn 1, 2 or 3 stars. The highest rating across languages counts toward the 300-star map.
- Each clear grants 5 XP, plus 5 for an error-free clear and 15 the first time that snippet is cleared for that problem and language. Each level costs 250 XP.
- Progress is awarded at round end. Restarting or quitting discards the round.

## Scoring and reporting

- Clearing a snippet earns 10 points per character plus 5 points per preceding clear in the current streak, capped at 50 bonus points. A wrong key or an expired snippet resets the streak. Unfinished snippets at the buzzer carry no penalty.
- Accuracy is correct keys divided by attempted keys. Before locking on, a wrong key is attributed to the oldest snippet. The game stores the expected character and a count, never a log of the wrong characters typed.
- WPM is correct characters divided by five and by the number of minutes played. Five-second slices show pace, errors, clears and misses. Partial progress contributes to WPM.
- Reports show each topic, snippet, elapsed time, key count, errors, points, best streak and a recommended retry. The timing section measures from appearance, including any time spent on other targets. Previous-round comparisons match the topic or problem, language, speed, game mode and duration.
- **My stats** shows totals, language breakdowns, most frequently missed keys and problems to practice. Expand a topic to see each problem. Clear rate counts clears divided by clears plus timeouts. Error-free rate measures clean clears among all clears.
- Totals persist beyond the 30 detailed recent reports in this browser. Existing players start with the available saved rounds and retain their all-time record. Earlier discarded rounds cannot be reconstructed. Clearing history removes reports, XP, stars and totals.

## Challenge bank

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
python tests/upgrade.py
python tests/remix.py
```

- **challenges.js** and **more.js** hold the bank. The final entry field in more.js is the 1-based problem tier. Keep snippet indices stable for saved stars. Add an entry with a unique slug, problem notes and three pipe-separated sets of short ASCII fragments. Include at least five snippets with three distinct initial characters per language.
- **game.js** contains the timer, selection rules and scoring. It receives elapsed active seconds and has no browser dependencies.
- **app.js** renders play, library, settings and reports. **style.css** and **upgrade.css** contain responsive layouts. **progress.js** calculates analytics and mastery locally. **effects.js** handles audio and particles.
- **scripts/landscape.py** draws the original scenery with Python and Pillow. Run once normally and once with `--portrait` to regenerate both PNGs. The site uses pre-rendered assets.
- **analytics-consent.js** and **analytics.html** contain the production-only privacy controls and measurement setup.
- GitHub Pages serves the root of **gh-pages**. After testing a change on **main**, publish the same commit with `git push origin main:gh-pages`. Verify the Pages build, game start, final report and privacy controls after deploying.

Space Grotesk, Inter and JetBrains Mono are bundled locally via Fontsource. Interface icons use Lucide. See the included licenses in **assets**.
