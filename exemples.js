"use strict";

const Exemples = {
  dessin: {
    start: "09:12", end: "10:15", tomorrow: false,
    items: [
      { label: "Tour de table", labelEn: "Introductions", duration: 10, min: 5 },
      { label: "Croquis en binômes", labelEn: "Sketching in pairs", duration: 20, min: 10 },
      { label: "Visio avec l’invitée", labelEn: "Guest video call", duration: 15, fixed: "09:30" },
      { label: "Mise en commun", labelEn: "Group discussion", duration: 20, min: 10 },
      { label: "Clôture", labelEn: "Wrap-up", duration: 10 },
    ],
  },
  radio: {
    start: "23:43", end: "00:40", tomorrow: true,
    items: [
      { label: "Générique", labelEn: "Theme music", duration: 2 },
      { label: "Revue de presse", labelEn: "Press review", duration: 12, min: 6 },
      { label: "Agenda culturel", labelEn: "Arts calendar", duration: 8, min: 5 },
      { label: "Journal de minuit", labelEn: "Midnight news", duration: 8, fixed: "00:00" },
      { label: "Acoustique en direct", labelEn: "Live acoustic set", duration: 9 },
      { label: "Interview", labelEn: "Interview", duration: 17, min: 12, fixed: "00:20" },
      { label: "Mot de la fin", labelEn: "Closing remarks", duration: 6, min: 3 },
    ],
  },
  conflit: {
    start: "14:08", end: "15:00", tomorrow: false,
    items: [
      { label: "Installer le matériel", labelEn: "Set up equipment", duration: 10, min: 7 },
      { label: "Réglage du son", labelEn: "Sound check", duration: 10, min: 8 },
      { label: "Direct", labelEn: "Live broadcast", duration: 15, fixed: "14:20" },
      { label: "Débriefing", labelEn: "Debrief", duration: 10, min: 5 },
    ],
  },
  vide: {
    start: "09:00", end: "10:00", tomorrow: false,
    items: [{ label: "", duration: "" }],
  },
};
if (typeof module !== "undefined") module.exports = Exemples;
