"use strict";

// Piloté par navigateur.cjs. Les essais utilisent les vraies entrées du navigateur,
// ses boutons, ses téléchargements et la sélection de fichiers dans un profil neuf.
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

module.exports = async function verifyFiles({
  source, work, closeBrowser, prepare, newWindow, evaluate, click, type, demo, value,
  content, until, choose, save, screenshot, resize, checkWidths, key,
}) {
  const fixture = file => path.join(source, "exemples", file);
  const saveJSON = digits => save("#saveProgram", `rattrape-${digits}.json`);
  const saveTXT = digits => save("#downloadBtn", `programme-${digits}.txt`);
  const fields = () => evaluate(`[...document.querySelectorAll("#editor input")].map(
    e => e.type === "checkbox" ? e.checked : e.value)`);
  const opened = () => until(async () => (await content("fileFeedback")).includes("Programme ouvert"), "Fichier ouvert");
  const replacing = () => until(() => evaluate("document.getElementById('replace').open"), "Confirmation");
  const requireNoExport = () => evaluate("document.getElementById('saveProgram').disabled && document.getElementById('actions').hidden");
  const wrong = (name, bytes) => {
    const file = path.join(work, name);
    fs.writeFileSync(file, bytes);
    return file;
  };

  await newWindow();
  const drawing = await saveJSON("0912");
  await demo("radio");
  const night = await saveJSON("2343");
  const nightTXT = await saveTXT("2343");
  await demo("conflit");
  assert.match(await content("issue"), /3 min avant 14:20/);
  assert.ok(await requireNoExport());
  await type("start", "1405");
  const corrected = await saveJSON("1405");
  await click("#new");
  await click("#confirm");
  const sample = JSON.parse(fs.readFileSync(fixture("gravure.json"), "utf8"));
  await type("start", sample.start);
  await type("end", sample.end);
  const inputs = ["label", "duration", "min", "fixed"];
  for (const [i, row] of sample.items.entries()) {
    if (i) await click("#add");
    for (const field of inputs) if (row[field] !== null) await type(`${field}-${i}`, String(row[field]));
  }
  const original = await fields();
  const personal = await saveJSON("1308");
  const initialBytes = fs.readFileSync(personal);
  assert.deepEqual(JSON.parse(initialBytes.toString("utf8")), sample);
  const text = await saveTXT("1308");
  assert.match(fs.readFileSync(text, "utf8"), /13:40 – 13:58.*Démonstration.*début fixe/);
  assert.ok(await evaluate("localStorage.length === 0 && sessionStorage.length === 0"));
  await type("label-0", "Changement volontairement non enregistré");
  await closeBrowser();
  for (const saved of [personal, drawing, night, corrected, nightTXT, text]) {
    assert.ok(fs.existsSync(saved), "Copie toujours présente après fermeture · " + path.basename(saved));
  }
  console.log("OK · fermeture complète après sauvegarde des trois exemples réalisables ou corrigés et de l’atelier fictif");

  await prepare();
  await newWindow();
  assert.equal(await value("demo"), "dessin");
  assert.equal(await value("label-0"), "Tour de table");
  await choose(personal);
  await opened();
  assert.deepEqual(await fields(), original);
  const again = await saveTXT("1308");
  assert.deepEqual(fs.readFileSync(again), fs.readFileSync(text));
  await screenshot("atelier-ouvert");
  await type("duration-1","24");
  const after = await fields();
  assert.deepEqual(after.filter((v, i) => v !== original[i]), ["24"]);
  assert.equal(await value("fixed-2"), "13:40");
  assert.match(await content("result"), /13:16 – 13:40/);
  const changedTXT = fs.readFileSync(await saveTXT("1308"), "utf8");
  assert.match(changedTXT, /13:08 – 13:16.*Préparer l’encre.*−2 min sur 10/);
  assert.match(changedTXT, /13:16 – 13:40.*Tirage en duo.*24 min/);
  assert.match(changedTXT, /13:40 – 13:58.*Démonstration.*début fixe/);
  const changed = await saveJSON("1308");
  assert.equal(JSON.parse(fs.readFileSync(changed, "utf8")).items[1].duration, 24);
  assert.deepEqual(fs.readFileSync(personal), initialBytes);
  console.log("OK · profil neuf, champs identiques, TXT identique à l’octet, 17 → 24 min, départ protégé à 13:40");

  await choose();
  assert.deepEqual(await fields(), after);
  await choose(night);
  await replacing();
  assert.equal(await evaluate("document.activeElement.textContent"), "Annuler");
  assert.match(await content("incoming"), /Fichier à ouvrir.*Reprise\s+23:43.*Fin calculée\s+00:40\s+le lendemain.*Limite\s+00:40\s+le lendemain/s);
  await screenshot("confirmation");
  await click("#replace [data-close]");
  assert.deepEqual(await fields(), after);
  await choose(night);
  await replacing();
  await key({type:"keyDown", key:"Escape", code:"Escape", windowsVirtualKeyCode:27});
  await key({type:"keyUp", key:"Escape", code:"Escape", windowsVirtualKeyCode:27});
  assert.equal(await evaluate("document.getElementById('replace').open"), false);
  assert.deepEqual(await fields(), after);
  await type("duration-1","25");
  assert.match(await content("issue"), /1 min avant 13:40/);
  assert.ok(await requireNoExport());
  await click("#reset");
  assert.match(await content("incoming"), /Programme à rétablir.*Reprise\s+13:08.*Fin calculée\s+14:10.*Limite\s+14:15/s);
  await click("#confirm");
  assert.deepEqual(await fields(), original);
  await choose(changed);
  await opened();
  assert.deepEqual(await fields(), after);
  console.log("OK · sélection vide, Annuler, Échap, même fichier rechoisi, conflit, Rétablir et deuxième copie");

  await type("duration-1", "19");
  const edited = await fields();
  const prior = await content("result");
  const invalid = [
    [text, /Le .txt/],
    [wrong("vide.json", ""), /vide/],
    [wrong("tronqué.json", '{"format":'), /illisible/],
    [wrong("taille.json", "X".repeat(65537)), /64 Kio/],
    [wrong("autre.json", '{"format":"agenda"}'), /ne contient pas/],
    [wrong("schéma.json", JSON.stringify({...sample, schema:2})), /non prise en charge/],
    [wrong("impossible.json", JSON.stringify({...sample, start:"13:16"})), /1 min avant 13:40/],
  ];
  for (const [file, expected] of invalid) {
    await choose(file);
    await until(async () => (await content("fileFeedback")).startsWith("Fichier refusé"), "Refus du fichier");
    assert.match(await content("fileFeedback"), expected);
    assert.deepEqual(await fields(), edited);
    assert.equal(await content("result"), prior);
    assert.equal(await evaluate("document.getElementById('replace').open"), false);
    assert.equal(await value("programFile"), "");
  }
  await resize(390, 844);
  await evaluate("window.scrollTo(0,0)");
  await screenshot("refus");
  await choose(night);
  await replacing();
  await click("#confirm");
  await opened();
  assert.equal(await evaluate("document.getElementById('tomorrow').checked"), true);
  assert.equal(await value("fixed-3"), "00:00");
  assert.equal(await value("fixed-5"), "00:20");
  assert.deepEqual(fs.readFileSync(await saveTXT("2343")), fs.readFileSync(nightTXT));
  await type("duration-6", "5");
  assert.match(await content("result"), /00:20\s*\(\+1\)/);
  await choose(corrected);
  await replacing();
  await click("#confirm");
  await opened();
  assert.equal(await value("start"), "14:05");
  assert.equal(await value("fixed-2"), "14:20");
  await choose(drawing);
  await opened();
  assert.equal(await value("fixed-2"), "09:30");
  await type("start","0916");
  assert.ok(await requireNoExport());
  await type("start","0915");
  assert.equal(await requireNoExport(), false);
  console.log("OK · sept refus sans perte, nuit et changement de jour, reprises des trois exemples");

  await choose(fixture("gravure.json"));
  await replacing();
  await click("#confirm");
  await opened();
  assert.deepEqual(await fields(), original);
  assert.deepEqual(fs.readFileSync(await saveJSON("1308")), initialBytes);
  await click(".entry .more");
  await click("#menu-0 [data-action=remove]");
  await choose(text);
  await until(async () => (await content("fileFeedback")).startsWith("Fichier refusé"), "Refus du TXT");
  await click("#undo");
  assert.deepEqual(await fields(), original);
  console.log("OK · exemple gravure.json ouvert depuis le dossier, annulation d’un retrait encore disponible après refus");

  const literal = structuredClone(sample);
  literal.items[0].label = "<b>Texte & gravure</b>";
  const file = wrong("texte.json", JSON.stringify(literal));
  await choose(file);
  await replacing();
  assert.equal(await evaluate("document.querySelector('#incoming b') === null"), true);
  await click("#confirm");
  await opened();
  assert.match(await content("result"), /<b>Texte & gravure<\/b>/);
  assert.equal(await evaluate("document.querySelector('#fileFeedback b, .what b') === null"), true);
  await checkWidths("reouverture");

  // Simuler une lecture qui se termine après une nouvelle frappe.
  await evaluate(`(() => {
    const original = File.prototype.arrayBuffer;
    File.prototype.arrayBuffer = function() {
      File.prototype.arrayBuffer = original;
      return new Promise(resolve => {
        window.finishRead = async () => {
          resolve(await original.call(this));
          await new Promise(next => setTimeout(next, 0));
        };
      });
    };
  })()`);
  await choose(personal);
  await until(() => evaluate("typeof window.finishRead === 'function'"), "Lecture différée");
  await type("label-0", "Plus récent");
  await evaluate("window.finishRead()");
  assert.equal(await value("label-0"), "Plus récent");
  assert.equal(await evaluate("document.getElementById('replace').open"), false);
  assert.ok(await evaluate("localStorage.length === 0 && sessionStorage.length === 0"));
  assert.deepEqual(fs.readFileSync(personal), initialBytes);
  console.log("OK · noms traités en texte, 15 largeurs après ouverture, lecture tardive sans écrasement");
};
