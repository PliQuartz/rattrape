"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { plan, clock, parseTime, asText, LIMIT } = require("../horaires.js");
const demos = require("../exemples.js");

const example = name => readFileSync(join(__dirname, "../exemples", name + ".txt"), "utf8").replace(/\r\n/g, "\n");
const simple = (items, end = "10:00", start = "09:00") => plan({ start, end, items });
const row = (duration = 10, min = "", fixed = "") => ({ label: "Bloc", duration, min, fixed });
const lengths = r => r.schedule.filter(s => !s.gap).map(s => s.length);

test("Dessin · 12 min récupérées, visio à 09:30, texte complet", () => {
  const result = plan(demos.dessin);
  assert.deepEqual(lengths(result), [6, 12, 15, 20, 10]);
  assert.equal(result.schedule[2].start, 570);
  assert.equal(result.cut, 12);
  assert.equal(result.finish, 615);
  assert.equal(asText(result).replace(/\r\n/g, "\n"), example("dessin"));
});

test("Radio de nuit · deux intervalles serrés, une marge intérieure et deux départs fixes", () => {
  const result = plan(demos.radio);
  assert.deepEqual(lengths(result), [2, 9, 6, 8, 9, 15, 5]);
  assert.equal(result.cut, 8);
  assert.equal(result.free, 3);
  assert.equal(result.schedule[3].start, 1440);
  assert.equal(result.schedule[6].start, 1460);
  assert.equal(asText(result).replace(/\r\n/g, "\n"), example("radio"));
});

test("Conflit · une marge tardive ne résout pas les 3 min manquantes", () => {
  const r = plan(demos.conflit);
  assert.equal(r.code, "conflict");
  assert.equal(r.title, "Il manque 3 min avant 14:20");
  assert.deepEqual([r.first, r.last, r.required, r.available, r.missing], [0, 1, 15, 12, 3]);
  assert.ok(!r.schedule);
  assert.throws(() => asText(r), /Corrigez/);
  const valid = plan({ ...demos.conflit, start: "14:05" });
  assert.deepEqual(lengths(valid), [7, 8, 15, 10]);
  assert.equal(valid.free, 15);
  assert.equal(clock(valid.finish), "14:45");
});

test("Cas limite expliqué dans le guide · 09:15 passe, 09:16 échoue", () => {
  assert.deepEqual(lengths(plan({ ...demos.dessin, start: "09:15" })), [5, 10, 15, 20, 10]);
  assert.equal(plan({ ...demos.dessin, start: "09:16" }).missing, 1);
});

test("Heures complètes, saisie compacte et refus des heures impossibles", () => {
  for (const v of ["09:05", "905", " 9:05 ", "9h05", "0905"]) assert.equal(parseTime(v), 545);
  for (const v of ["", "24:00", "00:60", "10:0", "12345", "090", "1e2", "8.35", "18:07:05"]) {
    assert.equal(parseTime(v), null, v);
  }
  for (let t = 0; t < 1440; t++) assert.equal(parseTime(clock(t)), t);
  assert.equal(clock(1440), "00:00 (+1)");
  assert.equal(clock(2879), "23:59 (+1)");
});

test("Passage à minuit explicite et journée entière", () => {
  assert.equal(simple([row()], "00:05", "23:55").code, "order");
  assert.equal(simple([row()], "09:00").code, "order");
  assert.equal(plan({ ...demos.dessin, tomorrow: true }).code, "span");
  const allDay = plan({ start: "07:00", end: "07:00", tomorrow: true, items: [row(1440, 1440, "07:00")] });
  assert.equal(allDay.ok, true);
  assert.equal(allDay.free, 0);
  assert.equal(clock(allDay.finish), "07:00 (+1)");
  assert.equal(plan({ ...demos.radio, start: "22:00", items: [row(1, 1, "18:00")] }).code, "outside");
});

test("Ordre des débuts fixes et limites inclusives ou exclusives", () => {
  assert.equal(simple([row(10, 5, "09:00")]).ok, true);
  for (const t of ["08:59", "10:00", "11:00"]) assert.equal(simple([row(10, 5, t)]).code, "outside");
  for (const t of ["09:20", "09:19"]) assert.equal(simple([row(1, 1, "09:20"), row(1, 1, t)]).code, "sequence");
  assert.equal(simple([row(1), row(10, 5, "09:00")]).missing, 1);
  assert.equal(simple([row(1, 1, "19:76")]).field, "fixed-0");
});

test("Une plage libre avant une première ligne fixe et une autre en fin de programme", () => {
  const r = simple([row(15, "", "09:10")]);
  assert.deepEqual(r.schedule.map(a => [a.length, a.gap]), [[10, true], [15, false], [35, true]]);
  assert.equal(r.free, 45);
  assert.equal(clock(r.finish), "09:25");
  assert.equal(r.cut, 0);
});

