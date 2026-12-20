"""Build the additional typing references. See programs/languages/README.md."""

import collections
import importlib
import json
import re
import shutil
import sys
import textwrap
from pathlib import Path

from tree_sitter import Language, Parser

doocs, added, jsroot = map(Path, sys.argv[1:4])
dest = Path("programs/languages")
dest.mkdir(exist_ok=True)
bank = json.loads(
    Path("programs/bank.js").read_text().split(" = ", 1)[1].strip().strip(";")
)
ids = {v[0]: slug for slug, v in bank.items()}
lang = {
    "java": "Java",
    "ts": "TypeScript",
    "go": "Go",
    "cs": "C#",
    "c": "C",
    "rs": "Rust",
    "php": "PHP",
}
parsers = {}
for ext, name in zip(lang, ("java", "typescript", "go", "c_sharp", "c", "rust", "php")):
    mod = importlib.import_module("tree_sitter_" + name)
    parse = getattr(
        mod,
        {"ts": "language_typescript", "php": "language_php_only"}.get(ext, "language"),
    )
    parsers[ext] = Parser(Language(parse()))
norm = lambda text: re.sub("[^a-z0-9]", "", text.lower())
slugs = {norm(slug): n for n, slug in ids.items()}
sources = collections.defaultdict(list)
for folder in doocs.glob("solution/*/*"):
    if not folder.name[:4].isdigit() or int(folder.name[:4]) not in ids:
        continue
    for path in sorted(folder.glob("Solution*.*")):
        ext = path.suffix[1:]
        if ext in lang:
            sources[int(folder.name[:4]), ext].append(("doocs", path))
for ext, root, pattern in [
    ("c", "c", "leetcode-c-sol/*/*.c"),
    ("cs", "sag", "AlgoTest/LeetCode/*/*.cs"),
    ("php", "php", "src/main/php/g*/s*/Solution.php"),
    ("rs", "rs", "leetcode/src/*/*.rs"),
]:
    for path in sorted((added / root).glob(pattern)):
        if ext == "cs":
            n = slugs.get(norm(path.stem)) or slugs.get(norm(path.parent.name))
        else:
            m = re.match(
                r"^[_s]?(\d+)_", path.parent.name if ext == "php" else path.name
            )
            if not m:
                continue
            n = int(m[1])
        if n in ids:
            sources[n, ext].append((root, path))
for path in sorted((added / "halfrost" / "leetcode").glob("*/*.go")):
    if path.name.endswith("_test.go") or not path.parent.name[:4].isdigit():
        continue
    n = int(path.parent.name[:4])
    if n in ids:
        sources[n, "go"].append(("halfrost", path))


