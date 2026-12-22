"use strict";
const $ = (s) => document.querySelector(s),
  app = $("#app"),
  modal = $("#modal");
const copy = (x) => JSON.parse(JSON.stringify(x)),
  uid = () => crypto.randomUUID(),
  date = (t) => new Date(t).toLocaleDateString("cs-CZ");
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const link = (v, label = "Zdroj a postup") =>
  /^https:\/\//.test(v)
    ? '<a target="_blank" rel="noopener noreferrer" href="' +
      esc(v) +
      '">' +
      label +
      " ↗</a>"
    : "";
let db,
  D,
  page = "home",
  current,
  draft,
  editing,
  tab = "Vše",
  term = "",
  cat = "",
  level = "",
  stockFilter = "",
  toastTimer,
  actions = [],
  dirty = false;
const find = (name) => D.materials.find((m) => m.name === name);
const mine = (id) => D.recipes.find((r) => r.id === id);
const all = () => [...D.recipes, ...catalog];
const picOK = (s) =>
  /^data:image\/(jpeg|webp|png);base64,[a-zA-Z0-9+/=]+$/.test(s);
function toast(s) {
  $("#toast").textContent = s;
  $("#toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").hidden = true), 3500);
}
function legacy(rows) {
  return rows.map(({ title, notes, data }) => {
    const [n, g, r] = data;
    if (!Number.isInteger(n) || n < 1 || !(g > 0) || !(r >= 0)) throw Error();
    const a = recipe(title, g, n, r);
    a.id = uid();
    a.rev = 1;
    a.notes = notes;
    a.cure = "";
    a.parts[0].waxes = [ratio("Vlastní vosk")];
    return a;
  });
}
function save() {
  const tx = db.transaction("store", "readwrite"),
    os = tx.objectStore("store");
  const version = D.version || 0;
  D.version = version + 1;
  const snapshot = structuredClone(D);
  os.get("version").onsuccess = (e) => {
    if ((e.target.result || 0) !== version) {
      tx.abort();
      return;
    }
    os.put(snapshot, "state");
    os.put(snapshot.version, "version");
  };
  tx.onabort = () =>
    alert(
      "Zápis selhal. Zkontroluj místo a jiné otevřené karty. Ulož zálohu před obnovením stránky.",
    );
}
function boot() {
  const req = indexedDB.open("PawLight", 1);
  req.onupgradeneeded = () => req.result.createObjectStore("store");
  req.onerror = () =>
    (app.textContent =
      "Úložiště je nedostupné. Povol ukládání dat pro tento web.");
  req.onsuccess = () => {
    db = req.result;
    db.transaction("store").objectStore("store").get("state").onsuccess = (
      e,
    ) => {
      D = e.target.result;
      if (!D) {
        D = {
          materials: [...copy(seeds), material("Vlastní vosk", "Vosk")],
          favorites: [],
          hidden: [],
          recipes: [],
          trash: [],
          runs: [],
          mixes: [],
          timers: [],
          version: 0,
        };
        try {
          D.recipes = legacy(JSON.parse(localStorage.getItem("svit") || "[]"));
        } catch {
          toast("Původní data načti ze zálohy.");
        }
        save();
      }
      go(location.hash.slice(1) || "home");
    };
  };
}
const act = (f) => actions.push(f) - 1;
function btn(label, f, cls = "secondary", title = "") {
  return (
    '<button type="button" class="' +
    cls +
    '" aria-label="' +
    esc(title || label) +
    '" data-a="' +
    act(f) +
    '">' +
    esc(label) +
    "</button>"
  );
}
function field(name, o, k, type = "text", opts = "", cb = null) {
  const v = o[k] ?? "",
    id = act((el) => {
      const val =
        type === "number"
          ? el.value === ""
            ? ""
            : Number(el.value)
          : type === "checkbox"
            ? el.checked
            : el.value;
      o[k] = val;
      if (cb) cb(val);
    });
  const at = ' data-f="' + id + '" ';
  let html = Array.isArray(type)
    ? "<select" +
      at +
      ">" +
      type
        .map(
          (t) =>
            "<option " +
            (String(t) === String(v) ? "selected" : "") +
            ' value="' +
            esc(t) +
            '">' +
            esc(t || "—") +
            "</option>",
        )
        .join("") +
      "</select>"
    : type === "area"
      ? "<textarea" + at + ">" + esc(v) + "</textarea>"
      : '<input type="' +
        type +
        '" ' +
        (type === "number" ? 'inputmode="decimal" step="any" min="0" ' : "") +
        at +
        opts +
        ' value="' +
        esc(v) +
        '" ' +
        (type === "checkbox" && v ? "checked" : "") +
        ">";
  return "<label>" + esc(name) + html + "</label>";
}
const num = (label, o, k, cb) => field(label, o, k, "number", "", cb);
const sel = (label, o, k, list, cb) => field(label, o, k, list, "", cb);
const row = (...h) => '<div class="row">' + h.join("") + "</div>";
const between = (a, b) => '<div class="between">' + a + b + "</div>";
const line = (a, b) =>
  '<div class="line"><span>' +
  esc(a) +
  "</span><span>" +
  esc(b) +
  "</span></div>";
const hint = (t) => "<small>" + esc(t) + "</small>";
const box = (h) => "<article>" + h + "</article>";
const fold = (t, h) =>
  "<details><summary>" + esc(t) + "</summary>" + h + "</details>";
const h1 = (t) => "<h1>" + esc(t) + "</h1>",
  h2 = (t) => "<h2>" + esc(t) + "</h2>";
const back = (where = "home", t = "Zpět") => btn("‹ " + t, () => go(where), "");
const names = (...a) =>
  D.materials.filter((m) => a.includes(m.kind)).map((m) => m.name);
function pop(t, h) {
  modal.innerHTML =
    between(
      h2(t),
      btn("×", () => modal.close(), "", "Zavřít"),
    ) + h;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) tick();
});
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a]");
  if (b) actions[b.dataset.a](b);
});
document.addEventListener("input", (e) => {
  const i = e.target.dataset.f;
  if (i !== undefined) {
    if (page === "edit" && !modal.open) dirty = true;
    actions[i](e.target);
  }
});
function photo(o, k = "photo") {
  const id = act(async (el) => {
    if (!el.files.length) return;
    try {
      const im = new Image();
      im.src = URL.createObjectURL(el.files[0]);
      await im.decode();
      URL.revokeObjectURL(im.src);
      const c = document.createElement("canvas"),
        s = Math.min(1, 1200 / Math.max(im.width, im.height));
      c.width = im.width * s;
      c.height = im.height * s;
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      o[k] = c.toDataURL("image/jpeg", 0.8);
      el.nextElementSibling.textContent = "Fotografie připravena k uložení";
    } catch {
      alert("Fotografii nelze načíst. Zkus JPEG nebo PNG.");
    }
  });
  return (
    '<label>Fotografie<input type="file" accept="image/*" data-f="' +
    id +
    '"><small></small></label>'
  );
}
function pic(r) {
  if (picOK(r.photo))
    return (
      '<img class="pic" style="width:100%;object-fit:cover" alt="" src="' +
      r.photo +
      '">'
    );
  if (!Number.isInteger(r.pic))
    return '<span class="pic" style="background:center/70% no-repeat url(brand/logo.svg) #f7eddc"></span>';
  return (
    '<span class="pic" style="background-image:url(studio.webp);background-size:508% 508%;background-position:' +
    (r.pic % 5) * 25 +
    "% " +
    Math.floor(r.pic / 5) * 25 +
    '%"><em>AI ilustrace</em></span>'
  );
}
function download(name, data) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(data);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
const json = (name, o) =>
  download(
    name + ".json",
    new Blob([JSON.stringify(o)], { type: "application/json" }),
  );
