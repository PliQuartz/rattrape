"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const editor = $("editor");
  const rows = $("rows");
  const { clock, plan, asText, LIMIT } = Rattrape;
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
  const fieldNames = ["label", "duration", "min", "fixed"];
  const headings = ["Séquence", "Prévu", "Minimum", "Début fixe"];
  const examples = $("demo");
  const initialIntro = $("introText").textContent;
  let current = "dessin";
  let pending;
  let removed;
  let dirty = false;
  let answer;
  let timer;

  function read() {
    const items = Array.from(rows.children, row => Object.fromEntries(
      fieldNames.map(name => [name, row.querySelector(`.${name}`).value])
    ));
    return { items, start: $("start").value, end: $("end").value, tomorrow: $("tomorrow").checked };
  }

  function buildRows(items) {
    rows.replaceChildren();
    for (const [i, item] of items.entries()) {
      const row = document.createElement("div");
      row.className = "grid entry";
      const n = i + 1;
      for (const [index, key] of fieldNames.entries()) {
        const label = document.createElement("label");
        const legend = document.createElement("span");
        legend.textContent = key === "label" ? `Séquence ${n}` : headings[index];
        const input = document.createElement("input");
        input.id = `${key}-${i}`;
        input.className = key;
        input.type = "text";
        input.autocomplete = "off";
        input.value = item[key] ?? "";
        input.placeholder = ["Nom de la séquence", "", "—", "--:--"][index];
        if (key === "label" || key === "duration") input.required = true;
        const unit = index === 1 || index === 2 ? " en minutes" : "";
        input.setAttribute("aria-label", `Ligne ${n} · ${headings[index]}${unit}`);
        if (key !== "label") input.inputMode = "numeric";
        if (key === "min" || key === "fixed") input.setAttribute("aria-describedby", "tip");
        label.append(legend, input);
        row.append(label);
      }
      const last = i === items.length - 1;
      row.insertAdjacentHTML("beforeend", `
        <button class="icon-btn more" aria-label="Actions de la ligne ${n}" aria-expanded="false"
          aria-controls="menu-${i}" title="Déplacer ou retirer la ligne ${n}">${icon("dots")}</button>
        <div class="row-menu" id="menu-${i}" hidden>
          <button data-action="up" ${i === 0 ? "disabled" : ""}>Monter</button>
          <button data-action="down" ${last ? "disabled" : ""}>Descendre</button>
          <button data-action="remove" class="remove" ${items.length === 1 ? "disabled" : ""}>Retirer</button>
        </div>`);
      row.querySelector(".more").disabled = items.length === 1;
      rows.append(row);
    }
    $("add").disabled = items.length >= LIMIT;
    $("add").lastChild.textContent = items.length >= LIMIT ? "Limite de 40 séquences" : "Ajouter une séquence";
    $("undo").hidden = !removed;
  }

  function setExample(key) {
    current = key;
    examples.value = key;
    $("introText").textContent = key === "vide" ?
      "Saisissez les séquences restantes. Les horaires s’ajustent en direct." : initialIntro;
    dirty = false;
    removed = null;
    const data = Exemples[key];
    $("start").value = data.start;
    $("end").value = data.end;
    $("tomorrow").checked = data.tomorrow;
    buildRows(data.items);
    update();
    if (key === "vide") {
      $("start").focus();
      $("start").select();
    }
  }

  function requestReplace(key) {
    if (!dirty) return setExample(key);
    pending = key;
    examples.value = current;
    $("replace").showModal();
  }

  function hideMenu(restoreFocus = false) {
    const open = rows.querySelector(".more[aria-expanded=true]");
    if (!open) return;
    open.setAttribute("aria-expanded", "false");
    open.nextElementSibling.hidden = true;
    if (restoreFocus) open.focus();
  }

  function changeRows(items, index) {
    dirty = true;
    buildRows(items);
    update();
    $(`label-${index}`).focus();
  }

  document.addEventListener("click", e => {
    if (!e.target.closest(".more,.row-menu")) hideMenu();
  });
  document.addEventListener("focusin", e => {
    const open = rows.querySelector(".more[aria-expanded=true]");
    if (open && e.target !== open && !open.nextElementSibling.contains(e.target)) hideMenu();
  });
  document.addEventListener("keydown", e => {
    if (e.key === "Escape") hideMenu(true);
  });
  rows.addEventListener("click", e => {
    const button = e.target.closest("button");
    if (!button || button.disabled) return;
    if (button.classList.contains("more")) {
      const expanded = button.getAttribute("aria-expanded") === "true";
      hideMenu();
      if (!expanded) {
        button.nextElementSibling.hidden = false;
        button.setAttribute("aria-expanded", "true");
      }
      return;
    }
    const index = Array.from(rows.children).indexOf(button.closest(".entry"));
    const { items } = read();
    const action = button.dataset.action;
    const [item] = items.splice(index, 1);
    removed = null;
    if (action === "remove") {
      removed = { item, index };
      changeRows(items, Math.min(index, items.length - 1));
    } else {
      const dest = index + (action === "up" ? -1 : 1);
      items.splice(dest, 0, item);
      changeRows(items, dest);
    }
  });
  $("add").addEventListener("click", () => {
    const { items } = read();
    if (items.length >= LIMIT) return;
    items.push({});
    removed = null;
    changeRows(items, items.length - 1);
  });
  $("undo").addEventListener("click", () => {
    if (!removed) return;
    const { items } = read();
    const { item, index } = removed;
    items.splice(index, 0, item);
    removed = null;
    changeRows(items, index);
  });

  function dial(time) {
    let ticks = "";
    for (let n = 0; n < 60; n++) {
      const main = n % 5 === 0;
      ticks += `<path transform="rotate(${n * 6} 50 50)" d="M50 5v${main ? 7 : 3}"
        stroke="${main ? "#eff8de" : "#809e9b"}" stroke-width="${main ? 2.4 : 1.1}"/>`;
    }
    return `<svg class="dial" viewBox="0 0 100 100" stroke-linecap="round" aria-hidden="true">
      ${ticks}
      <path transform="rotate(${time / 2} 50 50)" d="M50 50V28" stroke="white" stroke-width="5.5"/>
      <path transform="rotate(${time * 6} 50 50)" d="M50 55V16" stroke="var(--lime)" stroke-width="3"/>
      <circle cx="50" cy="50" r="4.2" fill="var(--lime)"/>
    </svg>`;
  }

  function timeHTML(t) {
    return clock(t).replace(" (+1)", "<sup> (+1)</sup>");
  }

  function showSchedule(data) {
    const { from, until, finish, schedule, cut, free } = data;
    const savings = cut ? `${cut} min ${cut === 1 ? "récupérée" : "récupérées"}` : "Durées conservées";
    const message = `${savings} · ${free ? `${free} min de marge` : "Sans marge"}`;
    const result = $("result");
    result.innerHTML = `
      <div class="summary">
        <div class="kicker">Nouvel horaire</div>
        <h2>Fin à <strong>${timeHTML(finish)}</strong></h2>
        <p>${message}</p>
        ${dial(finish)}
        <div class="strip" aria-hidden="true"></div>
        <div class="edges" aria-hidden="true"><span>${clock(from)}</span><span>${clock(until)}</span></div>
      </div>
      <div class="agenda"><div class="list" role="list" aria-label="Séquences et marges"></div></div>`;
    const strip = result.querySelector(".strip");
    const list = result.querySelector(".list");
    const lock = `<span class="fixed-icon" title="Début fixe">${icon("lock")}<span class="sr">Début fixe</span></span>`;
    const legend = [];
    for (const s of schedule) {
      const kind = s.gap ? "gap" : `c${(s.n - 1) % 7}`;
      const fixed = !s.gap && s.fixed !== null;
      const block = document.createElement("span");
      block.className = kind;
      block.style.flexGrow = s.length;
      block.title = `${s.label} · ${s.length} min`;
      strip.append(block);
      const row = document.createElement("div");
      row.className = `slot ${kind}`;
      row.setAttribute("role", "listitem");
      row.innerHTML = `
        <span class="range">${timeHTML(s.start)} <span>–</span> ${timeHTML(s.end)}</span>
        <span class="what"><bdi></bdi>${fixed ? lock : ""}</span>
        <span>${s.cut ? `<span class="saving" title="Sur ${s.duration} min prévues">−${s.cut} min</span>` : ""}</span>
        <span class="length">${s.length} min</span>`;
      // Aucun nom saisi ne passe dans le balisage HTML.
      row.querySelector("bdi").textContent = s.label;
      list.append(row);
    }
    if (cut) legend.push('<span class="saving" aria-hidden="true">−</span>Temps retiré');
    if (schedule.some(s => !s.gap && s.fixed !== null)) legend.push(`<span aria-hidden="true">${lock}</span>Début fixe`);
    if (until >= 1440) legend.push("<b>(+1)</b> Lendemain");
    if (legend.length) list.insertAdjacentHTML("afterend", `<div class="legend">${legend.join(" ")}</div>`);
    return `Fin à ${clock(finish)}. ${message}.`;
  }

  function showProblem(data, input) {
    const empty = (data.code === "label" || data.code === "duration") && !$(data.field).value.trim();
    const target = $(data.field);
    if (!empty) target.setAttribute("aria-invalid", "true");
    target.setAttribute("aria-describedby", "issue");
    if (data.code === "conflict") {
      for (let i = data.first; i <= data.last; i++) rows.children[i].classList.add("involved");
    }
    const result = $("result");
    result.innerHTML = `<div class="problem${empty ? " empty" : ""}">
      ${icon(empty ? "watch" : "warn")}
      <div id="issue"><h2></h2><p></p></div>
      <button id="fix">${empty ? "Compléter la ligne" : "Revenir au champ"} ${icon("right")}</button>
    </div>`;
    const blank = empty && input.items.length === 1 && !input.items[0].label && !input.items[0].duration;
    result.querySelector("h2").textContent = blank ? "Votre horaire apparaîtra ici" : data.title;
    result.querySelector("p").textContent = blank ?
      "Saisissez le nom et la durée de votre première séquence. Précisez un minimum si vous pouvez l’écourter." : data.detail;
    $("fix").addEventListener("click", () => {
      target.focus();
      if (target.type === "text") target.select();
    });
    return result.querySelector("h2").textContent + ". " + result.querySelector("p").textContent;
  }

  function update() {
    const input = read();
    answer = plan(input);
    for (const el of editor.querySelectorAll("[aria-describedby=issue]")) {
      el.removeAttribute("aria-invalid");
      if (el.matches(".min,.fixed")) el.setAttribute("aria-describedby", "tip");
      else el.removeAttribute("aria-describedby");
    }
    for (const el of rows.querySelectorAll(".involved")) el.classList.remove("involved");
    $("feedback").textContent = "";
    $("actions").hidden = !answer.ok;
    $("reset").disabled = !dirty;
    const start = Rattrape.parseTime(input.start);
    const end = Rattrape.parseTime(input.end);
    const span = end + (input.tomorrow ? 1440 : 0) - start;
    $("capacity").textContent = start !== null && end !== null && span > 0 && span <= 1440
      ? `${span} min disponible${span > 1 ? "s" : ""}` : "";
    const description = answer.ok ? showSchedule(answer) : showProblem(answer, input);
    $("quick").querySelector("span").textContent = answer.ok ?
      `Fin à ${clock(answer.finish)}${answer.cut ? " · −" + answer.cut + " min" : ""}` :
      $("issue").querySelector("h2").textContent;
    $("quick").classList.toggle("warning", !answer.ok && !!editor.querySelector("[aria-invalid]"));
    clearTimeout(timer);
    timer = setTimeout(() => { $("status").textContent = description; }, 350);
  }

  editor.addEventListener("input", () => {
    dirty = true;
    update();
  });
  editor.addEventListener("focusout", e => {
    if (e.target.matches("#start,#end,.fixed")) {
      const t = Rattrape.parseTime(e.target.value);
      if (t !== null) e.target.value = clock(t);
    }
  });

  $("help").addEventListener("click", () => $("guide").showModal());
  for (const b of document.querySelectorAll("[data-close]")) {
    b.addEventListener("click", () => b.closest("dialog").close());
  }
  $("new").addEventListener("click", () => requestReplace("vide"));
  $("reset").addEventListener("click", () => requestReplace(current));
  examples.addEventListener("change", () => requestReplace(examples.value));
  $("confirm").addEventListener("click", () => {
    $("replace").close();
    setExample(pending);
  });

  $("downloadBtn").addEventListener("click", () => {
    if (!answer.ok) return;
    const file = new Blob(["\ufeff", asText(answer)], { type: "text/plain;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = `programme-${clock(answer.from).replace(":", "")}.txt`;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    $("feedback").textContent = `Téléchargement demandé · ${link.download}`;
  });
  $("copyBtn").addEventListener("click", async () => {
    if (!answer.ok) return;
    const original = answer;
    const text = asText(original);
    try {
      await navigator.clipboard.writeText(text);
      if (answer === original) $("feedback").textContent = "Horaire copié.";
    } catch {
      if (answer !== original) return;
      $("manualText").value = text;
      $("manual").showModal();
      $("manualText").select();
    }
  });
  $("manual").addEventListener("close", () => { $("manualText").value = ""; });
  setExample(current);
})();
