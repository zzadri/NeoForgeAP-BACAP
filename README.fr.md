# Archipelago Minecraft + BlazeandCave's Advancements Pack

[English](README.md)

Fork de [qixils/NeoForgeAP](https://github.com/qixils/NeoForgeAP) (le mod Minecraft d'Archipelago) qui transforme les
advancements de [BlazeandCave's Advancements Pack](https://modrinth.com/datapack/blazeandcaves-advancements-pack)
(BACAP) en locations Archipelago, en plus des advancements vanilla.

La branche `bacap` part de la branche `mc/26.2` du projet d'origine.

Testé avec : Minecraft 26.2, NeoForge 26.2.0.95, Archipelago 0.6.8, BACAP 1.21 (la version Modrinth pour 26.2).
Testé en solo, avec un seul joueur. Les parties à plusieurs et le mode progression de BACAP n'ont pas été joués.

## Ce qui change par rapport au projet d'origine

- 1107 advancements BACAP sont des locations, avec des IDs à partir de 1000. Les locations vanilla et celles du mod
  (IDs 1 à 138) ne changent pas.
- Nouvelles options de YAML pour inclure ou retirer BACAP, son onglet Statistiques, son onglet Super Challenges, ou des
  advancements un par un.
- 11 advancements BACAP sont retirés, car le mod a déjà un advancement avec le même déclencheur (par exemple
  `Getting Wood`). Un seul geste donnait deux checks.
- Les événements AP étaient traités sur le thread du websocket, ce qui attribuait les advancements en dehors du thread
  du serveur. Avec les fonctions de récompense de BACAP, le serveur plantait (`ConcurrentModificationException`).
  Les traitements s'exécutent maintenant sur le thread du serveur.
- `/start` met la barre de nourriture à 18 au lieu de 20. Une barre pleine au spawn donnait tout de suite un advancement BACAP.
- `/start` débloque les 12 racines d'onglets BACAP (`blazeandcave:<onglet>/root`), donc tous les onglets BACAP sont
  visibles dès le départ. Les racines vanilla ne sont pas touchées, car ce sont des locations.

Le datapack BACAP n'est pas inclus et n'est pas modifié. Tu l'installes toi-même dans le monde.

## Contenu du dépôt

| Chemin | Contenu |
|---|---|
| `src/` | Le mod. Les changements sont dans `AdvancementManager`, `APLocations`, `StartCommand`. |
| `src/main/resources/bacap_ids.json` | Clé de location vers ID Archipelago, généré. |
| `src/main/resources/data/aprandomizer/aprandomizer/archipelago_location/bacap/` | Une entrée de registre par location BACAP, généré. |
| `apworld/minecraft/` | L'apworld Minecraft modifié. `data/bacap.json` est généré. |
| `tools/gen_bacap.py` | Génère les trois éléments marqués « généré » à partir d'un zip BACAP. |

## Installation

Il faut les trois parties. Le mod et l'apworld doivent venir du même build, car ils partagent les IDs.

Le jar du mod (`aprandomizer-*.jar`) et `minecraft.apworld` sont joints à chaque [release](../../releases). Télécharge
les deux depuis la même release. Les compiler soi-même n'est utile que pour modifier le code.

### 1. L'apworld

Installe `minecraft.apworld` de la release avec le Launcher Archipelago (« Install APWorld »). Pour le construire toi-même :

```
cd apworld
zip -r minecraft.apworld minecraft -x "*__pycache__*"
```

Si un `minecraft.apworld` est déjà dans ton dossier `worlds/` ou `custom_worlds/`, remplace-le. Un simple dossier dans
`worlds/` a été ignoré pendant les tests alors qu'un `.apworld` du même jeu existait.

### 2. Le mod

Prends le jar de la release (ou compile-le, voir [Compilation](#compilation)) et copie-le sur `mods/Archipelago.jar` dans le dossier du serveur
NeoForge créé par le Minecraft Client (par défaut `Minecraft AP Server Directory/NeoForge 26.2.0/mods/`).
Ne touche pas à `Archipelago.jar.version`.

D'après la lecture du code du client (non testé), le Minecraft Client d'Archipelago compare ce fichier de version avec
sa propre liste à chaque démarrage de serveur. Si la version du projet d'origine change, il remplace probablement ton
jar par l'officiel, qui ne connaît pas les locations BACAP. Recopie le tien si cela arrive.

### 3. Le datapack

Télécharge la version de BACAP pour 26.2 sur [Modrinth](https://modrinth.com/datapack/blazeandcaves-advancements-pack)
et mets le zip dans `<dossier du monde>/datapacks/`. Le dossier du monde s'appelle `Archipelago-<seed>-P<slot>` et se
trouve à côté des fichiers du serveur. Tu peux créer le dossier `datapacks` avant le premier démarrage, ou ajouter le zip
après et redémarrer.

Vérifie avec `/datapack list` dans la console du serveur : le pack doit être activé.

## Options du YAML

Toutes les options sont sous `Minecraft:`. Les options non listées ici ne changent pas.

| Option | Défaut | Effet |
|---|---|---|
| `include_bacap` | `false` | Les advancements BACAP deviennent des locations. |
| `bacap_statistics` | `true` | Inclut l'onglet Statistiques (longs grinds : distance à pied, en wagonnet...). |
| `bacap_super_challenges` | `false` | Inclut l'onglet Super Challenges (`All the Items!`, `A Million Blocks Away`...) et le `Super Challenges Milestone`. |
| `bacap_excluded` | vide | Liste de noms d'advancements à retirer. Un nom porté par deux advancements se termine par son onglet, par exemple `Time to Mine! (bacap)`. |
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

## Jouer une partie en solo

1. Mets le YAML dans `Players/` et lance `ArchipelagoGenerate`.
2. Démarre `ArchipelagoServer` sur le zip généré.
3. Ouvre le fichier `.apmc` avec le Minecraft Client. Il installe et démarre le serveur.
4. Ajoute le zip BACAP dans le dossier `datapacks` du monde, et redémarre le serveur si besoin.
5. Rejoins avec Minecraft 26.2, puis tape `/start`.

Si le `.apmc` ne contient pas d'adresse de serveur, tape `/connect <adresse> <port>` dans la console du serveur.

## Notes et limites

- Les locations BACAP ne contiennent que des items inutiles ou utiles, sauf si `bacap_progression` est activé. Cela
  garantit que la partie reste finissable. Avec `bacap_progression: true`, la logique est approximative (onglet et type
  seulement : les advancements qui ne sont pas des tâches demandent du fer) et un blocage est possible. Seule la
  génération a été testée dans ce mode.
- Le mod ne connaît pas les exclusions du YAML. Un advancement exclu que tu accomplis quand même fait monter le compteur
  d'objectif dans le mod, mais n'envoie rien au serveur.
- Recevoir beaucoup d'items d'un coup est normal quand tu valides beaucoup d'advancements ensemble. Après la correction
  des threads, cela n'a pas planté pendant les tests, mais ce n'a pas été testé avec de très gros lots.
- Les IDs correspondent à la position du chemin de l'advancement dans l'ordre alphabétique, à partir de 1000. Ils sont
  stables pour une version de BACAP. Une autre version les décale et casse les seeds générées avant.
- Quatre advancements de l'onglet `technical` de BACAP (détecteurs de triche) et les racines d'onglets ne sont pas des locations.

## Mettre à jour ou changer la version de BACAP

```
python3 -I tools/gen_bacap.py <zip BACAP> <ce dépôt> apworld/minecraft/data
```

Reconstruis ensuite le jar et l'apworld. Le script contient aussi la liste `DUPLICATES` des advancements retirés.

## Compilation

Les releases sont construites par `.github/workflows/release.yml` quand un tag commençant par `v` est poussé.
Pour compiler en local, le jar demande une toolchain JDK 25. Gradle la télécharge tout seul, donc n'importe quel JDK récent suffit pour lancer Gradle.

```
./gradlew build
```

Le jar est écrit dans `build/libs/aprandomizer-2.2.1-26.2.jar`.

## Crédits et licence

- Mod : coehlrich, lexikiq (qixils), Red. Implémentation Forge d'origine : KonoTyran. Voir le projet d'origine.
- Apworld : qixils, Seafo, cjmang.
- BlazeandCave's Advancements Pack : BlazeandCave. Il ne fait pas partie de ce dépôt, voir ses propres conditions.

Le mod est sous licence MIT, comme le projet d'origine. Voir `LICENSE`.
