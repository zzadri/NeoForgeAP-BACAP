# Archipelago Minecraft + BlazeandCave's Advancements Pack

[Français](README.fr.md)

Fork of [qixils/NeoForgeAP](https://github.com/qixils/NeoForgeAP), the Archipelago Minecraft mod. The advancements of
[BlazeandCave's Advancements Pack](https://modrinth.com/datapack/blazeandcaves-advancements-pack) (BACAP) become
Archipelago locations, next to the vanilla ones.

Branch `bacap` is based on upstream `mc/26.2`.

Tested with Minecraft 26.2, NeoForge 26.2.0.95, Archipelago 0.6.8 and BACAP 1.21 (the Modrinth build for 26.2).
Played solo only. Multi-player games and the BACAP progression mode were not played.

## Changes compared to upstream

- 1107 BACAP advancements are locations, with IDs starting at 1000. Vanilla and mod locations (IDs 1 to 138) are unchanged.
- New YAML options include or drop BACAP, its Statistics tab, its Super Challenges tab, or single advancements.
- 11 BACAP advancements are dropped because the mod already has one with the same trigger (for example `Getting Wood`).
  Both gave a check for the same action.
- AP events used to be handled on the websocket thread, which awarded advancements outside the server thread. With BACAP's
  reward functions this crashed the server (`ConcurrentModificationException`). The handlers now run on the server thread.
- `/start` sets the food bar to 18 instead of 20. A full bar at spawn granted a BACAP advancement immediately.
- `/start` unlocks the 12 BACAP tab roots (`blazeandcave:<tab>/root`), so every BACAP tab is visible from the start.
  Vanilla roots are left alone because they are locations.

The BACAP datapack is not included and is not modified.

## Installation

Each [release](../../releases) contains the two files that must be used together, because they share the location IDs:

- `minecraft.apworld`
- `aprandomizer-<version>.jar`

**Apworld.** Installed from the Archipelago Launcher with "Install APWorld". A `minecraft.apworld` already present in
`worlds/` or `custom_worlds/` has to be replaced. A plain `minecraft` folder in `worlds/` was ignored in testing while an
`.apworld` of the same game existed.

**Mod.** The jar replaces `mods/Archipelago.jar` in the NeoForge server folder created by the Minecraft Client
(by default `Minecraft AP Server Directory/NeoForge 26.2.0/mods/`). `Archipelago.jar.version` stays as it is.
From reading the client code (not tested), the Minecraft Client compares that version file with its own list each time a
server starts. If the upstream version changes, it probably replaces the jar with the official one, which does not know
the BACAP locations.

**Datapack.** The BACAP build for 26.2, downloaded from
[Modrinth](https://modrinth.com/datapack/blazeandcaves-advancements-pack), goes in `<world folder>/datapacks/`. The world
folder is named `Archipelago-<seed>-P<slot>` and sits next to the server files. The `datapacks` folder can be created
before the first start, or the zip added afterwards followed by a restart. `/datapack list` on the server console shows
whether the pack is enabled.

Building from source: [docs/building.md](docs/building.md).

## YAML options

The [options page](https://zzadri.github.io/NeoForgeAP-BACAP/) builds the YAML file.

All options go under `Minecraft:`. Options not listed here are unchanged from upstream.

| Option | Default | Effect |
|---|---|---|
| `include_bacap` | `false` | Makes BACAP advancements locations. |
| `bacap_statistics` | `true` | Includes the Statistics tab (long grinds such as walking or minecart distance). |
| `bacap_super_challenges` | `false` | Includes the Super Challenges tab (`All the Items!`, `A Million Blocks Away`, ...) and the `Super Challenges Milestone`. |
| `bacap_excluded` | empty | Advancement names to remove. A name shared by two advancements ends with its tab, for example `Over-Overkill (enchanting)`. |
| `bacap_progression` | `false` | Allows progression items on BACAP locations. The logic is rough (tab and frame only) and a softlock is possible. Only generation was tested. |
| `advancement_goal` | `40` | The maximum is now 1245 (138 plus all BACAP locations). |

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

## Credits and license

- Mod: coehlrich, lexikiq (qixils), Red. Original Forge implementation: KonoTyran. See upstream.
- Apworld: qixils, Seafo, cjmang.
- BlazeandCave's Advancements Pack: BlazeandCave. It is not part of this repository and follows its own terms.

The mod is MIT licensed, as upstream. See `LICENSE`.
