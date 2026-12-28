"use strict";

// Quatre fichiers fictifs, deux paires de noms identiques, aucun accès à un dossier personnel.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const item = (label, duration, min = null, fixed = null) => ({ label, duration, min, fixed });
const program = (start, end, tomorrow, items) => ({ format: "rattrape", schema: 1, start, end, tomorrow, items });
const binding = time => program("18:15", "19:15", false, [
  item("Préparer les cahiers", 15, 12), item("Percer les feuillets", 20, 18),
  item("Démonstration de couture", 8, null, "18:45"), item("Coudre le carnet", time, 10),
  item("Poser la couverture", 7),
]);
const map = (side, time) => program("23:55", "00:10", true, [
  item("Orienter", 2), item(`Carte ${side}`, time, 3),
  item("Signal", 3, null, "00:00"), item("Relevé", 7),
]);

module.exports = async function verifyConfirmation({
  source, work, evaluate, click, type, value, content, until, choose, save, screenshot, resize, key,
  dialogDescription, downloadCount,
}) {
  const initialDownloads = downloadCount();
  function fixture(data) {
    const dir = fs.mkdtempSync(path.join(work, "atelier-"));
    const file = path.join(dir, `rattrape-${data.start.replace(":", "")}.json`);
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
    return file;
  }
  const week1 = fixture(binding(15)), week2 = fixture(binding(11));
  const north = fixture(map("nord", 4)), south = fixture(map("sud", 5));
  const dialog = () => evaluate("document.getElementById('replace').open");
  const snapshot = () => evaluate(`({
    fields: [...document.querySelectorAll("#editor input")].map(e => e.type === "checkbox" ? e.checked : e.value),
    result: document.getElementById("result").innerText
  })`);
  async function press(code, number, modifiers = 0) {
    for (const type of ["keyDown", "keyUp"]) {
      const text = type === "keyDown" && code === "Enter" ? "\r" : "";
      await key({type, key:code, code, text, windowsVirtualKeyCode:number, modifiers});
    }
  }
  const isOpen = () => evaluate("document.getElementById('incomingDetails').open");
  async function inspectSize() {
    const layout = await evaluate(`(() => {
      const dialog = document.getElementById("replace");
      const overflow = [dialog, ...dialog.querySelectorAll("*")].filter(
        e => e.clientWidth && e.scrollWidth > e.clientWidth + 1
      ).map(e => e.id || e.className || e.nodeName);
      const buttons = [...dialog.querySelectorAll("button")].every(button => {
        const r = button.getBoundingClientRect();
        return button === document.elementFromPoint(r.x + r.width/2, r.y + r.height/2);
      });
      return {overflow, buttons, top:dialog.scrollTop, hidden:dialog.scrollHeight - dialog.clientHeight};
    })()`);
    if (layout.hidden || layout.overflow.length) await screenshot("controle-taille", false);
    assert.deepEqual(layout, {overflow:[], buttons:true, top:0, hidden:0});
  }
  async function details() {
    await press("Tab", 9, 8); // Maj + Tab depuis Annuler
    assert.ok(await evaluate("document.activeElement.matches('#incomingDetails summary')"));
    await press("Enter", 13);
    assert.ok(await isOpen());
    assert.equal(await evaluate("document.getElementById('incomingItems').scrollTop"), 0);
    await inspectSize();
    return (await content("incomingItems")).replace(/\s+/g, " ");
  }
  async function checkSaved(file) {
    const saved = await save("#saveProgram", path.basename(file));
    assert.deepEqual(fs.readFileSync(saved), fs.readFileSync(file));
  }
  async function preview(file, name) {
    await choose(file);
    await until(dialog, "Confirmation attendue");
    assert.equal(await evaluate("document.activeElement.textContent"), "Annuler");
    assert.equal(await isOpen(), false);
    await inspectSize();
    if (name) {
      const description = await dialogDescription();
      const summary = (await content("incomingSummary")).replace(/\s+/g, " ").trim();
      assert.ok(description?.includes(summary), `Résumé accessible · ${description} / ${summary}`);
      assert.match(description, /efface les modifications/);
    }
    const text = (await content("incoming")).replace(/\s+/g, " ").trim();
    if (name) {
      console.log(`${name} · ${text}`);
      await screenshot(name, false);
    }
    return text;
  }
  async function cancel(file, name) {
    const before = await snapshot();
    const text = await preview(file, name);
    await press("Escape", 27);
    assert.equal(await dialog(), false);
    assert.equal(await evaluate("document.activeElement.id"), "openProgram");
    assert.deepEqual(await snapshot(), before);
    return text;
  }
  async function open(file) {
    if (file) await choose(file);
    else await click("#confirm");
    await until(async () => (await content("fileFeedback")).startsWith("Programme ouvert"), "Ouverture");
  }

  await resize(360, 800);
  await click("#new");
  if (await dialog()) await click("#confirm");
  await open(week1);
  await type("start", "18:14");
  const first = await cancel(week1, "reliure-1");
  const second = await cancel(week2, "reliure-2");
  assert.equal(await value("start"), "18:14");
  assert.match(first, /5 séquences Reprise 18:15 Fin calculée 19:15 Limite 19:15/);
  assert.match(second, /5 séquences Reprise 18:15 Fin calculée 19:11 Limite 19:15/);
  await preview(week2);
  assert.match(await details(), /Coudre le carnet Prévu 11 min Minimum 10 min/);
  await screenshot("reliure-detail", false);
  await open();
  assert.match(await content("fileFeedback"), /Fin calculée 19:11 · Limite 19:15/);
  assert.match(await content("result"), /Fin à 19:11/);
  assert.equal(await value("fixed-2"), "18:45");
  assert.equal(await value("duration-3"), "11");
  await checkSaved(week2);
  console.log("OK · deux fins distinctes, 18:14 conservé après refus, 18:45 inchangé après remplacement");

  await type("start", "18:16"); // Le brouillon est en conflit.
  assert.match(await content("issue"), /1 min avant 18:45/);
  await preview(south);
  await open();
  await type("label-1", "Carte en cours");
  await type("duration-1", "6");
  await type("min-1", "2");
  const n = await cancel(north, "carte-nord");
  const s = await cancel(south, "carte-sud");
  assert.equal(await value("label-1"), "Carte en cours");
  assert.match(n, /Reprise 23:55 Fin calculée 00:10 le lendemain Limite 00:10 le lendemain .*Carte nord/);
  assert.match(s, /Reprise 23:55 Fin calculée 00:10 le lendemain Limite 00:10 le lendemain .*Carte sud/);
  const draft = await snapshot();
  await resize(320, 568);
  await preview(south);
  const settings = await details();
  assert.match(settings, /Carte sud Prévu 5 min Minimum 3 min/);
  assert.match(settings, /Signal Prévu 3 min Début fixe 00:00 le lendemain/);
  await screenshot("carte-detail", false);
  await press("Escape", 27);
  assert.deepEqual(await snapshot(), draft);
  await click("#reset");
  assert.match(await content("incoming"), /Programme à rétablir.*Carte sud/s);
  await press("Enter", 13); // Annuler est sélectionné par défaut.
  assert.equal(await dialog(), false);
  assert.deepEqual(await snapshot(), draft);
  await preview(north);
  await press("Tab", 9);
  assert.equal(await evaluate("document.activeElement.id"), "confirm");
  await press("Enter", 13);
  assert.match(await content("fileFeedback"), /Fin calculée 00:10 le lendemain · Limite 00:10 le lendemain .*Carte nord/);
  assert.equal(await value("label-1"), "Carte nord");
  assert.equal(await value("duration-1"), "4");
  assert.equal(await value("fixed-2"), "00:00");
  await checkSaved(north);
  console.log("OK · cartes de même fin, détails au clavier, Échap, Rétablir, Annuler et acceptation, JSON identique");

  await type("start", "23:54");
  await resize(568, 320);
  await preview(south, "carte-paysage");
  await details();
  await screenshot("carte-paysage-detail", false);
  await press("Escape", 27);
  assert.equal(await value("start"), "23:54");
  await resize(320, 480);
  for (const [length, finish] of [[4, "23:59"], [5, "00:00 le lendemain"], [6, "00:01 le lendemain"]]) {
    await type("start", "23:56");
    const file = fixture(program("23:55", "00:10", true, [item("Écoute", length)]));
    const text = await preview(file, `minuit-${length}`);
    assert.ok(text.includes(`1 séquence Reprise 23:55 Fin calculée ${finish} Limite 00:10 le lendemain`));
    await open();
    assert.ok((await content("fileFeedback")).includes(`Fin calculée ${finish} · Limite 00:10 le lendemain`));
    assert.equal(await evaluate("document.querySelector('.summary h2 strong').textContent"), finish.replace(" le lendemain", " (+1)"));
  }
  console.log("OK · jour indiqué séparément pour chaque heure avant, à et après minuit");

  await type("label-0", "Séance en cours");
  const original = await snapshot();
  const labels = Array.from({length:40}, (_, i) => item(`Bloc ${i+1}`, 1));
  labels[0].label = "A".repeat(100);
  labels[1].label = "B".repeat(100);
  const longFile = last => fixture(program("23:00", "00:10", true, [
    ...labels.slice(0, 39), item(last, 1, null, "00:00"),
  ]));
  let shortText;
  for (const last of ["<b>Point est</b>", "Point ouest"]) {
    const text = await preview(longFile(last));
    if (shortText) assert.equal(text, shortText);
    shortText = text;
    const all = await details();
    assert.ok(all.includes(`${last} Prévu 1 min Début fixe 00:00 le lendemain`));
    assert.equal(await evaluate("document.querySelectorAll('#incomingItems li').length"), 40);
    assert.equal(await evaluate("document.querySelector('#incomingItems b') === null"), true);
    await press("Tab", 9);
    assert.equal(await evaluate("document.activeElement.id"), "incomingItems");
    await press("End", 35);
    await until(() => evaluate(`(() => {
      const list = document.getElementById("incomingItems");
      return list.lastElementChild.getBoundingClientRect().bottom <= list.getBoundingClientRect().bottom + 1;
    })()`), "Dernière séquence atteignable au clavier");
    if (last === "Point ouest") await screenshot("detail-40", false);
    await press("Escape", 27);
    assert.deepEqual(await snapshot(), original);
  }
  await choose(fixture({...binding(11), schema:2}));
  await until(async () => (await content("fileFeedback")).includes("non prise en charge"), "Schéma refusé");
  assert.equal(await dialog(), false);
  assert.deepEqual(await snapshot(), original);
  assert.ok(await evaluate("localStorage.length === 0 && sessionStorage.length === 0"));
  console.log("OK · deux résumés identiques, différence à la ligne 40 lisible au clavier, schéma inconnu refusé sans perte");

  // L'exemple du guide finit à la même heure pour deux durées prévues différentes.
  const engraving = JSON.parse(fs.readFileSync(path.join(source, "exemples", "gravure.json"), "utf8"));
  await resize(390, 760);
  for (const duration of [17, 24]) {
    engraving.items[1].duration = duration;
    const text = await preview(fixture(engraving));
    assert.ok(text.includes("Reprise 13:08 Fin calculée 14:10 Limite 14:15"));
    const rows = await details();
    assert.ok(rows.includes(`Tirage en duo Prévu ${duration} min`));
    assert.match(rows, /Démonstration Prévu 18 min Minimum 18 min Début fixe 13:40/);
    assert.doesNotMatch(rows, /Temps libre|Marge de fin/);
    if (duration === 24) await screenshot("gravure-detail", false);
    await click("#replace [data-close]");
    assert.deepEqual(await snapshot(), original);
  }
  await click("#new");
  assert.equal(await evaluate("document.getElementById('incoming').hidden"), true);
  assert.doesNotMatch(await dialogDescription(), /Tirage|Fin calculée|Gravure/);
  await press("Escape", 27);
  assert.deepEqual(await snapshot(), original);
  assert.equal(downloadCount() - initialDownloads, 2, "Uniquement les deux enregistrements volontaires");
  console.log("OK · durées 17 et 24 min visibles, aucune marge comptée comme séquence, aucun téléchargement involontaire");
};
