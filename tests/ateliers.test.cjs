"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { plan } = require("../horaires.js");
const { encode, read } = require("../programme.js");

test("Two fixed starts stay in order when the first activity needs an extra minute", () => {
  const atelier = {
    start: "14:12", end: "14:40", tomorrow: false,
    items: [
      { label: "Open", duration: 3 },
      { label: "Free time", duration: 8, min: 5 },
      { label: "Prix < 5 € & dons", duration: 4, fixed: "14:25" },
      { label: "Temps libre", duration: 11, min: 5, fixed: "14:28" },
    ],
  };
  const problem = plan(atelier, "en");
  assert.equal(problem.ok, false);
  assert.equal(problem.code, "conflict");
  assert.equal(problem.missing, 1);
  assert.equal(problem.field, "fixed-3");
  assert.match(problem.detail, /Row 3 needs at least 4 min/);
  assert.doesNotMatch(problem.detail, /move an activity after/i);
  assert.match(problem.detail, /Both starts are fixed.*“Temps libre” at 14:28.*row 3 must fit in 3 min/);
  assert.match(plan(atelier).detail, /Les deux débuts sont fixes.*« Temps libre » à 14:28.*ligne 3 doit tenir en 3 min/);
  assert.throws(() => encode(atelier));

  const swap = structuredClone(atelier);
  swap.items.splice(2, 2, atelier.items[3], atelier.items[2]);
  assert.equal(plan(swap, "en").code, "sequence");
  atelier.items[3].fixed = "14:29";
  for (const lang of ["fr", "en"]) {
    const result = plan(atelier, lang);
    assert.ok(result.ok);
    assert.deepEqual(result.schedule.filter(s => !s.gap).map(s => s.start), [852,855,865,869]);
    assert.equal(result.finish, 880);
  }
});

test("Le conseil de l’atelier Dessin garde la visio à 09:30", () => {
  const essai = { ...require("../exemples.js").dessin, start: "09:16" };
  assert.match(plan(essai).detail, /Que faut-il terminer avant.*Visio/);
  assert.match(plan(essai, "en").detail, /What needs to be ready.*Move only activities that can wait/);
  const fin = plan({ ...essai, start: "09:15" }, "en");
  assert.equal(fin.schedule.find(s => s.n === 3).start, 570);
});

test("Deux temps de parole égaux peuvent être protégés séparément", async () => {
  const raw = readFileSync(join(__dirname, "../exemples/routes.json"));
  const initial = await read(new File([raw], "routes.json"));
  const minutes = result => result.schedule.filter(s => !s.gap).slice(0, 4).map(s => s.length);
  assert.deepEqual(minutes(plan(initial)), [7, 8, 5, 3]);
  for (const row of initial.items.slice(0, 2)) {
    row.duration = 8;
    row.min = null;
  }
  const revisite = await read(new File([encode(initial)], "deux-tours.json"));
  for (const lang of ["fr", "en"]) {
    const agrement = plan(revisite, lang);
    assert.deepEqual(minutes(agrement), [8, 8, 4, 3]);
    assert.equal(agrement.schedule.find(s => s.n === 5).start, 630);
    assert.equal(agrement.finish, 647);
    assert.equal(agrement.free, 3);
    assert.deepEqual(minutes(plan({ ...revisite, start: "10:08" }, lang)), [8, 8, 3, 3]);
    const tropTard = plan({ ...revisite, start: "10:09" }, lang);
    assert.equal(tropTard.code, "conflict");
    assert.equal(tropTard.missing, 1);
  }
});
