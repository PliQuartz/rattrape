"use strict";

const Exemples = {
  dessin: {
    start: "09:12", end: "10:15", tomorrow: false,
    items: [
      { label: "Tour de table",       duration: 10, min: 5 },
      { label: "Croquis en binômes",  duration: 20, min: 10 },
      { label: "Visio avec l’invitée", duration: 15, fixed: "09:30" },
      { label: "Mise en commun",      duration: 20, min: 10 },
      { label: "Clôture",             duration: 10 },
    ],
  },
  radio: {
    start: "23:43", end: "00:40", tomorrow: true,
    items: [
      { label: "Générique",           duration: 2 },
      { label: "Revue de presse",     duration: 12, min: 6 },
      { label: "Agenda culturel",     duration: 8, min: 5 },
      { label: "Journal de minuit",   duration: 8, fixed: "00:00" },
      { label: "Acoustique en direct",duration: 9 },
      { label: "Interview",           duration: 17, min: 12, fixed: "00:20" },
      { label: "Mot de la fin",       duration: 6, min: 3 },
    ],
  },
  conflit: {
    start: "14:08", end: "15:00", tomorrow: false,
    items: [
      { label: "Installer le matériel", duration: 10, min: 7 },
      { label: "Réglage du son",        duration: 10, min: 8 },
      { label: "Direct",                duration: 15, fixed: "14:20" },
      { label: "Débriefing",            duration: 10, min: 5 },
    ],
  },
  vide: {
    start: "09:00", end: "10:00", tomorrow: false,
    items: [{ label: "", duration: "" }],
  },
};
if (typeof module !== "undefined") module.exports = Exemples;