def clean(code, ext, origin):
    if ext == "rs":
        code = code.split("#[test]")[0].split("#[cfg(test)]")[0]
    if ext == "php":
        code = code.replace("<?php", "").replace("?>", "")
        code = re.sub(r"(?m)^(?:namespace |use leetcode).*", "", code)
    if ext == "cs" and origin == "sag":
        code = re.sub(r"(?m)^using .*;", "", code)
        code = re.sub(r"(?m)^namespace .*;", "", code)
        block = re.match(r"\s*namespace [^{]+\{(.*)\}\s*$", code, re.DOTALL)
        if block:
            code = textwrap.dedent(block[1])
        # Convert descriptive file-name wrappers to the short judge convention.
        wrapper = re.search(r"\bclass\s+(\w{27,})\b", code)
        if wrapper and not re.search(r"\bSolution\b", code):
            code = re.sub(r"\b" + re.escape(wrapper[1]) + r"\b", "Solution", code)
    code = re.sub(r"/\*.*?\*/", "", code, flags=re.DOTALL)
    code = re.sub(r"(?m)(^|\s+)//[^\n]*", "", code)
    code = code.replace("’", "'").replace("−", "-")
    lines = []
    for line in code.expandtabs(4).splitlines():
        if line.strip():
            space = len(line) - len(line.lstrip())
            lines.append(" " * (space // 2) + line.strip())
    return "\n".join(lines)


def ts_signature(n):
    path = next(jsroot.glob(f"solutions/{n:04d}-*.js"), None)
    if not path:
        return ""
    source = path.read_text()
    text = bank[ids[n]][5][1]
    patches = {
        264: [("function(n,", "function(n: number,")],
        306: [("num, group =", "num: string, group: number[] =")],
        397: [("function(n,", "function(n: number,")],
        535: [
            ("function(longUrl)", "function(longUrl: string)"),
            ("function(shortUrl)", "function(shortUrl: string)"),
        ],
        1585: [
            ("function(source, target)", "function(source: string, target: string)")
        ],
    }
    if n in patches:
        for a, b in patches[n]:
            text = text.replace(a, b)
        return text if text != bank[ids[n]][5][1] else ""
    types = {
        name: tp for tp, name in re.findall(r"@param\s+\{([^}]+)\}\s+(\w+)", source)
    }

    def typed(m):
        result = []
        for arg in m[2].split(","):
            name = arg.strip()
            if not name:
                continue
            tp = types.get(name)
            if tp and re.fullmatch(r"[a-zA-Z0-9_\[\]| ]+", tp):
                result.append(name + ": " + tp)
            else:
                result.append(name)
        return m[1] + "(" + ", ".join(result) + ")"

    annotated = re.sub(r"\b(function)\(([^()=]*)\)", typed, text)
    if annotated != text:
        return annotated
    return ""


def valid(code, ext):
    if (
        len(code) < 34
        or len(code) > 5600
        or not code.isascii()
        or len(code.splitlines()) < 3
    ):
        return False
    if (
        re.search(
            r"(?i)\b(?:TODO|unimplemented|Console\.WriteLine|TestMethod|Assert\.|main\s*\(|NotImplementedException|printf\s*\(|fopen\s*\(|include\s*<unistd|unsafe\s*\{)|https?://",
            code,
        )
        and "tinyurl.com" not in code
    ):
        return False
    if not re.search(
        r"\b(?:fn|func|function)\b|\)\s*(?:: [\w\[\]]+\s*)?(?:\{|=>)", code
    ):
        return False
    return not parsers[ext].parse((code + "\n").encode()).root_node.has_error


origin_index = {}
output = {}
overrides = (
    json.loads((dest / "originals.json").read_text())
    if (dest / "originals.json").exists()
    else {}
)
for ext, language in lang.items():
    result = {}
    origin_index[ext] = {}
    seen = set()
    for n in sorted(ids):
        candidates = sources[n, ext] + ([("typed", None)] if ext == "ts" else [])
        if str(n) in overrides.get(ext, {}):
            candidates.insert(0, ("original", None))
        for origin, path in candidates:
            if origin == "original":
                code = overrides[ext][str(n)]
            elif origin == "typed":
                code = ts_signature(n)
            else:
                code = clean(
                    path.read_text(encoding="utf-8-sig", errors="replace"), ext, origin
                )
            if not code or not valid(code, ext) or code in seen:
                if origin == "original":
                    raise ValueError((n, ext))
                continue
            result[n] = code
            seen.add(code)
            origin_index[ext][n] = origin
            break
    output[language] = result
    print(ext, len(result), collections.Counter(origin_index[ext].values()))
(dest / "sources.json").write_text(json.dumps(origin_index, indent=1) + "\n")
(dest / "extra.js").write_text(
    "// Reference text only. Credits, adaptations and licenses in README.md.\nexport const extra = {\n"
    + ",\n".join(
        json.dumps(l)
        + ":{\n"
        + ",\n".join(json.dumps(str(n)) + ":" + json.dumps(v) for n, v in d.items())
        + "\n}"
        for l, d in output.items()
    )
    + "\n};\n"
)
for name in ["doocs", "c", "sag", "php", "rs", "halfrost"]:
    shutil.copyfile(
        (doocs if name == "doocs" else added / name) / "LICENSE",
        dest / (name + "-LICENSE.txt"),
    )
