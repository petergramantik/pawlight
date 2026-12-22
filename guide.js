"use strict";
const guide = (() => {
  const { chapters, articles, words, refs, checked } = handbook;
  const dialog = document.querySelector("#reader");
  const byId = (id) => articles.find((x) => x.id === id);
  const icons = [
    "M5 19V10H19V19Q19 22 16 22H8Q5 22 5 19M12 10V7M12 7Q8 6 13 1Q17 7 12 7",
    "M3 11L12 6L21 11L12 16ZM3 15L12 20L21 15M3 7L12 2L21 7",
    "M9 3H15M10 3V8Q5 10 5 14V19Q5 21 7 21H17Q19 21 19 19V14Q19 10 14 8V3M5 14Q8 11 12 14T19 14",
    "M12 2C10 6 5 10 5 14A7 7 0 0 0 19 14C19 10 14 6 12 2M8 14Q8 17 11 18",
    "M12 2C12 8 6 10 6 15A6 6 0 0 0 18 15Q18 7 12 2ZM12 21Q8 18 13 13Q16 19 12 21",
    "M4 4H20L18 21H6ZM5 9Q8 7 12 9T19 9M9 14a1 1 0 1 0 2 0a1 1 0 1 0-2 0M14 17h.1M15 12h.1",
    "M4 4H20V20H4ZM4 8L20 13M4 13L20 18",
    "M12 7C15 -3 23 5 17 10C27 12 20 21 15 16C17 25 7 25 9 16C3 21 -3 12 7 10C0 5 9 -3 12 7ZM10 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
    "M12 2L20 5V11Q20 18 12 22Q4 18 4 11V5ZM8 12L11 15L16 9",
    "M6 17Q12 6 18 17C21 23 14 20 12 20S3 23 6 17ZM4 9a1.5 2 0 1 0 .1 0M9 4a1.5 2 0 1 0 .1 0M15 4a1.5 2 0 1 0 .1 0M20 9a1.5 2 0 1 0 .1 0",
    "M16 16L22 22M18 10A8 8 0 1 1 2 10A8 8 0 1 1 18 10M10 6V11M10 14h.1",
  ];
  const svg = (d) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + d + '"/></svg>';
  const icon = (i) => svg(icons[i]);
  const book = svg("M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21");
  const trigger = document.querySelector("#guide");
  trigger.innerHTML = book + "Rádce";
  trigger.onclick = () => open();
  let ctx,
    stack,
    view,
    memory,
    returning = false;
  const levels = ["Základní", "Střední", "Pokročilé"];
  const aliases = {
    tunnel: "tunel tuneluje prohoriva dira uprostred",
    weak: "nevoni necitim vuni slaba vune",
    wet: "odlepuje se sklo fleky",
    cream: "slehacka pada spadne",
    fog: "mlecny zakaleny gel",
    soot: "kouri cerny dym",
    sink: "krater propadla",
    stuck: "nejde z formy ven",
    frost: "bile mapy krystalky fleky",
    latte: "kava dezert karamel",
    air: "mazlicci zvirata",
    dogs: "pejsek pes otrava",
    cat: "kocicka kocka otrava",
    sds: "bezpecnostni list msds",
  };
  const norm = (s) =>
    String(s)
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();
  const matches = (s, q) =>
    norm(q)
      .split(/\s+/)
      .every((t) => norm(s).includes(t));
  const tags = ["Sója", "Gel", "Včelí", "Kokos", "Řepka", "Parafín", "Palma"];
  const waxTags = [
    "soj|soy|464|454|4120|4130|bw.921",
    "gel",
    "vcel|beeswax",
    "kokos|coconut",
    "repk|rape",
    "paraf|paraffin",
    "palm",
  ];
  for (const a of articles) {
    a.index = norm(
      [
        a.title,
        chapters[a.c],
        a.intro,
        ...a.steps,
        a.avoid,
        aliases[a.id],
        ...words.filter((w) => w[2] === a.id).flat(),
      ].join(" "),
    );
  }
  const tools = [
    "Teploty podle výrobku",
    "Převod jednotek",
    "Porovnání vosků",
    "Směs dvou vůní",
    "Výběr báze",
    "Výběr knotu",
    "Slovníček",
    "Bezpečnostní kontrola",
  ];
  const control = (t, k, v = "", cl = "") =>
    '<button class="' +
    cl +
    '" data-k="' +
    k +
    '" data-v="' +
    esc(v) +
    '">' +
    t +
    "</button>";
  const jump = (id, t) =>
    control(esc(t || byId(id).title), "article", id, "jump");
  const choice = (t, k, list, v) =>
    "<label>" +
    t +
    '<select data-change="' +
    k +
    '">' +
    list
      .map(
        (x, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === v ? "selected" : "") +
          ">" +
          esc(x) +
          "</option>",
      )
      .join("") +
    "</select></label>";
  const list = (rows) =>
    rows
      .map((a) =>
        control(
          "<span>" +
            esc(a.title) +
            hint(
              chapters[a.c] +
                " · " +
                levels[a.lvl] +
                (memory.read.includes(a.id) ? " · Přečteno" : "") +
                (memory.notes[a.id] ? " · Poznámka" : ""),
            ) +
            "</span><span>" +
            (memory.fav.includes(a.id) ? "♥ " : "") +
            "›</span>",
          "article",
          a.id,
          "reading",
        ),
      )
      .join("") || hint("Zatím tu nic není. Zkus jiné slovo nebo změň filtr.");
  function open(id = "", b = null) {
    if (!D) return;
    ctx = b;
    if (
      !["fav", "recent", "read"].every((k) => Array.isArray(D.guide?.[k])) ||
      !D.guide.notes ||
      typeof D.guide.notes !== "object"
    )
      D.guide = { fav: [], read: [], recent: [], notes: {} };
    memory = D.guide;
    stack = [];
    view = { page: "list", filter: "all", q: "", level: 0, wax: 0 };
    if (id === "diagnosis") view.filter = 10;
    if (byId(id)) {
      stack.push(view);
      view = { page: "article", id };
    }
    if (!dialog.open) {
      dialog.showModal();
      document.body.classList.add("reading-mode");
      history.pushState({ guide: true }, "", location.href);
    }
    show();
  }
  function close() {
    if (!dialog.open) return;
    dialog.close();
    document.body.classList.remove("reading-mode");
    if (history.state?.guide) {
      returning = true;
      history.back();
    }
  }
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (stack.length) prev();
    else close();
  };
  function prev() {
    view = stack.pop();
    show();
  }
  function push(v) {
    view.scroll = dialog.scrollTop;
    stack.push(view);
    view = v;
    show();
  }
  function show() {
    const a = byId(view.id);
    if (a) {
      memory.recent = [a.id, ...memory.recent.filter((x) => x !== a.id)].slice(
        0,
        20,
      );
      save();
    }
    dialog.innerHTML =
      '<div class="top">' +
      (stack.length ? control("‹ Zpět", "back") : book) +
      "<strong>Svíčkařský rádce</strong>" +
      control("Zavřít", "close") +
      '</div><div class="kb">' +
      (a ? article(a) : view.page === "tool" ? tool(view.tool) : browse()) +
      "</div>";
    dialog.scrollTop = view.scroll || 0;
    if (view.page === "tool") result();
  }
  function browse() {
    return (
      '<label class="search">' +
      icon(10) +
      '<input type="search" aria-label="Hledat v Rádci" placeholder="Co potřebuješ poradit?" value="' +
      esc(view.q) +
      '" data-change="q"></label>' +
      '<div class="pills">' +
      [
        ["all", "Přehled"],
        ["fav", "Oblíbené"],
        ["recent", "Historie"],
        ["notes", "Poznámky"],
        ["read", "Přečtené"],
        ["tools", "Pomůcky"],
      ]
        .map(([k, t]) =>
          control(t, "filter", k, view.filter === k ? "sel" : ""),
        )
        .join("") +
      '</div><section id="matches">' +
      results() +
      "</section>"
    );
  }
  function results() {
    const f = view.filter,
      q = view.q,
      home = f === "all" && !q && !view.level && !view.wax;
    const source = ctx
      ? box(
          hint("Z deníku · " + ctx.r.title + " · " + date(ctx.time)) +
            line(
              "Knot",
              lit(ctx.r) ? ctx.r.wick + " × " + ctx.r.wicks : "Bez knotu",
            ) +
            ctx.r.parts
              .map((p) =>
                line(
                  p.name,
                  p.waxes.map((x) => x.name).join(" + ") +
                    " · " +
                    p.rate +
                    " % vůně",
                ),
              )
              .join("") +
            line(
              "Zrání",
              ctx.r.cure !== "" ? ctx.r.cure + " dní" : "Neurčeno",
            ) +
            hint(ctx.notes || "") +
            hint("Zapsané cykly: " + ctx.tests.length),
        )
      : "";
    const navTools = tools
      .map((t, i) => control(t + "  ›", "tool", i, "topic"))
      .join("");
    if (f === "tools" && !q)
      return h2("Pomůcky") + '<div class="tiles">' + navTools + "</div>";
    if (home)
      return (
        control(
          "<span><b>Něco se nepovedlo?</b><small>Najít příčinu a řešení →</small></span>" +
            icon(10),
          "filter",
          10,
          "diagnose",
        ) +
        between(
          h2("Procházet témata"),
          control("Všechny články", "filter", "full"),
        ) +
        '<div class="tiles">' +
        chapters
          .slice(0, 10)
          .map((t, i) =>
            control(icon(i) + "<span>" + t + "</span>", "filter", i, "topic"),
          )
          .join("") +
        "</div>" +
        (memory.fav.length
          ? h2("Oblíbené") +
            list(memory.fav.map(byId).filter(Boolean).slice(0, 3))
          : "") +
        (memory.recent.length
          ? h2("Naposledy čtené") +
            list(memory.recent.map(byId).filter(Boolean).slice(0, 3))
          : "") +
        h2("Praktické pomůcky") +
        '<div class="tiles">' +
        navTools +
        "</div>"
      );
    let rows = articles.filter((a) => {
      if (!q && typeof f === "number" && a.c !== f) return false;
      if (
        !q &&
        ["fav", "read", "recent"].includes(f) &&
        !memory[f].includes(a.id)
      )
        return false;
      if (!q && f === "notes" && !memory.notes[a.id]) return false;
      return (
        (!view.level || a.lvl === view.level - 1) &&
        (!view.wax || new RegExp(waxTags[view.wax - 1]).test(a.index)) &&
        matches(a.index + " " + (memory.notes[a.id] || ""), q)
      );
    });
    if (f === "recent" && !q)
      rows.sort(
        (a, b) => memory.recent.indexOf(a.id) - memory.recent.indexOf(b.id),
      );
    if (q)
      rows.sort(
        (a, b) => Number(matches(b.title, q)) - Number(matches(a.title, q)),
      );
    return (
      (f === 10 && !q ? source : "") +
      between(
        h2(q ? "Výsledky hledání" : chapters[f] || "Články"),
        control("Zrušit filtry", "filter", "all"),
      ) +
      row(
        choice("Obtížnost", "level", ["Všechny", ...levels], view.level),
        choice("Vosk", "wax", ["Všechny", ...tags], view.wax),
      ) +
      hint("Počet výsledků · " + rows.length) +
      list(rows)
    );
  }
  function article(a) {
    const diag = a.c === 10,
      isFav = memory.fav.includes(a.id),
      isRead = memory.read.includes(a.id);
    const related = articles
      .filter(
        (v) =>
          v.id !== a.id &&
          (v.id === a.related || v.related === a.id || v.c === a.c),
      )
      .sort(
        (x, y) =>
          Number(y.id === a.related || y.related === a.id) -
          Number(x.id === a.related || x.related === a.id),
      )
      .slice(0, 3);
    const stop = [
      "unsafe",
      "large",
      "soot",
      "heatglass",
      "uneven",
      "drift",
      "oilout",
      "fog",
      "cracks",
    ].includes(a.id);
    return (
      '<div class="tag">' +
      chapters[a.c] +
      "</div>" +
      h1(a.title) +
      hint(
        levels[a.lvl] + " · " + (diag ? "Diagnostika" : "Praktický postup"),
      ) +
      '<div class="tools">' +
      control(
        isFav ? "♥ V oblíbených" : "♡ Uložit",
        "toggle",
        "fav",
        "secondary",
      ) +
      control(
        isRead ? "✓ Přečteno" : "Označit přečtené",
        "toggle",
        "read",
        "secondary",
      ) +
      "</div>" +
      (stop
        ? '<div class="bad">Při riziku nejdřív bezpečně ukonči hoření. S horkou nádobou nehýbej, na vosk nepoužívej vodu.</div>'
        : "") +
      diagram(a.id) +
      (diag
        ? (ctx
            ? hint(
                "Dávka · " +
                  ctx.r.title +
                  " · " +
                  ctx.r.parts
                    .map(
                      (p) =>
                        p.waxes.map((x) => x.name).join(" + ") +
                        " " +
                        p.rate +
                        " % vůně",
                    )
                    .join(", ") +
                  " · " +
                  (lit(ctx.r) ? ctx.r.wick : "bez knotu") +
                  " · " +
                  status(ctx),
              )
            : "") +
          box(
            h2(a.intro) +
              row(
                ...["Ano", "Ne", "Nevím"].map((t, i) =>
                  control(
                    t,
                    "answer",
                    i,
                    view.answer === i ? "primary" : "secondary",
                  ),
                ),
              ) +
              '<div id="advice" aria-live="polite">' +
              advice(a) +
              "</div>",
          )
        : "<p>" +
          esc(a.intro) +
          "</p>" +
          h2("Jak postupovat") +
          "<ol>" +
          a.steps.map((t) => "<li>" + esc(t) + "</li>").join("") +
          "</ol>") +
      '<div class="warn"><strong>' +
      (diag ? "Další postup" : "Na co si dát pozor") +
      "</strong><p>" +
      esc(a.avoid) +
      "</p></div>" +
      (a.related ? jump(a.related, "Podrobný postup →") : "") +
      '<label>Moje poznámka<textarea data-change="note" placeholder="Co se osvědčilo?">' +
      esc(memory.notes[a.id]) +
      "</textarea></label>" +
      hint("Ukládá se v zařízení i v úplné záloze.") +
      h2("Podklady") +
      hint(
        "Kontrola odkazů a obsahu · " +
          checked +
          ". Přednost má aktuální list tvého výrobku.",
      ) +
      a.refs
        .map((k) => "<p>" + link(refs[k][1], esc(refs[k][0])) + "</p>")
        .join("") +
      h2("Související čtení") +
      list(related)
    );
  }
  function advice(a) {
    const v = view.answer;
    if (v == null) return hint("Vyber odpověď podle svého pozorování.");
    let text =
      v === 2
        ? "<p>Porovnej obě možnosti u vychladlého vzorku.</p>" +
          line("Ano", a.steps[0]) +
          line("Ne", a.steps[1])
        : "<p>" + esc(a.steps[v]) + "</p>";
    if (["weak", "cold"].includes(a.id) && ctx) {
      if (ctx.until > Date.now())
        text += hint("Podle deníku končí zrání až " + date(ctx.until) + ".");
      text += hint(
        "Zkontroluj skutečné navážky a teploty v deníku. Výrobní poznámky: " +
          (ctx.notes || "bez záznamu"),
      );
    }
    return text;
  }
  function diagram(id) {
    const paths = {
      multi:
        "M10 42a32 32 0 1 0 64 0a32 32 0 1 0-64 0 M98 42a32 32 0 1 0 64 0a32 32 0 1 0-64 0",
      layers: "M46 9V72H126V9M46 30H126M46 51H126M86 3V70",
      tilt: "M46 9V72H126V9M46 24L126 47M46 59L126 47M86 3V70",
      center: "M54 42a32 32 0 1 0 64 0a32 32 0 1 0-64 0M86 4V80M48 42H124",
      pool: "M54 42a32 32 0 1 0 64 0a32 32 0 1 0-64 0M59 42a27 27 0 1 0 54 0a27 27 0 1 0-54 0M59 42H113",
    };
    if (!paths[id]) return "";
    return (
      '<svg class="diagram" viewBox="0 0 172 84" aria-hidden="true"><path d="' +
      paths[id] +
      '"/>' +
      (id === "multi"
        ? [
            [26, 42],
            [58, 42],
            [130, 26],
            [116, 50],
            [144, 50],
          ]
            .map(([x, y]) => '<circle cx="' + x + '" cy="' + y + '" r="3"/>')
            .join("")
        : "") +
      "</svg>" +
      hint(
        {
          multi: "Dva a tři knoty · orientační pohled shora",
          center: "Střed dna leží v průsečíku průměrů.",
          layers: "Přímé rozhraní vrstev",
          tilt: "Po ztuhnutí změň sklon, poslední hladinu srovnej.",
          pool: "Vnitřní kruh znázorňuje jezírko.",
        }[id],
      )
    );
  }
  const products = [
    ["Golden Brands 464", "Sója · nádoba", 45, 57.2, "soy464"],
    ["Golden Brands 454", "Kokos a sója · nádoba", 45.6, 76.7, "coconut"],
    ["Yellow Beeswax · CandleScience", "Včelí vosk", 62.2, 79.4, "bee"],
    ["IGI 6028", "Parafín a sója · forma", 56.1, 82.2, "paraffin"],
    ["KeraSoy 4130", "Sója · nádoba", null, null, "kerax"],
    ["KeraSoy 4120", "Sója · forma", null, null, "kerax"],
    ["Kerawax 4170", "Řepka · nádoba", null, null, "rape"],
    ["Keratec 1914", "Řepka · forma", null, null, "rape"],
    ["Versagel C", "Gel · ověř řadu", null, null, "gelheat"],
  ];
  const units = [
    "°C → °F",
    "°F → °C",
    "Unce (oz) → g",
    "g → unce (oz)",
    "Libry (lb) → g",
    "g → libry (lb)",
    "Palce → mm",
    "mm → palce",
  ];
  const bases = [
    "Nádoba",
    "Pevná forma",
    "Vonný vosk",
    "Šlehaná ozdoba",
    "Průhledný gel",
  ];
  const checks = [
    "Znám složení, účel a aktuální pokyny pro každou přísadu.",
    "Nádoba je neporušená, stabilní a vhodná pro tuto směs.",
    "Knot je správně upevněný a povrch bez olejových kapek.",
    "Na svíčce nejsou uvolněné ani hořlavé ozdoby.",
    "Okolí je bez průvanu i hořlavin, děti a zvířata jsou mimo dosah.",
    "Budu u svíčky až do zhasnutí a mám připravené zhášedlo.",
  ];
  function tool(i) {
    const p = products.map((a) => a[0]);
    const input = (t, k, n, type = "number") =>
      "<label>" +
      t +
      '<input type="' +
      type +
      '" ' +
      (type === "number" ? 'inputmode="decimal" step="any"' : "") +
      ' data-input="' +
      k +
      '" value="' +
      esc(view[k] ?? n) +
      '"></label>';
    const forms = [
      choice("Výrobek", "a", p, view.a),
      choice("Převod", "a", units, view.a) + input("Hodnota", "num", 1),
      choice("První vosk", "a", p, view.a) +
        choice("Druhý vosk", "b", p, view.b),
      input("Celkem oleje (g)", "num", 12) +
        input("První vůně (%)", "percent", 60) +
        choice(
          "Námět na proužky",
          "a",
          ["Vanilka a cedr", "Levandule a citron", "Pomeranč a vanilka"],
          view.a,
        ),
      choice("Co chceš vyrobit?", "a", bases, view.a),
      choice("Báze ve skladu", "a", names("Vosk", "Gel"), view.a) +
        input("Vnitřní průměr (mm)", "num", 70),
      input("Český nebo anglický výraz", "q", "", "search"),
      checks
        .map(
          (t, j) =>
            '<label><input type="checkbox" data-input="test' +
            j +
            '" ' +
            (view["test" + j] ? "checked" : "") +
            "> " +
            t +
            "</label>",
        )
        .join(""),
    ];
    return (
      h1(tools[i]) +
      forms[i] +
      '<section id="out" aria-live="polite"></section>'
    );
  }
  function result() {
    const i = view.tool,
      a = view.a,
      n = Number(view.num ?? [0, 1, 0, 12, 0, 70][i]);
    let h = "";
    if (i === 0 || i === 2) {
      const card = (j) => {
        const [name, use, melt, pour, id] = products[j];
        return box(
          h2(name) +
            hint(use) +
            (melt
              ? line("Bod tání", fmt(melt) + " °C") +
                line("Výchozí lití", fmt(pour) + " °C")
              : hint("Ověř přesné údaje výrobce.")) +
            jump(id),
        );
      };
      h =
        card(a) +
        (i === 2 ? card(view.b) : "") +
        hint(
          "Platí pouze pro uvedený produkt. Teploty směsi nelze odvodit průměrem.",
        );
    } else if (i === 1) {
      const l = units[a].split(" → ")[1];
      h =
        view.num === "" || !Number.isFinite(n) || (a > 1 && n < 0)
          ? hint("Zkontroluj hodnotu.")
          : box(
              h2(
                fmt(
                  [
                    n * 1.8 + 32,
                    (n - 32) / 1.8,
                    n * 28.349523125,
                    n / 28.349523125,
                    n * 453.59237,
                    n / 453.59237,
                    n * 25.4,
                    n / 25.4,
                  ][a],
                ) +
                  " " +
                  l,
              ),
            ) + hint("Unce je zde hmotnostní, nikoli tekutá.");
    } else if (i === 3) {
      const f = Number(view.percent ?? 60);
      h =
        n > 0 && f >= 0 && f <= 100 && view.percent !== ""
          ? box(
              line("První olej", fmt((n * f) / 100) + " g") +
                line("Druhý olej", fmt((n * (100 - f)) / 100) + " g"),
            )
          : hint("Zadej kladné množství a podíl 0 až 100 %.");
      h +=
        hint("Pouze inspirace na proužky. Pro použití ověř společné limity.") +
        jump("mix") +
        jump("ifra");
    } else if (i === 4) {
      h = [
        ["soy464", "coconut", "rape", "kerax"],
        ["bw", "paraffin", "bee", "kerax"],
        ["melts", "choose"],
        ["whip", "pipe"],
        ["gel", "polarity", "gelvessel"],
      ][a]
        .map((id) => jump(id))
        .join("");
    } else if (i === 5) {
      const w = names("Vosk", "Gel")[a];
      const options = D.materials.filter(
        (m) =>
          m.kind === "Knot" &&
          m.wax === w &&
          m.minD > 0 &&
          m.minD <= n &&
          m.maxD >= n &&
          /^https:\/\//.test(m.source),
      );
      h =
        hint(
          "Pro jeden knot v kulaté nádobě. Kandidáti podle uložených rozsahů a báze.",
        ) +
        (options.length
          ? options
              .map((m) => box(h2(m.name) + link(m.source, "Ověřit tabulku")))
              .join("")
          : box(
              "Bez doložené shody. Ve Skladu u knotu doplň bázi, rozsah průměrů a odkaz na tabulku výrobce.",
            )) +
        jump("wick") +
        jump("multi") +
        jump("burn");
    } else if (i === 6) {
      h =
        words
          .filter((w) => matches(w.join(" "), view.q || ""))
          .map(([en, cz, id]) =>
            control(
              "<span>" + esc(en) + hint(cz) + "</span>›",
              "article",
              id,
              "reading",
            ),
          )
          .join("") || hint("Výraz nenalezen.");
    } else {
      const count = checks.filter((_, j) => view["test" + j]).length;
      h =
        box(
          h2(count + " / " + checks.length) +
            hint(
              count === checks.length
                ? "Kontrolní seznam je vyplněný. Nenahrazuje zkoušku ani ověření bezpečnosti."
                : "Před zapálením vyřeš zbývající body.",
            ),
        ) +
        jump("safe") +
        jump("unsafe");
    }
    $("#out").innerHTML = h;
  }
  dialog.addEventListener("click", (e) => {
    const b = e.target.closest("[data-k]");
    if (!b) return;
    const { k, v } = b.dataset;
    if (k === "close") close();
    if (k === "back") prev();
    if (k === "article") push({ page: "article", id: v });
    if (k === "filter")
      push({
        page: "list",
        q: "",
        filter: /^\d+$/.test(v) ? Number(v) : v,
        level: 0,
        wax: 0,
      });
    if (k === "tool") push({ page: "tool", tool: +v, a: 0, b: 1 });
    if (k === "toggle") {
      const a = memory[v],
        id = view.id;
      memory[v] = a.includes(id) ? a.filter((x) => x !== id) : [id, ...a];
      save();
      b.textContent =
        v === "fav"
          ? memory[v].includes(id)
            ? "♥ V oblíbených"
            : "♡ Uložit"
          : memory[v].includes(id)
            ? "✓ Přečteno"
            : "Označit přečtené";
    }
    if (k === "answer") {
      view.answer = +v;
      dialog
        .querySelectorAll("[data-k=answer]")
        .forEach((x) => (x.className = x === b ? "primary" : "secondary"));
      $("#advice").innerHTML = advice(byId(view.id));
    }
  });
  let noteSave;
  dialog.addEventListener("input", (e) => {
    const el = e.target,
      { change, input } = el.dataset;
    if (change === "note") {
      memory.notes[view.id] = el.value;
      clearTimeout(noteSave);
      noteSave = setTimeout(() => {
        save();
        noteSave = null;
      }, 450);
    } else if (view.page === "tool") {
      if (change) view[change] = Number(el.value);
      else view[input] = el.type === "checkbox" ? el.checked : el.value;
      result();
    } else if (change) {
      view[change] = change === "q" ? el.value : +el.value;
      $("#matches").innerHTML = results();
    }
  });
  function flush() {
    if (noteSave) {
      clearTimeout(noteSave);
      save();
      noteSave = null;
    }
  }
  addEventListener("pagehide", flush);
  dialog.addEventListener("close", flush);
  function popstate() {
    if (returning) {
      returning = false;
      return true;
    }
    if (history.state?.guide && !dialog.open) {
      history.replaceState(null, "", location.href);
      return true;
    }
    if (!dialog.open) return false;
    dialog.close();
    document.body.classList.remove("reading-mode");
    return true;
  }
  return { open, popstate };
})();
function help(id, title, b) {
  return btn("?  " + title, () => guide.open(id, b), "guideHelp");
}
function guideTopic(r) {
  if (r.parts.some((p) => p.waxes.some((x) => find(x.name)?.kind === "Gel")))
    return "gel";
  if (r.mode === "Vonný vosk") return "melts";
  if (r.parts.some((p) => p.name.toLowerCase().includes("šleh"))) return "whip";
  if (r.parts.length > 1) return "layers";
  if (r.mode === "Forma") return "form";
  return "start";
}
