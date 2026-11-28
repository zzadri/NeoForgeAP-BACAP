// UI texts and option texts per language. English option texts come from options.json (Options.py);
// only the French ones are listed here. Advancement names and descriptions stay in English (BACAP has no French pack).

export const LANGS = { en: "English", fr: "Français" };

export const STRINGS = {
  en: {
    title: "Minecraft + BACAP",
    subtitle: "Build the player file (YAML) for the Archipelago Minecraft randomizer with the advancements of BlazeandCave's Advancements Pack.",
    step1: "Choose the options",
    step2: "Download the file",
    step3: "Give it to the host of the game",
    quick: "Quick start",
    preset_vanilla: "Vanilla advancements only",
    preset_bacap: "With BACAP",
    preset_all: "BACAP with Super Challenges",
    preset_test: "Short test game",
    player: "Player",
    name: "Name",
    name_hint: "Slot name used to connect. 16 characters at most.",
    description: "Description",
    description_hint: "Optional, shown to the host.",
    group_Goal: "Goal",
    group_BACAP: "BACAP",
    group_World: "World",
    group_Advancements: "Advancements",
    group_Other: "Other",
    range_hint: "{min} to {max}",
    yaml: "YAML file",
    copy: "Copy",
    copied: "Copied",
    copy_failed: "Copy failed, select the text instead",
    download: "Download",
    reset: "Reset",
    reset_done: "Back to default values",
    fixed_note: "Fixed values only. Weights and random can be written by hand in the file.",
    source: "Source and releases",
    load_error: "Could not load the options: {msg}",
    bacap_off: "Turn on \"Include BACAP advancements\" to edit these options.",
    picker_help: "Click an advancement to remove it from the game. Hover it for its description.",
    picker_filter: "Search all advancements",
    picker_excluded: "{n} removed",
    picker_clear: "Restore all",
    picker_no_challenge: "Remove every challenge",
    picker_back_challenge: "Restore every challenge",
    tab_off_stats: "This tab is already removed by the option \"Include BACAP statistics\".",
    tab_off_super: "This tab is already removed by the option \"Include BACAP Super Challenges\".",
    tab_remove: "Remove this tab",
    tab_restore: "Restore this tab",
    no_results: "No advancement found.",
    legend_task: "Task",
    legend_goal: "Goal",
    legend_challenge: "Challenge",
    legend_removed: "Removed",
    tile_removed: "removed",
    tile_kept: "kept",
  },
  fr: {
    title: "Minecraft + BACAP",
    subtitle: "Construit le fichier joueur (YAML) du randomizer Minecraft d'Archipelago avec les advancements de BlazeandCave's Advancements Pack.",
    step1: "Choisir les options",
    step2: "Télécharger le fichier",
    step3: "Le donner à l'hôte de la partie",
    quick: "Départ rapide",
    preset_vanilla: "Advancements vanilla seulement",
    preset_bacap: "Avec BACAP",
    preset_all: "BACAP avec Super Challenges",
    preset_test: "Courte partie de test",
    player: "Joueur",
    name: "Nom",
    name_hint: "Nom du slot utilisé pour se connecter. 16 caractères au maximum.",
    description: "Description",
    description_hint: "Facultative, visible par l'hôte.",
    group_Goal: "Objectif",
    group_BACAP: "BACAP",
    group_World: "Monde",
    group_Advancements: "Advancements",
    group_Other: "Autres",
    range_hint: "de {min} à {max}",
    yaml: "Fichier YAML",
    copy: "Copier",
    copied: "Copié",
    copy_failed: "Copie impossible, sélectionner le texte à la place",
    download: "Télécharger",
    reset: "Réinitialiser",
    reset_done: "Retour aux valeurs par défaut",
    fixed_note: "Valeurs fixes uniquement. Les poids et random s'écrivent à la main dans le fichier.",
    source: "Code source et releases",
    load_error: "Impossible de charger les options : {msg}",
    bacap_off: "Activer « Inclure les advancements BACAP » pour modifier ces options.",
    picker_help: "Cliquer sur un advancement pour le retirer de la partie. Le survol affiche sa description.",
    picker_filter: "Chercher un advancement",
    picker_excluded: "{n} retiré(s)",
    picker_clear: "Tout remettre",
    picker_no_challenge: "Retirer tous les challenges",
    picker_back_challenge: "Remettre tous les challenges",
    tab_off_stats: "Cet onglet est déjà retiré par l'option « Inclure les statistiques BACAP ».",
    tab_off_super: "Cet onglet est déjà retiré par l'option « Inclure les Super Challenges BACAP ».",
    tab_remove: "Retirer cet onglet",
    tab_restore: "Remettre cet onglet",
    no_results: "Aucun advancement trouvé.",
    legend_task: "Tâche",
    legend_goal: "Objectif",
    legend_challenge: "Challenge",
    legend_removed: "Retiré",
    tile_removed: "retiré",
    tile_kept: "conservé",
  },
};

