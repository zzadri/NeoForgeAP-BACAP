# Building from source

[Français](building.fr.md)

Releases already contain the jar and the apworld. This page covers building them locally and changing the BACAP version.

## The mod

The jar needs a JDK 25 toolchain. Gradle downloads it by itself, so any recent JDK can start Gradle.

```
./gradlew build
```

The jar is written to `build/libs/aprandomizer-<version>.jar`. The version comes from `mod_version` in `gradle.properties`.

## The apworld

```
cd apworld
zip -r minecraft.apworld minecraft -x "*__pycache__*"
```

The resulting `minecraft.apworld` is installed from the Archipelago Launcher ("Install APWorld").

The mod and the apworld have to come from the same state of the repository, because `data/bacap.json` in the apworld and
`bacap_ids.json` in the mod hold the same IDs.

## Changing the BACAP version

Location IDs, registry entries and the apworld location list are generated from a BACAP zip:

```
python3 -I tools/gen_bacap.py <BACAP zip> <this repo> apworld/minecraft/data
```

The old registry entries under `src/main/resources/data/aprandomizer/aprandomizer/archipelago_location/bacap/` have to be
deleted first, otherwise advancements removed in the new version stay behind. The script also holds the `DUPLICATES` list
of BACAP advancements dropped because the mod has its own with the same trigger.

IDs are the position of the advancement path in alphabetical order, starting at 1000. A new BACAP version shifts them,
so seeds generated before are no longer valid.

Afterwards the jar and the apworld are rebuilt.

## The options page

`site/` is a static page that builds the player YAML, in the style of the game's own screens: a side menu with one
section at a time, a full-screen advancement picker, and a bottom bar with the game summary and the actions. Its options
are read from `apworld/minecraft/Options.py`, so the page follows the apworld. `site/options.json` is generated and not
committed.

The picker draws each BACAP tab as a tree. Lines link an advancement to the one it unlocks (the nearest parent that is
a location, computed by `tools/gen_bacap.py`), and the frame shows the type: square for a task, rounded for a goal,
star for a challenge. The Super Challenges tab opens behind a content warning and its advancements carry a warning
badge, since they are extremely long or close to impossible.

Choices are kept in the browser (`localStorage`) between visits. The page warns when the goal is higher than the number
of advancements in the game, since generation would fail with "Game appears as unbeatable".

The page is available in English and French. UI texts and the French option texts are in `site/i18n.js`; advancement names
and descriptions stay in English. The language comes from the browser, can be switched on the page, or forced with `?lang=fr`.

Item icons are loaded from the [PrismarineJS/minecraft-assets](https://github.com/PrismarineJS/minecraft-assets)
repository (26.1 textures, from `raw.githubusercontent.com`, nothing is stored here). `site/icons.json` tells which image
each icon uses; it is built by `tools/gen_icon_index.py` (needs network) and has to be rebuilt when icons change. About
90% of the icons have an image, the others show a neutral square. The pixel font is Pixelify Sans, under the SIL Open
Font License (`site/fonts/OFL.txt`), served from the site itself.

To preview it locally and run the checks (every option translated, every advancement with an icon, a tab and a valid
parent):

```
python3 -I tools/gen_site_data.py "$PWD"
node tools/check_site.mjs
cd site && python3 -m http.server
```

`.github/workflows/pages.yml` publishes it with GitHub Pages when `site/` or the options change. The repository setting
Pages > Source has to be "GitHub Actions". On a private repository, Pages needs a paid GitHub plan.

## Publishing a release

`.github/workflows/release.yml` runs when a tag starting with `v` is pushed. It builds the jar, zips the apworld and
attaches both to a GitHub release.

Tags are named `vX.Y.Z-bacap`:

- `X`: major version.
- `Y`: fixes of bugs and problems.
- `Z`: minor fixes.

The `-bacap` suffix keeps these tags apart from the upstream ones (`v1.1.0`, `v2.2.1`, ...). Each change gets a new tag, for
example `v1.0.0-bacap`, then `v1.0.1-bacap` for a minor fix. Only the new tag is pushed; `git push --tags` would also push
the upstream tags.
