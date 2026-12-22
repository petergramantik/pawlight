const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { catalog, recipe, seeds, part, plan, material, ratio, oil, gel } =
  vm.runInNewContext(
    fs.readFileSync(__dirname + "/../core.js", "utf8") +
      "\n;({catalog,recipe,seeds,part,plan,material,ratio,oil,gel})",
  );
const close = (x, y) => assert(Math.abs(x - y) < 1e-7, x + " != " + y);
const stock = structuredClone(seeds);
stock.forEach((m) => {
  m.qty = 1000;
  m.price = 100;
});
const calc = (r) => plan(r, stock);
assert.equal(catalog.length, 30);
for (const r of catalog) {
  const p = calc(r);
  assert.equal(p.errors.length, 0, r.title + " " + p.errors.join());
  close(
    p.a
      .filter(
        (x) => x.m.kind === "Vosk" || x.m.kind === "Gel" || x.m.kind === "Vůně",
      )
      .reduce((s, x) => s + x.q, 0),
    p.mass,
  );
}
const r = recipe("Test", 108, 4, 8);
let p = calc(r);
close(p.parts[0].base, 400);
close(p.parts[0].oilg, 32);
assert.equal(p.capacity, 10);
r.reserve = 5;
p = calc(r);
close(p.parts[0].base, 420);
close(p.a.find((x) => x.m.kind === "Knot").q, 4);
close(p.cost, 845.36);
r.parts[0].rate = 11;
assert(calc(r).errors.length);
r.parts[0].rate = 8;
const o = stock.find((m) => m.name === oil);
o.ifra = 7.5;
assert.equal(calc(r).errors.length, 0);
o.ifra = 7.3;
assert(calc(r).errors.length);
r.parts[0].oils = [ratio(oil, 50), ratio("Cedr", 50)];
assert.equal(calc(r).errors.length, 0);
r.parts[0].oils[0].pct = 40;
assert(calc(r).errors.length);
r.parts = [part("Gel", 100, gel, 3)];
assert(calc(r).errors.length);
r.parts = [part("A", 100), part("B", 50)];
stock.push(material("Odlitek růže", "Ozdoba", { weight: 8, qty: 4 }));
r.items = [{ name: "Odlitek růže", q: 2 }];
close(calc(r).mass, 166);
assert.equal(calc(r).capacity, 2);
console.log("OK: 30 recipes, stock, reserves, blends, IFRA, gel, decorations");
