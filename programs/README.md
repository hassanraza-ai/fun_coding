# CodeRush program sources

The solution files in bank.js are typing references adapted from the following MIT-licensed repositories. Both original license notices are included alongside the data.

- Python and C++ from [Peng-Yu Chen, LeetCode](https://github.com/walkccc/LeetCode/tree/9b85aa15e086d0b5dc1ead7184bca547942e6ff6/solutions). See [license](Peng-Yu-Chen-MIT.txt).
- JavaScript from [Josh Crozier, leetcode-javascript](https://github.com/JoshCrozier/leetcode-javascript/tree/399017ccbed8f4c7c1b10cb173336f670c8c25e1/solutions). See [license](Josh-Crozier-MIT.txt).
- CodeRush supplies four Python solutions (778, 994, 1192, 1851), cleans comments and whitespace, and corrects entries 66 and 348. The original 100 topic assignments are in original.json. The remaining topic labels use factual tags from [the company problem lists](https://github.com/liquidslr/leetcode-company-wise-problems/tree/2b71796266751b4736a7ef180efb6847879166ee) and identifiers from the solution repositories.

For a given LeetCode problem number, find the matching directory in the first repository or the zero-padded number and slug in the second. These are solution classes and functions for a judge environment. Some require standard imports, node types, APIs or other scaffolding supplied by the judge. The game never executes this source or sends player code to a judge.

To regenerate, check out the two pinned solution repositories. Copy the six corresponding company files named 5. All.csv into a directory as Google.csv, Amazon.csv, Microsoft.csv, Meta.csv, Apple.csv and Bloomberg.csv from the pinned metadata repository. From the game root run `python scripts/programs.py PATH_TO_WALKCCC PATH_TO_CROZIER PATH_TO_CSV_DIRECTORY` with Node and Python 3.12 available.

For Java, TypeScript, Go, C#, C, Rust and PHP, see the [additional reference collection, source index and licenses](languages/README.md). These include adapted Doocs entries under CC BY-SA 4.0.
