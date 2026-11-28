# Archipelago Minecraft + BlazeandCave's Advancements Pack

[Français](README.fr.md)

A fork of [qixils/NeoForgeAP](https://github.com/qixils/NeoForgeAP) (the Archipelago Minecraft mod) that turns the
advancements of [BlazeandCave's Advancements Pack](https://modrinth.com/datapack/blazeandcaves-advancements-pack)
(BACAP) into Archipelago locations, next to the vanilla ones.

Branch `bacap` is based on upstream `mc/26.2`.

Tested with: Minecraft 26.2, NeoForge 26.2.0.95, Archipelago 0.6.8, BACAP 1.21 (the Modrinth build for 26.2).
Tested alone, on one player. Multi-player games and the BACAP progression mode were not played.

## What changes compared to upstream

- 1107 BACAP advancements are locations, with IDs starting at 1000. The vanilla and mod locations (IDs 1 to 138) are unchanged.
- New YAML options to include or drop BACAP, its statistics tab, its Super Challenges tab, or single advancements.
- 11 BACAP advancements are dropped because the mod already has an advancement with the same trigger
  (for example `Getting Wood`), which gave two checks for one action.
- AP events used to be handled on the websocket thread, which awarded advancements outside the server thread.
  With BACAP's reward functions this crashed the server (`ConcurrentModificationException`). The handlers now run on the server thread.
- `/start` sets the food bar to 18 instead of 20. A full bar at spawn granted a BACAP advancement immediately.
- `/start` unlocks the 12 BACAP tab roots (`blazeandcave:<tab>/root`), so every BACAP tab is visible from the start.
  The vanilla roots are left alone because they are locations.

The BACAP datapack itself is not included and is not modified. You install it in the world yourself.

## Repository layout

| Path | Content |
|---|---|
| `src/` | The mod. Changes are in `AdvancementManager`, `APLocations`, `StartCommand`. |
| `src/main/resources/bacap_ids.json` | Location key to Archipelago ID, generated. |
| `src/main/resources/data/aprandomizer/aprandomizer/archipelago_location/bacap/` | One registry entry per BACAP location, generated. |
| `apworld/minecraft/` | The modified Minecraft apworld. `data/bacap.json` is generated. |
| `tools/gen_bacap.py` | Generates the three items marked "generated" from a BACAP zip. |

## Installation

You need all three parts. The mod and the apworld must come from the same build, because they share the IDs.

The mod jar (`aprandomizer-*.jar`) and `minecraft.apworld` are attached to each
[release](../../releases). Download both from the same release. Building them yourself is only needed to change the code.

### 1. The apworld

Install `minecraft.apworld` from the release with the Archipelago Launcher ("Install APWorld"). To build it yourself:

```
cd apworld
zip -r minecraft.apworld minecraft -x "*__pycache__*"
```

If a `minecraft.apworld` already sits in your `worlds/` or `custom_worlds/` folder, replace it. A plain folder in
`worlds/` was ignored in testing while an `.apworld` of the same game existed.

### 2. The mod

Take the jar from the release (or build it, see [Building](#building)) and copy it over `mods/Archipelago.jar` in the NeoForge server folder
created by the Minecraft Client (by default `Minecraft AP Server Directory/NeoForge 26.2.0/mods/`).
Leave `Archipelago.jar.version` as it is.

From reading the client code (not tested), the Archipelago Minecraft Client compares that version file with its own
list each time it starts a server. If the upstream version changes, it probably replaces your jar with the official
one, which does not know the BACAP locations. Copy yours back if that happens.

### 3. The datapack

Download the BACAP build for 26.2 from [Modrinth](https://modrinth.com/datapack/blazeandcaves-advancements-pack)
and put the zip in `<world folder>/datapacks/`. The world folder is named `Archipelago-<seed>-P<slot>` and sits next to
the server files. You can create the `datapacks` folder before the first start, or add the zip after it and restart.

Check with `/datapack list` on the server console: the pack must be enabled.

## YAML options

All options go under `Minecraft:`. Options not listed here are unchanged from upstream.

| Option | Default | Effect |
|---|---|---|
| `include_bacap` | `false` | Makes BACAP advancements locations. |
| `bacap_statistics` | `true` | Includes the Statistics tab (long grinds such as walking or minecart distance). |
| `bacap_super_challenges` | `false` | Includes the Super Challenges tab (`All the Items!`, `A Million Blocks Away`, ...) and the `Super Challenges Milestone`. |
| `bacap_excluded` | empty | List of advancement names to remove. A name shared by two advancements ends with its tab, for example `Time to Mine! (bacap)`. |
| `bacap_progression` | `false` | Allows progression items on BACAP locations. See the notes below. |
| `advancement_goal` | `40` | Maximum is now 1245 (138 plus all BACAP locations). |

Example for a short test game:

```yaml
name: Player
game: Minecraft
Minecraft:
  include_bacap: true
  advancement_goal: 5
  required_bosses: none
```

With the defaults and `include_bacap: true`, the pool is 138 vanilla and 1066 BACAP locations.

## Playing a solo game

1. Put the YAML in `Players/` and run `ArchipelagoGenerate`.
2. Start `ArchipelagoServer` on the generated zip.
3. Open the `.apmc` file with the Minecraft Client. It installs and starts the server.
4. Add the BACAP zip to the world's `datapacks` folder and restart the server if needed.
5. Join with Minecraft 26.2, then run `/start`.

If the `.apmc` has no server address, run `/connect <address> <port>` on the server console.

## Notes and limits

- BACAP locations only hold junk and useful items unless `bacap_progression` is on. This keeps the game beatable.
  With `bacap_progression: true` the logic is rough (tab and frame only: non-task advancements need iron) and a softlock is possible.
  Only the generation was tested in that mode.
- The mod does not know the YAML exclusions. An excluded advancement that you complete anyway raises the goal counter
  in the mod, but sends nothing to the server.
- Receiving many items at once is normal when you complete many advancements together. After the threading fix this did
  not crash in testing, but it was not tested with very large batches.
- IDs are the position of the advancement path in alphabetical order, starting at 1000. They are stable for one BACAP
  version. Another BACAP version shifts them and breaks seeds generated before.
- Four advancements in BACAP's `technical` tab (cheat detectors) and the tab roots are not locations.

## Updating or changing the BACAP version

```
python3 -I tools/gen_bacap.py <BACAP zip> <this repo> apworld/minecraft/data
```

Then rebuild the jar and the apworld. The script also holds the `DUPLICATES` list of dropped advancements.

## Building

Releases are built by `.github/workflows/release.yml` when a tag starting with `v` is pushed.
To build locally, the jar needs a JDK 25 toolchain. Gradle downloads it by itself, so any recent JDK can start Gradle.

```
./gradlew build
```

The jar is written to `build/libs/aprandomizer-2.2.1-26.2.jar`.

## Credits and license

- Mod: coehlrich, lexikiq (qixils), Red. Original Forge implementation: KonoTyran. See upstream.
- Apworld: qixils, Seafo, cjmang.
- BlazeandCave's Advancements Pack: BlazeandCave. It is not part of this repository, follow its own terms.

The mod is MIT licensed, as upstream. See `LICENSE`.
