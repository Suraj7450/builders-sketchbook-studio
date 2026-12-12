// Names and versioned references only; no imported game files or unverified upgrade stats.
import {gameItems,officialLink} from './engine.mjs';
export const fanKit='https://fankit.supercell.com/d/vkEdmkUCngKw/game-assets';
const notes='https://supercell.com/en/games/clashofclans/blog/release-notes/';
const news='https://supercell.com/en/games/clashofclans/blog/news/';
const help='https://support.supercell.com/clash-of-clans/en/articles/';
const H='Home Village', B='Builder Base', C='Clan Capital';
const titans=notes+'the-clash-of-titans-update-is-rolling-out/';
const roster=help+'about-heroes-pets-9.html', bb=help+'builder-base-heroes-troops.html';
const capital=notes+'clancapital-releasenotes/', mines=notes+'october-update-full-patch-notes-2/';
const winter=news+'the-winter-hunt-has-begun/', chest=help+'chest-drop-chances.html';
const equip=help+'hero-equipment-ore-5.html', magic=help+'magic-items-and-the-trader-2.html';
const slug=s=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const items=[];
function add(category,village,stat,url,names,conceptCategory=category){
 if(!officialLink(url)) throw new Error('Unverified catalog source domain');
 for(const record of names.split('|')){
  const [name,description]=record.trim().split('~');
  if(name) items.push({id:slug(village)+'-'+slug(category)+'-'+slug(name),name,category,village,stat,note:description||'',url,conceptCategory});
 }
}
add('Troop',H,'Elixir troop',titans,'Barbarian|Archer|Giant|Goblin|Wall Breaker|Balloon|Wizard|Healer|Dragon|P.E.K.K.A|Baby Dragon|Miner|Electro Dragon|Yeti|Dragon Rider|Electro Titan|Root Rider|Thrower|Meteor Golem');
add('Troop',H,'Dark Elixir troop',titans,'Minion|Hog Rider|Valkyrie|Golem|Witch|Lava Hound|Bowler|Headhunter|Druid|Ruin Witch');
add('Troop',H,'Dark Elixir troop',notes+'patch-notes-june-2023-2/','Ice Golem|Apprentice Warden');
add('Super troop',H,'Super troop',titans,'Super Barbarian|Super Archer|Super Giant|Sneaky Goblin|Super Wall Breaker|Rocket Balloon|Super Wizard|Super Dragon|Inferno Dragon|Super Miner|Super Yeti|Super Minion|Super Hog Rider|Super Valkyrie|Super Witch|Ice Hound|Super Bowler','Troop');
add('Troop',B,'Builder Base troop',bb,'Raged Barbarian|Sneaky Archer|Boxer Giant|Beta Minion|Bomber|Baby Dragon|Cannon Cart|Night Witch|Drop Ship|Power P.E.K.K.A|Hog Glider|Electrofire Wizard');
add('Troop',C,'Capital raid troop',capital,'Sneaky Archer|Battle Ram|Super Giant|Super Barbarian|Minion|Super Wizard|Rocket Balloon|Flying Fortress|Raid Cart|Super P.E.K.K.A|Super Dragon|Hog Raider|Mountain Golem');
add('Troop',C,'Capital raid troop',mines,'Mega Sparky|Super Miner');
add('Troop',C,'Capital raid troop',notes+'december-update-2022/','Inferno Dragon');
add('Spell',H,'Home Village spell',titans,'Lightning Spell|Healing Spell|Rage Spell|Freeze Spell|Totem Spell|Poison Spell|Haste Spell|Bat Spell|Heroic Spell~Boosts troops in an area. Check the release notes for affected units.');
add('Spell',H,'Home Village spell',notes+'full-release-notes-2/','Invisibility Spell|Recall Spell');
add('Spell',H,'Home Village spell',notes+'february-2024-update-patch-notes/','Overgrowth Spell');
add('Spell',H,'Home Village spell',notes+'the-february-update-has-escaped/','Revive Spell');
add('Spell',H,'Home Village spell',notes+'the-anime-fury-update-is-here/','Angry Spell');
add('Spell',C,'Capital raid spell',capital,'Heal Spell|Jump Spell|Lightning Spell|Frost Spell|Rage Spell');
add('Spell',C,'Capital raid spell',notes+'december-update-2022/','Graveyard Spell');
add('Spell',C,'Capital raid spell',mines,'Endless Haste');
add('Hero',H,'Hero Hall roster',roster,'Barbarian King~Town Hall 4 · Hero Hall 1.|Archer Queen~Town Hall 8 · Hero Hall 2.|Minion Prince~Town Hall 9 · Hero Hall 3.|Grand Warden~Town Hall 11 · Hero Hall 5.|Royal Champion~Town Hall 13 · Hero Hall 7.|Dragon Duke~Town Hall 15 · Hero Hall 9.');
add('Hero',B,'Builder Base hero',bb,'Battle Machine~Electric Hammer ability.|Battle Copter~Bomb Rush ability.');
add('Hero pet',H,'Pet House roster',roster,'L.A.S.S.I~Pet House level 1.|Electro Owl~Pet House level 2.|Mighty Yak~Pet House level 3.|Unicorn~Pet House level 4.|Frosty~Pet House level 5.|Diggy~Pet House level 6.|Poison Lizard~Pet House level 7.|Phoenix~Pet House level 8.|Spirit Fox~Pet House level 9.|Angry Jelly~Pet House level 10.|Sneezy~Pet House level 11.|Greedy Raven~Pet House level 12.','Hero');
add('Guardian',H,'Village defense companion',help+'guardians-2.html','Smasher|Longshot','Hero');
add('Siege machine',H,'Workshop roster',help+'siege-machines-3.html','Wall Wrecker|Battle Blimp|Stone Slammer|Siege Barracks|Log Launcher|Flame Flinger|Battle Drill|Troop Launcher|Sky Wagon','Troop');
add('Squad',H,'Preset army group',help+'squads.html','Barch Squad~Town Hall 8.|Giant Wizard Squad~Town Hall 9.|Wall Breaker Squad~Town Hall 10.|Minion Squad~Town Hall 11.|Balloon Squad~Town Hall 12.|Golem Witch Squad~Town Hall 13.|Hog Rider Squad~Town Hall 14.|Miner Squad~Town Hall 15.|Healer Squad~Town Hall 16.|P.E.K.K.A Titan Squad~Town Hall 17.|Dragons Squad~Town Hall 18.|Baby Dragon Squad~Town Hall 19.','Game mode');
add('Merged defense',H,'Merged defense',titans,'Ricochet Cannon|Multi-Archer Tower|Firecracker Tower|Multi-Gear Tower');
add('Building',H,'Village building',titans,'Town Hall|Clan Castle|Laboratory|Hero Hall|Gold Storage|Elixir Storage|Dark Elixir Storage|Gold Mine|Elixir Collector|Dark Elixir Drill|Air Defense|Hidden Tesla|X-Bow|Builder’s Hut|Spiky Tower|Guardian Shrine|Walls');
add('Building',H,'Hero Equipment workshop',equip,'Blacksmith');
add('Building',H,'Army workshop',help+'siege-machines-3.html','Workshop');
add('Building',H,'Pet upgrades',roster,'Pet House');
add('Building',B,'Builder Base building',notes+'full-patch-notes-bb2/','Builder Hall|B.O.B Control|Star Laboratory|Builder Barracks|Clock Tower|Gem Mine|Healing Hut|O.T.T.O’s Outpost|Reinforcement Camp|Army Camp|Gold Mine|Elixir Collector|Gold Storage|Elixir Storage|Walls|Cannon|Double Cannon|Archer Tower|Hidden Tesla|Firecrackers|Crusher|Guard Post|Air Bombs|Multi Mortar|Roaster|Giant Cannon|Mega Tesla|Lava Launcher|X-Bow');
add('Trap',B,'Builder Base trap',notes+'full-patch-notes-bb2/','Mine|Mega Mine|Push Trap|Spring Trap','Building');
add('Troop',C,'Capital raid troop',capital,'Skeleton Barrel');
add('Temporary troop',H,'Cosmic Curse · event unit',news+'cosmic-curse-portal-panic-teleports-in/','Totem Thrower','Troop');
add('Temporary troop',H,'September event unit',help+'whats-new-september-2026.html','Yeti Undertaker','Troop');
add('Building',C,'Capital district',capital,'Capital Peak|Barbarian Camp|Wizard Valley|Balloon Lagoon|Builder’s Workshop|Dragon Cliffs|Golem Quarry');
add('Building',C,'Capital raid defense',capital,'Cannon|Air Defense|Super Giant Post|Super Dragon Post|Siege Cart Post|Super Wizard Tower|Rocket Artillery|Inferno Tower|Giant Cannon|Mega Tesla|Bomb Tower|Multi Mortar|Air Bombs|Crusher|Blast Bow|Multi Cannon|Rapid Rockets|Spear Thrower|Capital Hall');
add('Building',C,'Capital district or defense',mines,'Goblin Mines|Goblin Thrower');
add('Building',C,'Capital district or defense',notes+'december-update-2022/','Skeleton Park|Reflector|Mini-Minion Hive');
add('Trap',H,'Village trap',titans,'Air Bomb|Skeleton Trap|Spring Trap','Building');
add('Trap',C,'Capital raid trap',capital,'Zap Trap|Log Trap|Mine|Mega Mine','Building');
add('Trap',C,'Capital raid trap',mines,'Spear Trap','Building');
add('Hero equipment',H,'Hero Journey: Barbarian King',roster,'Giant Gauntlet|Spiky Ball|Snake Bracelet|Stick Horse');
add('Hero equipment',H,'Hero Journey: Archer Queen',roster,'Frozen Arrow|Magic Mirror|Action Figure');
add('Hero equipment',H,'Hero Journey: Minion Prince',roster,'Dark Crown|Meteor Staff');
add('Hero equipment',H,'Hero Journey: Grand Warden',roster,'Fireball|Lavaloon Puppet|Heroic Torch');
add('Hero equipment',H,'Hero Journey: Royal Champion',roster,'Rocket Spear|Electro Boots|Frost Flake');
add('Hero equipment',H,'Dragon Duke equipment',roster,'Rocket Backpack');
add('Hero equipment',H,'Dragon Duke equipment',notes+'the-anime-fury-update-is-here/','Flame Blower');
add('Hero equipment',H,'Common equipment',notes+'full-patch-notes-th16/','Barbarian Puppet|Rage Vial|Earthquake Boots|Vampstache|Archer Puppet|Invisibility Vial|Giant Arrow|Healer Puppet|Eternal Tome|Life Gem|Healing Tome|Rage Gem|Royal Gem|Seeking Shield');
add('Hero equipment',H,'Legendary · Barbarian King',news+'fire-up-the-forge-its-time-for-the-craft-event/','Blizzard Axe');
add('Resource',H,'Home Village resources',titans,'Gold|Elixir|Dark Elixir','Decoration');
add('Resource',H,'Hero Equipment upgrades',equip,'Shiny Ore|Glowy Ore|Starry Ore','Hero equipment');
add('Resource',B,'Builder Base resources',magic,'Builder Gold|Builder Elixir','Decoration');
add('Resource',C,'Capital contributions',capital,'Capital Gold','Decoration');
add('Magic item',H,'Potion',magic,'Resource Potion|Builder Potion|Research Potion|Super Potion|Power Potion|Hero Potion|Pet Potion','Game mode');
add('Magic item',H,'Book',magic,'Book of Building|Book of Everything|Book of Heroes|Book of Spells|Book of Fighting','Game mode');
add('Magic item',H,'Rune',magic,'Rune of Gold|Rune of Elixir|Rune of Dark Elixir','Game mode');
add('Magic item',B,'Rune',magic,'Rune of Builder Gold|Rune of Builder Elixir','Game mode');
add('Magic item',H,'Hammer or consumable',magic,'Hammer of Buildings|Hammer of Fighting|Hammer of Spells|Hammer of Heroes|Shovel of Obstacles|Wall Ring','Game mode');
add('Magic item',B,'Builder Base consumable',chest,'Builder Star Jar|Clock Tower Potion','Game mode');
add('Magic snack',H,'Temporary boost',chest,'Builder Bite|Study Soup|Loot Cart Lolly|Power Pancakes|Battle Bake|Clan Castle Cake|Clan Castle Slice|Star Bonus Snack|Mighty Morsel','Game mode');
add('Hero skin',H,'Winter Hunt cosmetic',winter,'Grouch Duke|Wolf King|Jingle Prince|Wild Champion|Dark Wood Queen|Winter Warden');
add('Event',H,'December 2026',winter,'Craft Event|Battle Options|Controllable Hunt Challenge|December Clan Games|December Clan War League');
add('Decoration',H,'Winter Hunt cosmetic',winter,'Clashmas Tree');
add('Scenery',H,'Winter Hunt cosmetic',winter,'The Winter Hunt Scenery','Decoration');
add('Game mode',C,'Capital raid activity',capital,'Raid Weekend|District Friendly Challenge');
add('Game mode',H,'Home Village activity',titans,'Ranked Battles|Friendly Challenges');
add('Temporary troop',H,'Winter Hunt · limited availability',winter,'Frost Yeti|Mega C.O.O.K.I.E','Troop');


