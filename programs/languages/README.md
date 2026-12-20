# Additional typing references

The [source index](sources.json) records the upstream source for each language and problem number in [extra.js](extra.js). The language keys are java, ts, go, cs, c, rs and php. These solutions are typing material. A coding judge may supply imports, helper types and method signatures. The game never evaluates them.

## Credits and licenses

- **doocs** — [Doocs, LeetCode solutions](https://github.com/doocs/leetcode/tree/45757124972dc2febe5fcdcd1e8bfa747b83b261/solution). These entries have been adapted for typing practice. They remain available under [Creative Commons Attribution-ShareAlike 4.0 International](https://creativecommons.org/licenses/by-sa/4.0/). See the [license text](doocs-LICENSE.txt). The source directory starts with the problem number. The generator selects the first suitable solution file in filename order.
- **c** — [kenjin, Awesome LC C Cracker](https://github.com/kenjin/Awesome-LC-C-Cracker/tree/a7a0aa15299e98bba8a9ba96dcbe43172a41c614/leetcode-c-sol). [MIT license](c-LICENSE.txt).
- **sag** — [Mateusz Kopij, Algo-DataStructures](https://github.com/sagasu/Algo-DataStructures/tree/41ac0946e68ee79545b542752ee0450791170857/AlgoTest/LeetCode). [MIT license](sag-LICENSE.txt).
- **php** — [Valentyn Kolesnikov, LeetCode-in-Php](https://github.com/LeetCode-in-Php/LeetCode-in-Php/tree/7e99e0141e209b367bc6a7dc17554a6cc5d6f6e2/src/main/php). [MIT license](php-LICENSE.txt).
- **rs** — [Yinchu Xia, rustgym](https://github.com/warycat/rustgym/tree/1b6f7d28aaa3cbbc7fca5d2ad2ab2a867391093e/leetcode/src). [MIT license](rs-LICENSE.txt).
- **halfrost** — [halfrost, LeetCode-Go](https://github.com/halfrost/LeetCode-Go/tree/1dde49c8ab37a08f21a4fb249d7bd90af4a9c58e/leetcode). [MIT license](halfrost-LICENSE.txt).
- **typed** — TypeScript adaptations of [Josh Crozier’s JavaScript solutions](https://github.com/JoshCrozier/leetcode-javascript/tree/399017ccbed8f4c7c1b10cb173336f670c8c25e1/solutions). Parameter type annotations come from JSDoc and manual edits. [MIT license](../Josh-Crozier-MIT.txt).
- **original** — [Additional CodeRush solutions](originals.json) for roadmap and catalog gaps.

Changes include selecting the solution code, removing comments, test code and some file-level boilerplate, shortening long C# wrapper names, normalizing punctuation and indentation, and converting the results to JavaScript string data.

## Rebuild

Start with [the original bank](../README.md). Check out Doocs and Josh Crozier separately at the linked revisions. Place the other five repositories in a directory under the short names `c`, `sag`, `php`, `rs` and `halfrost`. Run these commands from the project root in a Python environment.

```sh
python -m pip install tree-sitter==0.27.0 tree-sitter-java==0.23.5 tree-sitter-typescript==0.23.2 tree-sitter-go==0.25.0 tree-sitter-c-sharp==0.23.5 tree-sitter-c==0.24.2 tree-sitter-rust==0.24.2 tree-sitter-php==0.24.1
python scripts/languages.py /path/to/doocs/leetcode /path/to/other-repos /path/to/leetcode-javascript
node --test tests/game.test.mjs
```

The generator checks syntax with Tree-sitter. The game tests check topic and roadmap availability, source positions, word boundaries and playability. These checks do not measure whether a judge would accept a solution.
