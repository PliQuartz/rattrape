"use strict";

// Seules les contraintes saisies figurent dans le fichier. On recalcule l'horaire
// avec le même moteur à l'ouverture. Le numéro décrit le format du fichier.
const Programme = ((engine) => {
  const FORMAT = "rattrape";
  const SCHEMA = 1;
  const MAX_BYTES = 64 * 1024;
  const time = value => typeof value === "string" && /^\d{2}:\d{2}$/.test(value);
  const exact = (obj, keys) => obj !== null && typeof obj === "object" && !Array.isArray(obj) &&
    Object.keys(obj).length === keys.length && keys.every(key => Object.hasOwn(obj, key));
  const blank = value => value == null || String(value).trim() === "";
  const normalize = value => engine.clock(engine.parseTime(value));

  class FileError extends Error {
    constructor(message, english) {
      super(message);
      this.english = english;
    }
  }

  function checkPlan(input) {
    const result = engine.plan(input);
    if (!result.ok) throw new FileError(`${result.title}.`,
      `${engine.plan(input, "en").title}.`);
  }

  function encode(input) {
    checkPlan(input);
    const data = {
      format: FORMAT, schema: SCHEMA,
      start: normalize(input.start), end: normalize(input.end), tomorrow: input.tomorrow,
      items: input.items.map(row => ({
        label: row.label.trim(), duration: Number(row.duration),
        min: blank(row.min) ? null : Number(row.min),
        fixed: blank(row.fixed) ? null : normalize(row.fixed),
      })),
    };
    return JSON.stringify(data, null, 2) + "\n";
  }

  function validate(data) {
    if (data?.format !== FORMAT) {
      throw new FileError("Ce fichier ne contient pas un programme Rattrape. Choisissez le .json créé avec « Enregistrer ».",
        "This is not a Rattrape plan. Choose the .json file you downloaded with Save.");
    }
    if (data.schema !== SCHEMA) throw new FileError("Version du format de fichier non prise en charge.",
      "This file format version is not supported.");
    if (!exact(data, ["format", "schema", "start", "end", "tomorrow", "items"]) ||
        !time(data.start) || !time(data.end) || typeof data.tomorrow !== "boolean" ||
        !Array.isArray(data.items) || !data.items.length || data.items.length > engine.LIMIT) {
      throw new FileError("Le fichier doit contenir les heures, le jour de fin et de 1 à 40 séquences.",
        "The file must contain the times, the day of the deadline and 1 to 40 activities.");
    }
    for (const [i, row] of data.items.entries()) {
      if (!exact(row, ["label", "duration", "min", "fixed"]) ||
          typeof row.label !== "string" || row.label !== row.label.trim() ||
          !Number.isInteger(row.duration) || !(row.min === null || Number.isInteger(row.min)) ||
          !(row.fixed === null || time(row.fixed))) {
        throw new FileError(`Ligne ${i + 1} du fichier incomplète ou mal formée. Choisissez une copie intacte.`,
          `Row ${i + 1} is incomplete or invalid. Choose an intact copy.`);
      }
    }
    const { start, end, tomorrow, items } = data;
    const input = { start, end, tomorrow, items };
    checkPlan(input);
    return input;
  }

  async function read(file) {
    if (/\.txt$/i.test(file.name)) {
      throw new FileError("Le .txt contient l’horaire à partager. Pour modifier un programme, ouvrez le .json créé avec « Enregistrer ».",
        "A .txt file contains the schedule for sharing. To edit a plan, open the .json file you downloaded with Save.");
    }
    if (!/\.json$/i.test(file.name)) throw new FileError("Choisissez un fichier .json créé par Rattrape.",
      "Choose a .json file created by Rattrape.");
    if (file.size === 0) throw new FileError("Ce fichier est vide. Choisissez une autre copie.",
      "This file is empty. Choose another copy.");
    if (file.size > MAX_BYTES) throw new FileError("Fichier trop volumineux. La limite est de 64 Kio.",
      "This file is too large. The limit is 64 KiB.");
    let bytes;
    try {
      bytes = await file.arrayBuffer();
    } catch {
      throw new FileError("Lecture impossible. Vérifiez que le fichier est disponible sur cet appareil.",
        "Could not read the file. Check that it is available on this device.");
    }
    let data;
    try {
      data = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
    } catch {
      throw new FileError("Fichier JSON illisible ou incomplet. Choisissez une copie intacte en UTF-8.",
        "The JSON file is unreadable or incomplete. Choose an intact UTF-8 copy.");
    }
    return validate(data);
  }

  return Object.freeze({ encode, read, FileError });
})(typeof module === "undefined" ? Rattrape : require("./horaires.js"));

if (typeof module !== "undefined") module.exports = Programme;