add('Troop',H,'Dark Elixir troop',notes+'welcome-to-clash-anytime-update/','Furnace');
add('Spell',H,'Home Village spell',notes+'full-patch-notes-th16/','Jump Spell|Clone Spell|Earthquake Spell|Skeleton Spell');
add('Hero equipment',H,'Royal Champion · Common',notes+'full-patch-notes-th16/','Hog Rider Puppet|Haste Vial');
add('Magic snack',H,'Temporary boost',titans,'Star Bonus Snack','Game mode');
add("Decoration",H,"Chest reward pool",chest,"Pirate Flag|Anniversary Fountain|A Piece of Birthday Cake|Storied Statue|Logmas Tree|Flowing Fountain|Fiery Figure|Wizard Statue|Goblin King Tribute|Eternal Flame|Clashmas Sleigh|Decorated Dragon Statue|Books of Clash|Goblin Dragon Statue|Sour Elixir Cauldron|World Finals 23 Statue|Cozy Clam|Hog Pen|Duck Bath|Gingerbread Bakery|Jingle Bell|Dragon Pinata|Goblin Explorer|Baby Ptah|Crown Sword|Surprising Squad|Celebration Cup|Mighty Statue|Mighty Hero Statue|Archer Queen Statue|Ancient Barbarian Statue|Haaland Statue|Football Camp|Cowboy Skeleton|Wizard Vendor|Hydra Headstone|Rocking Reindeer|Gift Bag|Snake Shrine|Rumbling Goblins|Looter Wagon|Justice Crown|Party Bench|Boom Box|Electro Skull|Smoky Stove|Meteor Observer|Handsome Scroll");
add("Decoration",C,"Capital house cosmetic \u00b7 chest pool",chest,"Roof Brown Tent|Roof Red Tent|Roof Yellow Tent|Roof Blue Tent|Roof Blue Cross|Roof Green Cross|Roof Red Cross|Roof Orange Castle|Roof Blue Castle|Roof Black Castle|Roof Red Castle|Roof Yellow Castle|Roof Red Pagoda|Roof Blue Pagoda|Roof Black Pagoda|Roof Green Pagoda|Roof White Pagoda|Roof Stone|Roof Grass (Type 1)|Roof Grass (Type 2)|Roof White Windmill|Roof Blue Windmill|Roof Orange Windmill|Roof Red Windmill|Roof Green Windmill|Roof Winter|Roof Igloo|Roof Clashmas 2022|Walls Dark Stone|Walls Stilt|Walls Grass|Walls Winter|Walls Igloo|Walls Clashmas 2022|Walls Dark Days|Floor Checkered|Floor Snow|Floor Grass|Floor White Fence|Floor Gold|Floor Clashmas 2022|Floor Sports Track|Floor Dark Days|Deco Tree|Deco Clashmas 2022|Deco Candy Cane|Deco Snowman|Deco Flamingo|Deco Stone|Deco Torch");
add("Hero skin",H,"Chest reward pool",chest,"Gladiator King|P.E.K.K.A King|Skeleton King|Jolly King|Primal King|Clockwork King|Party King|Pirate King|Rogue King|Jungle King|Golem King|Shadow King|Clash Fest King|Beast King|Dark Ages King|Goblin King|King of the North|Clash Games King|Judgement King|Combat King|Gladiator Queen|Valkyrie Queen|Autumn Queen|Ice Queen|Primal Queen|Clockwork Queen|Pirate Queen|Rogue Queen|Jungle Queen|Party Queen|Shadow Queen|Miner Queen|Summer Queen|Spooky Queen|Jolly Queen|Goblin Queen|Chess Queen|Space Queen|Dark Minion Queen|Puppet Queen|Kyudo Queen|Party Warden|Primal Warden|Clockwork Warden|Gladiator Warden|Pirate Warden|Warden of the North|Jungle Warden|Warden Master|Jolly Warden|Warrior Warden|Summer Warden|Dark Ages Warden|Future Warden|Gingerbread Warden|Egypt Warden|Wild West Warden|Snake Warden|Winter Champion|Rogue Champion|Gladiator Champion|Shadow Champion|Party Champion|Pirate Champion|Warrior Champion|Ghost Champion|Champions’ Champion|Dragon Champion|Football Champion|Anime Champion|Ice Champion|Armored Machine");
const officialRenders={
  "home-village-hero-dragon-duke": "coc-render-home-village-hero-dragon-duke.png",
  "queen": "coc-render-queen.png",
  "warden": "coc-render-warden.png",
  "home-village-hero-minion-prince": "coc-render-home-village-hero-minion-prince.png",
  "home-village-hero-royal-champion": "coc-render-home-village-hero-royal-champion.png",
  "home-village-hero-barbarian-king": "coc-render-home-village-hero-barbarian-king.png",
  "builder-base-hero-battle-machine": "coc-render-builder-base-hero-battle-machine.png",
  "builder-base-hero-battle-copter": "coc-render-builder-base-hero-battle-copter.png",
  "root": "coc-render-root.png",
  "home-village-spell-heroic-spell": "coc-render-home-village-spell-heroic-spell.png",
  "home-village-troop-barbarian": "coc-render-home-village-troop-barbarian.png",
  "home-village-troop-archer": "coc-render-home-village-troop-archer.png",
  "home-village-troop-goblin": "coc-render-home-village-troop-goblin.png",
  "dragon": "coc-render-dragon.png",
  "home-village-troop-wizard": "coc-render-home-village-troop-wizard.png",
  "sneaky-archer": "coc-render-sneaky-archer.png",
  "home-village-hero-skin-grouch-duke": "coc-render-home-village-hero-skin-grouch-duke.png",
  "home-village-building-spiky-tower": "coc-render-home-village-building-spiky-tower.png",
  "home-village-hero-equipment-blizzard-axe": "coc-render-home-village-hero-equipment-blizzard-axe.png",
  "home-village-trap-air-bomb": "coc-render-home-village-trap-air-bomb.png",
  "home-village-building-gold-mine": "coc-render-home-village-building-gold-mine.png"
};
const oldFiles=new Set(gameItems.map(x=>x.id));
const keyFor=({name,village,category})=>[village,category,slug(name)].join(':');
const existing=new Map();
for(const raw of gameItems){
 const category=raw.id==='dragons-squad'?'Squad':raw.category;
 const item={...raw,category,conceptCategory:raw.category};
 existing.set(keyFor(item),item);
}
for(const item of items){
 const key=keyFor(item), old=existing.get(key);
 if(old) existing.set(key,{...item,...old,stat:item.stat,note:item.note||old.note});
 else existing.set(key,item);
}
export const gameCatalog=[...existing.values()].map(item=>({
 ...item,
 art:officialRenders[item.id]||(oldFiles.has(item.id)?`coc-ref-${item.id}.png`:null),
 fanKitURL:fanKit+'?'+new URLSearchParams({q:item.name})
})).sort((a,b)=>a.name.localeCompare(b.name)||a.village.localeCompare(b.village));
export const officialArtCount=gameCatalog.filter(item=>item.art).length;
