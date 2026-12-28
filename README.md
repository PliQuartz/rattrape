# Rattrape

**Votre atelier prend du retard. La visio reste à 09:30.**

[**Essayer en ligne · Try it online**](https://pliquartz.github.io/rattrape/) · [**Télécharger le ZIP hors ligne · Offline ZIP**](https://github.com/PliQuartz/rattrape/releases/download/v1.1.0/rattrape-1.1.0.zip)

Dans **Dessin**, réglez **Reprise** sur `09:15`. Le tour de table et les croquis tiennent encore. Essayez `09:16`. Il manque une minute.

<details>
<summary><strong>Comment garder la visio et les croquis à 09:16 ?</strong></summary>

Le bon horaire dépend de ce que l’invitée vient faire. Dans chaque cas, partez de **Dessin** à 09:16, dans l’ordre initial. Sur petit écran, **Voir** affiche le résultat.

**L’invitée donne la consigne.** Ouvrez le menu **•••** de **Croquis en binômes**, puis choisissez **Descendre** une fois. Voici l’annonce pour le groupe.

> Tour de table jusqu’à 09:26, puis quatre minutes pour se connecter. Visio à 09:30, croquis de 09:45 à 09:55, mise en commun jusqu’à 10:05. On termine à 10:15.

**L’invitée commente les dessins du jour.** Gardez les croquis avant son intervention. Dans le menu du **Tour de table**, choisissez **Descendre**. Rouvrez le menu de cette même ligne et choisissez encore **Descendre**. Le premier déplacement laisse le conflit. Le second le résout.

Les croquis occupent maintenant les quatorze minutes avant la visio. Pour garder quatre minutes de connexion, réglez **Prévu** des croquis sur 10. Posez les crayons à 09:26. Le tour de table commence à 09:45, la fin reste à 10:15.

</details>

**Nouveau dans la version 1.1** · [Enregistrez un programme modifiable](#reprendre-un-atelier) et reprenez-le à la séance suivante. Le JSON garde vos durées prévues et vos contraintes. Le TXT donne l’horaire à transmettre.

[Mode d’emploi](#français) · [Tests](tests/README.md) · [Licence MIT](LICENSE)

![Rattrape dans un navigateur, avec les commandes de reprise et l’horaire ajusté de l’atelier Dessin.](apercu.png)

## Quick start

**Your workshop is running late. Your guest still joins at 09:30.** Rattrape trims activities down to the minimums you set. It flags the first conflict when the schedule no longer fits.

[Try the demo](https://pliquartz.github.io/rattrape/) or extract the offline ZIP and open `index.html` in Chrome or Edge. In **Dessin**, set **Reprise** to `09:15`. Five minutes for introductions and ten for sketching still fit. At `09:16`, you’re one minute short. Return to `09:15`.

- **Télécharger le .txt** downloads the revised schedule to share.
- **Enregistrer** downloads an editable JSON file to keep. Choose **Ouvrir** to restore it. If you have changes on screen, check the incoming programme and choose **Remplacer** to discard your edits or **Annuler** to keep them.
- Each download creates a separate copy. Give it a distinct name. The JSON contains activity names and times in plain text. There is no autosave. Keep sensitive details out of files you share.

The interface is in French. Choose **Nouveau programme** to enter your own agenda. You can schedule up to 40 activities in a single day or across midnight, within 24 hours. The app uses one local clock and does not adjust for daylight saving changes.

## Français

Un atelier a pris du retard. Indiquez ce qu’il reste à faire, la durée minimale de chaque séquence et les heures qui ne peuvent pas bouger. Rattrape recalcule le déroulé ou indique les minutes manquantes.

## Obtenir un premier résultat

1. [Ouvrez la démo](https://pliquartz.github.io/rattrape/) ou extrayez le ZIP entier puis ouvrez **index.html** dans Chrome ou Edge. Aucun compte n’est nécessaire.
2. L’exemple **Dessin** s’affiche. Il est 09:12 et la visio commence à 09:30. Les deux premières séquences occupent maintenant 6 et 12 minutes. La fin reste à 10:15.
3. Remplacez **Reprise** par `0915`. Les durées passent à 5 et 10 minutes. Essayez `0916` pour voir la minute qui manque. Revenez à `0915`.
4. Cliquez sur **Télécharger le .txt**. Ouvrez `programme-0915.txt` dans vos téléchargements. La première ligne du déroulé va de 09:15 à 09:20. La visio commence toujours à 09:30.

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
- **Sur l’appareil.** Chaque enregistrement demande un téléchargement. L’application ne sait pas si vous l’avez accepté et ne réécrit pas directement le fichier ouvert. Si vous fermez ou rechargez la page, les modifications sans copie sont perdues.
- **Fichier refusé.** Le programme affiché reste intact. Sélectionnez un fichier Rattrape `.json` lisible en UTF-8 de 64 Kio au plus. Une autre version du format, une ligne invalide, un conflit d’horaire ou un TXT, même renommé, ne permettent pas la reprise. Seuls les programmes complets et réalisables peuvent être enregistrés.
- **Confidentialité.** Le JSON contient en clair les noms des séquences, leur ordre, les heures, le passage éventuel à minuit, les durées et les minimums. Il ne contient ni chemin de fichier ni horaire calculé. L’outil recalcule l’horaire sur l’appareil. Aucun compte ni envoi au serveur. Gardez le fichier dans un emplacement approprié et supprimez vos copies si elles ne servent plus.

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

Les trois exemples intégrés et le [programme de gravure](exemples/gravure.json) sont fictifs. Les [tests facultatifs](tests/README.md) sont indépendants de l’utilisation quotidienne.

## Signaler un problème ou contribuer

Ouvrez une issue avec la version, le navigateur et un programme fictif. Donnez les horaires, les durées et les minimums. Comparez le résultat attendu avec celui qui s’affiche. Évitez les noms des participants.

Pour proposer une correction, ajoutez un test qui reproduit le problème. Lancez `node --test tests/calcul.test.cjs tests/programme.test.cjs` depuis le dossier du projet et indiquez les essais effectués dans la pull request.

---

**PliQuartz** · Rattrape 1.1.0 · [MIT](LICENSE)
