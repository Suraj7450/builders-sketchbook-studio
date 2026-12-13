// Categorized & Stacked Reference Gallery (Official Supercell Fan Kit + Curated ArtStation Study Links)
// Fan Kit images are displayed unmodified for visual study only and are NEVER sent to AI image generators.

export const REFERENCE_CATEGORIES = [
 { id: 'all', label: 'All' },
 { id: 'heroes', label: 'Heroes & Skins' },
 { id: 'troops', label: 'Troops' },
 { id: 'buildings', label: 'Buildings & Defenses' },
 { id: 'spells', label: 'Spells & Equipment' }
];

export const REFERENCE_STACKS = [
 // Heroes & Skins
 {
  id: 'barbarian-king',
  category: 'heroes',
  name: 'Barbarian King',
  studyNote: 'Broad upper-torso silhouette, oversized gauntlets/crown, warm gold & leather trim.',
  items: [
   { src: 'coc-render-home-village-hero-barbarian-king.png', label: '3D Hero Render' }
  ]
 },
 {
  id: 'archer-queen',
  category: 'heroes',
  name: 'Archer Queen',
  studyNote: 'Compact royal cape, crisp X-Bow prop silhouette, clean facial planes & crown accent.',
  items: [
   { src: 'coc-render-queen.png', label: '3D Hero Render' },
   { src: 'coc-ref-queen.png', label: 'Hero Icon' },
   { src: 'coc-ref-queen-arrow.png', label: 'Giant Arrow Equipment' }
  ]
 },
 {
  id: 'grand-warden',
  category: 'heroes',
  name: 'Grand Warden & Skins',
  studyNote: 'Flowing matte cape planes, glowing staff focal point, seasonal Winter Warden costume swap.',
  items: [
   { src: 'coc-render-warden.png', label: '3D Hero Render' },
   { src: 'coc-ref-warden.png', label: 'Hero Icon' },
   { src: 'coc-ref-winter-warden.png', label: 'Winter Warden Skin' }
  ]
 },
 {
  id: 'royal-champion',
  category: 'heroes',
  name: 'Royal Champion',
  studyNote: 'High-contrast shield & spear silhouette, agile forward stance, distinct cyan/gold armor.',
  items: [
   { src: 'coc-render-home-village-hero-royal-champion.png', label: '3D Hero Render' },
   { src: 'coc-ref-shield.png', label: 'Seeking Shield Equipment' }
  ]
 },
 {
  id: 'minion-prince',
  category: 'heroes',
  name: 'Minion Prince',
  studyNote: 'Dark-elixir slate skin, chunky horns, wing silhouette separation.',
  items: [
   { src: 'coc-render-home-village-hero-minion-prince.png', label: '3D Hero Render' }
  ]
 },
 {
  id: 'dragon-duke',
  category: 'heroes',
  name: 'Dragon Duke & Skin',
  studyNote: 'Scaled armor plates, chunky draconic silhouette, Grouch Duke seasonal variant.',
  items: [
   { src: 'coc-render-home-village-hero-dragon-duke.png', label: '3D Hero Render' },
   { src: 'coc-render-home-village-hero-skin-grouch-duke.png', label: 'Grouch Duke Skin' }
  ]
 },
 {
  id: 'builder-heroes',
  category: 'heroes',
  name: 'Builder Base Machines',
  studyNote: 'Riveted iron plates, warm timber/brass accents, readable mechanical joints.',
  items: [
   { src: 'coc-render-builder-base-hero-battle-machine.png', label: 'Battle Machine' },
   { src: 'coc-render-builder-base-hero-battle-copter.png', label: 'Battle Copter' }
  ]
 },

 // Troops
 {
  id: 'barbarian',
  category: 'troops',
  name: 'Barbarian',
  studyNote: 'Iconic 1:4.5 proportions, tousled blonde hair, handlebar mustache, chunky broadsword.',
  items: [
   { src: 'coc-render-home-village-troop-barbarian.png', label: '3D Troop Render' }
  ]
 },
 {
  id: 'archer',
  category: 'troops',
  name: 'Archer & Sneaky Archer',
  studyNote: 'Emerald cloak, pink hair accent, clear bow-draw silhouette.',
  items: [
   { src: 'coc-render-home-village-troop-archer.png', label: 'Home Village Archer' },
   { src: 'coc-render-sneaky-archer.png', label: 'Sneaky Archer 3D' },
   { src: 'coc-ref-sneaky-archer.png', label: 'Sneaky Archer Icon' }
  ]
 },
 {
  id: 'wizard',
  category: 'troops',
  name: 'Wizard',
  studyNote: 'Hooded silhouette casting rim-lit fireballs, expressive brows, cobalt robe folds.',
  items: [
   { src: 'coc-render-home-village-troop-wizard.png', label: '3D Troop Render' }
  ]
 },
 {
  id: 'goblin',
  category: 'troops',
  name: 'Goblin',
  studyNote: 'Exaggerated ears & hands, hunched forward rush pose, oversized loot sack.',
  items: [
   { src: 'coc-render-home-village-troop-goblin.png', label: '3D Troop Render' }
  ]
 },
 {
  id: 'dragon',
  category: 'troops',
  name: 'Dragon & Squad',
  studyNote: 'Broad wing planes, beveled horns, glowing ember belly & eyes.',
  items: [
   { src: 'coc-render-dragon.png', label: '3D Dragon Render' },
   { src: 'coc-ref-dragon.png', label: 'Dragon Icon' },
   { src: 'coc-ref-dragons-squad.png', label: 'Dragons Squad' }
  ]
 },
 {
  id: 'root-rider',
  category: 'troops',
  name: 'Root Rider',
  studyNote: 'Organic twisting wood creature paired with compact armored rider.',
  items: [
   { src: 'coc-render-root.png', label: '3D Troop Render' },
   { src: 'coc-ref-root.png', label: 'Root Rider Icon' }
  ]
 },

 // Buildings & Defenses
 {
  id: 'merged-defenses',
  category: 'buildings',
  name: 'Merged Defenses',
  studyNote: '35° isometric tile footprint, tiered stone & brass barrels, unmistakable top silhouette.',
  items: [
   { src: 'coc-ref-ricochet.png', label: 'Ricochet Cannon' },
   { src: 'coc-ref-multi-archer.png', label: 'Multi-Archer Tower' }
  ]
 },
 {
  id: 'air-defenses',
  category: 'buildings',
  name: 'Air & Trap Defenses',
  studyNote: 'Oversized rocket/firework props, chunky timber crates, clear threat read from above.',
  items: [
   { src: 'coc-ref-air-defense.png', label: 'Air Defense' },
   { src: 'coc-ref-firecracker.png', label: 'Firecracker Tower' },
   { src: 'coc-render-home-village-building-spiky-tower.png', label: 'Spiky Tower' },
   { src: 'coc-render-home-village-trap-air-bomb.png', label: 'Air Bomb Trap' }
  ]
 },
 {
  id: 'village-buildings',
  category: 'buildings',
  name: 'Village Utility Buildings',
  studyNote: 'Warm stone masonry, wooden beams, glowing elixir/forge focal props.',
  items: [
   { src: 'coc-ref-blacksmith.png', label: 'Blacksmith' },
   { src: 'coc-ref-lab.png', label: 'Laboratory' },
   { src: 'coc-render-home-village-building-gold-mine.png', label: 'Gold Mine' }
  ]
 },

 // Spells & Equipment
 {
  id: 'spells',
  category: 'spells',
  name: 'Spells',
  studyNote: 'Thick beveled glass vials, bright colored liquid cores, crisp white specular highlights.',
  items: [
   { src: 'coc-ref-rage.png', label: 'Rage Spell' },
   { src: 'coc-ref-freeze.png', label: 'Freeze Spell' },
   { src: 'coc-render-home-village-spell-heroic-spell.png', label: 'Heroic Spell' }
  ]
 },
 {
  id: 'equipment-events',
  category: 'spells',
  name: 'Equipment & Event Items',
  studyNote: 'Readable inventory-scale silhouettes with one dominant metallic or arcane focal point.',
  items: [
   { src: 'coc-render-home-village-hero-equipment-blizzard-axe.png', label: 'Blizzard Axe' },
   { src: 'coc-ref-craft.png', label: 'Event Crafting Ticket' }
  ]
 }
];

