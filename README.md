# Rattrape

**Votre atelier prend du retard. La visio reste à 09:30.**<br>
Your workshop is running late. The call still starts at 09:30.

[**Essayer en français**](https://pliquartz.github.io/rattrape/) · [**Try in English**](https://pliquartz.github.io/rattrape/#en) · [**ZIP hors ligne · Offline ZIP**](https://github.com/PliQuartz/rattrape/releases/download/v1.2.1/rattrape-1.2.1.zip)

[Guide en français](#français) · [English guide](#english)

Hors ligne, extrayez tout le ZIP et ouvrez `index.html`.<br>
Offline, extract the entire ZIP, open `index.html` and choose **English**.

Dans **Dessin**, réglez **Reprise** sur `09:15`. Le tour de table et les croquis tiennent encore. Essayez `09:16`. Il manque une minute.

<details>
<summary><strong>Comment garder la visio et les croquis à 09:16 ?</strong></summary>

Le bon horaire dépend de ce que l’invitée vient faire. Dans chaque cas, partez de **Dessin** à 09:16, dans l’ordre initial. Sur petit écran, **Voir** affiche le résultat.

**L’invitée donne la consigne.** Ouvrez le menu **•••** de **Croquis en binômes**, puis choisissez **Descendre** une fois. Voici l’annonce pour le groupe.

> Tour de table jusqu’à 09:26, puis quatre minutes pour se connecter. Visio à 09:30, croquis de 09:45 à 09:55, mise en commun jusqu’à 10:05. On termine à 10:15.

**L’invitée commente les dessins du jour.** Gardez les croquis avant son intervention. Dans le menu du **Tour de table**, choisissez **Descendre**. Rouvrez le menu de cette même ligne et choisissez encore **Descendre**. Le premier déplacement laisse le conflit. Le second le résout.

Les croquis occupent maintenant les quatorze minutes avant la visio. Pour garder quatre minutes de connexion, réglez **Prévu** des croquis sur 10. Posez les crayons à 09:26. Le tour de table commence à 09:45, la fin reste à 10:15.

</details>

[Enregistrez un programme modifiable](#reprendre-un-atelier) et reprenez-le à la séance suivante. Le JSON garde vos durées prévues et vos contraintes. Le TXT donne l’horaire à transmettre.

[Tests](tests/README.md) · [Licence MIT](LICENSE)

![Dessin à 09:12. Le tour de table dure 6 minutes et les croquis 12 minutes. La visio reste à 09:30.](apercu.png)

## English

Rattrape shortens activities within your limits. If the plan no longer fits, it tells you how many minutes are missing before the next fixed start or the deadline.

[Open in English](https://pliquartz.github.io/rattrape/#en) in Chrome or Edge. The link sets the language. To resume a workshop, choose **Open** and select your saved JSON file. Imported names stay as written.

### A one-minute delay

In **Drawing**, change **Restart** from `09:12` to `09:15`. Sketching ends just as the 09:30 call starts. Try `09:16`. You’re one minute short. On a small screen, choose **View**. You can export again once the plan fits.

Choose what to move based on what your guest needs. Try each option from the original order at `09:16`.

- **Your guest gives instructions.** Open the three-dot menu for **Sketching in pairs** and choose **Move down** once. Introductions end at 09:26. There are four minutes to connect. Sketching starts at 09:45.
- **Your guest needs to see the sketches.** Use **Move down** twice on **Introductions**. The first move alone leaves the conflict. To allow four minutes to connect, set **Planned** for **Sketching in pairs** to 10. Sketching runs from 09:16 to 09:26. Introductions start at 09:45.

To try your own schedule, choose **New plan**. **Replace** discards edits on screen. **Cancel** or Escape keeps them. **Reset** returns to the last opened file or the original example.

![Rattrape’s Drawing workshop restarts at 09:15. Introductions take 5 minutes and sketching takes 10, keeping the guest video call at 09:30. The revised schedule ends at 10:15 with no time to spare.](apercu-en.png)

### Enter a plan

Use a 24-hour clock, for example `09:05` or `0905`. Set the time you can resume and the **Deadline**. Select **Ends next day** to go past midnight. The schedule marks times on the next day with (+1).

| Field | What to enter |
| --- | --- |
| Activity | Name of a remaining activity |
| Planned | How many whole minutes you would like |
| Minimum | Shortest acceptable duration. Leave blank to keep the full duration. |
| Fixed start | Exact start time, only for activities that cannot move |

Use **Add activity** to enter each row. Tab moves between fields. The three-dot menu lets you move or remove a row. **Undo removal** restores the last removed row until you add, remove or move another one.

A fixed start protects the time, and a blank minimum protects the duration. Activities with more room to shorten generally give up more minutes. Free time after a fixed start cannot fix a delay before it. The schedule shows the revised durations and the time cut from each row.

### Give two groups equal time

Open [routes.json](exemples/routes.json) from the extracted folder. At 10:07, one group gets seven minutes and the other gets eight. A minimum sets a floor. It cannot guarantee equal speaking time.

To promise eight minutes to each group, set **Planned** to 8 on both reports and clear both **Minimum** fields. Four minutes remain for questions and three for audio checks before the guest joins at 10:30. Try a 10:08 restart, then 10:09. The first still works. The second is one minute short.

### Reopen an overnight workshop

1. Choose **Open** and select [stargazing.json](exemples/stargazing.json) from the extracted `exemples` folder. If prompted, check the incoming plan and choose **Replace** only when you are ready to discard your edits.
2. At 23:42 there are 18 minutes before the meteor count. Setup takes 8 minutes and the sky map takes 10. The count starts at midnight. The last activity ends at 00:19, seven minutes before the deadline.
3. Try `23:46` for **Restart**. You are one minute short. Go back to `23:42`, then use **Download .txt** and compare the [expected schedule](exemples/stargazing.txt). **Copy** gives the same text.
4. Choose **Save** and check your downloads for `rattrape-2342.json`. Close and reopen the page. Choose **English**, then **Open** and select the downloaded file. The first two planned durations are still 12 minutes each.
5. Change a duration and try opening your saved file again. **Activities end** shows when the last activity finishes. **Deadline** is the latest allowed finish. To check a similar copy, expand **Activity details** for the original durations, minimums and fixed starts. From **Cancel**, use Shift+Tab and Enter to expand it, then Tab to scroll the list. Press Escape to keep your edit.

**Before you leave.** After you interact with the page, your browser may ask whether to leave, reload or close a tab with changes. Stay on the page to keep editing, even when a conflict prevents saving. A download request does not tell Rattrape whether you kept the file, so you may still see the warning. Some browsers skip it, especially on mobile. Going back may reopen the example.

**Keep an editable copy.** There is no autosave. **Save** requests a JSON download. The TXT is for sharing and cannot be reopened as a plan. Check each download before closing the page. If your browser offers to overwrite an earlier copy, change the name to keep both. Copy numbers for JSON and TXT files can differ.

Switch languages with **English** or **Français**. Only untouched example names change. Names you type or import stay as written. Even retyping a name exactly as shown makes it yours and can trigger the warning. **Reset** restores automatic translation for the example and discards your changes. The same JSON file works in either interface. The text export uses the current language for headings, time cuts and free time.

**Limits.** Use 1 to 40 activities over at most 24 hours with one local clock. There is no automatic adjustment for daylight saving changes. A plan file must be a valid UTF-8 Rattrape JSON file of at most 64 KiB. A rejected file leaves the current plan untouched. The files contain names and times in plain text. Check them before sharing.

[Report a problem](https://github.com/PliQuartz/rattrape/issues) with your version, browser and a fictional example. Include the times and durations, the result you expected and what you saw. Leave out participants’ details.

## Français

Un atelier a pris du retard. Indiquez ce qu’il reste à faire, la durée minimale de chaque séquence et les heures qui ne peuvent pas bouger. Rattrape recalcule le déroulé ou indique les minutes manquantes.

## Obtenir un premier résultat

1. [Ouvrez la démo](https://pliquartz.github.io/rattrape/) dans Chrome ou Edge ou extrayez le ZIP entier et ouvrez `index.html`. La page s’ouvre en français. Aucun compte n’est nécessaire.
2. L’exemple **Dessin** s’affiche. Il est 09:12 et la visio commence à 09:30. Les deux premières séquences occupent maintenant 6 et 12 minutes. La fin reste à 10:15.
3. Remplacez **Reprise** par `0915`. Les durées passent à 5 et 10 minutes. Essayez `0916` pour voir la minute qui manque. Revenez à `0915`.
4. Cliquez sur **Télécharger le .txt**. Ouvrez `programme-0915.txt` dans vos téléchargements. La première ligne du déroulé va de 09:15 à 09:20. La visio commence toujours à 09:30.

### Changer de langue

**English** passe en anglais. **Français** revient au français. Seuls les noms intacts des exemples sont traduits. Les noms saisis ou importés restent tels quels. Même retapé à l’identique, un nom de l’exemple devient personnel et peut déclencher l’alerte. **Rétablir** rend la traduction automatique de l’exemple et efface vos modifications. Le même JSON s’ouvre dans les deux langues. Le TXT et la copie de l’horaire utilisent la langue active.

Le [lien en anglais](https://pliquartz.github.io/rattrape/#en) sélectionne la langue. Il ne contient aucune donnée de l’atelier. Pour conserver un programme modifiable, choisissez **Enregistrer**.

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

Le menu **•••** d’une ligne permet de la déplacer ou de la retirer. Vous pouvez annuler le dernier retrait avant d’ajouter, de retirer ou de déplacer une autre ligne. Sur petit écran, **Voir** mène au détail.

Lisez les horaires au fur et à mesure. Le cadenas désigne un départ fixe. Les valeurs précédées de « − » indiquent les minutes retirées. La durée à droite est celle à appliquer. Les périodes libres restent visibles, y compris la marge éventuelle entre la dernière activité et la fin limite.

Pour transmettre l’horaire, choisissez **Télécharger le .txt** ou **Copier**. Si la copie automatique est bloquée, copiez la sélection proposée. Ce texte décrit le résultat et ne se réimporte pas.

## Reprendre un atelier

**Il n’y a pas de sauvegarde automatique.** Voici un essai avec l’atelier fictif de gravure fourni dans ce dossier.

1. Cliquez sur **Ouvrir** dans Rattrape et sélectionnez `exemples/gravure.json`. Si vous aviez modifié l’exemple précédent, vérifiez le résumé puis choisissez **Remplacer** uniquement si vous n’avez plus besoin de ces changements. Sans modification en cours, le fichier s’ouvre directement.
2. Le tirage en duo dure 17 minutes et la démonstration commence à 13:40. Choisissez **Enregistrer**. Vérifiez la présence de `rattrape-1308.json` dans vos téléchargements avant de fermer la page.
3. Rouvrez **index.html**. L’exemple Dessin revient. Cliquez sur **Ouvrir** et sélectionnez cette fois votre fichier téléchargé. Vous retrouvez les quatre séquences, leurs durées prévues, les minimums et l’heure fixe.
4. Dans **Prévu**, remplacez 17 par 24 pour le tirage. La préparation passe à 8 minutes et le tirage commence à 13:16. La démonstration reste à **13:40**. Essayez 25 pour voir le conflit d’une minute, puis revenez à 24.
5. **Enregistrer** télécharge une nouvelle copie modifiable. Renommez-la si vous voulez garder les deux ateliers. Le navigateur peut proposer de remplacer un fichier portant le même nom. Vérifiez sa destination avant d’accepter.

### Reconnaître la bonne copie

Deux fichiers qui commencent à la même heure peuvent porter le même nom. Si vous avez une saisie en cours, la confirmation présente les heures du **fichier choisi**. Pour la gravure, la **reprise** est à 13:08, la **fin calculée** à 14:10 et la **limite** à 14:15. La dernière séquence se termine donc cinq minutes avant la limite. La mention « le lendemain » s’applique séparément à chaque heure.

Si les heures coïncident, lisez les premiers noms ou ouvrez **Détail des séquences**. Vous y trouverez les noms complets, les durées prévues avant réduction, les minimums renseignés et les débuts fixes. Pour comparer les deux copies de gravure, modifiez un champ puis ouvrez l’une d’elles. La ligne **Tirage en duo** indique 17 ou 24 minutes. **Annuler** garde votre saisie pour essayer l’autre fichier.

Au clavier, **Annuler** est sélectionné au départ. Faites **Maj + Tab** puis **Entrée** pour déplier le détail. **Tab** place le curseur dans la liste, où les flèches permettent de défiler. **Échap** ferme la confirmation en conservant le programme à l’écran.

### Éviter une perte

**Deux ateliers à la même heure.** Les numéros de copie ajoutés par votre navigateur peuvent différer entre le JSON et le TXT. Donnez aux deux fichiers le même nom de séance, par exemple `gravure-mardi.json` et `gravure-mardi.txt`. Gardez leurs extensions et vérifiez les séquences avant de remplacer votre travail.

- **À l’écran.** Après une modification, ouvrir un autre programme, choisir un exemple ou repartir de zéro demande confirmation. **Annuler** ou Échap garde la saisie. **Remplacer** la supprime. **Rétablir** revient aux données du dernier fichier ouvert, à l’exemple choisi ou au formulaire initial. Télécharger une copie ne change pas ce point de départ.
- **Avant de quitter la page.** Après une interaction, le navigateur peut demander confirmation si vous quittez ou rechargez un programme modifié, ou si vous fermez son onglet. Restez sur la page pour poursuivre la saisie, même si un conflit empêche l’enregistrement. L’alerte peut manquer, surtout sur téléphone. Le bouton Précédent peut rouvrir l’exemple.
- **Sur l’appareil.** Chaque enregistrement demande un téléchargement. L’application ne sait pas si vous l’avez accepté et ne réécrit pas directement le fichier ouvert. L’alerte peut donc rester après un téléchargement. Vérifiez votre copie JSON avant de partir.
- **Fichier refusé.** Le programme affiché reste intact. Sélectionnez un fichier Rattrape `.json` lisible en UTF-8 de 64 Kio au plus. Une autre version du format, une ligne invalide, un conflit d’horaire ou un TXT, même renommé, ne permettent pas la reprise. Seuls les programmes complets et réalisables peuvent être enregistrés.
- **Confidentialité.** Le JSON contient en clair les noms des séquences, leur ordre, les heures, le passage éventuel à minuit, les durées et les minimums. Il ne contient ni chemin de fichier ni horaire calculé. L’outil recalcule l’horaire sur l’appareil. Aucun compte ni envoi au serveur. Gardez le fichier dans un emplacement approprié et supprimez vos copies si elles ne servent plus.

## Deux situations à vérifier

Choisissez un exemple dans la liste à côté de **Nouveau programme**. En cas de modifications, confirmez leur remplacement uniquement si vous n’en avez plus besoin.

- **Radio de nuit** passe minuit. Le journal débute à 00:00 et l’interview à 00:20. Les 3 minutes libres avant l’interview ne réduisent pas les coupes nécessaires dans les autres créneaux. La fin est à 00:40. La mention (+1) indique le lendemain. [Déroulé attendu](exemples/radio.txt)
- **Conflit** affiche 3 minutes manquantes avant le direct. Les minimums demandent 15 minutes entre 14:08 et 14:20. Le programme ne tient pas, même si du temps reste après. Pour cet exemple, remplacez la reprise par `1405`. Le direct reste à 14:20 et l’export redevient disponible. [Calcul et correction](exemples/conflit.txt)

Le [texte de référence de Dessin](exemples/dessin.txt) correspond à la reprise initiale de 09:12.

### Donner le même temps de parole à deux groupes

Ouvrez [routes.json](exemples/routes.json) dans le dossier extrait. À 10:07, l’Est dispose de sept minutes et l’Ouest de huit. Un minimum fixe un plancher. Il ne garantit pas une durée identique.

Pour donner huit minutes à chacun, mettez **Prévu** à 8 sur les deux premières lignes et videz leurs champs **Minimum**. Il reste quatre minutes de questions et trois minutes de vérification du son avant l’intervention de 10:30. À 10:08, chacun dispose encore de huit minutes. À 10:09, il manque une minute.

## Comprendre le calcul

Rattrape adapte la méthode de Sainte-Laguë à la répartition des minutes à retirer, en respectant les durées minimales et les horaires fixes.

Chaque début fixe ferme le créneau précédent. Rattrape traite chaque créneau séparément et garde les activités dans leur ordre. Les temps libres restent en fin de créneau.

La souplesse d’une ligne est la différence entre sa durée prévue et son minimum. Les lignes ayant plus de souplesse cèdent en général plus de temps. Dans Dessin, les souplesses sont de 5 et 10 minutes. Pour récupérer 12 minutes, Rattrape en retire 4 au tour de table et 8 aux croquis.

Pour attribuer chaque minute de réduction, l’outil compare les valeurs `souplesse / (2 × minutes déjà retirées + 1)` des lignes encore réductibles. La plus grande valeur l’emporte. En cas d’égalité, la première ligne passe en premier. Si même les minimums ne tiennent pas, l’outil signale le premier conflit et suspend l’export.

## Limites

- Une seule suite d’activités, de 1 à 40 lignes, sur 24 heures au maximum. Les pauses à préserver doivent avoir leur propre ligne.
- Durées de 1 à 1 440 minutes. Noms sur une ligne de texte simple, au plus 100 unités UTF-16. Certains symboles en occupent deux.
- Une seule heure locale, sans gestion des dates, des fuseaux ni des changements d’heure. Si la fin est le lendemain, une heure fixe antérieure à la reprise est placée le lendemain.
- L’outil ne suit pas le temps qui passe. Pour recaler à nouveau, retirez les séquences terminées et actualisez l’heure de reprise. Vérifiez vos contraintes avant de transmettre l’horaire.

Les trois exemples intégrés, le [programme de gravure](exemples/gravure.json) et la [soirée d’observation en anglais](exemples/stargazing.json) sont fictifs. Les [tests facultatifs](tests/README.md) sont indépendants de l’utilisation quotidienne.

## Signaler un problème ou contribuer

[Signalez le problème](https://github.com/PliQuartz/rattrape/issues) avec la version, le navigateur et un programme fictif. Donnez les horaires, les durées et les minimums. Comparez le résultat attendu avec celui qui s’affiche. Évitez les noms des participants.

Pour proposer une correction, ajoutez un test qui reproduit le problème. Lancez `node --test tests/calcul.test.cjs tests/programme.test.cjs tests/langues.test.cjs tests/ateliers.test.cjs` depuis le dossier du projet et indiquez les essais effectués dans la pull request.

---

**PliQuartz** · Rattrape 1.2.1 · [MIT](LICENSE)
