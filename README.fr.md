# Archipelago Minecraft + BlazeandCave's Advancements Pack

[English](README.md)

Fork de [qixils/NeoForgeAP](https://github.com/qixils/NeoForgeAP), le mod Minecraft d'Archipelago. Les advancements de
[BlazeandCave's Advancements Pack](https://modrinth.com/datapack/blazeandcaves-advancements-pack) (BACAP) deviennent des
locations Archipelago, en plus des advancements vanilla.

La branche `bacap` part de la branche `mc/26.2` du projet d'origine.

Testé avec Minecraft 26.2, NeoForge 26.2.0.95, Archipelago 0.6.8 et BACAP 1.21 (la version Modrinth pour 26.2).
Joué en solo uniquement. Les parties à plusieurs et le mode progression de BACAP n'ont pas été joués.

## Changements par rapport au projet d'origine

- 1107 advancements BACAP sont des locations, avec des IDs à partir de 1000. Les locations vanilla et celles du mod
  (IDs 1 à 138) ne changent pas.
- De nouvelles options de YAML permettent d'inclure ou de retirer BACAP, son onglet Statistiques, son onglet Super
  Challenges, ou des advancements un par un.
- 11 advancements BACAP sont retirés, car le mod en a déjà un avec le même déclencheur (par exemple `Getting Wood`).
  Les deux donnaient un check pour le même geste.
- Les événements AP étaient traités sur le thread du websocket, ce qui attribuait les advancements hors du thread du
  serveur. Avec les fonctions de récompense de BACAP, le serveur plantait (`ConcurrentModificationException`). Les
  traitements s'exécutent maintenant sur le thread du serveur.
- `/start` met la barre de nourriture à 18 au lieu de 20. Une barre pleine au spawn donnait tout de suite un advancement BACAP.
- `/start` débloque les 12 racines d'onglets BACAP (`blazeandcave:<onglet>/root`), donc tous les onglets BACAP sont
  visibles dès le départ. Les racines vanilla ne sont pas touchées, car ce sont des locations.

Le datapack BACAP n'est pas inclus et n'est pas modifié.

## Installation

Chaque [release](../../releases) contient les deux fichiers à utiliser ensemble, car ils partagent les IDs de locations :

- `minecraft.apworld`
- `aprandomizer-<version>.jar`

**Apworld.** Installé depuis le Launcher Archipelago avec « Install APWorld ». Un `minecraft.apworld` déjà présent dans
`worlds/` ou `custom_worlds/` doit être remplacé. Un simple dossier `minecraft` dans `worlds/` a été ignoré pendant les
tests alors qu'un `.apworld` du même jeu existait.

**Mod.** Le jar remplace `mods/Archipelago.jar` dans le dossier du serveur NeoForge créé par le Minecraft Client (par
défaut `Minecraft AP Server Directory/NeoForge 26.2.0/mods/`). `Archipelago.jar.version` reste tel quel.
D'après la lecture du code du client (non testé), le Minecraft Client compare ce fichier de version avec sa propre liste à
chaque démarrage de serveur. Si la version du projet d'origine change, il remplace probablement le jar par l'officiel, qui
ne connaît pas les locations BACAP.

**Datapack.** La version de BACAP pour 26.2, téléchargée sur
[Modrinth](https://modrinth.com/datapack/blazeandcaves-advancements-pack), se place dans `<dossier du monde>/datapacks/`.
Le dossier du monde s'appelle `Archipelago-<seed>-P<slot>` et se trouve à côté des fichiers du serveur. Le dossier
`datapacks` peut être créé avant le premier démarrage, ou le zip ajouté ensuite suivi d'un redémarrage. `/datapack list`
dans la console du serveur indique si le pack est activé.

Compilation depuis les sources : [docs/building.fr.md](docs/building.fr.md).

## Options du YAML

Toutes les options se placent sous `Minecraft:`. Les options non listées ici ne changent pas.

| Option | Défaut | Effet |
|---|---|---|
| `include_bacap` | `false` | Les advancements BACAP deviennent des locations. |
| `bacap_statistics` | `true` | Inclut l'onglet Statistiques (longs grinds : distance à pied, en wagonnet...). |
| `bacap_super_challenges` | `false` | Inclut l'onglet Super Challenges (`All the Items!`, `A Million Blocks Away`...) et le `Super Challenges Milestone`. |
| `bacap_excluded` | vide | Noms d'advancements à retirer. Un nom porté par deux advancements se termine par son onglet, par exemple `Time to Mine! (bacap)`. |
| `bacap_progression` | `false` | Autorise des items de progression sur les locations BACAP. Voir les notes plus bas. |
| `advancement_goal` | `40` | Le maximum est maintenant 1245 (138 plus toutes les locations BACAP). |

Exemple pour une courte partie de test :

```yaml
name: Joueur
game: Minecraft
Minecraft:
  include_bacap: true
  advancement_goal: 5
  required_bosses: none
```

Avec les valeurs par défaut et `include_bacap: true`, le pool est de 138 locations vanilla et 1066 locations BACAP.

## Partie en solo

1. Le YAML va dans `Players/` et `ArchipelagoGenerate` est lancé.
2. `ArchipelagoServer` démarre sur le zip généré.
3. Le fichier `.apmc` est ouvert avec le Minecraft Client, qui installe et démarre le serveur.
4. Le zip BACAP va dans le dossier `datapacks` du monde, suivi d'un redémarrage du serveur si le monde existait déjà.
5. Minecraft 26.2 rejoint le serveur et `/start` est exécuté.

Si le `.apmc` ne contient pas d'adresse de serveur, `/connect <adresse> <port>` dans la console du serveur connecte le mod.

## Notes et limites

- Les locations BACAP ne contiennent que des items inutiles ou utiles, sauf si `bacap_progression` est activé, donc la
  partie reste finissable. Avec `bacap_progression: true`, la logique est approximative (onglet et type seulement : les
  advancements qui ne sont pas des tâches demandent du fer) et un blocage est possible. Seule la génération a été testée
  dans ce mode.
- Le mod ne connaît pas les exclusions du YAML. Un advancement exclu accompli quand même fait monter le compteur
  d'objectif dans le mod, mais n'envoie rien au serveur.
- Beaucoup d'items arrivent d'un coup quand beaucoup d'advancements sont validés ensemble. Après la correction des
  threads, cela n'a pas planté pendant les tests, mais de très gros lots n'ont pas été testés.
- Les IDs correspondent à la position du chemin de l'advancement dans l'ordre alphabétique, à partir de 1000. Ils sont
  stables pour une version de BACAP. Une autre version les décale et casse les seeds générées avant.
- Quatre advancements de l'onglet `technical` de BACAP (détecteurs de triche) et les racines d'onglets ne sont pas des locations.

## Contenu du dépôt

| Chemin | Contenu |
|---|---|
| `src/` | Le mod. Les changements sont dans `AdvancementManager`, `APLocations` et `StartCommand`. |
| `src/main/resources/bacap_ids.json` | Clé de location vers ID Archipelago. Généré. |
| `src/main/resources/data/aprandomizer/aprandomizer/archipelago_location/bacap/` | Une entrée de registre par location BACAP. Généré. |
| `apworld/minecraft/` | L'apworld Minecraft modifié. `data/bacap.json` est généré. |
| `tools/gen_bacap.py` | Génère les fichiers marqués « généré » à partir d'un zip BACAP. |
| `.github/workflows/release.yml` | Construit les fichiers de release quand un tag `v*` est poussé. |
| `docs/` | Compilation depuis les sources, changement de version de BACAP. |

## Crédits et licence

- Mod : coehlrich, lexikiq (qixils), Red. Implémentation Forge d'origine : KonoTyran. Voir le projet d'origine.
- Apworld : qixils, Seafo, cjmang.
- BlazeandCave's Advancements Pack : BlazeandCave. Il ne fait pas partie de ce dépôt et suit ses propres conditions.

Le mod est sous licence MIT, comme le projet d'origine. Voir `LICENSE`.
