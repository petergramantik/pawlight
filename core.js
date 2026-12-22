const cs = "https://www.candlescience.com/",
  gelDoc = "https://penreco.com/wp-content/uploads/2020/04/versagel_c.pdf";
const wax = "Golden Brands 464",
  pillar = "Vosk do forem",
  gel = "Versagel CLP",
  jar = "Sklenice na svíčky",
  wick = "Knot",
  oil = "Vonný olej",
  mold = "Silikonová forma";
const kinds = [
  "Vosk",
  "Gel",
  "Vůně",
  "Barvivo",
  "Přísada",
  "Nádoba",
  "Knot",
  "Forma",
  "Ozdoba",
  "Obal",
];
const unit = (m) => (kinds.indexOf(m.kind) >= 5 ? "ks" : "g");
const material = (name, kind, more = {}) => ({
  name,
  kind,
  qty: 0,
  price: 0,
  low: 0,
  ...more,
});
const seeds = [
  material("Versagel CHP", "Gel", {
    source: gelDoc,
    note: "Gel pro vybrané suspendované přísady. Používej jen materiály schválené výrobcem.",
  }),
  material(wax, "Vosk", {
    type: "Sójový",
    use: "Nádobová",
    melt: 45,
    add: 85,
    pour: 57.2,
    max: 10,
    cure: 14,
    source: cs + "wax/golden-brands-464-soy-wax/",
    note: "Údaje CandleScience pro nádobové svíčky. Pro čajové svíčky uvádí 6 %.",
  }),
  material(pillar, "Vosk", { use: "Forma" }),
  material("Včelí vosk", "Vosk"),
  material("Vosk na šlehání", "Vosk"),
  material(gel, "Gel", {
    source: gelDoc,
    note: "Penreco uvádí kapacitu 0–4 %. Ověř základ procent, kompatibilitu a postup.",
  }),
  material("Versagel CMP", "Gel", {
    source: gelDoc,
    note: "Penreco uvádí kapacitu 3–6 %. Ověř základ procent.",
  }),
  material("Versagel CC", "Gel", {
    source: gelDoc,
    note: "Pro zalévání vhodných nerozpustných objektů. Ověř konkrétní kombinaci.",
  }),
  material(jar, "Nádoba"),
  material(wick, "Knot"),
  material(mold, "Forma"),
  material(oil, "Vůně"),
];
const categories = [
  "Klasické",
  "Přírodní",
  "Gelové",
  "Vrstvené",
  "Dezertní",
  "Květinové",
  "Tvarované",
  "Dekorované",
  "Sezónní",
  "Vonné vosky",
];
const templates = [
  ["Jantarové ticho", 0, "Jantar", 180, "Jantarové sklo, hladký povrch."],
  [
    "Levandulový večer",
    0,
    "Levandule",
    160,
    "Jemný šeříkový odstín v čirém skle.",
  ],
  [
    "Broskvová zahrada",
    0,
    "Broskev",
    150,
    "Matná keramická nádoba určená pro svíčky.",
  ],
  [
    "Karamelové latté",
    4,
    "Karamel",
    100,
    "Nech základ ztuhnout, pak připrav světlou vrstvu a šlehanou část.",
    [55, 35],
  ],
  ["Mořská laguna", 2, "", 170, "Zvol modré barvivo výslovně vhodné pro gel."],
  [
    "Růže z vosku",
    5,
    "Růže",
    80,
    "Po úplném ztuhnutí uvolni nejdřív vnější okvětní lístky.",
  ],
  ["Pudrové srdce", 6, "", 95, "Zvaž první odlitek a uprav kapacitu formy."],
  [
    "Bublinková kostka",
    6,
    "",
    125,
    "Uvolňuj formu od rohů, dokud se neodkryjí všechny kuličky.",
  ],
  [
    "Medový sloupek",
    1,
    "",
    155,
    "Použij včelí vosk a ověř smrštění po vychladnutí.",
  ],
  ["Slonová kost", 6, "", 145, "Žebrovanou formu uvolňuj postupně po obvodu."],
  [
    "Meruňkový krém",
    3,
    "Meruňka",
    90,
    "Spodní část tónuj do meruňkova, vrchní nech přírodní.",
    [70],
  ],
  [
    "Les po dešti",
    3,
    "Cedr",
    60,
    "Od nejtmavší zelené přejdi ke světlé.",
    [60, 60],
  ],
  [
    "Vřesový soumrak",
    3,
    "",
    70,
    "Ve formě zkontroluj obrácené pořadí barev. Fialová, slézová, krémová.",
    [60, 55],
  ],
  ["Malinová pěna", 3, "Malina", 85, "Růžová vrstva a krémový vršek.", [85]],
  [
    "Písečné duny",
    3,
    "",
    75,
    "Použij formu pro sloupek a dvě intenzity pískové.",
    [65],
  ],
  [
    "Srdce ve skle",
    7,
    "",
    155,
    "Změř hmotnost srdíčka a ponech mu místo ve skle.",
    [12],
  ],
  [
    "Růžová louka",
    5,
    "Růže",
    160,
    "Připrav malé voskové růže v samostatné formě.",
    [18],
  ],
  [
    "Jahodový pohár",
    4,
    "Jahoda",
    130,
    "Vymodeluj jahody z vosku. Výrobek uchovej mimo dosah dětí.",
    [35, 15],
  ],
  [
    "Otisk tlapky",
    7,
    "",
    155,
    "Vytvoř kontrastní voskovou tlapku a zvaž ji před sestavením.",
    [14],
  ],
  [
    "Měsíční svit",
    7,
    "",
    145,
    "Připrav tenký voskový srpek a zkontroluj jeho stabilitu.",
    [9],
  ],
  [
    "Zlatý gel",
    2,
    "",
    180,
    "Pracuj s čirým gelem a doloženým barvivem pro gel.",
  ],
  [
    "Fialová mlha",
    2,
    "",
    150,
    "Zkontroluj čirost malého vzorku před celou dávkou.",
  ],
  ["Zimní stromek", 8, "", 110, "Uvolni špičku až po vychladnutí celé formy."],
  ["Podzimní dýně", 8, "", 135, "Před litím zkontroluj těsnost členité formy."],
  [
    "Vanilkové hvězdy",
    9,
    "Vanilka",
    12,
    "Bez knotu. Použij vosk určený do aromalamp.",
  ],
  [
    "Pomeranč a cedr",
    0,
    "Pomeranč",
    175,
    "Nejdřív posuď vůni na testovacím proužku.",
  ],
  ["Bavlněné ráno", 0, "Čistá bavlna", 175, "Ponech přirozený odstín vosku."],
  [
    "Medová louka",
    1,
    "",
    120,
    "Otestuj přírodní vůni samotného včelího vosku.",
  ],
  [
    "Vanilková mlha",
    3,
    "Vanilka",
    115,
    "Spodní vrstvu připrav voňavou, vrchní bez vůně.",
    [45],
  ],
  [
    "Citrusové hvězdy",
    9,
    "Citron",
    16,
    "Zvaž jednu dutinu formy. Bez knotu, do aromalampy.",
  ],
];
const ratio = (name, pct = 100) => ({ name, pct });
const part = (name = "Základ", g = 180, w = wax, rate = 0, o = oil) => ({
  name,
  g,
  rate,
  waxes: [ratio(w)],
  oils: [ratio(o)],
  extras: [],
  note: "",
});
function recipe(title = "Nová svíčka", g = 180, count = 1, rate = 0) {
  return {
    title,
    count,
    cat: categories[0],
    parts: [part("Základ", g, wax, rate)],
    mode: "Nádobová",
    vessel: jar,
    wick,
    wicks: 1,
    items: [],
    reserve: 0,
    cure: 14,
    notes: "",
    level: "Snadná",
    rating: 0,
  };
}
const catalog = templates.map(([name, k, scent, g, notes, rest = []], i) => {
  const form = [5, 6, 7, 8, 9, 12, 14, 22, 23, 24, 27, 29].includes(i),
    decor = [3, 15, 16, 17, 18, 19].includes(i);
  const w = k === 2 ? gel : k === 1 ? "Včelí vosk" : form ? pillar : wax;
  const r = recipe(name, g, 1, scent ? 6 : 0);
  Object.assign(r, {
    id: "idea" + i,
    pic: i < 25 ? i : [0, 2, 8, 10, 24][i - 25],
    notes,
    cat: categories[k],
    mode:
      k === 9 ? "Vonný vosk" : decor ? "Dekorace" : form ? "Forma" : "Nádobová",
    vessel: form ? mold : jar,
    cure: w === wax && !rest.length ? 14 : "",
    level:
      k === 2 || decor
        ? "Pokročilá"
        : rest.length || form
          ? "Střední"
          : "Snadná",
  });
  r.parts = [part("Základ", g, w, scent ? 6 : 0, scent || oil)];
  if (scent && !seeds.some((m) => m.name === scent))
    seeds.push(material(scent, "Vůně"));
  if (i === 25) r.parts[0].oils = [ratio("Pomeranč", 60), ratio("Cedr", 40)];
  rest.forEach((v, j) => {
    const foam = (i === 3 && j === 1) || (i === 17 && !j),
      orn = decor && !foam && i !== 3;
    r.parts.push(
      part(
        foam ? "Šlehaný vosk" : orn ? "Vosková ozdoba" : "Vrstva " + (j + 2),
        v,
        foam ? "Vosk na šlehání" : orn ? pillar : w,
      ),
    );
  });
  r.source =
    k === 2
      ? gelDoc
      : cs +
        (decor
          ? "learning/how-to-make-wax-embeds-for-candles/"
          : rest.length
            ? form
              ? "learning/layered-pillar-candles-with-soy-wax/"
              : "how-to-make-a-layered-scented-candle/"
            : "candle-making-inspiration/");
  return r;
});
const sum = (a, f) => a.reduce((s, v) => s + Number(f(v)), 0);
const fmt = (n) =>
  Number(n).toLocaleString("cs-CZ", { maximumFractionDigits: 2 });