export const OPTION_FR = {
  advancement_goal: ["Objectif d'advancements", "Nombre d'advancements à obtenir pour faire apparaître les boss."],
  egg_shards_required: ["Éclats d'œuf requis", "Nombre d'éclats d'œuf de dragon à collecter pour faire apparaître les boss."],
  egg_shards_available: ["Éclats d'œuf disponibles", "Nombre d'éclats d'œuf de dragon disponibles à collecter."],
  required_bosses: ["Boss requis", "Boss à vaincre pour terminer la partie."],
  shuffle_structures: ["Mélanger les structures", "Mélange les villages, avant-postes, forteresses, bastions et cités de l'End."],
  structure_compasses: ["Boussoles de structures", "Ajoute au pool d'items des boussoles qui indiquent la structure la plus proche."],
  combat_difficulty: ["Difficulté de combat", "Modifie le niveau d'items requis logiquement pour explorer les zones dangereuses et combattre les boss."],
  include_hard_advancements: ["Inclure les advancements difficiles", "Active certains advancements qui dépendent du hasard ou sont fastidieux."],
  include_unreasonable_advancements: ["Inclure les advancements déraisonnables", "Active les advancements extrêmement difficiles « How Did We Get Here? » et « Adventuring Time »."],
  include_postgame_advancements: ["Inclure les advancements de fin de partie", "Active les advancements qui demandent de faire apparaître et de vaincre les boss requis."],
  include_bacap: ["Inclure les advancements BACAP", "Les advancements de BlazeandCave's Advancements Pack deviennent des locations. Le datapack doit être installé sur le serveur."],
  bacap_super_challenges: ["Inclure les Super Challenges BACAP", "Inclut l'onglet « Super Challenges » (All the Items!, A Million Blocks Away...), extrêmement long ou presque impossible. Désactivé par défaut."],
  bacap_statistics: ["Inclure les statistiques BACAP", "Inclut l'onglet « Statistics », surtout de longs grinds (marcher 1000 km...). Peut être désactivé."],
  bacap_excluded: ["Advancements BACAP retirés", ""],
  bacap_progression: ["Items de progression sur BACAP", "Autorise des items de progression sur les locations BACAP. La logique est approximative (onglet et type seulement), donc un item nécessaire peut se trouver derrière un advancement difficile."],
  bee_traps: ["Pourcentage de pièges à abeilles", "Remplace un pourcentage des items inutiles par des pièges à abeilles, qui font apparaître plusieurs abeilles en colère autour de chaque joueur à la réception."],
  send_defeated_mobs: ["Envoyer les mobs vaincus", "Envoie les mobs tués aux autres mondes Minecraft qui ont cette option activée."],
  immediate_respawn: ["Réapparition immédiate", "Choisit de réapparaître tout de suite à la mort, ou d'afficher l'écran de fin de partie."],
  death_link: ["Death Link", "Quand un joueur avec Death Link meurt, tous les autres joueurs qui l'ont activé meurent aussi."],
};

export const CHOICE_FR = {
  required_bosses: { none: "Aucun", ender_dragon: "Dragon de l'Ender", wither: "Wither", both: "Les deux" },
  combat_difficulty: { easy: "Facile", normal: "Normal", hard: "Difficile" },
};

export function makeT(lang) {
  const dict = STRINGS[lang] || STRINGS.en;
  return (key, vars = {}) =>
    (dict[key] ?? STRINGS.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
}

// Label and help of an option in the given language, English coming from options.json.
export function optionText(lang, o) {
  const fr = lang === "fr" ? OPTION_FR[o.key] : null;
  return { label: fr ? fr[0] : o.label, doc: fr ? fr[1] : o.doc };
}

export function choiceLabel(lang, o, c) {
  return (lang === "fr" && CHOICE_FR[o.key]?.[c]) || c.replace(/_/g, " ");
}
