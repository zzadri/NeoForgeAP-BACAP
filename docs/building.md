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

`site/` is a static page that builds the player YAML. Its options are read from `apworld/minecraft/Options.py`, so the page
follows the apworld. `site/options.json` is generated and not committed.

To preview it locally:

```
python3 -I tools/gen_site_data.py "$PWD"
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