const paths = [
  "M3 10L12 3L21 10V21H14V14H10V21H3Z",
  "M12 6Q7 3 2 5V20Q7 18 12 21Q17 18 22 20V5Q17 3 12 6V21",
  "M12 3V21M3 12H21",
  "M3 7L12 3L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22",
  "M6 11H18V21H6ZM12 9C6 7 12 3 13 1C13 5 18 8 12 9Z",
];
function go(to, force = false) {
  if (
    dirty &&
    !force &&
    to !== "edit" &&
    !confirm("Opustit rozepsaný recept bez uložení?")
  ) {
    history.replaceState(null, "", "#edit");
    return;
  }
  if (to === "new") {
    draft = recipe();
    editing = null;
    to = "edit";
  }
  if ((to === "edit" && !draft) || (to === "detail" && !current))
    to = "library";
  if (to === "run" && !runId) to = "work";
  if (!Object.hasOwn(views, to)) to = "home";
  dirty = false;
  page = to;
  if (location.hash === "#new") history.replaceState(null, "", "#edit");
  if (location.hash !== "#" + to) history.pushState(null, "", "#" + to);
  render();
  scrollTo(0, 0);
}
window.onpopstate = () => {
  if (guide.popstate()) return;
  if (D) go(location.hash.slice(1));
};
window.onbeforeunload = (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
};
function render() {
  modal.close();
  actions = [];
  document.body.classList.toggle("dark", !!D.dark);
  const active =
    { detail: "library", edit: "new", run: "work", calc: "home" }[page] || page;
  $("nav").innerHTML = ["home", "library", "new", "stock", "work"]
    .map(
      (a, i) =>
        '<a href="#' +
        a +
        '" class="' +
        (a === active ? "on " : "") +
        (i === 2 ? "plus" : "") +
        '"><svg viewBox="0 0 24 24"><path d="' +
        paths[i] +
        '"/></svg>' +
        ["Domů", "Recepty", "Vytvořit", "Sklad", "Dílna"][i] +
        "</a>",
    )
    .join("");
  app.innerHTML = views[page]();
  tick();
}
function favorite(r) {
  return btn(
    D.favorites.includes(r.id) ? "♥" : "♡",
    (b) => {
      const on = D.favorites.includes(r.id);
      D.favorites = on
        ? D.favorites.filter((v) => v !== r.id)
        : [...D.favorites, r.id];
      save();
      b.textContent = on ? "♡" : "♥";
      if (page === "library" && tab === "Oblíbené") cards();
    },
    "heart",
    "Oblíbené · " + r.title,
  );
}
function openR(r) {
  current = r;
  go("detail");
}
function grid(rows) {
  return (
    '<div class="grid">' +
    rows
      .map(
        (r) =>
          '<div class="card"><button data-a="' +
          act(() => openR(r)) +
          '">' +
          pic(r) +
          "<h3>" +
          esc(r.title) +
          "</h3>" +
          hint(r.cat + " · " + r.level) +
          "</button>" +
          favorite(r) +
          "</div>",
      )
      .join("") +
    "</div>"
  );
}
function home() {
  const list = catalog.filter((r) => !D.hidden.includes(r.id)),
    a = D.runs.filter((r) => !r.done || !r.closed).slice(0, 3);
  const favs = all().filter(
    (r) => D.favorites.includes(r.id) && !D.hidden.includes(r.id),
  );
  return (
    '<div class="tag">Moje dílna</div>' +
    h1("Co dnes vytvoříme?") +
    '<div class="hero">' +
    between(
      "<div>" +
        h2("Rychlá kalkulačka") +
        hint("Vosk a vůně pro celou dávku") +
        "</div>",
      '<img alt="" src="brand/light.svg">',
    ) +
    btn("Spočítat dávku  →", () => go("calc"), "gold wide") +
    "</div>" +
    (a.length
      ? "<section>" +
        between(
          h2("V dílně"),
          btn("Přehled", () => go("work"), ""),
        ) +
        a.map(runCard).join("") +
        "</section>"
      : "") +
    (favs.length
      ? "<section>" + h2("Oblíbené") + grid(favs.slice(0, 4)) + "</section>"
      : "") +
    "<section>" +
    between(
      h2("Inspirace"),
      btn(
        "Všechny recepty ›",
        () => {
          tab = "Vše";
          term = cat = level = "";
          go("library");
        },
        "",
      ),
    ) +
    grid(
      [3, 5, 4, 11]
        .map((i) => catalog[i])
        .filter((r) => list.includes(r))
        .concat(list.filter((r) => ![3, 5, 4, 11].includes(r.pic)))
        .slice(0, 4),
    ) +
    "</section>" +
    hint(
      "Předlohy jsou inspirace pro vlastní zkoušky. Recepty a fotografie zůstávají v tomto zařízení.",
    ) +
    (!D.lastBackup || Date.now() - D.lastBackup > 30 * 86400000
      ? hint("Doporučujeme uložit zálohu v Nastavení → Data a zálohování.")
      : "")
  );
}
function library() {
  const filters = { term, cat, level };
  return (
    between(
      h1("Recepty"),
      btn("＋ Vlastní", () => go("new"), "primary"),
    ) +
    field(
      "Hledat název, materiál nebo vůni",
      filters,
      "term",
      "search",
      "",
      (v) => {
        term = v;
        cards();
      },
    ) +
    row(
      sel("Kategorie", filters, "cat", ["", ...categories], (v) => {
        cat = v;
        cards();
      }),
      sel(
        "Obtížnost",
        filters,
        "level",
        ["", "Snadná", "Střední", "Pokročilá"],
        (v) => {
          level = v;
          cards();
        },
      ),
    ) +
    '<div class="pills">' +
    ["Vše", "Oblíbené", "Moje", "Mám suroviny", "Skryté", "Koš"]
      .map((t) =>
        btn(
          t,
          () => {
            tab = t;
            render();
            $(".sel").scrollIntoView({ block: "nearest", inline: "nearest" });
          },
          tab === t ? "sel" : "",
        ),
      )
      .join("") +
    '</div><div id="cards">' +
    filtered() +
    "</div>"
  );
}
function cards() {
  $("#cards").innerHTML = filtered();
}
function filtered() {
  const rows = (tab === "Koš" ? D.trash : all()).filter((r) => {
    if ((cat && cat !== r.cat) || (level && level !== r.level)) return false;
    if (D.hidden.includes(r.id) !== (tab === "Skryté")) return false;
    if (
      (tab === "Moje" && !mine(r.id)) ||
      (tab === "Oblíbené" && !D.favorites.includes(r.id)) ||
      (tab === "Mám suroviny" && plan(r, D.materials).capacity < 1)
    )
      return false;
    return [r.title, r.notes, r.vessel, JSON.stringify(r.parts)]
      .join(" ")
      .toLowerCase()
      .includes(term.toLowerCase());
  });
  if (!rows.length) return box("Žádné recepty v tomto výběru.");
  return tab === "Koš"
    ? rows
        .map((r) =>
          box(
            h2(r.title) +
              btn("Obnovit", () => {
                D.trash = D.trash.filter((x) => x.id !== r.id);
                D.recipes.unshift(r);
                save();
                render();
              }) +
              btn(
                "Smazat trvale",
                () => {
                  if (confirm("Trvale odstranit?")) {
                    D.trash = D.trash.filter((x) => x.id !== r.id);
                    save();
                    render();
                  }
                },
                "danger",
              ),
          ),
        )
        .join("")
    : grid(rows);
}
function calc() {
  const q = { count: 4, g: 180, rate: 8, reserve: 0, slider: 8 };
  function show() {
    const a = q.g * q.count,
      w = a / (1 + q.rate / 100),
      f = 1 + q.reserve / 100;
    return (
      between(h2("Na celou dávku"), '<img src="brand/light.svg" alt="">') +
      (q.g > 0 &&
      Number.isInteger(q.count) &&
      q.count > 0 &&
      q.rate !== "" &&
      q.rate >= 0 &&
      q.rate <= 20 &&
      q.reserve !== "" &&
      q.reserve >= 0 &&
      q.reserve <= 100
        ? line("Vosk", fmt(w * f) + " g") +
          line("Vonný olej", fmt((a - w) * f) + " g") +
          line("Včetně rezervy", fmt(a * f) + " g") +
          hint("Vůně v náplni " + fmt((1 - w / a) * 100) + " %") +
          btn(
            "Upravit a uložit",
            () => {
              draft = recipe("Moje svíčka", q.g, q.count, q.rate);
              draft.reserve = q.reserve;
              draft.parts[0].waxes = [ratio("Vlastní vosk")];
              draft.cure = "";
              editing = null;
              go("edit");
            },
            "gold wide",
          )
        : "Zkontroluj hodnoty.")
    );
  }
  function update() {
    $("#quick").innerHTML = show();
  }
  return (
    back() +
    h1("Kalkulačka svíček") +
    '<div class="split">' +
    box(
      row(
        btn("−", () => {
          q.count = Math.max(1, q.count - 1);
          $("#cnt").value = q.count;
          update();
        }),
        field("Počet", q, "count", "number", 'id="cnt"', update),
        btn("＋", () => {
          q.count++;
          $("#cnt").value = q.count;
          update();
        }),
      ) +
        help("load", "Výpočet vůně") +
        num("Hotová náplň jednoho kusu (g)", q, "g", update) +
        field(
          "Vůně z hmotnosti vosku (%)",
          q,
          "rate",
          "number",
          'id="quickRate"',
          () => {
            $("#slider").value = q.rate;
            update();
          },
        ) +
        field(
          "Upravit posuvníkem",
          q,
          "slider",
          "range",
          'id="slider" min="0" max="20" step="0.1"',
          (v) => {
            q.rate = +v;
            $("#quickRate").value = v;
            update();
          },
        ) +
        num("Rezerva na ztráty (%)", q, "reserve", update) +
        hint(
          "Ověř limit vosku i vůně. Pro gel a směsi použij pokročilý recept.",
        ),
    ) +
    '<div class="hero" id="quick">' +
    show() +
    "</div></div>"
  );
}
function summary(r, p) {
  return (
    '<div class="hero">' +
    between(h2("Na celou dávku"), '<img src="brand/light.svg" alt="">') +
    hint(
      r.count +
        " × " +
        fmt(p.mass) +
        " g · rezerva " +
        fmt(r.reserve) +
        " % na směsi",
    ) +
    p.a.map((x) => line(x.m.name, fmt(x.q) + " " + unit(x.m))).join("") +
    line("Náplň bez rezervy", fmt(p.mass * r.count) + " g") +
    line("Materiál za dávku", fmt(p.cost) + " Kč") +
    hint(
      "Na kus " +
        fmt(p.cost / r.count) +
        " Kč" +
        (p.a.some((x) => !x.m.price && !x.reuse)
          ? " · chybí některé ceny"
          : "") +
        " · ze zásob " +
        p.capacity +
        " ks",
    ) +
    "</div>" +
    fold(
      "Upravit zásoby a limity",
      p.a
        .map(({ m }) =>
          between(
            "<span>" + esc(m.name) + "</span>",
            btn(
              fmt(m.qty) + " " + unit(m),
              () => matDialog(m),
              "secondary",
              "Otevřít " + m.name,
            ),
          ),
        )
        .join(""),
    ) +
    p.errors.map((t) => '<div class="bad">' + esc(t) + "</div>").join("") +
    [...p.warnings]
      .map((t) => '<div class="warn">' + esc(t) + "</div>")
      .join("")
  );
}
function inventory(p) {
  const missing = p.a.filter((x) => x.missing > 1e-8);
  return missing.length
    ? missing
        .map(
          ({ m, missing }) =>
            line(m.name, fmt(missing) + " " + unit(m)) +
            (m.kind === "Ozdoba" && m.weight
              ? hint(
                  "Odlít " +
                    fmt(missing * m.weight) +
                    " g" +
                    (m.slots
                      ? " · naplnění formy " + Math.ceil(missing / m.slots)
                      : ""),
                )
              : "") +
            link(m.shop, "Obchod"),
        )
        .join("") +
        btn(
          "Přidat chybějící na seznam",
          () => {
            D.buy = missing.map(
              (x) => x.m.name + " · " + fmt(x.missing) + " " + unit(x.m),
            );
            save();
            toast("Uloženo ve skladu");
          },
          "secondary wide",
        )
    : hint("Materiál je skladem.");
}
function piece(r, p, i) {
  const part = r.parts[i],
    a = p.parts[i],
    m = a.m;
  return box(
    h2(part.name) +
      hint(
        fmt(part.g) +
          " g na kus · vůně " +
          fmt(part.rate) +
          " % z báze · " +
          fmt((100 * a.oilg) / (part.g * r.count * (1 + r.reserve / 100))) +
          " % v části",
      ) +
      a.lines.map(([name, v]) => line(name, fmt(v) + " g")).join("") +
      (m
        ? "<p>" +
          esc(processInfo(m)) +
          "</p>" +
          link(m.source, "Podklady k materiálu")
        : "") +
      "<p>" +
      esc(part.note) +
      "</p>",
  );
}
function processInfo(m) {
  return m
    ? [
        m.add ? "Přidání vůně " + m.add + " °C" : "",
        m.pour ? "Lití " + m.pour + " °C" : "",
        m.process || "",
      ]
        .filter(Boolean)
        .join(" · ")
    : "";
}
function detail() {
  const r = current,
    p = plan(r, D.materials),
    own = mine(r.id);
  return (
    back("library", "Recepty") +
    '<div class="split"><div>' +
    pic(r) +
    "<section>" +
    hint(
      own
        ? "Vlastní recept · verze " +
            r.rev +
            (r.rating ? " · " + r.rating + "/5" : "")
        : "Inspirace · neotestovaná předloha",
    ) +
    between(h1(r.title), favorite(r)) +
    help(guideTopic(r), "Postup v Rádci") +
    hint(r.cat + " · " + r.level + " · " + r.mode) +
    "<p>" +
    esc(r.notes) +
    "</p>" +
    link(r.source, "Inspirace a podklady") +
    '<div class="tools">' +
    (own ? btn("Upravit", () => edit(r, true), "primary") : "") +
    btn(
      own ? "Duplikovat" : "Vytvořit vlastní",
      () => edit(r, false),
      "primary",
    ) +
    btn("Sdílet", () => shareR(r)) +
    btn("Etikety", () => labelTool(r)) +
    btn(
      own ? "Do koše" : D.hidden.includes(r.id) ? "Znovu zobrazit" : "Skrýt",
      () => {
        if (own) {
          if (!confirm("Přesunout do koše?")) return;
          D.trash.unshift(r);
          D.recipes = D.recipes.filter((x) => x.id !== r.id);
        } else
          D.hidden = D.hidden.includes(r.id)
            ? D.hidden.filter((id) => id !== r.id)
            : [...D.hidden, r.id];
        save();
        go("library");
      },
      "danger",
    ) +
    "</div></section>" +
    (r.history?.length
      ? fold(
          "Starší verze",
          r.history
            .map((h) =>
              btn(
                "Verze " + h.rev + " · " + h.title,
                () => edit(h, false),
                "secondary wide",
              ),
            )
            .join(""),
        )
      : "") +
    fold(
      "Postup",
      steps(r, p)
        .map((s, i) => "<p>" + esc(i + 1 + ". " + s) + "</p>")
        .join(""),
    ) +
    fold("Pomůcka pro knoty", wickGuide(r)) +
    "</div><div>" +
    summary(r, p) +
    btn("Přepočítat dávku", () => edit(r, !!own), "secondary wide") +
    btn("Kolik vyrobím?", () => availability(r, p), "secondary wide") +
    btn("Zahájit výrobu", () => start(r), "primary wide") +
    fold("Co chybí pro dávku", inventory(p)) +
    r.parts.map((_, i) => piece(r, p, i)).join("") +
    fold("Náklady a cena", costing(r, p)) +
    "</div></div>"
  );
}
function availability(r, p) {
  const q = { name: p.a[0].m.name, qty: p.a[0].m.qty };
  function result() {
    const x = p.a.find((x) => x.m.name === q.name);
    const n = Math.floor((q.qty * r.count) / x.q + 1e-8);
    return (
      hint(
        "Množství v " +
          unit(x.m) +
          " včetně rezervy. Ostatní zásoby se ověří v přepočtu.",
      ) +
      (n > 0 && n <= 9999
        ? btn(
            "Přepočítat na " + n + " ks",
            () => {
              edit(r, false);
              draft.count = n;
              redraw();
            },
            "primary wide",
          )
        : hint(
            n > 9999
              ? "Maximální dávka je 9 999 kusů."
              : "Nestačí ani na jeden kus.",
          ))
    );
  }
  function update() {
    $("#possible").innerHTML = result();
  }
  pop(
    "Podle jedné suroviny",
    sel(
      "Surovina",
      q,
      "name",
      p.a.filter((x) => !x.reuse).map((x) => x.m.name),
      (v) => {
        q.qty = find(v).qty;
        $("#available").value = q.qty;
        update();
      },
    ) +
      field("K dispozici", q, "qty", "number", 'id="available"', update) +
      '<div id="possible">' +
      result() +
      "</div>",
  );
}
function costing(r, p) {
  const q = { extra: 0, sale: 0 };
  function update() {
    $("#costResult").innerHTML =
      line("Cena na kus", fmt((p.cost + q.extra) / r.count) + " Kč") +
      (q.sale
        ? line(
            "Marže",
            fmt(100 * (1 - (p.cost + q.extra) / r.count / q.sale)) + " %",
          )
        : "");
  }
  return (
    p.a.map((x) => line(x.m.name, fmt(x.cost) + " Kč")).join("") +
    num("Práce, energie a další za dávku (Kč)", q, "extra", update) +
    num("Prodejní cena za kus (Kč)", q, "sale", update) +
    '<div id="costResult"></div>'
  );
}
function wickGuide(r) {
  if (!lit(r)) return hint("Tento výrobek je bez knotu.");
  const m = find(r.vessel),
    w = find(r.wick),
    n = Math.min(12, r.wicks);
  const candidates = D.materials.filter(
    (x) =>
      x.kind === "Knot" &&
      n === 1 &&
      x.source &&
      x.minD &&
      x.maxD &&
      m?.diam >= x.minD &&
      m.diam <= x.maxD &&
      r.parts.every((p) => p.waxes.length === 1 && p.waxes[0].name === x.wax),
  );
  return (
    hint(
      (m?.diam ? "Průměr " + m.diam + " mm · " : "") + r.wick + " × " + r.wicks,
    ) +
    '<svg width="145" height="145" viewBox="0 0 100 100"><circle fill="none" stroke="currentColor" cx="50" cy="50" r="47"/>' +
    Array.from(
      { length: n },
      (_, i) =>
        '<circle fill="#be7446" cx="' +
        (50 + (n > 1 ? 24 * Math.cos((i * 2 * Math.PI) / n) : 0)) +
        '" cy="' +
        (50 + (n > 1 ? 24 * Math.sin((i * 2 * Math.PI) / n) : 0)) +
        '" r="3"/>',
    ).join("") +
    "</svg>" +
    hint(
      candidates.length
        ? "K testování podle údajů ve skladu: " +
            candidates.map((x) => x.name).join(", ")
        : "Bez shody v uložených tabulkách knotů.",
    ) +
    hint(
      "Pouze schéma pro kulaté nádoby. Velikost ověř podle vosku, průměru a tabulky výrobce, porovnej sousední velikosti v testech.",
    ) +
    "<p>" +
    esc(w?.note) +
    "</p>" +
    link(w?.source || cs + "learning/wick-guide/", "Tabulka knotů")
  );
}
async function shareR(r) {
  const names = plan(r, D.materials).a.map((x) => x.m.name);
  const materials = D.materials
    .filter((m) => names.includes(m.name))
    .map((m) => ({
      ...m,
      qty: 0,
      price: 0,
      shop: "",
      photo: "",
      note: "",
      lot: "",
      low: 0,
    }));
  if (
    !confirm(
      "Sdílet kopii receptu včetně poznámek, fotografie a parametrů surovin? Skladové zásoby a historie zůstanou v zařízení.",
    )
  )
    return;
  const data = { recipe: { ...r, history: [] }, materials };
  const file = new File([JSON.stringify(data)], "PawLight-recept.json", {
    type: "application/json",
  });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if (e.name === "AbortError") return;
    }
  }
  json("PawLight-recept", data);
}
function edit(r, own) {
  draft = copy(r);
  editing = own ? r.id : null;
  if (!own) {
    delete draft.id;
    delete draft.history;
    draft.rating = 0;
    if (mine(r.id)) draft.title += " – kopie";
  }
  go("edit");
}
function redraw() {
  const y = scrollY;
  dirty = true;
  render();
  scrollTo(0, y);
}
function refresh() {
  const p = plan(draft, D.materials);
  if ($("#totals"))
    $("#amount").textContent =
      fmt(p.mass * draft.count) + " g · " + fmt(p.cost) + " Kč";
  $("#res").innerHTML =
    summary(draft, p) + fold("Chybějící suroviny", inventory(p));
}
function remove(a, i) {
  return btn(
    "×",
    () => {
      a.splice(i, 1);
      redraw();
    },
    "danger",
    "Odebrat položku",
  );
}
function blend(a, options, label) {
  return (
    "<h3>" +
    label +
    "</h3>" +
    a
      .map(
        (x, i) =>
          '<div class="between"><div style="width:100%">' +
          row(
            sel("Složka", x, "name", options, (v) => {
              if (a === draft.parts[0].waxes && a.length === 1) {
                draft.cure = find(v)?.cure ?? "";
                $("#days").value = draft.cure;
              }
              refresh();
            }),
            num("Podíl (%)", x, "pct", refresh),
          ) +
          "</div>" +
          (a.length > 1 ? remove(a, i) : "") +
          "</div>",
      )
      .join("") +
    btn(
      "＋ Další složka",
      () => {
        a.push(
          ratio(
            options.find((v) => !a.some((x) => x.name === v)) || options[0],
            0,
          ),
        );
        redraw();
      },
      "danger",
    )
  );
}
function editorPart(p, i) {
  const a = draft.parts;
  return box(
    between(
      h2("Část " + (i + 1)),
      (i
        ? btn(
            "↑",
            () => {
              [a[i - 1], a[i]] = [a[i], a[i - 1]];
              redraw();
            },
            "",
            "Přesunout výš",
          )
        : "") + (a.length > 1 ? remove(a, i) : ""),
    ) +
      field("Název části", p, "name") +
      (i ? help("layers", "Lití vrstev") : "") +
      row(
        num("Náplň na kus (g)", p, "g", refresh),
        num("Vůně z báze (%)", p, "rate", refresh),
      ) +
      hint("Náplň zahrnuje vůni i přísady. Pro základ bez vůně zadej 0 %.") +
      blend(p.waxes, names("Vosk", "Gel"), "Vosk nebo gel") +
      help(
        p.waxes.some((x) => find(x.name)?.kind === "Gel")
          ? "polarity"
          : "choose",
        "Volba báze",
      ) +
      blend(p.oils, names("Vůně"), "Vůně") +
      help("load", "Dávkování vůně") +
      help("mix", "Míchání vůní") +
      '<div class="tools">' +
      btn("Uložit směs vůní", () => {
        if (Math.abs(sum(p.oils, (x) => x.pct) - 100) > 0.0001)
          return alert("Poměr musí být 100 %.");
        if (p.oils.some((x) => x.pct <= 0))
          return alert("Zadej kladný podíl každé složky.");
        const name = prompt("Název směsi");
        if (name) {
          D.mixes.push({ name, items: copy(p.oils) });
          save();
          redraw();
        }
      }) +
      D.mixes
        .map((x) =>
          btn(x.name, () => {
            p.oils = copy(x.items);
            redraw();
          }),
        )
        .join("") +
      "</div>" +
      p.extras
        .map((x, j) =>
          between(
            row(
              sel("Přísada", x, "name", names("Barvivo", "Přísada"), refresh),
              num("g na kus", x, "g", refresh),
            ),
            remove(p.extras, j),
          ),
        )
        .join("") +
      btn(
        "＋ Barvivo nebo přísada",
        () => {
          const name = names("Přísada", "Barvivo")[0];
          if (!name)
            return matDialog(material("", "Barvivo"), (name) =>
              p.extras.push({ name, g: 0 }),
            );
          p.extras.push({ name, g: 0 });
          redraw();
        },
        "danger",
      ) +
      field("Vlastní postup pro tuto část", p, "note", "area"),
  );
}
function editor() {
  const r = draft;
  return (
    between(
      h1(editing ? "Upravit recept" : "Nový recept"),
      btn("Zrušit", () => go("library"), ""),
    ) +
    '<div class="split"><div>' +
    box(
      field("Název", r, "title") +
        row(
          sel(
            "Typ",
            r,
            "mode",
            ["Nádobová", "Forma", "Dekorace", "Vonný vosk"],
            (v) => {
              r.vessel = v === "Forma" || v === "Vonný vosk" ? mold : jar;
              redraw();
            },
          ),
          sel("Kategorie", r, "cat", categories),
        ) +
        row(
          num("Počet kusů", r, "count", refresh),
          num("Rezerva (%)", r, "reserve", refresh),
        ) +
        sel(
          "Nádoba nebo forma",
          r,
          "vessel",
          ["", ...names("Nádoba", "Forma")],
          redraw,
        ) +
        btn("Odhad náplně", () => capacity(r), "danger") +
        (lit(r) ? help("wick", "Volba knotu") : "") +
        (lit(r)
          ? row(
              sel("Knot", r, "wick", names("Knot"), refresh),
              num("Knotů na kus", r, "wicks", refresh),
            )
          : "") +
        row(
          field("Zrání (dny)", r, "cure", "number", 'id="days"', refresh),
          sel("Obtížnost", r, "level", ["Snadná", "Střední", "Pokročilá"]),
        ) +
        hint(
          "Po změně vosku ověř dobu zrání a postup podle jeho technického listu.",
        ) +
        btn(
          "＋ Nový materiál",
          () => matDialog(material("", "Vosk")),
          "secondary wide",
        ),
    ) +
    r.parts.map(editorPart).join("") +
    btn(
      "＋ Přidat vrstvu nebo část",
      () => {
        r.parts.push(part("Vrstva " + (r.parts.length + 1), 50));
        redraw();
      },
      "secondary wide",
    ) +
    box(
      h2("Hotové ozdoby a obaly") +
        help("attach", "Připevnění ozdob") +
        hint(
          "Započítají se zvlášť. Stejnou ozdobu už nepřidávej jako vrstvu.",
        ) +
        r.items
          .map((x, i) =>
            between(
              row(
                sel("Položka", x, "name", names("Ozdoba", "Obal"), refresh),
                num("ks na svíčku", x, "q", refresh),
              ),
              remove(r.items, i),
            ),
          )
          .join("") +
        btn("＋ Přidat", () => {
          const name = names("Ozdoba", "Obal")[0];
          if (!name)
            return matDialog(material("", "Ozdoba"), (name) =>
              r.items.push({ name, q: 1 }),
            );
          r.items.push({ name, q: 1 });
          redraw();
        }),
    ) +
    box(
      field("Poznámky", r, "notes", "area") +
        field("Zdroj (https)", r, "source") +
        sel("Hodnocení", r, "rating", [0, 1, 2, 3, 4, 5]) +
        photo(r) +
        (r.photo
          ? btn(
              "Odstranit fotku",
              () => {
                delete r.photo;
                redraw();
              },
              "danger",
            )
          : ""),
    ) +
    '<div id="totals">' +
    between(
      '<span id="amount">' +
        fmt(plan(r, D.materials).mass * r.count) +
        " g · " +
        fmt(plan(r, D.materials).cost) +
        " Kč</span>",
      btn("Souhrn ↓", () => $("#res").scrollIntoView(), ""),
    ) +
    '</div></div><div class="stick"><div id="res">' +
    summary(r, plan(r, D.materials)) +
    "</div>" +
    btn("Uložit recept", saveRecipe, "primary wide") +
    (editing
      ? btn("Uložit jako nový", () => saveRecipe(true), "secondary wide")
      : "") +
    "</div></div>"
  );
}
function saveRecipe(asCopy) {
  const r = copy(draft),
    old = asCopy === true ? null : mine(editing);
  if (
    !r.title.trim() ||
    !r.parts.every((p) => p.name.trim()) ||
    r.cure < 0 ||
    r.cure > 3650
  )
    return alert("Zkontroluj názvy a dobu zrání.");
  const errors = plan(r, D.materials).errors;
  if (errors.length) return alert(errors.join("\n"));
  if (!Number.isFinite(plan(r, D.materials).mass))
    return alert("Zkontroluj hmotnosti.");
  r.id = old?.id || uid();
  r.rev = (old?.rev || 0) + 1;
  r.history = old ? [{ ...old, history: [] }, ...(old.history || [])] : [];
  D.recipes = [r, ...D.recipes.filter((v) => v.id !== r.id)];
  save();
  dirty = false;
  openR(r);
}
function capacity(r) {
  const m = find(r.vessel) || {},
    q = {
      water: m.water,
      ml: m.ml,
      d: m.diam,
      h: m.height,
      density: m.density,
      g: m.capacity,
    };
  function show() {
    const vol = q.ml || q.water || (Math.PI * (q.d / 2) ** 2 * q.h) / 1000;
    const g = q.g || vol * q.density;
    return g > 0
      ? btn(
          "Použít " + fmt(g) + " g pro základ",
          () => {
            r.parts[0].g = +g.toFixed(2);
            redraw();
          },
          "primary wide",
        )
      : hint("Doplň měření a hustotu směsi.");
  }
  function update() {
    $("#massGuess").innerHTML = show();
  }
  pop(
    "Kapacita",
    hint(
      "Přednost má zvážená náplň, pak objem, voda a nakonec válcový odhad. Uvažuj jen prostor pro základ po odečtení ostatních částí. Nádobu před výrobou dokonale vysuš.",
    ) +
      num("Zvážená náplň (g)", q, "g", update) +
      row(
        num("Objem (ml)", q, "ml", update),
        num("Voda (g)", q, "water", update),
      ) +
      row(
        num("Průměr (mm)", q, "d", update),
        num("Výška plnění (mm)", q, "h", update),
      ) +
      num("Hustota směsi (g/ml)", q, "density", update) +
      '<div id="massGuess">' +
      show() +
      "</div>",
  );
}
function matDialog(orig, created) {
  const m = copy(orig),
    existing = !!orig.name;
  function draw() {
    const kind = m.kind;
    const extra = {
      Vosk: [
        ["melt", "Bod tání °C"],
        ["add", "Vůně při °C"],
        ["pour", "Lití °C"],
        ["max", "Max. % z vosku"],
        ["cure", "Zrání (dny)"],
      ],
      Vůně: [
        ["ifra", "IFRA 12 (% výrobku)"],
        ["limit", "Výrobce (% výrobku)"],
        ["flash", "Bod vzplanutí °C"],
      ],
      Nádoba: [
        ["diam", "Vnitřní Ø mm"],
        ["height", "Výška plnění mm"],
        ["ml", "Objem ml"],
        ["water", "Voda g"],
        ["capacity", "Náplň g"],
        ["density", "Hustota g/ml"],
        ["tare", "Prázdná g"],
      ],
      Forma: [
        ["slots", "Dutiny"],
        ["capacity", "Jeden odlitek g"],
        ["diam", "Průměr mm"],
      ],
      Ozdoba: [
        ["weight", "Hmotnost g/ks"],
        ["slots", "Dutiny formy"],
      ],
      Knot: [
        ["minD", "Od Ø mm"],
        ["maxD", "Do Ø mm"],
      ],
    };
    extra.Gel = extra.Vosk;
    pop(
      existing ? m.name : "Nová položka",
      (existing
        ? hint(kind)
        : field("Název produktu", m, "name") +
          sel("Druh", m, "kind", kinds, draw)) +
        help(
          {
            Vosk: "choose",
            Gel: "gel",
            Vůně: "ifra",
            Knot: "wick",
            Barva: "liquid",
          }[kind] || "store",
          "Rady k materiálu",
        ) +
        field("Typ, řada nebo výrobce", m, "type") +
        row(
          num("Zásoba (" + unit(m) + ")", m, "qty"),
          num("Kč / " + (unit(m) === "g" ? "kg" : "ks"), m, "price"),
        ) +
        row(num("Hlásit pod", m, "low"), field("Šarže", m, "lot")) +
        (["Vosk", "Gel"].includes(kind)
          ? sel("Použití", m, "use", [
              "",
              "Nádobová",
              "Forma",
              "Vonný vosk",
              "Dekorace",
            ]) + field("Pokyny ke zpracování", m, "process", "area")
          : "") +
        (extra[kind] || []).map(([k, t]) => num(t, m, k)).join("") +
        (kind === "Vůně"
          ? field("Polarita", m, "polarity") +
            sel("Výrobce potvrzuje použití s vybraným gelem", m, "compat", [
              "Neověřeno",
              "Ano",
              "Ne",
            ])
          : "") +
        (["Vůně", "Barvivo", "Přísada"].includes(kind)
          ? sel("Doložená kompatibilita s gelem", m, "gelFor", [
              "",
              ...names("Gel"),
            ])
          : "") +
        (kind === "Knot"
          ? sel("Tabulka výrobce pro bázi", m, "wax", [
              "",
              ...names("Vosk", "Gel"),
            ])
          : "") +
        (kind === "Ozdoba"
          ? sel("Forma", m, "form", ["", ...names("Forma")]) +
            sel("Materiál odlitku", m, "wax", ["", ...names("Vosk", "Gel")])
          : "") +
        field("Poznámky a zkušenosti", m, "note", "area") +
        field("Technický list (https)", m, "source") +
        link(m.source, "Otevřít podklady") +
        field("Dodavatel", m, "vendor") +
        field("Odkaz na obchod (https)", m, "shop") +
        link(m.shop, "Obchod") +
        (m.photo ? pic(m) : "") +
        photo(m) +
        btn(
          "Uložit položku",
          () => {
            m.name = m.name.trim();
            if (!m.name) return alert("Zadej název produktu.");
            if (!existing && find(m.name)) {
              const alt = m.name + " · " + m.kind;
              if (find(alt) || find(m.name).kind === m.kind)
                return alert(
                  "Tento název už je ve skladu. Doplň například výrobce.",
                );
              if (
                !confirm(
                  "Jméno už používá jiný materiál. Uložit jako " + alt + "?",
                )
              )
                return;
              m.name = alt;
            }
            if (
              Object.values(m).some((v) => typeof v === "number" && v < 0) ||
              [m.ifra, m.max, m.limit].some((v) => v > 100) ||
              (unit(m) === "ks" && !Number.isInteger(m.qty))
            )
              return alert("Zkontroluj množství a limity.");
            if (existing) Object.assign(orig, m);
            else {
              D.materials.push(m);
              created?.(m.name);
            }
            save();
            if (page === "edit") redraw();
            else render();
          },
          "primary wide",
        ) +
        (existing
          ? btn(
              "Vytvořit podobný produkt",
              () => matDialog({ ...m, name: "", qty: 0 }),
              "secondary wide",
            )
          : ""),
    );
  }
  draw();
}
function stock() {
  const list = D.materials.filter(
    (m) => !stockFilter || m.kind === stockFilter,
  );
  const buy = [
    ...new Set([
      ...(D.buy || []),
      ...D.materials
        .filter((m) => m.low > m.qty)
        .map((m) => m.name + " · " + fmt(m.low - m.qty) + " " + unit(m)),
    ]),
  ];
  return (
    between(
      h1("Můj sklad"),
      btn("＋ Přidat", () => matDialog(material("", "Vosk")), "primary"),
    ) +
    hint(
      "Výchozí názvy jsou předlohy. Zadej přesné výrobky, ceny a zásoby podle obalu a technických listů.",
    ) +
    fold(
      "Nákupní seznam · " + buy.length,
      buy.map((t) => "<p>□ " + esc(t) + "</p>").join("") +
        btn("Vyčistit seznam z receptu", () => {
          D.buy = [];
          save();
          render();
        }),
    ) +
    sel(
      "Druh materiálu",
      { stockFilter },
      "stockFilter",
      ["", ...kinds],
      (v) => {
        stockFilter = v;
        render();
      },
    ) +
    list
      .map((m) =>
        box(
          between(
            "<div>" +
              hint(m.kind + (m.type ? " · " + m.type : "")) +
              "<h3>" +
              esc(m.name) +
              "</h3></div>",
            btn(
              fmt(m.qty) + " " + unit(m),
              () => matDialog(m),
              "secondary",
              "Upravit " + m.name,
            ),
          ) +
            (m.low > m.qty ? '<span class="tag">Dochází</span>' : "") +
            hint(fmt(m.price) + " Kč/" + (unit(m) === "g" ? "kg" : "ks")) +
            '<div class="tools">' +
            btn("Upravit", () => matDialog(m), "") +
            btn(
              "＋ Nákup",
              () => {
                const q = { qty: 0, price: m.price };
                pop(
                  m.name,
                  num("Doplnit (" + unit(m) + ")", q, "qty") +
                    num("Kč / " + (unit(m) === "g" ? "kg" : "ks"), q, "price") +
                    btn(
                      "Přijmout na sklad",
                      () => {
                        if (
                          !(q.qty > 0) ||
                          q.price < 0 ||
                          (unit(m) === "ks" && !Number.isInteger(q.qty))
                        )
                          return;
                        m.qty = Number(m.qty) + q.qty;
                        m.price = q.price;
                        (m.purchases ??= []).unshift({
                          ...q,
                          time: Date.now(),
                        });
                        save();
                        render();
                      },
                      "primary wide",
                    ) +
                    (m.purchases || [])
                      .map((x) =>
                        line(
                          date(x.time),
                          x.qty + " " + unit(m) + " · " + x.price + " Kč/jedn.",
                        ),
                      )
                      .join(""),
                );
              },
              "",
            ) +
            link(m.shop, "Koupit") +
            "</div>",
        ),
      )
      .join("")
  );
}
function steps(r, p) {
  const out = [
    "Zkontroluj dokumentaci, vhodnost nádoby nebo formy a kompatibilitu všech složek. Připrav suché pomůcky, váhu a teploměr. Větrej, děti a zvířata drž mimo dílnu.\n" +
      r.notes,
  ];
  if (lit(r))
    out.push(
      "Připrav vedení a upevnění knotů podle výrobce. Na kus použij " +
        r.wicks +
        " × " +
        r.wick +
        ".",
    );
  r.parts.forEach((v, i) => {
    const a = p.parts[i],
      m = a.m;
    out.push(
      v.name +
        " · Navaž zvlášť\n" +
        a.lines.map(([name, q]) => name + "   " + fmt(q) + " g").join("\n"),
    );
    out.push(
      v.name +
        " · Připrav směs podle výrobce. Teplotu průběžně kontroluj. Nenechávej ohřev bez dozoru.\n" +
        (m?.process || "") +
        (a.oilg && m?.add
          ? "\nVůni přidej při " + m.add + " °C podle podkladů."
          : "") +
        (a.isGel
          ? "\nU gelu ověř kompatibilitu každé složky a dodrž gelový postup."
          : ""),
    );
    out.push(
      v.name +
        " · " +
        (v.note || "Zpracuj podle pokynů pro danou část a nech ztuhnout.") +
        (m?.pour ? "\nTeplota lití dle podkladů " + m.pour + " °C" : "") +
        "\nNa kus " +
        fmt(v.g) +
        " g. Před další vrstvou ověř stav povrchu.",
    );
  });
  out.push(
    "Zkontroluj úplné ztuhnutí a stav výrobku. " +
      (r.items.length
        ? r.items.map((x) => x.name + " × " + x.q + " na kus").join(", ")
        : "") +
      "\n" +
      (lit(r)
        ? "Po zrání proveď test hoření pod dohledem."
        : "Bez knotu. Nezapaluj."),
  );
  return out;
}
let runId, wake;
function start(r) {
  const p = plan(r, D.materials);
  if (p.errors.length) return alert(p.errors.join("\n"));
  if (!mine(r.id))
    return pop(
      "Připrav vlastní recept",
      hint(
        "Jde o neotestovanou inspiraci. Uprav suroviny, množství, postup a dobu zrání podle výrobků, které máš doma.",
      ) + btn("Vytvořit vlastní", () => edit(r, false), "primary wide"),
    );
  if (
    !confirm(
      "Ověřila jsi použití materiálů, limity, postup a upozornění? Zahájením se uloží pracovní dávka.",
    )
  )
    return;
  const b = {
    id: uid(),
    time: Date.now(),
    r: copy({ ...r, history: [] }),
    steps: steps(r, p),
    index: 0,
    tests: [],
    lines: p.a.map((x) => ({
      name: x.m.name,
      unit: unit(x.m),
      q: x.q,
      actual: x.q,
      reuse: x.reuse,
      lot: x.m.lot,
    })),
    cost: p.cost,
  };
  D.runs.unshift(b);
  save();
  openRun(b);
}
function openRun(b) {
  runId = b.id;
  go("run");
}
function status(b) {
  if (!b.done) return "Krok " + (b.index + 1) + " z " + b.steps.length;
  if (b.closed) return "Dokončeno";
  if (!b.until) return "Zrání neurčeno";
  return b.until > Date.now()
    ? "Zraje do " + date(b.until)
    : lit(b.r)
      ? "Čeká na test"
      : "Po zrání";
}
function runCard(b) {
  return box(
    between(
      "<div>" +
        hint(date(b.time) + " · " + b.r.count + " ks") +
        "<h3>" +
        esc(b.r.title) +
        "</h3>" +
        hint(status(b)) +
        "</div>",
      btn("Otevřít", () => openRun(b)),
    ) +
      (!b.done
        ? '<progress max="' +
          b.steps.length +
          '" value="' +
          b.index +
          '"></progress>'
        : ""),
  );
}
function runView() {
  const b = D.runs.find((x) => x.id === runId);
  if (!b) return back("work", "Dílna");
  const r = b.r;
  const persist = () => save();
  return (
    back("work", "Dílna") +
    h1(r.title) +
    help("diagnosis", "Něco se nepovedlo?", b) +
    help(
      !b.done && !b.index
        ? "bench"
        : !b.done && b.index === 1 && lit(r)
          ? "center"
          : guideTopic(r),
      "Postup v Rádci",
      b,
    ) +
    hint(
      date(b.time) +
        " · " +
        r.count +
        " ks · verze " +
        r.rev +
        " · " +
        fmt(b.cost) +
        " Kč",
    ) +
    (!b.done
      ? '<div class="hero">' +
        hint(status(b)) +
        '<progress max="' +
        b.steps.length +
        '" value="' +
        (b.index + 1) +
        '"></progress><p style="font-size:20px">' +
        esc(b.steps[b.index]) +
        "</p>" +
        row(
          btn(
            "Zpět",
            () => {
              if (b.index) b.index--;
              save();
              render();
            },
            "",
          ),
          btn(
            b.index === b.steps.length - 1 ? "Dokončit" : "Další krok",
            () => {
              if (b.index === b.steps.length - 1) return finish(b);
              b.index++;
              save();
              render();
            },
            "gold",
          ),
        ) +
        "</div>" +
        clocks() +
        btn("Pozastavit a odejít", () => go("work")) +
        btn(
          "Nezhasínat displej",
          async () => {
            try {
              wake = await navigator.wakeLock.request("screen");
              toast("Displej zůstane aktivní v popředí");
            } catch {
              toast("Toto zařízení funkci nepodporuje");
            }
          },
          "",
        )
      : '<div class="hero">' +
        h2(status(b)) +
        (b.until ? btn("Termín do kalendáře", () => calendar(b), "gold") : "") +
        hint(b.deducted ? "Spotřeba odečtena" : "Bez odečtu zásob") +
        "</div>") +
    fold(
      "Navážky a šarže",
      b.lines
        .map((x) =>
          b.done
            ? line(x.name + " " + (x.lot || ""), fmt(x.actual) + " " + x.unit)
            : num(
                x.name + " · plán " + fmt(x.q) + " " + x.unit,
                x,
                "actual",
                persist,
              ),
        )
        .join(""),
    ) +
    box(
      h2("Výrobní deník") +
        row(
          num("Okolí °C", b, "room", persist),
          num("Hodnocení 1–5", b, "rating", persist),
        ) +
        field("Teploty, čas a poznámky", b, "notes", "area", persist) +
        (b.photo ? pic(b) : "") +
        btn("Přidat fotku", () => {
          const q = {};
          pop(
            "Výsledek",
            photo(q) +
              btn(
                "Uložit",
                () => {
                  if (q.photo) {
                    b.photo = q.photo;
                    save();
                    render();
                  }
                },
                "primary wide",
              ),
          );
        }),
    ) +
    (b.done
      ? btn("Vytvořit etiketu", () => labelTool(r, b), "secondary wide") +
        (lit(r)
          ? box(
              h2("Testy hoření") +
                help("burn", "Jak testovat", b) +
                hint(
                  "Testuj pod stálým dohledem na nehořlavé podložce po celou životnost svíčky. Při nestabilitě, přehřátí či vznícení dekorací bezpečně ukonči test. Dodrž pokyny výrobce.",
                ) +
                link(
                  cs + "learning/how-to-conduct-a-burn-test/",
                  "Postup testování",
                ) +
                b.tests
                  .map((x, i) =>
                    fold(
                      "Cyklus " + (i + 1) + " · " + date(x.time),
                      Object.entries(x)
                        .filter(([k]) => !["time", "photo"].includes(k))
                        .map(([k, v]) => line(k, v))
                        .join("") + (x.photo ? pic(x) : ""),
                    ),
                  )
                  .join("") +
                btn("＋ Zapsat test", () => burn(b), "primary wide"),
            )
          : "") +
        btn(
          b.closed ? "Vrátit do dílny" : "Uzavřít záznam",
          () => {
            b.closed = !b.closed;
            save();
            render();
          },
          "secondary wide",
        )
      : "") +
    fold(
      "Recept této dávky",
      b.steps.map((t) => "<p>" + esc(t) + "</p>").join(""),
    ) +
    btn(
      "Odstranit záznam",
      () => {
        if (confirm("Trvale odstranit záznam? Stav skladu se nezmění.")) {
          D.runs = D.runs.filter((x) => x !== b);
          save();
          go("work");
        }
      },
      "danger",
    )
  );
}
function finish(b) {
  const q = { days: b.r.cure, subtract: false };
  pop(
    "Dokončit dávku",
    hint(
      "Před odečtením zkontroluj skutečné navážky. Formy zůstávají ve skladu.",
    ) +
      num("Dny zrání podle výrobce", q, "days") +
      field("Odečíst skutečnou spotřebu", q, "subtract", "checkbox") +
      btn(
        "Potvrdit dokončení",
        () => {
          if (
            b.done ||
            q.days < 0 ||
            q.days > 3650 ||
            b.lines.some(
              (x) =>
                x.actual === "" ||
                x.actual < 0 ||
                (x.unit === "ks" && !Number.isInteger(x.actual)),
            )
          )
            return alert("Zkontroluj dny a navážky.");
          if (q.subtract) {
            const used = b.lines.filter((x) => !x.reuse);
            if (used.some((x) => find(x.name).qty + 1e-8 < x.actual))
              return alert("Nedostatek zásob. Doplň sklad nebo vypni odečet.");
            for (const x of used)
              find(x.name).qty = Math.max(0, find(x.name).qty - x.actual);
          }
          b.done = Date.now();
          b.deducted = q.subtract;
          b.until = q.days === "" ? null : b.done + q.days * 86400000;
          wake?.release();
          save();
          render();
        },
        "primary wide",
      ),
  );
}
function burn(b) {
  const t = { time: Date.now() };
  pop(
    "Nový cyklus",
    [
      "Doba (min)",
      "Plamen (mm)",
      "Průměr jezírka (mm)",
      "Hloubka (mm)",
      "Nádoba (°C)",
    ]
      .map((k) => num(k, t, k))
      .join("") +
      [
        "Knot a stabilita",
        "Saze a kouř",
        "Pohyb dekorací",
        "Intenzita vůně",
        "Výsledek a důvod ukončení",
      ]
        .map((k) => field(k, t, k))
        .join("") +
      photo(t) +
      btn(
        "Uložit test",
        () => {
          b.tests.push(t);
          save();
          render();
        },
        "primary wide",
      ),
  );
}
function calendar(b) {
  const iso =
    new Date(b.until).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  download(
    "PawLight.ics",
    new Blob(
      [
        [
          "BEGIN:VCALENDAR",
          "VERSION:2.0",
          "PRODID:-//PawLight//CS",
          "BEGIN:VEVENT",
          "UID:" + b.id + "@pawlight",
          "DTSTAMP:" +
            new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) +
            "Z",
          "DTSTART:" + iso,
          "SUMMARY:Konec zrání – " + b.r.title.replace(/[\r\n;,]/g, " "),
          "END:VEVENT",
          "END:VCALENDAR",
        ].join("\r\n"),
      ],
      { type: "text/calendar" },
    ),
  );
}
function clocks() {
  return box(
    between(
      h2("Časovače"),
      btn("＋ Čas", () => {
        const q = { name: "Časovač", min: 2 };
        pop(
          "Časovač",
          field("Název", q, "name") +
            num("Minuty", q, "min") +
            btn(
              "Spustit",
              () => {
                if (q.min > 0) {
                  D.timers.push({
                    name: q.name,
                    end: Date.now() + q.min * 60000,
                  });
                  save();
                  render();
                }
              },
              "primary wide",
            ),
        );
      }),
    ) +
      D.timers
        .map((t, i) =>
          between(
            "<div>" +
              esc(t.name) +
              '<div class="timer" data-clock="' +
              i +
              '"></div></div>',
            btn(
              "Zrušit",
              () => {
                D.timers.splice(i, 1);
                save();
                render();
              },
              "danger",
            ),
          ),
        )
        .join("") +
      hint(
        "Na pozadí nemusí přijít upozornění. Pro nezbytné alarmy použij Hodiny v telefonu.",
      ),
  );
}
function tick() {
  if (!D) return;
  document.querySelectorAll("[data-clock]").forEach((el) => {
    const t = D.timers[el.dataset.clock],
      n = Math.max(0, Math.ceil((t.end - Date.now()) / 1000));
    el.textContent = n
      ? Math.floor(n / 60) + "∶" + String(n % 60).padStart(2, "0")
      : "Hotovo";
  });
  for (const t of D.timers)
    if (!t.sent && Date.now() >= t.end) {
      t.sent = true;
      save();
      toast(t.name + " – čas vypršel");
    }
}
setInterval(tick, 1000);
function work() {
  return (
    h1("Dílna") +
    clocks() +
    btn("Něco se nepovedlo?", () => guide.open("diagnosis"), "secondary wide") +
    fold(
      "Bezpečnost a zdroje",
      "<p>Pracuj pod dohledem, větrej a materiály drž mimo dosah dětí i zvířat. Vynech hořlavé dekorace. Vznícený vosk nikdy nehas vodou. Ověř kompatibilitu všech složek a dokumentaci pro hotový výrobek.</p>" +
        [
          [
            "https://candles.org/ncas-report-on-botanical-candles/",
            "Rizika přírodních dekorací",
          ],
          [gelDoc, "Gel Penreco"],
          [
            "https://ifrafragrance.org/safe-use/standards-documentation",
            "IFRA",
          ],
          [cs + "learning/wick-guide/", "Knoty"],
        ]
          .map(([u, l]) => "<p>" + link(u, l) + "</p>")
          .join(""),
    ) +
    h2("Kalendář zrání") +
    (D.runs
      .filter((b) => b.until && !b.closed)
      .sort((a, b) => a.until - b.until)
      .map((b) =>
        between(
          "<span>" + esc(date(b.until) + " · " + b.r.title) + "</span>",
          btn("Do kalendáře", () => calendar(b), ""),
        ),
      )
      .join("") || hint("Po dokončení výroby se zde zobrazí termíny zrání.")) +
    h2("Výrobní deník") +
    (D.runs.map(runCard).join("") ||
      box(
        "Zatím tu nejsou žádné dávky. Otevři vlastní recept a zahaj výrobu.",
      )) +
    h2("Porovnání testů") +
    D.runs
      .flatMap((b) =>
        b.tests.map((t) =>
          line(
            b.r.title + " · " + b.r.wick + " · " + date(t.time),
            (t["Doba (min)"] || "–") +
              " min · " +
              (t["Výsledek a důvod ukončení"] || "–"),
          ),
        ),
      )
      .join("")
  );
}
function labelTool(r, b) {
  const q = {
    type: "Kulatá",
    size: 60,
    count: 1,
    title: r.title,
    sub: [
      ...new Set(
        r.parts.flatMap((p) => (p.rate ? p.oils.map((x) => x.name) : [])),
      ),
    ].join(" · "),
    message: "",
    lot: b ? date(b.time) + " · " + b.id.slice(0, 6) : "",
  };
  const mass = plan(r, D.materials).mass;
  const logo = new Image();
  logo.src = "brand/pawlight.svg";
  function draw() {
    const c = $("#label");
    if (!c) return;
    const size = Math.max(25, Math.min(180, q.size)),
      w = Math.round(size * 12),
      h = q.type === "Kulatá" ? w : Math.round(w * 0.73);
    c.width = w;
    c.height = h;
    c.style.width = Math.min(330, w) + "px";
    const g = c.getContext("2d");
    g.scale(w / 1000, w / 1000);
    const H = (h / w) * 1000;
    g.fillStyle = "#fcf7ed";
    g.strokeStyle = "#bc804a";
    g.lineWidth = 4;
    g.beginPath();
    if (q.type === "Kulatá") g.arc(500, 500, 493, 0, Math.PI * 2);
    else g.rect(5, 5, 990, H - 10);
    g.fill();
    g.stroke();
    const y = H / 2;
    if (logo.naturalWidth) g.drawImage(logo, 330, y - 367, 340, 340);
    g.textAlign = "center";
    g.fillStyle = "#203f36";
    const text = (s, n, offset, width = 840) => {
      g.font = n + "px Georgia";
      g.fillText(s, 500, y + offset, width);
    };
    if (q.type === "Spodní štítek") {
      text(q.title, 62, 20);
      text(fmt(mass) + " g · " + q.lot, 33, 78);
      text(lit(r) ? "Nenechávej hořet bez dozoru." : "Nezapalovat.", 39, 145);
      text("Mimo dosah dětí a zvířat.", 39, 205);
      text(lit(r) ? "Daleko od hořlavin." : q.message, 36, 260);
    } else {
      text(q.title, 82, 42);
      text(q.sub, 44, 114);
      text(fmt(mass) + " g" + (lit(r) ? "" : " · Nezapalovat"), 38, 184, 750);
      text(q.message, q.type === "Dárková karta" ? 51 : 38, 246, 740);
      text(q.lot, 30, 301, 630);
    }
  }
  const show = () => {
    pop(
      "Etiketa",
      row(
        sel(
          "Tvar",
          q,
          "type",
          ["Kulatá", "Obdélník", "Dárková karta", "Spodní štítek"],
          draw,
        ),
        num("Šířka mm", q, "size", draw),
        num("Kopie", q, "count"),
      ) +
        field("Název", q, "title", "text", "", draw) +
        field("Vůně nebo vosk", q, "sub", "text", "", draw) +
        field("Věnování nebo pokyny", q, "message", "text", "", draw) +
        field("Datum a šarže", q, "lot", "text", "", draw) +
        '<canvas id="label"></canvas>' +
        hint(
          "Dekorativní tisk pro domácí použití. Nenahrazuje povinné značení. Šířka 25–180 mm, tisk na A4 ve skutečné velikosti.",
        ) +
        row(
          btn("Stáhnout PNG", () =>
            $("#label").toBlob((blob) => download("PawLight.png", blob)),
          ),
          btn(
            "Tisk / PDF",
            async () => {
              if (
                !Number.isInteger(q.count) ||
                q.count < 1 ||
                q.count > 100 ||
                q.size < 25 ||
                q.size > 180
              )
                return alert("Zkontroluj počet (1–100) a šířku.");
              const data = $("#label").toDataURL();
              const sheet =
                $("#sheet") ||
                document.body.appendChild(document.createElement("div"));
              sheet.id = "sheet";
              sheet.innerHTML = "";
              for (let i = 0; i < q.count; i++) {
                const im = new Image();
                im.src = data;
                im.style.width = q.size + "mm";
                sheet.append(im);
              }
              await sheet.firstChild.decode();
              modal.close();
              window.print();
              sheet.remove();
            },
            "primary",
          ),
        ),
    );
    draw();
  };
  logo.onload = draw;
  show();
}
function restore(data) {
  if (!data || typeof data !== "object") throw Error();
  const arr = Array.isArray;
  const ratios = (list) =>
    arr(list) &&
    list.length > 0 &&
    list.every((x) => typeof x.name === "string" && Number.isFinite(x.pct));
  const validR = (r) =>
    typeof r.title === "string" &&
    Number.isInteger(r.count) &&
    arr(r.parts) &&
    r.parts.length > 0 &&
    arr(r.items) &&
    r.parts.every(
      (p) =>
        ratios(p.waxes) &&
        ratios(p.oils) &&
        arr(p.extras) &&
        Number.isFinite(p.g) &&
        Number.isFinite(p.rate),
    );
  if (arr(data)) {
    const rows = legacy(data);
    if (!rows.every(validR)) throw Error();
    D.recipes.push(...rows);
  } else if (data.recipe && validR(data.recipe) && arr(data.materials)) {
    const r = data.recipe;
    if (
      !data.materials.every(
        (m) => typeof m.name === "string" && kinds.includes(m.kind),
      )
    )
      throw Error();
    const imported = copy(data.materials);
    for (const m of imported) {
      const prev = find(m.name);
      if (prev && prev.kind !== m.kind) throw Error();
    }
    const merged = [
      ...D.materials,
      ...imported
        .filter((m) => !find(m.name))
        .map((m) => ({ ...m, qty: 0, price: 0 })),
    ];
    if (plan(r, merged).errors.length) throw Error();
    D.materials = merged;
    D.recipes.unshift({ ...r, id: uid(), history: [], rev: 1 });
  } else {
    if (
      data.format !== "PawLight-2" ||
      ![
        "recipes",
        "materials",
        "favorites",
        "hidden",
        "runs",
        "timers",
        "mixes",
        "trash",
      ].every((k) => arr(data.state[k]))
    )
      throw Error();
    const state = data.state;
    if (
      !state.mixes.every((x) => ratios(x.items)) ||
      !state.recipes.every(validR) ||
      !state.trash.every(validR) ||
      !state.materials.every(
        (m) => kinds.includes(m.kind) && typeof m.name === "string",
      ) ||
      !state.runs.every(
        (b) =>
          validR(b.r) &&
          Number.isInteger(b.index) &&
          arr(b.tests) &&
          arr(b.steps) &&
          arr(b.lines),
      )
    )
      throw Error();
    if (
      !confirm(
        "Nahradit všechna místní data zálohou? Před pokračováním si ulož aktuální stav.",
      )
    )
      return;
    D = { ...state, version: D.version };
  }
  save();
  term = cat = level = "";
  tab = "Moje";
  go("library", true);
  toast("Data načtena");
}
function backups() {
  const id = act(async (el) => {
    const file = el.files[0];
    if (!file) return;
    try {
      restore(JSON.parse(await file.text()));
    } catch {
      alert("Neplatná záloha nebo recept.");
    }
    el.value = "";
  });
  pop(
    "Data a zálohování",
    hint(
      "Recepty, fotky a deník jsou jen v tomto zařízení. Před smazáním dat nebo změnou telefonu stáhni zálohu do Souborů.",
    ) +
      (D.lastBackup
        ? "<p>Poslední export " + date(D.lastBackup) + "</p>"
        : "") +
      btn(
        "Stáhnout celou dílnu",
        () => {
          D.lastBackup = Date.now();
          json("PawLight-" + new Date().toISOString().slice(0, 10), {
            format: "PawLight-2",
            state: D,
          });
          save();
        },
        "primary wide",
      ) +
      '<label>Načíst zálohu nebo sdílený recept<input type="file" accept=".json,application/json" data-f="' +
      id +
      '"></label>' +
      hint(
        "Načítej jen důvěryhodné soubory. Starší záloha nebo jednotlivý recept se přidá ke stávajícím datům.",
      ),
  );
}
const views = {
  home,
  library,
  detail,
  edit: editor,
  calc,
  stock,
  run: runView,
  work,
};

$("#settings").onclick = () =>
  pop(
    "Nastavení",
    btn(
      D.dark ? "Světlý režim" : "Tmavý režim",
      () => {
        D.dark = !D.dark;
        save();
        render();
      },
      "secondary wide",
    ) +
      btn("Data a zálohování", backups, "secondary wide") +
      h2("PawLight 2.2") +
      btn("Vyhledat aktualizace", () => updates.check(true), "secondary wide") +
      '<p id="updateStatus" role="status"></p>' +
      h2("Instalace na iPhone") +
      "<p>V Safari vyber Sdílet → Přidat na plochu. Zapni otevření jako webové aplikace a poprvé ji spusť s připojením. Data ze Safari případně přenes zálohou.</p>" +
      hint(
        navigator.serviceWorker?.controller
          ? "Offline režim aktivní"
          : "Offline režim zatím nepotvrzen",
      ) +
      hint("Ilustrace předloh vytvořené pomocí AI."),
  );
boot();
updates.start();
