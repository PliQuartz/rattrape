"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { plan, asText, clock, LIMIT } = require("../horaires.js");
const { encode, read, FileError } = require("../programme.js");
const examples = require("../exemples.js");

const file = (data, name = "atelier.json") => new File([data], name);
const fromObject = value => read(file(JSON.stringify(value)));
const sample = () => JSON.parse(encode(examples.dessin));

for (const name of ["dessin", "radio"]) {
  test(`${name} · mêmes contraintes et même horaire après réouverture`, async () => {
    const text = encode(examples[name]);
    const back = await read(file(text));
    assert.deepEqual(plan(back), plan(examples[name]));
    assert.equal(encode(back), text);
    assert.equal(asText(plan(back)).replace(/\r\n/g, "\n"),
      readFileSync(join(__dirname, "..", "exemples", name + ".txt"), "utf8").replace(/\r\n/g, "\n"));
  });
}

test("Le fichier décrit les choix initiaux et n’enregistre aucun résultat calculé", () => {
  const data = sample();
  assert.deepEqual(Object.keys(data), ["format", "schema", "start", "end", "tomorrow", "items"]);
  assert.deepEqual(data.items[0], { label: "Tour de table", duration: 10, min: 5, fixed: null });
  assert.deepEqual(data.items[2], { label: "Visio avec l’invitée", duration: 15, min: null, fixed: "09:30" });
  assert.equal(plan(examples.dessin).schedule[0].length, 6);
});

test("Atelier fictif · minimum implicite, minimum explicite, modification et conflit", async () => {
  const input = JSON.parse(readFileSync(join(__dirname, "..", "exemples", "gravure.json"), "utf8"));
  const first = await fromObject(input);
  assert.equal(plan(first).free, 10);
  assert.equal(first.items[1].min, null);
  assert.equal(first.items[2].min, 18);
  first.items[1].duration = 24;
  const second = plan(await read(file(encode(first))));
  assert.deepEqual(second.schedule.map(item => item.length), [8, 24, 18, 12, 5]);
  assert.equal(clock(second.schedule[2].start), "13:40");
  assert.equal(second.cut, 2);
  assert.equal(second.free, 5);
  first.items[1].duration = 25;
  assert.throws(() => encode(first), /Il manque 1 min avant 13:40/);
  assert.equal(input.items[1].duration, 17);
});

test("Une saisie compacte conserve son sens, y compris minuit et l’UTF-8", async () => {
  const input = {
    start: "2345", end: "0h30", tomorrow: true,
    items: [{label: "Chœur 🎵", duration: "015", min: "  ", fixed: ""},
      {label: "Écoute & <pause>", duration: "20", min: "020", fixed: "0000"}],
  };
  const snapshot = structuredClone(input);
  const data = await read(file("\ufeff" + encode(input), "renommé (2).JSON"));
  assert.deepEqual(input, snapshot);
  assert.equal(data.start, "23:45");
  assert.equal(data.items[0].min, null);
  assert.equal(data.items[1].fixed, "00:00");
  assert.equal(data.items[1].min, 20);
  assert.deepEqual(plan(data), plan(input));
});

test("Fichiers trop grands, vides ou non destinés à l’application, refus avant lecture", async () => {
  let reads = 0;
  for (const [name, size, expected] of [
    ["note.txt", 100, /partager/], ["fichier.html", 123, /json/],
    ["vide.json", 0, /vide/], ["gros.json", 65537, /64 Kio/],
  ]) {
    await assert.rejects(read({name, size, arrayBuffer() { reads++; }}), expected);
  }
  assert.equal(reads, 0);
  const text = encode(examples.dessin);
  assert.equal((await read(file(text.padEnd(65536 - Buffer.byteLength(text) + text.length)))).items.length, 5);
});

test("JSON incomplet, texte non UTF-8, lecture interrompue et TXT renommé", async () => {
  await assert.rejects(read(file('{"format":')), /JSON illisible/);
  await assert.rejects(read(file(Uint8Array.of(0xff, 0xc0))), /UTF-8/);
  await assert.rejects(read(file(asText(plan(examples.radio)))), /JSON illisible/);
  await assert.rejects(read({name:"perdu.json", size:3, async arrayBuffer() {throw Error("inaccessible");}}), /Lecture impossible/);
});

test("Format distinct, version inconnue, clés supplémentaires, types non admis", async () => {
  for (const change of [
    { format:"autre" }, { schema:2 }, { schema:"1" }, { [ "__proto__" ]: { admin: true } },
    { tomorrow:"false" }, { start:912 }, { end:"1015" }, { schedule:[] },
    { items:null }, { items:{} }, { items:[null] }, { items:[] }, { items:Array(41).fill(sample().items[0]) },
  ]) await assert.rejects(fromObject({ ...sample(), ...change }), FileError);
  for (const v of [null, false, "", "Rattrape", 7, []]) await assert.rejects(fromObject(v), FileError);
});

test("Une seule ligne défectueuse invalide l’ensemble, y compris la dernière", async () => {
  for (const value of [
    { label:false }, { label:"" }, { label:"X\nY" }, { label:"X".repeat(101) },
    { duration:"10" }, { duration:0 }, { duration:1.5 }, { duration:1441 }, { min:11 },
    { min:"" }, { min:undefined }, { fixed:0 }, { fixed:"00:00" },
    { fixed:"15:73" }, { fixed:"09:15" }, { absente:0 },
  ]) {
    const data = sample();
    Object.assign(data.items.at(-1), value);
    await assert.rejects(fromObject(data), FileError);
  }
});

test("Conflit et saisie incomplète · aucun programme de reprise exploitable", async () => {
  assert.throws(() => encode(examples.conflit), /Il manque 3 min/);
  assert.throws(() => encode(examples.vide), FileError);
  await assert.rejects(fromObject({ ...sample(), start:"09:16" }), /Il manque 1 min avant 09:30/);
  await assert.rejects(fromObject({ ...sample(), start:"25:99" }), /reprise/);
  await assert.rejects(fromObject({ ...sample(), tomorrow:true }), /24 heures/);
});

test("Les 40 séquences maximales se rouvrent sans troncature", async () => {
  const full = { start: "00:00", end:"00:00", tomorrow:true,
    items:Array.from({length: LIMIT}, (_,i) => ({ label:"車".repeat(100), duration:35,
      min:i % 2 ? 5 : "", fixed:clock(i * 36) })) };
  const data = await read(file(encode(full)));
  assert.deepEqual(plan(data), plan(full));
});

test("720 reprises déterministes de part et d’autre de minuit", async () => {
  for (let n = 0; n < 720; n++) {
    const start = 720 + n;
    const input = { start:clock(start), end:clock((start + 80) % 1440), tomorrow:start + 80 >= 1440,
      items:[
        { label:"Première", duration:25 + n % 20, min:n % 12 + 1 },
        { label:"Deuxième", duration:17 + n % 25, min:8 },
        { label:"Invitée", duration:5 + n % 22, fixed:clock((start + 45) % 1440) },
      ] };
    const back = await read(file(encode(input)));
    assert.deepEqual(plan(back), plan(input));
    assert.equal(asText(plan(back)), asText(plan(input)));
  }
});
