"use strict";

// Exécuter avec Node.js 22+ et un navigateur Chromium déjà présent.
// Copie isolée, profil jetable et réseau coupé avant la navigation locale.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { once } = require("node:events");
const { setTimeout: wait } = require("node:timers/promises");

const source = path.resolve(__dirname, "..");
const browser = process.argv.slice(2).find(arg => !arg.startsWith("--")) || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const capture = process.argv.includes("--captures");
const englishOnly = process.argv.includes("--en");
const root = fs.realpathSync(__dirname);
const work = fs.mkdtempSync(path.join(root, ".essai-"));
const clean = path.join(work, "Copie séparée");
const downloads = path.join(work, "sorties");
const screen = path.join(root, "captures");
const page = pathToFileURL(path.join(clean, "index.html")).href;
let proc, closed, rpc;
let seq = 0;
let sessionId;
let launched = 0;
let chooser;
let transfer;
let downloadCount = 0;
let refusedReloads = 0;
const events = [];
const errors = [];

async function prepare() {
  fs.mkdirSync(clean, {recursive:true});
  fs.mkdirSync(downloads, {recursive:true});
  if (capture) fs.mkdirSync(screen, { recursive: true });
  for (const asset of ["index.html", "style.css", "horaires.js", "programme.js", "interface.js", "exemples.js"]) {
    fs.copyFileSync(path.join(source, asset), path.join(clean, asset));
  }
  const flags = [
    "--headless", "--no-first-run", "--no-default-browser-check", "--disable-extensions",
    "--disable-background-networking", "--disable-sync", "--disable-component-update",
    "--disable-default-apps", "--disable-breakpad", "--disable-crash-reporter",
    "--disable-features=OptimizationHints,MediaRouter", "--disable-gpu",
    "--host-resolver-rules=MAP * ~NOTFOUND", "--no-proxy-server",
    "--user-data-dir=" + path.join(work, "profil-" + (++launched)), "--remote-debugging-pipe", "about:blank",
  ];
  proc = spawn(browser, flags, {
    windowsHide: true, stdio: ["ignore", "ignore", "pipe", "pipe", "pipe"],
    env: { ...process.env, TEMP: work, TMP: work, TMPDIR: work },
  });
  let stderr = "";
  proc.stderr.on("data", bytes => { stderr = (stderr + bytes.toString()).slice(-1500); });
  closed = new Promise(resolve => {
    proc.on("error", err => { errors.push(err.message); resolve(); });
    proc.once("close", resolve);
  });
  await once(proc, "spawn");
  const pending = new Map();
  let buffer = "";
  proc.stdio[4].setEncoding("utf8");
  proc.stdio[4].on("data", bytes => {
    buffer += bytes;
    let end;
    while ((end = buffer.indexOf("\0")) >= 0) {
      const msg = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (msg.id) {
        const item = pending.get(msg.id);
        pending.delete(msg.id);
        if (item) msg.error ? item.fail(new Error(msg.error.message)) : item.ok(msg.result);
      } else {
        if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails.exception?.description || "Exception");
        if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") errors.push(msg.params.entry.text);
        if (msg.method === "Network.requestWillBeSent") events.push(msg.params.request.url);
        if (msg.method === "Page.fileChooserOpened") chooser = msg.params;
        if (msg.method === "Page.javascriptDialogOpening" && msg.params.type === "beforeunload") {
          rpc("Page.handleJavaScriptDialog", { accept: false }, msg.sessionId)
            .then(() => refusedReloads++, error => errors.push(error.message));
        }
        if (msg.method === "Browser.downloadWillBegin") {
          transfer = msg.params;
          downloadCount++;
        }
        if (msg.method === "Browser.downloadProgress" && msg.params.guid === transfer?.guid) {
          transfer.state = msg.params.state;
        }
      }
    }
  });
  proc.stdio[3].on("error", e => errors.push(e.message));
  closed.then(() => {
    for (const task of pending.values()) task.fail(new Error("Navigateur arrêté. " + stderr));
    pending.clear();
  });
  rpc = (method, params = {}, session = sessionId) => new Promise((resolve, reject) => {
    const id = ++seq;
    const timer = setTimeout(() => reject(new Error(`Délai dépassé pour ${method} ${stderr}`)), 15000);
    pending.set(id, {
      ok: v => { clearTimeout(timer); resolve(v); },
      fail: err => { clearTimeout(timer); reject(err); },
    });
    proc.stdio[3].write(JSON.stringify({ id, method, params, sessionId: session || undefined }) + "\0");
  });
  console.log((await rpc("Browser.getVersion")).product);
  await rpc("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
  const { targetId } = await rpc("Target.createTarget", { url: "about:blank" });
  ({ sessionId } = await rpc("Target.attachToTarget", { targetId, flatten: true }));
  for (const api of ["Runtime", "Page", "Log", "Network"]) await rpc(api + ".enable");
  await rpc("Network.emulateNetworkConditions", { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await rpc("Page.setInterceptFileChooserDialog", {enabled:true});
}

async function evaluate(expression) {
  const { result, exceptionDetails } = await rpc("Runtime.evaluate", {
    expression, awaitPromise: true, returnByValue: true, userGesture: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || "Erreur de script");
  return result.value;
}

async function until(condition, label) {
  for (let i = 0; i < 100; i++) {
    if (await condition()) return;
    await wait(50);
  }
  throw new Error(label + " · " + errors.join(" ; "));
}

async function resize(width, height = 900) {
  await rpc("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
}

async function screenshot(name, captureBeyondViewport = true) {
  if (!capture) return;
  const { data } = await rpc("Page.captureScreenshot", { format: "png", captureBeyondViewport });
  fs.writeFileSync(path.join(screen, name + ".png"), Buffer.from(data, "base64"));
}

async function click(selector) {
  const point = await evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) throw new Error("Élément introuvable");
    element.scrollIntoView({block:"center"});
    const r = element.getBoundingClientRect();
    const x = r.left + r.width/2, y = r.top + r.height/2;
    if (!element.contains(document.elementFromPoint(x, y))) throw new Error("Élément masqué " + element.outerHTML);
    return {x,y};
  })()`);
  for (const type of ["mousePressed","mouseReleased"]) {
    await rpc("Input.dispatchMouseEvent", { type, ...point, button: "left", clickCount: 1 });
  }
}

async function type(id, text) {
  await evaluate(`document.getElementById(${JSON.stringify(id)}).select()`);
  await rpc("Input.insertText", { text });
}

const value = id => evaluate(`document.getElementById(${JSON.stringify(id)}).value`);
const content = id => evaluate(`document.getElementById(${JSON.stringify(id)}).innerText`);
const demo = key => evaluate(`(() => {
  const picker = document.getElementById("demo");
  picker.value = ${JSON.stringify(key)};
  picker.dispatchEvent(new Event("change", {bubbles:true}));
})()`);

async function download(digits) {
  await click("#downloadBtn");
  const file = path.join(downloads, "programme-" + digits + ".txt");
  await until(() => fs.existsSync(file) && fs.statSync(file).size > 0, "Téléchargement " + digits);
  const txt = fs.readFileSync(file, "utf8");
  assert.ok(txt.startsWith("\ufeff"), "Encodage UTF-8 avec indicateur pour les éditeurs Windows");
  assert.ok(!/(^|[^\r])\n/.test(txt));
  return txt.slice(1).replace(/\r\n/g, "\n");
}

async function checkWidths(name) {
  for (const w of [320, 360, 375, 390, 540, 600, 601, 768, 940, 941, 1024, 1151, 1280, 1366, 1920]) {
    await resize(w, 768);
    const result = await evaluate(`(() => {
      const doc = document.documentElement;
      const bad = [...document.querySelectorAll('main, header, .card, .slot, .entry, .summary, .toolbar, .intro, .hint, .panel-heading, #actions, #quick, .file-actions, #fileFeedback, dialog[open], button')]
        .filter(e => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
        .map(e => [e.id || e.className, e.clientWidth, e.scrollWidth]);
      return { width:doc.clientWidth, used: doc.scrollWidth, bad };
    })()`);
    assert.ok(result.width >= result.used && !result.bad.length, `${name} ${w} px · ${JSON.stringify(result)}`);
    if (w === 390 || w === 941 || w === 1366) {
      await evaluate("window.scrollTo(0,0)");
      await screenshot(name + "-" + w);
    }
  }
  await resize(1366, 768);
}

async function verify() {
  await resize(1366, 768);
  await rpc("Page.navigate", { url: page });
  await until(() => evaluate("document.readyState === 'complete' && !!document.querySelector('.slot')"), "Chargement");
  assert.equal(await evaluate("navigator.onLine"), false);
  assert.deepEqual(errors, []);
  assert.equal(await evaluate("document.querySelectorAll('.slot').length"), 5);
  assert.equal(await evaluate("document.getElementById('new').textContent.trim()"), "Nouveau programme");
  assert.deepEqual(await evaluate("[...document.querySelectorAll('#demo option:enabled')].map(o=>o.value)"), ["dessin", "radio", "conflit"]);
  assert.ok(await evaluate("document.getElementById('introText').textContent.includes('partez de zéro')"));
  assert.ok(await evaluate("document.getElementById('downloadBtn').getBoundingClientRect().bottom <= 768"));
  assert.deepEqual(await evaluate("[document.documentElement.lang, location.hash, document.getElementById('language').textContent]"), ["fr", "", "English"]);
  if (capture) {
    await resize(1440, 900);
    await screenshot("accueil-fr", false);
  }
  const sample = name => fs.readFileSync(path.join(source, "exemples", name + ".txt"), "utf8").replace(/\r\n/g, "\n");
  await checkWidths("dessin");
  await click("#new");
  assert.equal(await evaluate("document.activeElement.id"), "start");
  assert.equal(await evaluate("document.querySelectorAll('.entry').length"), 1);
  assert.equal(await value("label-0"), "");
  assert.equal(await value("duration-0"), "");
  assert.ok(await evaluate("[...document.querySelectorAll('.duration')].every(f => !f.placeholder && f.required)"));
  assert.ok(await evaluate("document.getElementById('actions').hidden && !document.querySelector('.slot')"));
  assert.equal(await value("demo"), "vide");
  await screenshot("nouveau");
  await resize(320, 700);
  await demo("dessin");
  await screenshot("premier-ecran");
  await click("#new");
  assert.equal(await evaluate("document.activeElement.id"), "start");
  assert.equal(await value("label-0"), "");
  await resize(1366, 768);
  await demo("dessin");
  console.log("OK · un seul accès au programme vide, dès la première vue à 1 366 et 320 px");
  assert.equal(await download("0912"), sample("dessin"));
  await click("#help");
  assert.equal(await evaluate("document.getElementById('guide').open"), true);
  assert.match(await content("guide"), /Nouveau programme/);
  await click("#guide .icon-btn");
  assert.equal(await evaluate("document.getElementById('guide').open"), false);
  console.log("OK · programme initial, guide, téléchargement exact hors ligne");

  await demo("radio");
  await checkWidths("radio");
  assert.equal(await download("2343"), sample("radio"));
  assert.match(await content("result"), /00:40\s*\(\+1\)/);
  await click("#tomorrow");
  assert.match(await content("issue"), /La fin doit suivre la reprise/);
  assert.ok(await evaluate("document.getElementById('actions').hidden"));
  await click("#tomorrow");
  assert.match(await content("result"), /00:40\s*\(\+1\)/);
  await demo("conflit");
  await click("#confirm");
  assert.match(await content("issue"), /Il manque 3 min avant 14:20/);
  await checkWidths("conflit");
  assert.ok(await evaluate("document.getElementById('actions').hidden && !document.querySelector('.slot')"));
  await click("#fix");
  assert.equal(await evaluate("document.activeElement.id"), "fixed-2");
  await type("start","1405");
  assert.match(await content("result"), /14:45/);
  await click("#end");
  assert.equal(await value("start"), "14:05");
  await demo("radio");
  await click("#replace [data-close]");
  assert.equal(await value("start"), "14:05");
  assert.equal(await value("demo"), "conflit");
  await click("#reset");
  // L'évènement close est différé. Réouvrir avant sa livraison ne doit
  // pas annuler la deuxième demande de remplacement.
  assert.equal(await evaluate(`new Promise(resolve => {
    const dialog = document.getElementById("replace");
    dialog.addEventListener("close", () => resolve(dialog.open), {once:true});
    dialog.querySelector("[data-close]").click();
    document.getElementById("reset").click();
  })`), true);
  await click("#confirm");
  assert.equal(await value("start"), "14:08");
  console.log("OK · minuit, marge non transférable, export bloqué, correction, annulation et réouverture immédiate");

  await click("#new");
  assert.equal(await evaluate("document.activeElement.id"), "start");
  await type("start", "1606");
  await type("end", "1700");
  await type("label-0", "Présentation");
  assert.match(await content("issue"), /Ligne 1 · durée prévue/);
  assert.ok(await evaluate("document.getElementById('actions').hidden && !document.querySelector('.slot')"));
  await type("duration-0", "20");
  await type("min-0", "10");
  await click("#add");
  await type("label-1", "Parcours");
  assert.ok(await evaluate("!document.getElementById('duration-1').placeholder && document.getElementById('actions').hidden"));
  await type("duration-1", "10");
  await type("min-1", "5");
  await click("#add");
  await type("label-2", "Appel");
  await type("duration-2", "15");
  await type("fixed-2", "1630");
  assert.equal(await download("1606"), [
    "PROGRAMME RECALÉ",
    "Reprise 16:06  ·  Fin des séquences 16:45  ·  Limite 17:00",
    "6 min de réduction  ·  15 min de marge",
    "",
    "16:06 – 16:22  |  01. Présentation  |  16 min  ·  −4 min sur 20",
    "16:22 – 16:30  |  02. Parcours  |  8 min  ·  −2 min sur 10",
    "16:30 – 16:45  |  03. Appel  |  15 min  ·  début fixe",
    "16:45 – 17:00  |  [Marge] Marge de fin  |  15 min",
    "",
  ].join("\n"));
  console.log("OK · saisie de trois séquences inédites et fichier texte complet vérifié");
  await type("min-1", "11");
  assert.match(await content("issue"), /Ligne 2 · minimum incorrect/);
  assert.ok(await evaluate("document.getElementById('actions').hidden && !document.querySelector('.slot')"));
  await type("min-1", "5");
  await click(".entry .more");
  await click("#menu-0 [data-action=down]");
  assert.equal(await value("label-0"), "Parcours");
  await click(".entry:nth-child(2) .more");
  await click("#menu-1 [data-action=up]");
  assert.equal(await value("label-0"), "Présentation");
  await click(".entry .more");
  await click("#menu-0 [data-action=remove]");
  assert.equal(await value("label-0"), "Parcours");
  await click("#undo");
  assert.equal(await value("label-0"), "Présentation");
  await type("label-1", "<img src='erreur'> & écoute");
  assert.match(await content("output"), /<img src='erreur'> & écoute/);
  assert.equal(await evaluate("document.querySelectorAll('img').length"), 0);
  // Intercepter l'écriture pour ne jamais modifier le presse-papiers de la personne.
  await evaluate(`Object.defineProperty(navigator, "clipboard", {
    value: { writeText(s) { window.copieTest = s; return Promise.resolve(); } }, configurable: true
  }); true`);
  await click("#copyBtn");
  assert.match(await content("feedback"), /copié/);
  assert.ok(await evaluate(`window.copieTest.includes("16:30 – 16:45")`));
  await evaluate(`Object.defineProperty(navigator, "clipboard", { value: undefined }); true`);
  await click("#copyBtn");
  assert.ok(await evaluate("document.getElementById('manual').open"));
  assert.equal(await value("manualText"), await evaluate(`window.copieTest.replaceAll("\\r\\n","\\n")`));
  await click("#manual [data-close]");
  console.log("OK · minimum invalide, réordonnancement, retrait annulé, texte littéral, copie simulée et secours manuel");
  await type("label-1", "F".repeat(100));
  await type("fixed-1", "16:22");
  await checkWidths("long");
  await resize(390, 844);
  await click("#quick");
  assert.equal(await evaluate("location.hash"), "#output");
  await type("start", "16:29");
  assert.match(await content("quick"), /hors créneau/);
  await click("#quick");
  await click("#fix");
  assert.equal(await evaluate("document.activeElement.id"), "fixed-1");
  await type("fixed-1", "1640");
  assert.match(await content("quick"), /ordre des heures fixes/);
  await resize(1280, 720);
  await click("#new");
  await click("#confirm");
  await type("label-0","Départ");
  await type("duration-0","1");
  await evaluate(`(() => {
    for (let i = 1; i < 40; i++) {
      document.getElementById("add").click();
      for (const [key,text] of [["label", "Bloc " + (i + 1)], ["duration","1"]]) {
        const field = document.getElementById(key + "-" + i);
        field.value = text;
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  })()`);
  assert.ok(await evaluate("document.getElementById('add').disabled"));
  assert.equal(await evaluate("document.querySelectorAll('.slot:not(.gap)').length"), 40);
  await type("min-39", "2");
  assert.match(await content("issue"), /Ligne 40 · minimum incorrect/);
  assert.ok(await evaluate("document.getElementById('issue').getBoundingClientRect().top < innerHeight"));
  console.log("OK · limite de 40 séquences et indication d’erreur visible en bas de liste");
  assert.deepEqual(errors, []);
  const unexpected = events.filter(url => !url.startsWith(pathToFileURL(clean + path.sep).href) &&
    !/^(data:|blob:|about:)/.test(url));
  assert.deepEqual(unexpected, []);
  console.log("OK · 15 largeurs × 4 états, navigation étroite, aucune erreur de page ni requête extérieure");
}

// Vraie demande de rechargement après interaction, sans sauvegarder le travail.
async function checkLeaving() {
  await demo("dessin");
  await click("#confirm");
  const origin = await evaluate("performance.timeOrigin");
  const refuse = async () => {
    const n = refusedReloads;
    await rpc("Page.reload");
    await until(() => refusedReloads === n + 1, "Confirmation de départ absente");
    assert.equal(await evaluate("performance.timeOrigin"), origin);
  };
  // Une même ligne peut avoir été saisie dans les deux langues.
  for (const other of ["Introductions", "Tour de table"]) {
    await type("label-0", other.slice(0, -1));
    await click("#language");
    await evaluate("document.getElementById('label-0').focus()");
    await rpc("Input.insertText", { text: other.at(-1) });
    // Le nom coïncide avec l’exemple, mais ne se traduira plus.
    assert.equal(await value("label-0"), other);
    await refuse();
    assert.equal(await value("label-0"), other);
    await click("#language");
    assert.equal(await value("label-0"), other);
    await refuse();
    assert.equal(await value("label-0"), other);
    await click("#language");
  }
  await type("label-0", "Papier de lune");
  await refuse();
  assert.equal(await value("label-0"), "Papier de lune");
  await type("label-0", "Tour de table");
  await refuse();
  await click("#language");
  assert.equal(await value("label-0"), "Tour de table");
  await click("#reset");
  await click("#confirm");
  assert.equal(await value("label-0"), "Introductions");
  await click("#language");
  assert.equal(await value("label-0"), "Tour de table");
  await type("start", "09:16");
  await refuse();
  assert.equal(await value("start"), "09:16");
  assert.match(await content("issue"), /1 min avant 09:30/);
  assert.ok(await evaluate("document.getElementById('saveProgram').disabled && document.getElementById('actions').hidden"));
  await type("start", "09:12");
  await rpc("Page.reload");
  await until(() => evaluate(`performance.timeOrigin !== ${origin} && document.readyState === "complete"`)
    .catch(() => false), "Rechargement après retour aux valeurs d’origine");
  assert.equal(refusedReloads, 7);
  console.log("OK · sept départs refusés, noms conservés dans les deux langues, départ libre après rétablissement et correction du conflit");
}

async function closeBrowser() {
  if (proc?.pid && proc.exitCode === null) {
    if (rpc) await rpc("Browser.close", {}, null).catch(() => {});
    const guard = setTimeout(() => proc.kill(), 3000);
    await closed;
    clearTimeout(guard);
  }
  sessionId = proc = rpc = chooser = undefined;
}

async function newWindow(fragment = "") {
  await resize(1366, 768);
  await rpc("Page.navigate", { url: page + fragment });
  await until(() => evaluate("document.readyState === 'complete' && !!document.querySelector('.slot')"), "Chargement de la copie");
  assert.equal(await evaluate("navigator.onLine"), false);
}

async function choose(file) {
  chooser = undefined;
  await click("#openProgram");
  await until(() => chooser?.backendNodeId, "Sélecteur de fichiers");
  await rpc("DOM.setFileInputFiles", { backendNodeId: chooser.backendNodeId, files: file ? [file] : [] });
}

async function save(button, name) {
  // Chaque action utilise un répertoire neuf pour exclure une ancienne sortie.
  const dir = fs.mkdtempSync(path.join(downloads, "lot-"));
  transfer = null;
  await rpc("Browser.setDownloadBehavior", { behavior:"allow", downloadPath:dir, eventsEnabled:true }, null);
  await click(button);
  const file = path.join(dir, name);
  await until(() => transfer?.suggestedFilename === name && transfer.state === "completed", "Fin du transfert " + name);
  await until(() => fs.existsSync(file) && fs.statSync(file).size > 0, "Téléchargement de " + name);
  return file;
}

async function run() {
  try {
    await prepare();
    const controls = {
      source, work, closeBrowser, prepare, newWindow, evaluate, click, type, demo, value, content,
      until, choose, save, screenshot, resize, checkWidths, key: key => rpc("Input.dispatchKeyEvent", key),
      insert: text => rpc("Input.insertText", { text }),
      downloadCount: () => downloadCount,
      dialogDescription: async () => {
        const { nodes } = await rpc("Accessibility.getFullAXTree");
        return nodes.find(node => node.role.value === "dialog")?.description?.value;
      },
    };
    if (!englishOnly) {
      await verify();
      await checkLeaving();
      await require("./reprise.cjs")(controls);
      await require("./confirmation.cjs")(controls);
      await closeBrowser();
      await prepare();
    }
    await require("./english.cjs")(controls);
    assert.deepEqual(errors, []);
    assert.deepEqual(events.filter(url => !url.startsWith(pathToFileURL(clean + path.sep).href) &&
      !/^(data:|blob:|about:)/.test(url)), []);
    console.log(`OK · ${launched} profils hors ligne, aucune requête extérieure ni erreur de page`);
  } finally {
    await closeBrowser();
    const target = fs.realpathSync(work);
    if (path.dirname(target) !== root || !/^\.essai-[a-zA-Z0-9]+$/.test(path.basename(target))) {
      throw new Error("Dossier d’essai inattendu, nettoyage suspendu.");
    }
    fs.rmSync(target, { recursive: true, maxRetries: 8, retryDelay: 220 });
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
