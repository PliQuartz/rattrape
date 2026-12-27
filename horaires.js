"use strict";

// Les heures sont des minutes entières depuis le début du premier jour.
// Aucun accès à l'horloge de la machine, au DOM ou au réseau.
const Rattrape = (() => {
  const DAY = 1440;
  const LIMIT = 40;
  const pad = n => String(n).padStart(2, "0");

  function clock(t) {
    return `${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}${t >= DAY ? " (+1)" : ""}`;
  }

  function parseTime(value) {
    const m = /^(\d{1,2})(?:[:hH])?(\d{2})$/.exec(String(value).trim());
    if (!m || +m[1] > 23 || +m[2] > 59) return null;
    return +m[1] * 60 + +m[2];
  }

  function minutes(value) {
    const s = String(value).trim();
    if (!/^\d{1,4}$/.test(s) || +s < 1 || +s > DAY) return null;
    return +s;
  }

  const fail = (code, field, title, detail, extra = {}) =>
    ({ ok: false, code, field, title, detail, ...extra });
  const badClock = (field, name) => fail("time", field, `${name} à préciser`,
    "Indiquez une heure de 00:00 à 23:59, par exemple 09:05 ou 0905.");

  // On donne chaque minute de réduction à la plus grande priorité
  // marge / (2 × réduction déjà attribuée + 1). Les produits croisés
  // évitent les écarts d'arrondi. À égalité, la première ligne l'emporte.
  // Un retard supplémentaire ne peut pas rallonger une séquence du groupe.
  function apportion(group, count) {
    for (let k = 0; k < count; k++) {
      let best = null;
      for (const item of group) {
        if (item.cut >= item.flex) continue;
        if (!best || item.flex * (2 * best.cut + 1) > best.flex * (2 * item.cut + 1)) {
          best = item;
        }
      }
      best.cut++;
    }
  }

  function plan({ start, end, tomorrow = false, items }) {
    const from = parseTime(start);
    if (from === null) return badClock("start", "Heure de reprise");
    const endClock = parseTime(end);
    if (endClock === null) return badClock("end", "Heure de fin");
    const until = endClock + (tomorrow ? DAY : 0);
    if (until <= from) return fail("order", "end", "La fin doit suivre la reprise",
      "Rectifiez l’heure de fin ou cochez « Fin le lendemain » si vous passez minuit.");
    if (until - from > DAY) return fail("span", "tomorrow", "Plus de 24 heures",
      "Décochez « Fin le lendemain » pour finir le jour même, ou scindez le programme.");
    if (!Array.isArray(items) || items.length < 1 || items.length > LIMIT) {
      return fail("count", "add", "Nombre de séquences incorrect", `Prévoyez de 1 à ${LIMIT} séquences.`);
    }

    const rows = [];
    let previous = null;
    for (const [i, raw] of items.entries()) {
      const n = i + 1;
      const label = String(raw.label ?? "").trim();
      if (!label || label.length > 100 || /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/u.test(label)) {
        return fail("label", `label-${i}`, `Ligne ${n} · nom à préciser`,
          "Nommez la séquence en 1 à 100 caractères sur une seule ligne de texte simple.");
      }
      const duration = minutes(raw.duration);
      if (duration === null) return fail("duration", `duration-${i}`, `Ligne ${n} · durée prévue`,
        "Entrez un nombre entier de 1 à 1 440 minutes, par exemple 15.");
      const min = String(raw.min ?? "").trim() ? minutes(raw.min) : duration;
      if (min === null || min > duration) return fail("min", `min-${i}`, `Ligne ${n} · minimum incorrect`,
        `Indiquez un entier de 1 à ${duration} min ou laissez le champ vide pour garder les ${duration} min prévues.`);

      let fixed = null;
      if (String(raw.fixed ?? "").trim()) {
        fixed = parseTime(raw.fixed);
        if (fixed === null) return badClock(`fixed-${i}`, `Ligne ${n} · heure fixe`);
        if (tomorrow && fixed < from) fixed += DAY;
        if (fixed < from || fixed >= until) {
          return fail("outside", `fixed-${i}`, `Ligne ${n} · début hors créneau`,
            `Choisissez un début à partir de ${clock(from)} et avant ${clock(until)}, ou effacez l’heure fixe.`);
        }
        if (previous !== null && fixed <= previous) {
          return fail("sequence", `fixed-${i}`, `Ligne ${n} · ordre des heures fixes`,
            `Ce début doit suivre ${clock(previous)}. Corrigez l’heure ou déplacez la séquence.`);
        }
        previous = fixed;
      }
      rows.push({ n, label, duration, min, fixed, flex: duration - min, cut: 0 });
    }

    // Chaque début imposé ferme l'intervalle précédent. Un créneau
    // surchargé ne peut pas emprunter les minutes d'un autre créneau.
    const schedule = [];
    let left = from;
    let first = 0;
    let cut = 0;
    let free = 0;
    let finish = from;
    for (let i = 0; i <= rows.length; i++) {
      const next = rows[i];
      if (next && next.fixed === null) continue;
      const right = next ? next.fixed : until;
      const group = rows.slice(first, i);
      const available = right - left;
      const required = group.reduce((a, b) => a + b.min, 0);
      const wanted = group.reduce((a, b) => a + b.duration, 0);
      if (required > available) {
        const missing = required - available;
        const which = first + 1 === i ? `La ligne ${i} demande` : `Les lignes ${first + 1} à ${i} demandent`;
        const action = next ? `décalez le début de « ${next.label} » ou réduisez les minimums de ce créneau.`
          : "repoussez la fin limite ou réduisez les minimums de ce créneau.";
        return fail("conflict", next ? `fixed-${i}` : "end",
          `Il manque ${missing} min avant ${clock(right)}`,
          `${which} au moins ${required} min. De ${clock(left)} à ${clock(right)}, vous avez ${available} min. Si possible, ${action}`,
          { first, last: i - 1, missing, required, available, left, right });
      }
      const saving = Math.max(0, wanted - available);
      apportion(group, saving);
      cut += saving;
      let cursor = left;
      for (const item of group) {
        const length = item.duration - item.cut;
        finish = cursor + length;
        schedule.push({ ...item, start: cursor, end: finish, length, gap: false });
        cursor = finish;
      }
      if (right > cursor) {
        const length = right - cursor;
        schedule.push({ gap: true, label: next ? "Temps libre" : "Marge de fin", start: cursor, end: right, length });
        free += length;
      }
      first = i;
      left = right;
    }
    return { ok: true, from, until, schedule, cut, free, finish };
  }

  function asText(result) {
    if (!result.ok) throw new Error("Corrigez le programme avant de l’exporter.");
    const lines = [
      "PROGRAMME RECALÉ",
      `Reprise ${clock(result.from)}  ·  Fin des séquences ${clock(result.finish)}  ·  Limite ${clock(result.until)}`,
      `${result.cut} min de réduction  ·  ${result.free} min de marge`,
    ];
    if (result.until >= DAY) lines.push("(+1) indique le lendemain.");
    lines.push("");
    for (const s of result.schedule) {
      const prefix = s.gap ? "[Marge]" : `${pad(s.n)}.`;
      const fixed = !s.gap && s.fixed !== null ? "  ·  début fixe" : "";
      const change = s.cut ? `  ·  −${s.cut} min sur ${s.duration}` : "";
      lines.push(`${clock(s.start)} – ${clock(s.end)}  |  ${prefix} ${s.label}  |  ${s.length} min${fixed}${change}`);
    }
    return lines.join("\r\n") + "\r\n";
  }

  return Object.freeze({ plan, asText, parseTime, clock, LIMIT });
})();
if (typeof module !== "undefined") module.exports = Rattrape;
