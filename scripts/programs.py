"""Regenerate the code bank from pinned, MIT-licensed checkouts. See programs/README.md."""

import ast, csv, json, re, sys, collections, subprocess
from pathlib import Path

walk, crozier, csv_dir = map(Path, sys.argv[1:4])
out = Path("programs")
original = json.loads((out / "original.json").read_text())
meta = {
    "intervals-between-identical-elements": ["Array", "Hash Table", "Prefix Sum"],
    "minimize-connected-groups-by-inserting-interval": [
        "Sorting",
        "Two Pointers",
        "Intervals",
    ],
}
for company in ["Google", "Amazon", "Microsoft", "Meta", "Apple", "Bloomberg"]:
    with (csv_dir / (company + ".csv")).open() as f:
        for row in csv.DictReader(f):
            slug = row["Link"].strip("/").split("/")[-1]
            if row.get("Topics"):
                meta.setdefault(slug, row["Topics"].split(", "))
folders = {
    int(p.name.split(".")[0]): p
    for p in (walk / "solutions").iterdir()
    if p.name[0].isdigit()
}
jsFiles = {
    p.name[5:-3]: p
    for p in (crozier / "solutions").glob("*.js")
    if p.name[:4].isdigit()
}
titles = {
    int(n): [t, d]
    for n, t, d in re.findall(
        r"^(\d+)\|\[(.*?)\]\(.*?\)\|(Easy|Medium|Hard)\|",
        (crozier / "README.md").read_text(),
        re.M,
    )
}
topics = {
    "Linked lists": ["Linked List", "Doubly-Linked List"],
    "Advanced graphs": [
        "Shortest Path",
        "Minimum Spanning Tree",
        "Union Find",
        "Topological Sort",
        "Biconnected Component",
        "Strongly Connected Component",
    ],
    "Trees": ["Binary Tree", "Tree", "Binary Search Tree", "Trie"],
    "Graphs": ["Graph", "Depth-First Search", "Breadth-First Search"],
    "Intervals": ["Line Sweep", "Segment Tree", "Binary Indexed Tree", "Ordered Set"],
    "Backtracking": ["Backtracking"],
    "Heaps": ["Heap (Priority Queue)"],
    "Sliding window": ["Sliding Window"],
    "Stacks": ["Stack", "Monotonic Stack", "Queue", "Monotonic Queue"],
    "Binary search": ["Binary Search"],
    "Two pointers": ["Two Pointers"],
    "Dynamic programming": ["Dynamic Programming"],
    "Greedy": ["Greedy"],
    "Math & bits": ["Math", "Bit Manipulation", "Number Theory", "Geometry"],
    "Strings": ["String", "String Matching"],
    "Arrays": ["Array", "Hash Table", "Sorting", "Matrix", "Prefix Sum"],
}


def classify(tags, slug):
    if re.search(
        r"interval|calendar|meeting-room|range-addition|rectangle-area|skyline|employee-free-time",
        slug,
    ):
        return "Intervals"
    return next(
        (k for k, values in topics.items() if any(v in tags for v in values)), None
    )


def clean(text, ext):
    # Remove external problem text, documentation, comments and unused blank lines.
    if ext != "py":
        text = re.sub(r"/\*.*?\*/", "", text, flags=re.S)
    lines = []
    for line in text.expandtabs(2).splitlines():
        if ext == "py":
            if line.lstrip().startswith("#"):
                continue
            line = re.split(r"\s{2,}# ", line)[0]
        else:
            if line.lstrip().startswith("//"):
                continue
            line = re.split(r"\s+// ", line)[0]
        if line.strip():
            lines.append(line.rstrip())
    return "\n".join(lines)


def solution(n, ext):
    path = folders[n] / f"{n}.{ext}"
    if not path.exists():
        path = folders[n] / f"{n}-2.{ext}"
    if path.exists():
        return clean(path.read_text(), ext)
    if ext == "py" and n in extra:
        return extra[n]
    return ""


extra = {}
extra[994] = """class Solution:
  def orangesRotting(self, grid):
    q = deque()
    fresh = minutes = 0
    for i, row in enumerate(grid):
      for j, value in enumerate(row):
        if value == 2:
          q.append((i, j, 0))
        fresh += value == 1
    while q:
      r, c, minutes = q.popleft()
      for x, y in ((r-1,c), (r+1,c), (r,c-1), (r,c+1)):
        if 0 <= x < len(grid) and 0 <= y < len(grid[0]) and grid[x][y] == 1:
          grid[x][y] = 2
          fresh -= 1
          q.append((x, y, minutes + 1))
    return -1 if fresh else minutes"""