export const ARTSTATION_STUDIES = [
 {
  category: 'Ocellus Studio Breakdowns',
  title: 'Ocellus × Clash of Clans 3D LookDev',
  desc: 'Official studio 3D sculpts, Substance Painter materials, and lighting breakdowns for Clash skins & troops.',
  url: 'https://www.artstation.com/search?sort_by=relevance&query=Ocellus%20Clash%20of%20Clans'
 },
 {
  category: 'Heroes & Skins',
  title: 'Clash of Clans Hero & Skin Sculpting',
  desc: 'ZBrush blockouts, topology, facial expressions, and three-point rim lighting studies.',
  url: 'https://www.artstation.com/search?sort_by=relevance&query=Clash%20of%20Clans%20skin%203D'
 },
 {
  category: 'Buildings & Defenses',
  title: 'Stylized Village Buildings & Props',
  desc: 'Isometric 3D buildings, chunky beveled stone, hand-painted wood, and stylized metal.',
  url: 'https://www.artstation.com/search?sort_by=relevance&query=Clash%20of%20Clans%20building%203D'
 },
 {
  category: 'Official Fan Kit',
  title: 'Supercell Official Clash of Clans Fan Kit',
  desc: 'Browse the full unmodified official asset library directly on Supercell’s Fan Kit portal.',
  url: 'https://fankit.supercell.com/d/vkEdmkUCngKw/game-assets'
 }
];