test("Minimum vide = durée protégée. Un début fixe ne protège pas à lui seul la durée", () => {
  assert.equal(simple([row(11)], "09:10").missing, 1);
  assert.deepEqual(lengths(simple([row(11, 5, "09:00")], "09:10")), [10]);
  assert.deepEqual(lengths(simple([row(30, 10), row(10), row(5, 1)], "09:21")), [10, 10, 1]);
});

test("Entrées refusées avec un champ à corriger", () => {
  for (const v of [-1, "15min", 1.5, "10.0", "1e2", 1441, 0, "00100", "🐌"]) {
    assert.equal(simple([row(v)]).code, "duration");
    assert.equal(simple([row(5, v)]).code, "min");
  }
  assert.equal(simple([row(5, 6)]).field, "min-0");
  for (const label of [" ", "\n", "x".repeat(101), "x\u202ey", "a\tb"]) {
    assert.equal(simple([{ ...row(), label }]).code, "label");
  }
  assert.equal(simple([]).code, "count");
  assert.equal(simple(Array(LIMIT + 1).fill(row(1))).code, "count");
  assert.equal(simple([row()], "xx").field, "end");
  assert.equal(simple([row()], "10:00", "xx").field, "start");
});

test("Égalités déterministes, calcul sans modification des données d’entrée", () => {
  const input = Object.freeze(Array(3).fill(Object.freeze(row(10, 5))));
  assert.deepEqual(lengths(simple(input, "09:29")), [9, 10, 10]);
  assert.deepEqual(lengths(simple(input, "09:28")), [9, 9, 10]);
  assert.deepEqual(lengths(simple(input, "09:27")), [9, 9, 9]);
});

test("Un retard supplémentaire n'allonge jamais une ligne à contraintes identiques", () => {
  const group = [row(30, 3), row(20, 3), row(17, 12), row(8, 6), row(5, 4)];
  let previous = group.map(a => a.duration);
  for (let t = 80; t >= 28; t--) {
    const now = lengths(simple(group, clock(540 + t)));
    assert.equal(now.reduce((sum, n) => sum + n, 0), t);
    now.forEach((v, i) => assert.ok(v <= previous[i]));
    previous = now;
  }
});

test("40 lignes à la borne haute, chacune ne conserve qu'une minute", () => {
  const r = simple(Array(LIMIT).fill(row(1440, 1)), "09:40");
  assert.equal(r.cut, 57560);
  assert.deepEqual(lengths(r), Array(LIMIT).fill(1));
});

// Témoin indépendant : on avance une horloge en n'utilisant que les minimums.
// Si elle franchit un rendez-vous, aucun horaire n'est possible.
test("5 000 programmes reproductibles comparés au témoin et vérifiés par séquence", () => {
  let seed = 2327;
  const random = n => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor(seed * n / 4294967296);
  };
  const hh = n => clock(n).slice(0, 5);
  let feasible = 0;
  for (let k = 0; k < 5000; k++) {
    const start = random(1440);
    const end = start + 1 + random(200);
    const count = 1 + random(9);
    const times = Array.from(new Set(Array.from({ length: random(Math.min(count, 4) + 1) },
      () => start + random(end - start)))).sort((a, b) => a - b);
    const items = [];
    const anchors = [];
    let earliest = start;
    let lack;
    for (let i = 0; i < count; i++) {
      const duration = 1 + random(35);
      const min = 1 + random(duration);
      const fixed = random(count - i) < times.length ? times.shift() : undefined;
      if (fixed !== undefined) {
        if (earliest > fixed && !lack) lack = earliest - fixed;
        earliest = fixed;
      }
      earliest += min;
      items.push(row(duration, min, fixed === undefined ? "" : hh(fixed)));
      anchors.push(fixed);
    }
    if (earliest > end && !lack) lack = earliest - end;
    const r = plan({ start: hh(start), end: hh(end), tomorrow: end >= 1440, items });
    assert.equal(r.ok, !lack, `cas ${k}`);
    if (lack) {
      assert.equal(r.missing, lack);
      continue;
    }
    feasible++;
    let cursor = start, j = 0, cut = 0, free = 0;
    for (const s of r.schedule) {
      assert.equal(s.start, cursor);
      assert.ok(s.length > 0 && Number.isInteger(s.length));
      cursor += s.length;
      assert.equal(s.end, cursor);
      if (s.gap) { free += s.length; continue; }
      const item = items[j];
      if (anchors[j] !== undefined) assert.equal(s.start, anchors[j]);
      assert.ok(s.length >= item.min && s.length <= item.duration);
      assert.equal(s.cut, item.duration - s.length);
      cut += s.cut;
      assert.equal(s.n, ++j);
    }
    assert.equal(j, items.length);
    assert.equal(cursor, end);
    assert.equal(r.cut, cut);
    assert.equal(r.free, free);
  }
  assert.ok(feasible > 1000 && feasible < 4000);
});