extra[1851] = """class Solution:
  def minInterval(self, intervals, queries):
    intervals.sort(reverse=True)
    answers = {}
    candidates = []
    for x in sorted(queries):
      while intervals and intervals[-1][0] <= x:
        left, right = intervals.pop()
        heappush(candidates, (right - left + 1, right))
      while candidates and candidates[0][1] < x:
        heappop(candidates)
      answers[x] = candidates[0][0] if candidates else -1
    return [answers[x] for x in queries]"""
extra[778] = """class Solution:
  def swimInWater(self, grid):
    n = len(grid)
    q = [(grid[0][0], 0, 0)]
    visited = set()
    while q:
      level, r, c = heappop(q)
      if (r, c) in visited:
        continue
      if r == c == n - 1:
        return level
      visited.add((r, c))
      for x, y in ((r-1,c), (r+1,c), (r,c-1), (r,c+1)):
        if 0 <= x < n and 0 <= y < n:
          heappush(q, (max(level, grid[x][y]), x, y))"""
extra[1192] = """class Solution:
  def criticalConnections(self, n, connections):
    graph = [[] for _ in range(n)]
    for a, b in connections:
      graph[a].append(b)
      graph[b].append(a)
    depth = [-1] * n
    bridges = []
    def visit(u, parent, d):
      depth[u] = low = d
      for v in graph[u]:
        if v == parent:
          continue
        if depth[v] == -1:
          back = visit(v, u, d + 1)
          if back > d:
            bridges.append([u, v])
          low = min(low, back)
        else:
          low = min(low, depth[v])
      return low
    visit(0, -1, 0)
    return bridges"""

eligible = {}
for slug, path in sorted(jsFiles.items(), key=lambda pair: pair[1].name):
    n = int(path.name[:4])
    if n not in folders or n not in titles:
        continue
    title, difficulty = titles[n]
    tags = meta.get(slug, [])
    category = original.get(slug) or classify(tags, slug)
    if not category:
        continue
    py = solution(n, "py")
    cpp = solution(n, "cpp")
    js = clean(path.read_text(), "js")
    if n == 157:
        continue  # Same implementation as 158
    if n == 66:
        js = js.split("\nvar plusOne =")[0].replace("if (digits[i])", "if (i >= 0)")
    if n == 348:
        cpp = cpp.replace("int std::move(", "int move(")
    code = [py, js, cpp]
    if not all(code):
        continue
    if slug not in original and (
        max(map(len, code)) > 2000
        or max(x.count("\n") for x in code) > 48
        or js.count("var " + js.split(" ")[1] + " = function") > 1
    ):
        continue
    if not all(x.isascii() and x.isprintable() for s in code for x in s.splitlines()):
        if slug in original:
            print("encoding", slug)
        continue
    try:
        ast.parse(py)
    except SyntaxError:
        continue
    if not re.search(r"\b(def|class) ", py) or not re.search(r"(class |struct )", cpp):
        continue
    if not re.search("function|=>|class ", js):
        continue
    eligible[slug] = [
        n,
        category,
        title,
        ["Easy", "Medium", "Hard"].index(difficulty),
        tags,
        code,
    ]
print("Before filtering", len(eligible))
invalid = json.loads(
    subprocess.run(
        [
            "node",
            "-e",
            """let data=JSON.parse(require('fs').readFileSync(0,'utf8'));
console.log(JSON.stringify(Object.keys(data).filter(key=>{try{new (require('vm').Script)(data[key][5][1]);return false;}catch{return true}})))""",
        ],
        input=json.dumps(eligible),
        text=True,
        capture_output=True,
        check=True,
    ).stdout
)
for slug in invalid:
    del eligible[slug]
print("Missing", original.keys() - eligible.keys())
assert original.keys() <= eligible.keys()
selected = list(original)
buckets = collections.defaultdict(list)
for slug, (n, category, title, diff, tags, sources) in eligible.items():
    if slug not in original:
        buckets[category].append(slug)
print("Available", {k: len(v) for k, v in buckets.items()})
while len(selected) < 1000:
    assert any(buckets.values())
    for group in topics:
        if buckets[group]:
            selected.append(buckets[group].pop(0))
        if len(selected) == 1000:
            break
bank = {k: eligible[k] for k in selected}
print(
    "Totals",
    collections.Counter(r[1] for r in bank.values()),
    collections.Counter(r[3] for r in bank.values()),
)
print("Programs", [len({r[5][i] for r in bank.values()}) for i in range(3)])
(out / "bank.js").write_text(
    "// Solution sources and MIT licenses in programs/README.md\nexport const bank = {\n"
    + ",\n".join(
        json.dumps(k) + ":" + json.dumps(v, separators=(",", ":"))
        for k, v in bank.items()
    )
    + "\n};\n"
)
