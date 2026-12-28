"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { plan, asText, clock } = require("../horaires.js");
const { encode, read, FileError } = require("../programme.js");
const examples = require("../exemples.js");

const sample = name => readFileSync(join(__dirname, "..", "exemples", name), "utf8");
const file = (bytes, name = "plan.json") => new File([bytes], name);
const stars = JSON.parse(sample("stargazing.json"));
const row = (changes = {}) => ({ label:"Sky", duration:10, min:null, fixed:null, ...changes });

test("Même structure pour les exemples, sans clé de traduction dans le JSON", async () => {
  for (const key of ["dessin", "radio", "conflit"]) {
    const initial = structuredClone(examples[key]);
    if (key === "conflit") initial.start = "14:05";
    const data = JSON.parse(encode(initial));
    for (const [i, item] of initial.items.entries()) {
      assert.ok(item.labelEn);
      assert.equal(data.items[i].label, item.label);
      assert.deepEqual(Object.keys(data.items[i]), ["label", "duration", "min", "fixed"]);
    }
    const editable = await read(file(encode(initial)));
    assert.equal(encode(editable), encode(initial));
    assert.deepEqual(plan(editable, "en"), plan(initial));
  }
});

test("Observation du ciel · horaire anglais exact, minuit et dernière marge", async () => {
  const data = await read(file(sample("stargazing.json")));
  const result = plan(data, "en");
  assert.deepEqual(result, plan(data));
  assert.equal(result.finish, 1459);
  assert.equal(result.until, 1466);
  assert.equal(result.schedule[2].fixed, 1440);
  assert.equal(asText(result, "en").replaceAll("\r\n", "\n"), sample("stargazing.txt").replaceAll("\r\n", "\n"));
  assert.match(asText(result), /Count meteors  \|  10 min  ·  début fixe/);
});

test("Les plages libres sont traduites même si des activités portent exactement leurs noms", () => {
  const draft = { start:"23:40", end:"00:30", tomorrow:true,
    items:[row({label:"Temps libre"}), row({label:"Marge de fin",fixed:"00:00"})] };
  const english = asText(plan(draft, "en"), "en");
  assert.match(english, /01\. Temps libre/);
  assert.match(english, /02\. Marge de fin/);
  assert.match(english, /\[Free\] Free time/);
  assert.match(english, /\[Free\] Time left at the end/);
  assert.doesNotMatch(english, /\[Marge\]/);
});

test("Les erreurs de saisie donnent le même champ, le même manque et une explication en anglais", () => {
  const base = {start:"09:00", end:"10:00", items:[row()]};
  const cases = [
    [{start:""}, "time", /restart time/, /Enter a time/],
    [{end:"24:00"}, "time", /deadline/, /Enter a time/],
    [{end:"08:59"}, "order", /deadline must/, /Ends next day/],
    [{tomorrow:true}, "span", /More than 24/, /Clear/],
    [{items:[]}, "count", /activity count/, /Include 1 to 40/],
    [{items:[row({label:""})]}, "label", /Check the name/, /activity name/],
    [{items:[row({duration:0})]}, "duration", /Planned duration/, /whole number/],
    [{items:[row({min:11})]}, "min", /minimum/, /1 to 10 min/],
    [{items:[row({fixed:"?"})]}, "time", /fixed start/, /Enter a time/],
    [{items:[row({fixed:"10:00"})]}, "outside", /outside/, /before 10:00/],
    [{items:[row({fixed:"09:20"}), row({fixed:"09:15"})]}, "sequence", /out of order/, /after 09:20/],
    [{end:"09:09"}, "conflict", /1 min short before 09:09/, /Row 1 needs.*extend the deadline/],
    [{...stars, start:"23:46"}, "conflict", /1 min short before 00:00 \(\+1\)/, /Rows 1 to 2 need.*Count meteors/],
  ];
  for (const [changes, expected, title, detail] of cases) {
    const input = { ...base, ...changes };
    const { title:frTitle, detail:frDetail, ...fr } = plan(input);
    const { title:enTitle, detail:enDetail, ...en } = plan(input, "en");
    assert.equal(en.code, expected);
    assert.deepEqual(en, fr);
    assert.notEqual(enTitle, frTitle);
    assert.notEqual(enDetail, frDetail);
    assert.match(enTitle, title);
    assert.match(enDetail, detail);
    assert.throws(() => asText(en, "en"), /Fix the plan/);
  }
});

test("Chaque refus de fichier fournit les deux messages, y compris une lecture interrompue", async () => {
  const from = changes => file(JSON.stringify({...stars,...changes}));
  const rejected = [
    [file("text", "schedule.txt"), /schedule for sharing/],
    [file("{}", "plan.csv"), /Choose a .json/],
    [file(""), /empty/],
    [file("0".repeat(65537)), /64 KiB/],
    [{name:"plan.json", size:12, arrayBuffer: async () => { throw new Error("interrupted"); }}, /Could not read/],
    [file(new Uint8Array([0xc3,0x28])), /UTF-8/],
    [file("{}"), /not a Rattrape plan/],
    [from({schema:2}), /version/],
    [from({locale:"en"}), /times/],
    [from({items:[row({labelEn:"No"})]}), /Row 1/],
    [from({start:"23:46"}), /1 min short/],
  ];
  for (const [input, text] of rejected) {
    await assert.rejects(read(input), err => {
      assert.ok(err instanceof FileError);
      assert.match(err.english, text);
      assert.ok(err.message.length && err.message !== err.english);
      return true;
    });
  }
});

test("Traversée de minuit à chaque minute du cadran, même résultat pour les deux langues", () => {
  for (let n = 0; n < 1440; n++) {
    const input = {start:clock(n), end:clock((n+45)%1440), tomorrow:n+45>=1440,
      items:[row({label:"Équipe A", duration:28, min:10}), row({fixed:clock((n+22)%1440)})]};
    const result = plan(input);
    assert.equal(result.ok, true);
    assert.deepEqual(plan(input, "en"), result);
    assert.equal(result.finish, n + 32);
    assert.equal(result.until, n + 45);
    const en = asText(result, "en");
    assert.ok(en.includes(`Activities end ${clock(n+32)}  ·  Deadline ${clock(n+45)}`));
    assert.ok(en.includes("Équipe A"));
    assert.equal(en.includes("means the next day"), input.tomorrow);
  }
});