const lit = (r) => ["Nádobová", "Forma"].includes(r.mode);
function plan(r, materials) {
  const get = (name) => materials.find((m) => m.name === name);
  const needs = new Map(),
    errors = [],
    warnings = new Set(),
    parts = [];
  const warn = (t) => warnings.add(t);
  const n = r.count,
    f = n * (1 + r.reserve / 100);
  if (!r.vessel) errors.push("Vyber nádobu nebo formu.");
  if (r.mode === "Nádobová" && get(r.vessel)?.kind !== "Nádoba")
    errors.push("Pro nádobovou svíčku vyber nádobu.");
  if (lit(r) && !r.wick) errors.push("Vyber knot.");
  if (r.cure === "") warn("Doplň dobu zrání podle dodavatele.");
  if (r.parts.length > 1)
    warn("Ověř přilnavost vrstev, pořadí výroby a společné chování materiálů.");
  const add = (name, q, reuse = false) => {
    if (!q) return;
    const m = get(name);
    if (!m) {
      errors.push("Chybí materiál " + name);
      return;
    }
    const a = needs.get(name) || { m, q: 0, reuse };
    a.q = reuse ? Math.max(a.q, q) : a.q + q;
    needs.set(name, a);
  };
  if (
    !Number.isFinite(r.reserve) ||
    !Number.isInteger(n) ||
    n < 1 ||
    n > 9999 ||
    !(r.reserve >= 0 && r.reserve <= 100)
  )
    errors.push("Zkontroluj počet kusů a rezervu.");
  if (!r.parts.length) errors.push("Chybí základ.");
  let mass = 0;
  for (const p of r.parts) {
    const extras = sum(p.extras, (x) => x.g),
      base = (p.g - extras) / (1 + p.rate / 100),
      oilg = (base * p.rate) / 100;
    if (
      !Number.isFinite(p.g) ||
      !Number.isFinite(p.rate) ||
      !(p.g > extras && p.rate >= 0 && p.rate <= 100) ||
      p.extras.some((x) => x.g < 0)
    )
      errors.push(p.name + " – zkontroluj hmotnosti a podíl vůně.");
    mass += p.g;
    const lines = [],
      ws = p.waxes.map((x) => get(x.name)),
      isGel = ws.some((m) => m?.kind === "Gel");
    for (const [a, q] of [
      [p.waxes, base],
      [p.oils, oilg],
    ]) {
      if (!q) continue;
      if (
        Math.abs(sum(a, (x) => x.pct) - 100) > 0.0001 ||
        a.some((x) => !(x.pct > 0))
      )
        errors.push(p.name + " – poměr směsi musí být 100 %.");
      for (const x of a) {
        const amt = (q * f * x.pct) / 100;
        add(x.name, amt);
        lines.push([x.name, amt]);
      }
    }
    for (const x of p.extras) {
      add(x.name, x.g * f);
      lines.push([x.name, x.g * f]);
    }
    const m = ws[0];
    if (!m) errors.push("Vyber vosk.");
    if (!p.waxes.length || (p.rate > 0 && !p.oils.length))
      errors.push("Doplň chybějící složky.");
    if (!m?.pour || !m?.source)
      warn("Doplň postup a technický list pro " + p.name + ".");
    if (m?.cure && r.cure !== "" && r.cure < m.cure)
      warn("Zrání je kratší než doporučení pro " + m.name + ".");
    if (p.extras.length)
      warn("Ověř dávkování i určení přísad pro tento výrobek.");
    if (isGel && r.mode === "Forma")
      errors.push("Gel vyžaduje vhodnou nádobu.");
    if (isGel && p.extras.some((x) => x.g && get(x.name)?.gelFor !== m?.name))
      errors.push("Dolož kompatibilitu všech přísad s vybraným gelem.");
    if (ws.length > 1)
      warn("Směs vosků vyžaduje vlastní ověřený postup a kapacitu vůně.");
    if (m?.use && m.use !== r.mode)
      warn(m.name + " – prověř vhodnost pro tento způsob použití.");
    if (isGel)
      warn(
        "Gel vyžaduje potvrzenou kompatibilitu nádoby, přísad, dekorací i knotu. Ověř technický list a postup pro konkrétní gel.",
      );
    if (isGel && ws.length > 1)
      errors.push("Gel a další báze nemíchej bez odborně ověřené receptury.");
    if (oilg) {
      if (ws.length === 1 && m?.max !== "" && m?.max != null) {
        if (p.rate > m.max)
          errors.push(
            m.name + " – překročena kapacita vůně " + m.max + " % z vosku.",
          );
      } else warn("Chybí ověřený limit vůně pro bázi části " + p.name + ".");
      if (p.oils.length > 1)
        warn(
          "Ověř společné omezené látky celé směsi vůní. Jednotlivé limity nestačí.",
        );
      for (const x of p.oils) {
        const o = get(x.name),
          percent = (oilg * x.pct) / p.g;
        if (!o) continue;
        if (isGel && m && (!m.max || m.max === ""))
          errors.push(
            "Pro vůni v gelu zadej doložený limit z hmotnosti báze ve skladu.",
          );
        if (
          isGel &&
          (o.compat !== "Ano" ||
            o.gelFor !== m?.name ||
            !o.polarity ||
            !o.flash ||
            !o.source)
        )
          errors.push(
            o.name +
              " – pro gel doplň potvrzení kompatibility, polaritu a bod vzplanutí.",
          );
        for (const [key, label] of [
          ["ifra", "IFRA 12"],
          ["limit", "výrobce vůně"],
        ]) {
          if (o[key] == null || o[key] === "")
            warn(o.name + " – chybí limit " + label + ".");
          else if (percent > o[key] + 1e-8)
            errors.push(
              o.name +
                " – v části " +
                p.name +
                " překročen limit " +
                label +
                ".",
            );
        }
      }
    }
    if (
      new Set(p.oils.map((x) => x.name)).size !== p.oils.length ||
      new Set(p.waxes.map((x) => x.name)).size !== p.waxes.length
    )
      errors.push("Duplicitní složka směsi. Slouč její podíly.");
    parts.push({
      lines,
      m: ws.length === 1 ? m : null,
      base: base * f,
      oilg: oilg * f,
      isGel,
    });
  }
  if (r.vessel)
    add(
      r.vessel,
      get(r.vessel)?.kind === "Forma" ? 1 : n,
      get(r.vessel)?.kind === "Forma",
    );
  if (lit(r)) {
    add(r.wick, n * r.wicks);
    if (!Number.isInteger(r.wicks) || r.wicks < 1 || r.wicks > 12)
      errors.push("Zadej 1 až 12 knotů.");
    warn(
      "Před darováním otestuj celou svíčku pod dohledem. Nepoužívej sušené rostliny ani hořlavé ozdoby.",
    );
  }
  if (r.mode === "Dekorace") warn("Pouze dekorativní výrobek. Nezapalovat.");
  for (const x of r.items) {
    if (!Number.isInteger(x.q) || x.q < 1) errors.push("Uprav počet doplňků.");
    add(x.name, x.q * n);
    if (get(x.name)?.kind === "Ozdoba") {
      mass += x.q * (get(x.name).weight || 0);
      if (!get(x.name).weight) warn("Ozdobě chybí hmotnost.");
      if (lit(r)) warn("Ověř pohyb a hoření voskových dekorací při testu.");
    }
  }
  const v = get(r.vessel);
  if (v?.capacity && mass > v.capacity)
    warn("Hmotnost překračuje kalibrovanou kapacitu nádoby nebo formy.");
  if (lit(r) && r.wicks === 1 && v?.diam) {
    const w = get(r.wick);
    if ((w?.minD && v.diam < w.minD) || (w?.maxD && v.diam > w.maxD))
      warn("Průměr mimo uvedené rozmezí knotu.");
  }
  const a = [...needs.values()];
  for (const x of a) {
    x.missing = Math.max(0, x.q - x.m.qty);
    x.cost = x.reuse ? 0 : (x.q * x.m.price) / (unit(x.m) === "g" ? 1000 : 1);
  }
  return {
    a,
    parts,
    mass,
    errors,
    warnings: [...warnings],
    cost: sum(a, (x) => x.cost),
    capacity: Math.min(
      9999,
      ...a.map((x) =>
        x.reuse
          ? x.m.qty >= 1
            ? Infinity
            : 0
          : Math.floor((x.m.qty * n + 1e-8) / x.q),
      ),
    ),
  };
}
