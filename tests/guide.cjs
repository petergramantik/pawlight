const assert = require("node:assert/strict");
const fs = require("node:fs");
const { articles, chapters, words, refs } = require("node:vm").runInNewContext(
  fs.readFileSync(__dirname + "/../handbook.js", "utf8") + ";handbook",
);
const ids = new Set(articles.map((a) => a.id));
assert.equal(ids.size, articles.length);
assert.equal(new Set(articles.map((a) => a.title)).size, articles.length);
const diagnostics = articles.filter((a) => a.c === 10);
assert.ok(
  diagnostics.length >= 25 && articles.length >= 100 && words.length >= 60,
);
for (const a of articles) {
  assert.ok(
    chapters[a.c] && a.intro && a.avoid && a.steps.length >= 2 && a.refs.length,
    a.id,
  );
  if (a.related) assert.ok(ids.has(a.related), a.id);
  for (const ref of a.refs)
    assert.ok(refs[ref] && new URL(refs[ref][1]).protocol === "https:", ref);
}
for (const [term, translation, id] of words)
  assert.ok(term && translation && ids.has(id), term);
console.log(
  articles.length,
  "articles including",
  diagnostics.length,
  "diagnostics,",
  words.length,
  "terms,",
  Object.keys(refs).length,
  "sources",
);
