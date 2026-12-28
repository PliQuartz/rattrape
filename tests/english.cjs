"use strict";

// Appelé par navigateur.cjs. Profils neufs, fichiers fictifs, aucune écriture dans le presse-papiers.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

module.exports = async function verifyLanguages({
  source, work, closeBrowser, prepare, newWindow, evaluate, click, type, demo, value, content, until,
  choose, save, screenshot, resize, checkWidths, key, insert, dialogDescription, downloadCount,
}) {
  const example = name => path.join(source, "exemples", name);
  const sample = JSON.parse(fs.readFileSync(example("stargazing.json"), "utf8"));
  const textOf = file => fs.readFileSync(file, "utf8").replaceAll("\r\n", "\n");
  const labels = () => evaluate("[...document.querySelectorAll('#rows .label')].map(e => e.value)");
  const fields = () => evaluate(`[...document.querySelectorAll('#editor input')].map(
    e => e.type === 'checkbox' ? e.checked : e.value)`);
  const active = () => evaluate("document.activeElement.id");
  const open = () => evaluate("document.getElementById('replace').open");
  const header = () => evaluate("[document.documentElement.lang, location.hash, document.getElementById('language').textContent]");
  const toTop = () => evaluate("window.scrollTo(0,0)");
  const blocked = () => evaluate("document.getElementById('saveProgram').disabled && document.getElementById('actions').hidden");
  const english = ["en", "#en", "Français"];
  const french = ["fr", "", "English"];
  async function press(code, modifiers = 0) {
    const number = {Enter:13, Escape:27, Tab:9, Space:32, KeyA:65}[code];
    const text = {Enter:"\r", Space:" "}[code] || "";
    for (const type of ["keyDown", "keyUp"]) {
      await key({type, code, key:code === "Space" ? " " : code === "KeyA" ? "a" : code, modifiers, windowsVirtualKeyCode:number,
        text: type === "keyDown" ? text : ""});
    }
  }
  async function tab(id) {
    await press("Tab");
    assert.equal(await active(), id);
  }
  async function readFile(file, message) {
    if (file) await choose(file);
    await until(async () => message.test(await content("fileFeedback")), "Ouverture ou refus " + message);
  }
  async function inspect(file) {
    await choose(file);
    await until(open, "Confirmation attendue");
    assert.equal(await evaluate("document.activeElement.textContent"), "Cancel");
    return (await content("incoming")).replace(/\s+/g, " ");
  }
  async function switchTo(expected) {
    await click("#language");
    assert.deepEqual(await header(), expected);
  }

  await newWindow("#en");
  assert.deepEqual(await header(), english);
  assert.match(await evaluate("document.title"), /Reschedule a workshop/);
  assert.match(await evaluate("document.querySelector('meta[name=description]').content"), /Works offline/);
  await resize(1440, 900);
  await screenshot("accueil-en", false);
  await resize(320, 568);
  await screenshot("accueil-en-mobile", false);
  assert.ok(await evaluate("document.getElementById('language').getBoundingClientRect().right < document.documentElement.clientWidth"));
  await resize(1366, 768);
  assert.deepEqual(await labels(), ["Introductions", "Sketching in pairs", "Guest video call", "Group discussion", "Wrap-up"]);
  assert.equal(await value("fixed-2"), "09:30");
  assert.equal(await evaluate("document.querySelector('#duration-0').getAttribute('aria-label')"), "Row 1 · Planned in minutes");
  assert.equal(await evaluate("document.querySelector('#demo').getAttribute('aria-label')"), "Choose an example");
  assert.match(await content("result"), /Ends at 10:15/);
  await tab("language");
  await press("Enter");
  assert.deepEqual(await header(), french);
  assert.equal(await value("label-0"), "Tour de table");
  await press("Enter");
  assert.deepEqual(await header(), english);
  await tab("help");
  await press("Enter");
  assert.match(await content("guide"), /New plan/);
  assert.doesNotMatch(await content("guide"), /Nouveau programme|Revenir au programme/);
  await press("Escape");
  await tab("demo");
  await checkWidths("en-drawing");
  await type("start", "09:15");
  assert.equal(await blocked(), false);
  assert.deepEqual(await evaluate("[...document.querySelectorAll('.slot .length')].slice(0,2).map(e=>e.textContent)"), ["5 min", "10 min"]);
  const drawingTXT = textOf(await save("#downloadBtn", "schedule-0915.txt"));
  assert.match(drawingTXT, /09:30 – 09:45.*Guest video call.*fixed start/);
  await toTop();
  await screenshot("en-0915", false);
  await type("start", "09:16");
  assert.match(await content("issue"), /1 min short before 09:30.*Rows 1 to 2 need at least 15 min.*Guest video call/s);
  assert.equal(await blocked(), true);
  await checkWidths("en-conflict");
  await resize(320, 568);
  await click("#quick");
  assert.deepEqual(await header(), english);
  assert.equal(await active(), "output");
  await screenshot("en-0916-mobile", false);
  await click("#fix");
  assert.equal(await active(), "fixed-2");
  await resize(1366, 768);
  await type("start", "091");
  const caret = () => evaluate("[document.activeElement.id,document.activeElement.selectionStart,document.activeElement.selectionEnd]");
  await evaluate("document.getElementById('start').setSelectionRange(1, 2)");
  const position = await caret();
  await switchTo(french);
  assert.equal(await value("start"), "091");
  assert.deepEqual(await caret(), position);
  assert.match(await content("issue"), /Heure de reprise/);
  assert.match(await content("status"), /Heure de reprise/);
  await switchTo(english);
  assert.deepEqual(await caret(), position);
  assert.match(await content("issue"), /Check the restart time/);
  assert.match(await content("status"), /Check the restart time/);
  await type("start", "0915");
  await switchTo(french);
  assert.equal(await value("start"), "0915");
  await switchTo(english);
  assert.equal(await value("start"), "0915");
  assert.equal(await blocked(), false);
  console.log("OK · #en, clavier, guide, seuil 09:15 et 09:16, sélection et heures compactes, 15 largeurs");

  // Un libellé saisi perd son statut d’exemple même s’il ressemble parfaitement à l’original.
  await type("label-0", "Introductions");
  await type("label-1", "Tour de table");
  await click(".entry .more");
  assert.match(await content("menu-0"), /Move down/);
  await click("#menu-0 [data-action=down]");
  await click(".entry .more");
  await click("#menu-0 [data-action=remove]");
  await switchTo(french);
  assert.equal(await value("label-0"), "Introductions");
  assert.equal(await value("label-1"), "Visio avec l’invitée");
  await click("#undo");
  await switchTo(english);
  assert.deepEqual((await labels()).slice(0,3), ["Tour de table", "Introductions", "Guest video call"]);
  await click("#reset");
  assert.ok(await open());
  await press("Escape");
  assert.equal(await value("label-0"), "Tour de table");
  await demo("radio");
  await click("#confirm");
  assert.equal(await value("fixed-3"), "00:00");
  assert.equal(await value("fixed-5"), "00:20");
  assert.match(await content("result"), /Midnight news/);
  assert.match(await content("result"), /Free time/);
  const radio = textOf(await save("#downloadBtn","schedule-2343.txt"));
  assert.match(radio, /\(\+1\) means the next day/);
  assert.match(radio, /00:20 \(\+1\).*Interview.*fixed start/);
  assert.doesNotMatch(radio, /Temps libre|début fixe|Marge de fin/);
  await demo("conflit");
  assert.match(await content("issue"), /3 min short before 14:20/);
  // Les deux rôles de l’invitée dans la notice donnent deux ordres différents.
  await demo("dessin");
  await type("start", "09:16");
  const down = async i => {
    await click(`.entry:nth-child(${i+1}) .more`);
    await click(`#menu-${i} [data-action=down]`);
  };
  await down(1);
  assert.deepEqual((await labels()).slice(0,3), ["Introductions", "Guest video call", "Sketching in pairs"]);
  assert.match(await content("result"), /09:26 – 09:30\s*Free time.*09:30 – 09:45\s*Guest video call.*09:45 – 09:55\s*Sketching in pairs/s);
  await click("#reset");
  await click("#confirm");
  await type("start", "09:16");
  await down(0);
  assert.ok(await blocked());
  await down(1);
  assert.deepEqual((await labels()).slice(0,3), ["Sketching in pairs", "Guest video call", "Introductions"]);
  assert.match(await content("result"), /09:16 – 09:30\s*Sketching in pairs.*09:30 – 09:45\s*Guest video call/s);
  console.log("OK · deux corrections du guide à 09:16 avec appel à 09:30");
  await click("#new");
  await click("#confirm");
  assert.match(await content("result"), /Your schedule will appear here/);
  console.log("OK · texte saisi, réorganisation, retrait annulé en français, exemples de nuit et de conflit");

  // Le nouveau plan, jusqu’à la dernière durée, se saisit intégralement au clavier.
  assert.equal(await active(), "start");
  await insert("2342");
  await tab("end");
  await press("KeyA", 2); // Ctrl+A
  await insert("0026");
  await tab("tomorrow");
  await press("Space");
  await tab("label-0");
  for (const [i, row] of sample.items.entries()) {
    assert.equal(await active(), `label-${i}`);
    await insert(row.label);
    await tab(`duration-${i}`);
    await insert(String(row.duration));
    await tab(`min-${i}`);
    if (row.min !== null) await insert(String(row.min));
    await tab(`fixed-${i}`);
    if (row.fixed !== null) await insert(row.fixed);
    if (i + 1 < sample.items.length) {
      if (i > 0) {
        await press("Tab");
        assert.ok(await evaluate("document.activeElement.matches('.more')"));
      }
      await tab("add");
      await press("Enter");
    }
  }
  assert.equal(await value("start"), sample.start);
  assert.equal(await value("end"), sample.end);
  assert.equal(await blocked(), false);
  assert.match(await content("result"), /Ends at 00:19\s*\(\+1\)/);
  assert.match(await content("result"), /23:42 – 23:50/);
  assert.match(await content("result"), /Time left at the end/);
  const starFields = await fields();
  const expectedTXT = textOf(example("stargazing.txt"));
  const starTXT = await save("#downloadBtn","schedule-2342.txt");
  assert.equal(textOf(starTXT), "\ufeff" + expectedTXT);
  assert.ok(!/(^|[^\r])\n/.test(fs.readFileSync(starTXT, "utf8")));
  await evaluate(`Object.defineProperty(navigator, "clipboard", {
    value: { writeText(s) { window.receivedCopy = s; return Promise.resolve(); } }, configurable: true
  }); true`);
  await click("#copyBtn");
  assert.match(await content("feedback"), /Schedule copied/);
  assert.equal((await evaluate("window.receivedCopy")).replaceAll("\r\n", "\n"), expectedTXT);
  await evaluate(`Object.defineProperty(navigator, "clipboard", { value: undefined }); true`);
  await click("#copyBtn");
  assert.match(await content("manual"), /Copy manually/);
  assert.equal(await value("manualText"), expectedTXT);
  await press("Escape");
  const starFile = await save("#saveProgram", "rattrape-2342.json");
  const original = fs.readFileSync(starFile);
  assert.deepEqual(JSON.parse(original.toString("utf8")), sample);
  assert.match(await content("fileFeedback"), /Check your downloads for rattrape-2342.json/);
  await toTop();
  await screenshot("en-stargazing", false);
  await switchTo(french);
  assert.deepEqual(await fields(), starFields);
  assert.match(await content("fileFeedback"), /Vérifiez vos téléchargements/);
  assert.match(await content("result"), /Marge de fin/);
  const frTXT = await save("#downloadBtn","programme-2342.txt");
  assert.match(textOf(frTXT), /00:00 \(\+1\).*Count meteors.*début fixe/);
  const frFile = await save("#saveProgram", "rattrape-2342.json");
  assert.deepEqual(fs.readFileSync(frFile), original);
  console.log("OK · atelier de nuit au clavier, départ fixe à minuit, TXT anglais, copie simulée, secours manuel, JSON EN → FR");

  await closeBrowser();
  await prepare();
  await newWindow();
  assert.deepEqual(await header(), french);
  await readFile(starFile, /Programme ouvert/);
  assert.deepEqual(await fields(), starFields);
  assert.deepEqual(fs.readFileSync(await save("#downloadBtn","programme-2342.txt")), fs.readFileSync(frTXT));
  await switchTo(english);
  assert.deepEqual(await fields(), starFields);
  await readFile(frFile, /Plan opened/);
  assert.match(await content("fileFeedback"), /Activities end 00:19 next day · Deadline 00:26 next day/);
  assert.deepEqual(await fields(), starFields);
  assert.deepEqual(fs.readFileSync(await save("#saveProgram","rattrape-2342.json")), original);
  assert.deepEqual(fs.readFileSync(await save("#downloadBtn","schedule-2342.txt")), fs.readFileSync(starTXT));
  console.log("OK · fermeture, retour en français, fichier FR rouvert en anglais, JSON et deux TXT intacts à l’octet");

  const untouched = downloadCount();
  await type("start", "23:46");
  assert.match(await content("issue"), /1 min short before 00:00 \(\+1\)/);
  assert.ok(await blocked());
  const conflictFields = await fields();
  await switchTo(french);
  assert.match(await content("issue"), /Il manque 1 min avant 00:00 \(\+1\)/);
  assert.deepEqual(await fields(), conflictFields);
  await switchTo(english);
  const bad = (name, data) => {
    const file = path.join(work, name);
    fs.writeFileSync(file, data);
    return file;
  };
  for (const [file, pattern] of [
    [frTXT, /A .txt file contains/],
    [bad("wrong.json", '{"format":"different"}'), /not a Rattrape plan/],
    [bad("future.json", JSON.stringify({...sample, schema:2})), /version is not supported/],
    [bad("broken.json", '{"format":'), /unreadable or incomplete/],
    [bad("late.json", JSON.stringify({...sample, start:"23:46"})), /1 min short before 00:00 \(\+1\)/],
  ]) {
    await readFile(file, /File rejected/);
    assert.match(await content("fileFeedback"), pattern);
    assert.match(await content("fileFeedback"), /Your current plan is unchanged/);
    assert.equal(await open(), false);
    assert.deepEqual(await fields(), conflictFields);
    assert.ok(await blocked());
  }
  await switchTo(french);
  assert.match(await content("fileFeedback"), /Fichier refusé.*Il manque 1 min avant 00:00/);
  await switchTo(english);
  await resize(360, 800);
  await toTop();
  await screenshot("en-refusal", false);
  await type("start", "23:44");
  await type("label-1", "Notes <draft> & Café");
  const draft = await fields();

  for (const [width, height] of [[320, 480], [360, 800], [568, 320], [1366, 768]]) {
    await resize(width, height);
    const text = await inspect(starFile);
    assert.match(text, /File to open · 4 activities Restart 23:42 Activities end 00:19 next day Deadline 00:26 next day/);
    assert.match(text, /Set up telescopes → Read the sky map/);
    assert.match(await dialogDescription(), /Activities end 00:19 next day.*Replace discards your changes/);
    await screenshot(`en-confirm-${width}`, false);
    for (const expanded of [false, true]) {
      if (expanded) {
        await press("Tab", 8);
        assert.ok(await evaluate("document.activeElement.matches('#incomingDetails summary')"));
        await press("Enter");
        const details = (await content("incomingItems")).replace(/\s+/g," ");
        assert.match(details, /Read the sky map Planned 12 min Minimum 9 min/);
        assert.match(details, /Count meteors Planned 10 min Fixed start 00:00 next day/);
        await screenshot(`en-details-${width}`, false);
      }
      const bad = await evaluate(`(() => {
        const dialog = document.getElementById('replace');
        const overflow = [dialog,...dialog.querySelectorAll('*')].filter(
          e=>e.clientWidth && e.scrollWidth > e.clientWidth + 1).map(e=>e.id || e.nodeName);
        if (dialog.scrollHeight > dialog.clientHeight + 1) overflow.push("hauteur");
        for (const b of dialog.querySelectorAll("button")) {
          const r=b.getBoundingClientRect();
          if (document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)!==b) overflow.push(b.textContent);
        }
        return overflow;
      })()`);
      assert.deepEqual(bad, [], `Confirmation ${width} × ${height}, détails ${expanded} · ${bad.join(", ")}`);
    }
    await press("Escape");
    assert.deepEqual(await fields(), draft);
    assert.equal(await active(), "openProgram");
  }
  // Un lien #en ou son retrait doit aussi agir dans le même document.
  await click("#reset");
  assert.match(await content("incoming"), /Plan to restore/);
  await press("Tab", 8);
  await press("Enter");
  await evaluate("location.hash = ''");
  await until(async () => (await header())[0] === "fr", "Changement de langue par fragment");
  assert.match(await content("incoming"), /Programme à rétablir.*Début fixe 00:00 le lendemain/s);
  assert.equal(await evaluate("document.getElementById('incomingItems').getAttribute('aria-label')"), "Réglages du programme proposé");
  assert.ok(await evaluate("document.getElementById('incomingDetails').open"));
  assert.deepEqual(await fields(), draft);
  await evaluate("location.hash = 'en'");
  await until(async () => (await header())[0] === "en", "Retour par fragment");
  assert.match(await content("incoming"), /Plan to restore.*Fixed start 00:00 next day/s);
  assert.ok(await evaluate("document.getElementById('incomingDetails').open"));
  await press("Escape");
  assert.deepEqual(await fields(), draft);
  await click("#reset");
  assert.match(await content("incoming"), /Plan to restore/);
  await press("Enter");
  assert.deepEqual(await fields(), draft);
  await inspect(starFile);
  await tab("confirm");
  await press("Enter");
  await readFile(null, /Plan opened/);
  assert.deepEqual(await fields(), starFields);
  console.log("OK · 5 refus anglais, confirmation et détail de 320 à 1366 px, annulation et remplacement au clavier");

  const custom = structuredClone(sample);
  const raw = ["Introductions", "Tour de table", "<b>Time & tea</b>", "Temps libre"];
  custom.items.forEach((row, i) => row.label = raw[i]);
  const literal = bad("names.json", JSON.stringify(custom));
  await readFile(literal, /Plan opened/);
  for (const expected of [french, english]) {
    await switchTo(expected);
    assert.deepEqual(await labels(), raw);
    assert.match(await content("result"), /<b>Time & tea<\/b>/);
    assert.equal(await evaluate("document.querySelector('.what b, #fileFeedback b') === null"), true);
  }
  await readFile(example("gravure.json"), /Plan opened/);
  assert.equal(await value("label-1"), "Tirage en duo");
  await type("duration-1","24");
  assert.equal(await value("fixed-2"), "13:40");
  assert.match(await content("result"), /13:16 – 13:40/);
  await type("duration-1","25");
  assert.match(await content("issue"), /1 min short before 13:40/);
  assert.ok(await blocked());
  assert.equal(downloadCount(), untouched);
  assert.ok(await evaluate("localStorage.length === 0 && sessionStorage.length === 0"));
  assert.deepEqual(fs.readFileSync(starFile), original);
  console.log("OK · libellés importés inchangés, texte littéral, gravure 24/25, aucune sauvegarde implicite");
};
