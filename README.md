# Rattrape

**Recaler un atelier en retard sans déplacer la visio de 09:30.**

[**Essayer en ligne · Try it online**](https://pliquartz.github.io/rattrape/) · [**Télécharger le ZIP hors ligne · Offline ZIP**](https://github.com/PliQuartz/rattrape/releases/download/v1.0.0/rattrape-1.0.0.zip)

[Mode d’emploi en français](#français) · [Tests](tests/README.md) · [Licence MIT](LICENSE)

Dans **Dessin**, essayez une reprise à `09:15`, puis à `09:16`. Une seule minute fait la différence. Pour travailler hors ligne, extrayez le ZIP et ouvrez `index.html` dans Chrome ou Edge.

![L’atelier Dessin reprend à 09:12. Rattrape retire douze minutes et garde la visio à 09:30.](apercu.png)

## Quick start

**Your workshop is running late. Your guest still joins at 09:30.** Rattrape trims activities without going below your minimums and flags the first scheduling conflict.

[Try the demo](https://pliquartz.github.io/rattrape/) or extract the offline ZIP and open `index.html`. In **Dessin** (drawing workshop), set **Reprise** (restart time) to `09:15`. Five minutes for introductions and ten for sketching still fit. Try `09:16` and you’re one minute short.

There’s no autosave. Return to `09:15` and select **Télécharger le .txt** to download the schedule.

Try your own agenda with **Nouveau programme** (new schedule). The interface is in French. The app works offline. For bug reports, include your version and steps to reproduce using fictional data.

## Français

Un atelier a pris du retard. Indiquez ce qu’il reste à faire, la durée minimale de chaque séquence et les heures qui ne peuvent pas bouger. Rattrape recalcule le déroulé ou indique les minutes manquantes.

## Obtenir un premier résultat

1. [Ouvrez la démo](https://pliquartz.github.io/rattrape/) ou double-cliquez sur **index.html** dans le dossier extrait. Aucun compte n’est nécessaire.
2. L’exemple **Dessin** s’affiche. Il est 09:12 et la visio commence à 09:30. Les deux premières séquences occupent maintenant 6 et 12 minutes. La fin reste à 10:15.
3. Remplacez **Reprise** par `0915`. Les durées passent à 5 et 10 minutes. Essayez `0916` pour voir la minute qui manque. Revenez à `0915`.
4. Cliquez sur **Télécharger le .txt**. Ouvrez `programme-0915.txt` dans les téléchargements du navigateur. La première ligne du déroulé va de 09:15 à 09:20 et la visio commence toujours à 09:30. Le fichier s’ouvre dans un éditeur de texte.

## Saisir votre programme

Choisissez **Nouveau programme**, puis **Remplacer** si vous aviez modifié l’exemple. Le programme neuf contient une seule ligne. Réglez la **reprise** et la **fin limite** au format 24 h, par exemple `14:05` ou `1405`. Cochez **Fin le lendemain** si vous passez minuit.

Ne saisissez que les séquences restantes, dans l’ordre. Utilisez **Ajouter une séquence** pour chaque ligne supplémentaire.

| Champ | Ce qu’il faut indiquer |
| --- | --- |
| Séquence | Nom de l’activité |
| Prévu | Durée souhaitée, en minutes entières |
| Minimum | Durée la plus courte acceptable. Laissez vide si vous voulez garder la durée prévue. |
| Début fixe | Heure de début imposée. Laissez vide si la séquence peut suivre la précédente. |

Pour protéger à la fois le début et la durée d’un appel, saisissez son heure fixe et laissez son minimum vide. Pour protéger uniquement sa durée, laissez les deux champs vides.

Le menu **•••** d’une ligne permet de la déplacer ou de la retirer. Vous pouvez annuler le dernier retrait avant d’ajouter, de retirer ou de déplacer une autre ligne. **Rétablir** recharge le programme d’origine. Sur petit écran, **Voir** mène au détail.

Lisez les horaires au fur et à mesure. Le cadenas désigne un départ fixe. Les valeurs précédées de « − » indiquent les minutes retirées. La durée à droite est celle à appliquer. Les périodes libres restent visibles, y compris la marge éventuelle entre la dernière activité et la fin limite.

**Gardez le résultat avant de fermer ou de recharger la page.** Téléchargez le fichier texte ou utilisez **Copier**. Si la copie automatique est bloquée, copiez la sélection proposée. Le texte exporté décrit le résultat et ne se réimporte pas. La page ne sauvegarde pas les saisies et ne les transmet à aucun serveur.

## Deux situations à vérifier

Choisissez un exemple dans la liste à côté de **Nouveau programme**. En cas de modifications, confirmez leur remplacement uniquement si vous n’en avez plus besoin.

- **Radio de nuit** passe minuit. Le journal débute à 00:00 et l’interview à 00:20. Les 3 minutes libres avant l’interview ne réduisent pas les coupes nécessaires dans les autres créneaux. La fin est à 00:40. La mention (+1) indique le lendemain. [Déroulé attendu](exemples/radio.txt)
- **Conflit** affiche 3 minutes manquantes avant le direct. Les minimums demandent 15 minutes entre 14:08 et 14:20. Le programme ne tient pas, même si du temps reste après. Pour cet exemple, remplacez la reprise par `1405`. Le direct reste à 14:20 et l’export redevient disponible. [Calcul et correction](exemples/conflit.txt)

Le [texte de référence de Dessin](exemples/dessin.txt) correspond à la reprise initiale de 09:12.

## Comprendre le calcul

Rattrape adapte la méthode de Sainte-Laguë à la répartition des minutes à retirer, en respectant les durées minimales et les horaires fixes.

Chaque début fixe ferme le créneau précédent. Rattrape traite chaque créneau séparément et garde les activités dans leur ordre. Les temps libres restent en fin de créneau.

La souplesse d’une ligne est la différence entre sa durée prévue et son minimum. Les lignes ayant plus de souplesse cèdent en général plus de temps. Dans Dessin, les souplesses sont de 5 et 10 minutes. Pour récupérer 12 minutes, Rattrape en retire 4 au tour de table et 8 aux croquis.

Pour attribuer chaque minute de réduction, l’outil compare les valeurs `souplesse / (2 × minutes déjà retirées + 1)` des lignes encore réductibles. La plus grande valeur l’emporte. En cas d’égalité, la première ligne passe en premier. Si même les minimums ne tiennent pas, l’outil signale le premier conflit et suspend l’export.

## Périmètre de la version 1

- Une seule suite d’activités, de 1 à 40 lignes, sur 24 heures au maximum. Les pauses à préserver doivent avoir leur propre ligne.
- Durées de 1 à 1 440 minutes. Noms sur une ligne de texte simple, au plus 100 unités UTF-16. Certains symboles en occupent deux.
- Une seule heure locale, sans gestion des dates, des fuseaux ni des changements d’heure. Si la fin est le lendemain, une heure fixe antérieure à la reprise est placée le lendemain.
- L’outil ne suit pas le temps qui passe. Pour recaler à nouveau, retirez les séquences terminées et actualisez l’heure de reprise. Vérifiez vos contraintes avant de transmettre l’horaire.

Les trois exemples sont fictifs. Les [tests facultatifs](tests/README.md) sont indépendants de l’utilisation quotidienne.

## Signaler un problème ou contribuer

Ouvrez une issue avec la version, le navigateur et un programme fictif. Donnez les horaires, les durées et les minimums. Comparez le résultat attendu avec celui qui s’affiche. Évitez les noms des participants.

Pour proposer une correction, ajoutez un test qui reproduit le problème. Lancez `node --test tests/calcul.test.cjs` depuis le dossier du projet et indiquez les essais effectués dans la pull request.

---

**PliQuartz** · Rattrape 1.0.0 · [MIT](LICENSE)
