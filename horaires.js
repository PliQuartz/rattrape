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

  function plan({ start, end, tomorrow = false, items }, language = "fr") {
    const t = (fr, en) => language === "en" ? en : fr;
    const badClock = (field, name, english) => fail("time", field, t(`${name} à préciser`, english),
      t("Indiquez une heure de 00:00 à 23:59, par exemple 09:05 ou 0905.",
        "Enter a time from 00:00 to 23:59, for example 09:05 or 0905."));
    const from = parseTime(start);
    if (from === null) return badClock("start", "Heure de reprise", "Check the restart time");
    const endClock = parseTime(end);
    if (endClock === null) return badClock("end", "Heure de fin", "Check the deadline");
    const until = endClock + (tomorrow ? DAY : 0);
    if (until <= from) return fail("order", "end", t("La fin doit suivre la reprise",
      "The deadline must be after the restart time"),
      t("Rectifiez l’heure de fin ou cochez « Fin le lendemain » si vous passez minuit.",
        "Change the deadline or select “Ends next day” if you go past midnight."));
    if (until - from > DAY) return fail("span", "tomorrow", t("Plus de 24 heures", "More than 24 hours"),
      t("Décochez « Fin le lendemain » pour finir le jour même, ou scindez le programme.",
        "Clear “Ends next day” to finish today, or split the workshop into separate plans."));
    if (!Array.isArray(items) || items.length < 1 || items.length > LIMIT) {
      return fail("count", "add", t("Nombre de séquences incorrect", "Check the activity count"),
        t(`Prévoyez de 1 à ${LIMIT} séquences.`, `Include 1 to ${LIMIT} activities.`));
    }

    const rows = [];
    let previous = null;
    for (const [i, raw] of items.entries()) {
      const n = i + 1;
      const label = String(raw.label ?? "").trim();
      if (!label || label.length > 100 || /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/u.test(label)) {
        return fail("label", `label-${i}`, t(`Ligne ${n} · nom à préciser`, `Row ${n} · Check the name`),
          t("Nommez la séquence en 1 à 100 caractères sur une seule ligne de texte simple.",
            "Enter an activity name of 1 to 100 characters on one line."));
      }
      const duration = minutes(raw.duration);
      if (duration === null) return fail("duration", `duration-${i}`, t(`Ligne ${n} · durée prévue`, `Row ${n} · Planned duration`),
        t("Entrez un nombre entier de 1 à 1 440 minutes, par exemple 15.",
          "Enter a whole number from 1 to 1,440 minutes, for example 15."));
      const min = String(raw.min ?? "").trim() ? minutes(raw.min) : duration;
      if (min === null || min > duration) return fail("min", `min-${i}`, t(`Ligne ${n} · minimum incorrect`, `Row ${n} · Check the minimum`),
        t(`Indiquez un entier de 1 à ${duration} min ou laissez le champ vide pour garder les ${duration} min prévues.`,
          `Enter a whole number from 1 to ${duration} min or leave this blank to keep all ${duration} min.`));

      let fixed = null;
      if (String(raw.fixed ?? "").trim()) {
        fixed = parseTime(raw.fixed);
        if (fixed === null) return badClock(`fixed-${i}`, `Ligne ${n} · heure fixe`, `Row ${n} · Check the fixed start`);
        if (tomorrow && fixed < from) fixed += DAY;
        if (fixed < from || fixed >= until) {
          return fail("outside", `fixed-${i}`, t(`Ligne ${n} · début hors créneau`,
            `Row ${n} · Start outside the workshop`),
            t(`Choisissez un début à partir de ${clock(from)} et avant ${clock(until)}, ou effacez l’heure fixe.`,
              `Choose a time at or after ${clock(from)} and before ${clock(until)}, or clear the fixed start.`));
        }
        if (previous !== null && fixed <= previous) {
          return fail("sequence", `fixed-${i}`, t(`Ligne ${n} · ordre des heures fixes`,
            `Row ${n} · Fixed starts out of order`),
            t(`Ce début doit suivre ${clock(previous)}. Corrigez l’heure ou déplacez la séquence.`,
              `This activity must start after ${clock(previous)}. Change the time or move the row.`));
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
        const which = first + 1 === i
          ? t(`La ligne ${i} demande`, `Row ${i} needs`)
          : t(`Les lignes ${first + 1} à ${i} demandent`, `Rows ${first + 1} to ${i} need`);
        let action;
        if (!next) {
          action = t("Si possible, repoussez la fin limite ou réduisez les minimums de ce créneau.",
            "If possible, extend the deadline or lower the minimums in this time slot.");
        } else if (group.length === 1 && group[0].fixed !== null) {
          action = t(
            `Les deux débuts sont fixes. Pour garder « ${next.label} » à ${clock(right)}, la ligne ${i} doit tenir en ${available} min. Sinon, revoyez les horaires convenus.`,
            `Both starts are fixed. To keep “${next.label}” at ${clock(right)}, row ${i} must fit in ${available} min. Otherwise, review the agreed times.`
          );
        } else {
          action = t(
            `Que faut-il terminer avant « ${next.label} » ? Ne reportez que ce qui peut attendre ou revoyez les durées minimales.`,
            `What needs to be ready for “${next.label}”? Move only activities that can wait until afterwards, or review the minimum times.`
          );
        }
        return fail("conflict", next ? `fixed-${i}` : "end",
          t(`Il manque ${missing} min avant ${clock(right)}`,
            `${missing} min short before ${clock(right)}`),
          t(`${which} au moins ${required} min. De ${clock(left)} à ${clock(right)}, vous avez ${available} min. ${action}`,
            `${which} at least ${required} min. You have ${available} min from ${clock(left)} to ${clock(right)}. ${action}`),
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

  // Seules les plages libres créées par le calcul ont un nom à traduire.
  function slotLabel(slot, until, language = "fr") {
    if (!slot.gap || language !== "en") return slot.label;
    return slot.end === until ? "Time left at the end" : "Free time";
  }

  function asText(result, language = "fr") {
    const en = language === "en";
    if (!result.ok) throw new Error(en ? "Fix the plan before exporting." : "Corrigez le programme avant de l’exporter.");
    const lines = en ? [
      "UPDATED SCHEDULE",
      `Restart ${clock(result.from)}  ·  Activities end ${clock(result.finish)}  ·  Deadline ${clock(result.until)}`,
      `${result.cut} min cut  ·  ${result.free} min free`,
    ] : [
      "PROGRAMME RECALÉ",
      `Reprise ${clock(result.from)}  ·  Fin des séquences ${clock(result.finish)}  ·  Limite ${clock(result.until)}`,
      `${result.cut} min de réduction  ·  ${result.free} min de marge`,
    ];
    if (result.until >= DAY) lines.push(en ? "(+1) means the next day." : "(+1) indique le lendemain.");
    lines.push("");
    for (const s of result.schedule) {
      const prefix = s.gap ? (en ? "[Free]" : "[Marge]") : `${pad(s.n)}.`;
      const fixed = !s.gap && s.fixed !== null ? (en ? "  ·  fixed start" : "  ·  début fixe") : "";
      const change = s.cut ? (en ? `  ·  −${s.cut} min (${s.duration} min planned)` : `  ·  −${s.cut} min sur ${s.duration}`) : "";
      const label = slotLabel(s, result.until, language);
      lines.push(`${clock(s.start)} – ${clock(s.end)}  |  ${prefix} ${label}  |  ${s.length} min${fixed}${change}`);
    }
    return lines.join("\r\n") + "\r\n";
  }

  return Object.freeze({ plan, asText, parseTime, clock, slotLabel, LIMIT });
})();
if (typeof module !== "undefined") module.exports = Rattrape;
