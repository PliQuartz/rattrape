"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const editor = $("editor");
  const rows = $("rows");
  const { clock, plan, asText, LIMIT } = Rattrape;
  const icon = id => `<svg class="icon" aria-hidden="true"><use href="#${id}"/></svg>`;
  const fieldNames = ["label", "duration", "min", "fixed"];
  const examples = $("demo");
  const initialIntro = $("introText").textContent;
  const fileHint = $("fileHint").textContent;
  const example = key => ({ key, data: Exemples[key] });
  let current = example("dessin");
  let readId = 0;
  let pending;
  let removed;
  let dirty = false;
  let answer;
  let timer;

  let language = location.hash === "#en" ? "en" : "fr";
  const t = (fr, en) => language === "en" ? en : fr;
  const presets = new WeakMap();
  const notices = new Map();

  // Seuls des textes d’interface statiques portent ces attributs. Les champs restent en place.
  function translatePage() {
    document.documentElement.lang = language;
    const fields = [["data-en", null], ["data-en-title", "title"], ["data-en-label", "aria-label"], ["data-en-content", "content"]];
    for (const [key, attr] of fields) {
      const original = key.replace("data-en", "data-fr");
      for (const node of document.querySelectorAll(`[${key}]`)) {
        if (!node.hasAttribute(original)) node.setAttribute(original, attr ? node.getAttribute(attr) : node.textContent);
        const text = t(node.getAttribute(original), node.getAttribute(key));
        if (attr) node.setAttribute(attr, text);
        else node.textContent = text;
      }
    }
    for (const node of document.querySelectorAll("[data-language]")) {
      node.hidden = node.dataset.language !== language;
    }
    $("language").lang = t("en", "fr");
    $("language").textContent = t("English", "Français");
    $("language").title = t("Switch to English", "Passer au français");
    $("quick").setAttribute("href", t("#output", "#en"));
  }

  function intro() {
    $("introText").textContent = current.imported
      ? t("Adaptez les durées puis gardez une copie pour le prochain atelier.", "Adjust the durations and save a copy for your next workshop.")
      : current.key === "vide"
        ? t("Saisissez les séquences restantes. Les horaires s’ajustent en direct.", "Enter the remaining activities. The schedule updates as you type.")
        : t(initialIntro, "Edit the example or start from scratch. The schedule updates as you type.");
  }

  function read() {
    const items = Array.from(rows.children, row => Object.fromEntries(
      fieldNames.map(name => [name, row.querySelector(`.${name}`).value])
    ));
    return { items, start: $("start").value, end: $("end").value, tomorrow: $("tomorrow").checked };
  }

  // Les commandes internes gardent leur historique. Pour quitter la page,
  // comparer le travail actuel à l’exemple, au formulaire ou au fichier ouvert.
  function hasChanges({ start, end, tomorrow, items }) {
    const base = current.data;
    // Une heure incomplète reste distincte d’un début fixe vide.
    const time = value => Rattrape.parseTime(value) ?? String(value ?? "").trim();
    const minutes = value => /^\d{1,4}$/.test(value.trim()) ? Number(value) : value.trim();
    return time(start) !== time(base.start) || time(end) !== time(base.end) ||
      tomorrow !== base.tomorrow || items.length !== base.items.length ||
      items.some((item, i) => {
        const row = base.items[i];
        // Retaper le nom de l’exemple le rend personnel dans les deux langues.
        // Vérifier aussi le nom qui apparaîtrait lors de la prochaine bascule.
        const names = presets.get(rows.children[i]);
        const name = item.label.trim();
        return (names?.fr ?? name) !== row.label || (names?.en ?? name) !== (row.labelEn ?? row.label) ||
          minutes(item.duration) !== row.duration ||
          minutes(item.min) !== (row.min ?? "") || time(item.fixed) !== time(row.fixed);
      });
  }

  function warnBeforeLeaving(event) {
    event.preventDefault();
    event.returnValue = true;
  }

  // On garde la provenance des libellés lors d’un déplacement ou d’une annulation,
  // sans jamais écrire cette information dans le programme exporté.
  function editableItems() {
    return read().items.map((item, i) => ({ ...item, names: presets.get(rows.children[i]) }));
  }

  function translateRows() {
    const headings = t(["Séquence", "Prévu", "Minimum", "Début fixe"], ["Activity", "Planned", "Minimum", "Fixed start"]);
    for (const [i, row] of Array.from(rows.children).entries()) {
      const n = i + 1;
      for (const [index, input] of row.querySelectorAll("input").entries()) {
        const heading = headings[index];
        input.previousElementSibling.textContent = index === 0 ? `${heading} ${n}` : heading;
        const unit = index === 1 || index === 2 ? t(" en minutes", " in minutes") : "";
        input.setAttribute("aria-label", `${t("Ligne", "Row")} ${n} · ${heading}${unit}`);
      }
      const label = row.querySelector(".label");
      label.placeholder = t("Nom de la séquence", "Activity name");
      const names = presets.get(row);
      if (names && label.value !== names[language]) label.value = names[language];
      const actions = row.querySelector(".more");
      actions.setAttribute("aria-label", t(`Actions de la ligne ${n}`, `Row ${n} actions`));
      actions.title = t(`Déplacer ou retirer la ligne ${n}`, `Move or remove row ${n}`);
      row.querySelector("[data-action=up]").textContent = t("Monter", "Move up");
      row.querySelector("[data-action=down]").textContent = t("Descendre", "Move down");
      row.querySelector("[data-action=remove]").textContent = t("Retirer", "Remove");
    }
    $("add").lastChild.textContent = $("add").disabled
      ? t("Limite de 40 séquences", "Limit of 40 activities")
      : t("Ajouter une séquence", "Add activity");
  }

  function buildRows(items) {
    rows.replaceChildren();
    for (const [i, item] of items.entries()) {
      const row = document.createElement("div");
      row.className = "grid entry";
      if (item.labelEn) presets.set(row, { fr: item.label, en: item.labelEn });
      else if (item.names) presets.set(row, item.names);
      for (const [index, key] of fieldNames.entries()) {
        const label = document.createElement("label");
        const legend = document.createElement("span");
        const input = document.createElement("input");
        input.id = `${key}-${i}`;
        input.className = key;
        input.type = "text";
        input.autocomplete = "off";
        input.value = item[key] ?? "";
        input.placeholder = ["", "", "—", "--:--"][index];
        if (key === "label" || key === "duration") input.required = true;
        if (key !== "label") input.inputMode = "numeric";
        if (key === "min" || key === "fixed") input.setAttribute("aria-describedby", "tip");
        label.append(legend, input);
        row.append(label);
      }
      const last = i === items.length - 1;
      row.insertAdjacentHTML("beforeend", `
        <button class="icon-btn more" aria-expanded="false" aria-controls="menu-${i}">${icon("dots")}</button>
        <div class="row-menu" id="menu-${i}" hidden>
          <button data-action="up" ${i === 0 ? "disabled" : ""}></button>
          <button data-action="down" ${last ? "disabled" : ""}></button>
          <button data-action="remove" class="remove" ${items.length === 1 ? "disabled" : ""}></button>
        </div>`);
      row.querySelector(".more").disabled = items.length === 1;
      rows.append(row);
    }
    $("add").disabled = items.length >= LIMIT;
    $("undo").hidden = !removed;
    translateRows();
  }

  function notice(id, render, refused = false) {
    if (render) notices.set(id, render);
    else notices.delete(id);
    $(id).textContent = render ? render() : "";
    $(id).classList.toggle("refused", refused);
  }

  function display(program) {
    current = program;
    const { key, data, imported } = program;
    examples.value = key;
    intro();
    dirty = false;
    removed = null;
    $("start").value = data.start;
    $("end").value = data.end;
    $("tomorrow").checked = data.tomorrow;
    buildRows(data.items);
    update();
    if (imported) {
      notice("fileFeedback", () => {
        const { count, times, names } = summary(data.items, answer);
        const hours = times.map(([label, time]) => `${label} ${fullTime(time)}`);
        return [t("Programme ouvert", "Plan opened"), count, ...hours, names].join(" · ");
      });
    } else if (key === "vide") {
      $("start").focus();
      $("start").select();
    }
  }

  const fullTime = time => clock(time).replace(" (+1)", t(" le lendemain", " next day"));

  function summary(items, { from, finish, until }) {
    const count = `${items.length} ` + (items.length === 1 ? t("séquence", "activity") : t("séquences", "activities"));
    const times = [[t("Reprise", "Restart"), from], [t("Fin calculée", "Activities end"), finish], [t("Limite", "Deadline"), until]];
    const names = items.slice(0, 2).map(row => row.label).join(" → ") + (items.length > 2 ? "…" : "");
    return { count, times, names };
  }

  function showIncoming(program, translating = false) {
    const { items } = program.data;
    // Le brouillon peut être en conflit. Seul le fichier proposé fournit ces heures.
    const result = plan(program.data);
    const { count, times, names } = summary(items, result);
    const action = program === current ? t("Programme à rétablir", "Plan to restore") : t("Fichier à ouvrir", "File to open");
    const grid = document.createElement("div");
    grid.className = "file-times";
    for (const [label, time] of times) {
      const cell = document.createElement("div");
      const hour = document.createElement("strong");
      const text = fullTime(time);
      hour.textContent = text.slice(0, 5);
      cell.append(label, " ", hour, text.slice(5));
      grid.append(cell);
    }
    const lead = document.createElement("div");
    lead.className = "file-names";
    lead.textContent = names;
    $("incomingSummary").replaceChildren(action + " · " + count, grid, lead);

    // Une nouvelle liste repart en haut, même après lecture de la dernière ligne du fichier précédent.
    const list = translating ? $("incomingItems") : $("incomingItems").cloneNode(false);
    list.replaceChildren();
    for (const row of result.schedule) {
      if (row.gap) continue;
      const li = document.createElement("li");
      const name = document.createElement("bdi");
      name.textContent = row.label;
      const info = document.createElement("div");
      const settings = [`${t("Prévu", "Planned")} ${row.duration} min`];
      if (items[row.n - 1].min !== null) settings.push(`Minimum ${row.min} min`);
      if (row.fixed !== null) settings.push(`${t("Début fixe", "Fixed start")} ${fullTime(row.fixed)}`);
      for (const setting of settings) {
        const span = document.createElement("span");
        span.textContent = setting;
        info.append(span);
      }
      li.append(name, info);
      list.append(li);
    }
    if (!translating) {
      $("incomingItems").replaceWith(list);
      $("incomingDetails").open = false;
    }
  }

  function requestReplace(program) {
    readId++;
    if (!dirty) return display(program);
    pending = program;
    examples.value = current.key;
    $("incoming").hidden = !program.imported;
    if (program.imported) showIncoming(program);
    else $("incomingSummary").replaceChildren();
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
    const items = editableItems();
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
    const items = editableItems();
    if (items.length >= LIMIT) return;
    items.push({});
    removed = null;
    changeRows(items, items.length - 1);
  });
  $("undo").addEventListener("click", () => {
    if (!removed) return;
    const items = editableItems();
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
    const savings = cut ? t(`${cut} min ${cut === 1 ? "récupérée" : "récupérées"}`, `${cut} min cut`)
      : t("Durées conservées", "Full durations");
    const margin = free ? t(`${free} min de marge`, `${free} min free`) : t("Sans marge", "No free time");
    const message = `${savings} · ${margin}`;
    const result = $("result");
    result.innerHTML = `
      <div class="summary">
        <div class="kicker">${t("Nouvel horaire", "Updated schedule")}</div>
        <h2>${t("Fin à", "Ends at")} <strong>${timeHTML(finish)}</strong></h2>
        <p>${message}</p>
        ${dial(finish)}
        <div class="strip" aria-hidden="true"></div>
        <div class="edges" aria-hidden="true"><span>${clock(from)}</span><span>${clock(until)}</span></div>
      </div>
      <div class="agenda"><div class="list" role="list" aria-label="${t("Séquences et marges", "Activities and free time")}"></div></div>`;
    const strip = result.querySelector(".strip");
    const list = result.querySelector(".list");
    const fixedStart = t("Début fixe", "Fixed start");
    const lock = `<span class="fixed-icon" title="${fixedStart}">${icon("lock")}<span class="sr">${fixedStart}</span></span>`;
    const legend = [];
    for (const s of schedule) {
      const kind = s.gap ? "gap" : `c${(s.n - 1) % 7}`;
      const fixed = !s.gap && s.fixed !== null;
      const block = document.createElement("span");
      block.className = kind;
      block.style.flexGrow = s.length;
      const label = Rattrape.slotLabel(s, until, language);
      block.title = `${label} · ${s.length} min`;
      strip.append(block);
      const row = document.createElement("div");
      row.className = `slot ${kind}`;
      row.setAttribute("role", "listitem");
      row.innerHTML = `
        <span class="range">${timeHTML(s.start)} <span>–</span> ${timeHTML(s.end)}</span>
        <span class="what"><bdi></bdi>${fixed ? lock : ""}</span>
        <span>${s.cut ? `<span class="saving" title="${t(`Sur ${s.duration} min prévues`, `Of ${s.duration} min planned`)}">−${s.cut} min</span>` : ""}</span>
        <span class="length">${s.length} min</span>`;
      // Aucun nom saisi ne passe dans le balisage HTML.
      row.querySelector("bdi").textContent = label;
      list.append(row);
    }
    if (cut) legend.push('<span class="saving" aria-hidden="true">−</span>' + t("Temps retiré", "Time cut"));
    if (schedule.some(s => !s.gap && s.fixed !== null)) legend.push(`<span aria-hidden="true">${lock}</span>${fixedStart}`);
    if (until >= 1440) legend.push("<b>(+1)</b> " + t("Lendemain", "Next day"));
    if (legend.length) list.insertAdjacentHTML("afterend", `<div class="legend">${legend.join(" ")}</div>`);
    return `${t("Fin à", "Ends at")} ${clock(finish)}. ${message}.`;
  }

  function showProblem(data, input) {
    const empty = (data.code === "label" || data.code === "duration") && !$(data.field).value.trim();
    const target = $(data.field);
    if (!empty) target.setAttribute("aria-invalid", "true");
    target.setAttribute("aria-describedby", "issue");
    if (data.code === "conflict") {
      for (let i = data.first; i <= data.last; i++) rows.children[i].classList.add("involved");
    }
    const where = data.code === "conflict" && data.field.startsWith("fixed-")
      ? t("Vérifier le début fixe", "Review fixed start")
      : t("Revenir au champ", "Go to field");
    const result = $("result");
    result.innerHTML = `<div class="problem${empty ? " empty" : ""}">
      ${icon(empty ? "watch" : "warn")}
      <div id="issue"><h2></h2><p></p></div>
      <button id="fix">${empty ? t("Compléter la ligne", "Complete this row") : where} ${icon("right")}</button>
    </div>`;
    const blank = empty && input.items.length === 1 && !input.items[0].label && !input.items[0].duration;
    result.querySelector("h2").textContent = blank ? t("Votre horaire apparaîtra ici", "Your schedule will appear here") : data.title;
    result.querySelector("p").textContent = blank ?
      t("Saisissez le nom et la durée de votre première séquence. Précisez un minimum si vous pouvez l’écourter.",
        "Enter the name and duration of your first activity. Set a minimum if you can shorten it.") : data.detail;
    $("fix").addEventListener("click", () => {
      target.focus();
      if (target.type === "text") target.select();
    });
    return result.querySelector("h2").textContent + ". " + result.querySelector("p").textContent;
  }

  function update(translating = false) {
    // Changer de langue ne modifie ni la saisie ni la lecture de fichier en cours.
    if (!translating) {
      readId++;
      notice("fileFeedback");
      notice("feedback");
    }
    const input = read();
    if (dirty && hasChanges(input)) window.addEventListener("beforeunload", warnBeforeLeaving);
    else window.removeEventListener("beforeunload", warnBeforeLeaving);
    answer = plan(input, language);
    if (translating) {
      for (const [id, render] of notices) $(id).textContent = render();
    }
    for (const el of editor.querySelectorAll("[aria-describedby=issue]")) {
      el.removeAttribute("aria-invalid");
      if (el.matches(".min,.fixed")) el.setAttribute("aria-describedby", "tip");
      else el.removeAttribute("aria-describedby");
    }
    for (const el of rows.querySelectorAll(".involved")) el.classList.remove("involved");
    $("actions").hidden = !answer.ok;
    $("saveProgram").disabled = !answer.ok;
    $("fileHint").textContent = answer.ok
      ? t(fileHint, "Choose Save to download an editable .json file.")
      : t("Pour enregistrer un .json, complétez ou corrigez le programme.", "To save a .json file, complete or fix the plan.");
    $("reset").disabled = !dirty;
    const start = Rattrape.parseTime(input.start);
    const end = Rattrape.parseTime(input.end);
    const span = end + (input.tomorrow ? 1440 : 0) - start;
    $("capacity").textContent = start !== null && end !== null && span > 0 && span <= 1440
      ? t(`${span} min disponible${span > 1 ? "s" : ""}`, `${span} min available`) : "";
    const description = answer.ok ? showSchedule(answer) : showProblem(answer, input);
    $("quick").querySelector("span").textContent = answer.ok ?
      `${t("Fin à", "Ends at")} ${clock(answer.finish)}${answer.cut ? " · −" + answer.cut + " min" : ""}` :
      $("issue").querySelector("h2").textContent;
    $("quick").classList.toggle("warning", !answer.ok && !!editor.querySelector("[aria-invalid]"));
    clearTimeout(timer);
    if (translating) $("status").textContent = description;
    else timer = setTimeout(() => { $("status").textContent = description; }, 350);
  }

  editor.addEventListener("input", event => {
    if (event.target.matches(".label")) presets.delete(event.target.closest(".entry"));
    dirty = true;
    update();
  });
  editor.addEventListener("focusout", e => {
    if (e.relatedTarget !== $("language") && e.target.matches("#start,#end,.fixed")) {
      const time = Rattrape.parseTime(e.target.value);
      if (time !== null) e.target.value = clock(time);
    }
  });

  $("help").addEventListener("click", () => $("guide").showModal());
  for (const b of document.querySelectorAll("[data-close]")) {
    b.addEventListener("click", () => b.closest("dialog").close());
  }
  $("new").addEventListener("click", () => requestReplace(example("vide")));
  $("reset").addEventListener("click", () => requestReplace(current));
  examples.addEventListener("change", () => requestReplace(example(examples.value)));
  $("replace").addEventListener("close", () => {
    // Une nouvelle demande peut déjà être affichée quand l'évènement
    // de fermeture de la demande précédente arrive.
    if ($("replace").open) return;
    pending = null;
    $("incomingSummary").replaceChildren();
    $("incomingItems").replaceChildren();
  });
  $("confirm").addEventListener("click", () => {
    const program = pending;
    $("replace").close();
    display(program);
  });

  $("openProgram").addEventListener("click", () => {
    readId++;
    notice("fileFeedback");
    $("programFile").click();
  });
  $("programFile").addEventListener("change", async event => {
    const file = event.target.files[0];
    event.target.value = "";
    if (!file) return;
    const id = ++readId;
    let data;
    try {
      data = await Programme.read(file);
    } catch (err) {
      if (id !== readId) return;
      const known = err instanceof Programme.FileError;
      notice("fileFeedback", () => t(
        `Fichier refusé. ${known ? err.message : "Lecture impossible."} Programme actuel conservé.`,
        `File rejected. ${known ? err.english : "Could not read the file."} Your current plan is unchanged.`
      ), true);
      return;
    }
    if (id !== readId) return;
    requestReplace({ key: "vide", data, imported: true });
  });

  function download(file, name) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  $("saveProgram").addEventListener("click", () => {
    if (!answer.ok) return;
    const name = `rattrape-${clock(answer.from).replace(":", "")}.json`;
    const file = new Blob([Programme.encode(read())], { type: "application/json;charset=utf-8" });
    download(file, name);
    // Un téléchargement demandé ne prouve pas qu'une copie a été conservée.
    notice("fileFeedback", () => t(
      `Vérifiez vos téléchargements · ${name}. Pour le modifier plus tard, choisissez « Ouvrir » dans Rattrape.`,
      `Check your downloads for ${name}. Choose Open in Rattrape to edit this plan later.`
    ));
  });
  $("downloadBtn").addEventListener("click", () => {
    if (!answer.ok) return;
    const file = new Blob(["\ufeff", asText(answer, language)], { type: "text/plain;charset=utf-8" });
    const name = `${t("programme", "schedule")}-${clock(answer.from).replace(":", "")}.txt`;
    download(file, name);
    notice("feedback", () => `${t("Téléchargement demandé", "Download requested")} · ${name}`);
  });
  $("copyBtn").addEventListener("click", async () => {
    if (!answer.ok) return;
    const original = answer;
    const text = asText(original, language);
    try {
      await navigator.clipboard.writeText(text);
      if (answer === original) notice("feedback", () => t("Horaire copié.", "Schedule copied."));
    } catch {
      if (answer !== original) return;
      $("manualText").value = text;
      $("manual").showModal();
      $("manualText").select();
    }
  });
  $("manual").addEventListener("close", () => { $("manualText").value = ""; });
  function setLanguage(next) {
    if (next === language) return;
    language = next;
    translatePage();
    intro();
    translateRows();
    update(true);
    if ($("replace").open && pending?.imported) showIncoming(pending, true);
    if ($("manual").open && answer.ok) {
      $("manualText").value = asText(answer, language);
      $("manualText").select();
    }
  }

  // Conserver le curseur et une saisie d’heure encore partielle lors d’un clic.
  $("language").addEventListener("pointerdown", event => {
    if (editor.contains(document.activeElement) && document.activeElement.matches("input")) event.preventDefault();
  });
  $("language").addEventListener("click", () => {
    setLanguage(t("en", "fr"));
    const url = new URL(location.href);
    url.hash = t("", "en");
    try {
      history.replaceState(null, "", url);
    } catch {
      location.hash = t("fr", "en");
    }
  });
  window.addEventListener("hashchange", () => {
    if (location.hash !== "#output") setLanguage(location.hash === "#en" ? "en" : "fr");
  });
  $("quick").addEventListener("click", event => {
    if (language !== "en") return;
    // « View » doit laisser le lien #en partageable.
    event.preventDefault();
    $("output").focus({ preventScroll: true });
    $("output").scrollIntoView();
  });

  translatePage();
  display(current);
})();
