"use strict";
const updates = (() => {
  const sw = navigator.serviceWorker;
  const recovery = document.getElementById("recover");
  let controller = sw?.controller;
  let registration, checking, deferred, applying, changed, lastCheck = 0;
  let timer;
  const prompt = document.createElement("dialog");
  prompt.setAttribute("aria-label", "Aktualizace aplikace");
  prompt.innerHTML = `
    <h2>Je dostupná nová verze PawLight</h2>
    <p>Aktualizace zachová uložené recepty a záznamy. Aplikace se znovu načte.</p>
    <p role="status"></p>
    <button class="primary wide">Aktualizovat nyní</button>
    <button class="wide">Později</button>`;
  const applyButton = prompt.querySelector(".primary");
  if (!recovery) document.body.append(prompt);
  function status(text) {
    const area = document.getElementById("updateStatus");
    if (area) area.textContent = text;
    prompt.querySelector("[role=status]").textContent = prompt.open ? text : "";
  }
  function offer(manual = false) {
    if (applying || (!changed && !registration?.waiting)) return;
    if (recovery) return apply();
    if (!manual && (deferred || document.hidden || document.querySelector("dialog[open]") || page === "edit")) return;
    if (dirty || page === "edit") {
      status("Aktualizace je připravená. Nejdřív dokonči úpravu receptu.");
      return;
    }
    status("");
    if (!prompt.open) prompt.showModal();
  }
  function finish() {
    clearTimeout(timer);
    if (recovery) location.replace("./");
    else location.reload();
  }
  function apply() {
    if (changed) return finish();
    const waiting = registration?.waiting;
    if (!waiting) return check(true);
    applying = true;
    applyButton.disabled = true;
    status("Spouštím novou verzi…");
    timer = setTimeout(() => {
      applying = false;
      applyButton.disabled = false;
      if (recovery) recovery.disabled = false;
      status("Aktualizaci se nepodařilo potvrdit. Zkus to znovu.");
    }, 15000);
    waiting.postMessage("activate");
  }
  applyButton.onclick = apply;
  prompt.querySelector("button:last-of-type").onclick = () => prompt.close();
  prompt.onclose = () => { deferred = true; };
  function installed(worker, activating = false) {
    return new Promise((resolve, reject) => {
      function inspect() {
        if (worker.state === "installing" || (activating && worker.state === "activating")) return;
        worker.removeEventListener("statechange", inspect);
        if (worker.state === "redundant") reject(new Error("install"));
        else resolve();
      }
      worker.addEventListener("statechange", inspect);
      inspect();
    });
  }
  async function check(manual = false) {
    if (manual) deferred = false;
    if (changed || registration?.waiting) return offer(manual);
    if (!sw) return status("Tento prohlížeč nepodporuje offline aktualizace.");
    if (!navigator.onLine) return status("Pro kontrolu aktualizací se připoj k internetu.");
    if (manual) status("Hledám aktualizace…");
    if (!checking) {
      lastCheck = Date.now();
      checking = (async () => {
        registration ??= await sw.register("./sw.js", {updateViaCache:"none"});
        if (!registration.installing && !registration.waiting) await registration.update();
        if (registration.installing) await installed(registration.installing);
      })().finally(() => { checking = null; });
    }
    try {
      await checking;
      if (registration.waiting || changed) return offer(manual);
      if (recovery) {
        const active = (await sw.ready).active;
        if (active) await installed(active, true);
        return finish();
      }
      status("Používáš nejnovější dostupnou verzi.");
    } catch {
      status("Kontrola se nezdařila. Ověř připojení a zkus to znovu.");
    }
  }
  function start() {
    if (!sw) return;
    sw.addEventListener("controllerchange", () => {
      if (!sw.controller) return;
      if (controller && controller !== sw.controller) changed = true;
      controller = sw.controller;
      if (applying) return finish();
      if (!recovery) offer();
    });
    if (recovery) return;
    check();
    window.addEventListener("online", () => check());
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return;
      if (Date.now() - lastCheck > 60000) check();
      else offer();
    });
    document.addEventListener("close", e => {
      if (e.target !== prompt) offer();
    }, true);
  }
  if (recovery) {
    start();
    recovery.onclick = async () => {
      recovery.disabled = true;
      await check(true);
      if (!applying) recovery.disabled = false;
    };
  }
  return {start, check};
})();
