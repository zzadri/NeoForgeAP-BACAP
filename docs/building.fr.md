# Compilation depuis les sources

[English](building.md)

Les releases contiennent déjà le jar et l'apworld. Cette page couvre leur compilation en local et le changement de
version de BACAP.

## Le mod

Le jar demande une toolchain JDK 25. Gradle la télécharge tout seul, donc n'importe quel JDK récent suffit pour lancer Gradle.

```
./gradlew build
```

Le jar est écrit dans `build/libs/aprandomizer-<version>.jar`. La version vient de `mod_version` dans `gradle.properties`.

## L'apworld

```
cd apworld
zip -r minecraft.apworld minecraft -x "*__pycache__*"
```

Le `minecraft.apworld` obtenu s'installe depuis le Launcher Archipelago (« Install APWorld »).

Le mod et l'apworld doivent venir du même état du dépôt, car `data/bacap.json` dans l'apworld et `bacap_ids.json` dans le
mod contiennent les mêmes IDs.

## Changer la version de BACAP

Les IDs de locations, les entrées de registre et la liste de locations de l'apworld sont générés à partir d'un zip BACAP :

```
python3 -I tools/gen_bacap.py <zip BACAP> <ce dépôt> apworld/minecraft/data
```

Les anciennes entrées de registre sous `src/main/resources/data/aprandomizer/aprandomizer/archipelago_location/bacap/`
doivent être supprimées avant, sinon les advancements retirés dans la nouvelle version restent. Le script contient aussi
la liste `DUPLICATES` des advancements BACAP retirés parce que le mod a le sien avec le même déclencheur.

Les IDs correspondent à la position du chemin de l'advancement dans l'ordre alphabétique, à partir de 1000. Une nouvelle
version de BACAP les décale, donc les seeds générées avant ne sont plus valides.

Le jar et l'apworld sont ensuite reconstruits.

## La page des options

`site/` est une page statique qui construit le YAML du joueur. Ses options sont lues dans `apworld/minecraft/Options.py`,
donc la page suit l'apworld. `site/options.json` est généré et n'est pas versionné.

Pour la prévisualiser en local :

```
python3 -I tools/gen_site_data.py "$PWD"
cd site && python3 -m http.server
```

`.github/workflows/pages.yml` la publie avec GitHub Pages quand `site/` ou les options changent. Le réglage du dépôt
Pages > Source doit être « GitHub Actions ». Sur un dépôt privé, Pages demande une offre GitHub payante.

## Publier une release

`.github/workflows/release.yml` s'exécute quand un tag commençant par `v` est poussé. Il compile le jar, zippe l'apworld
et joint les deux à une release GitHub.

Les tags s'appellent `vX.Y.Z-bacap` :

- `X` : version majeure.
- `Y` : corrections de bugs et de problèmes.
- `Z` : corrections mineures.

Le suffixe `-bacap` distingue ces tags de ceux du projet d'origine (`v1.1.0`, `v2.2.1`...). Chaque changement reçoit un
nouveau tag, par exemple `v1.0.0-bacap`, puis `v1.0.1-bacap` pour une correction mineure. Seul le nouveau tag est poussé ;
`git push --tags` pousserait aussi les tags du projet d'origine.
