'use strict';

function describeCustomCamera(yaw = 32, pitch = 10) {
 const y = Math.max(-180, Math.min(180, Number(yaw) || 0));
 const p = Math.max(-35, Math.min(75, Number(pitch) || 0));
 const ay = Math.abs(y);
 const side = y === 0 ? '' : y > 0 ? 'right' : 'left';
 const hDesc = ay <= 15
  ? 'straight-on front view facing directly toward the camera'
  : ay <= 65
   ? `${side} three-quarter view angled toward ${side} side of frame`
   : ay <= 115
    ? `strict ${side} side profile view showing only the ${side} side silhouette, facing ${side}`
    : ay <= 160
     ? `rear ${side} three-quarter view seen from behind over the ${side} shoulder`
     : 'strict rear view seen directly from behind showing the back of the head and shoulders, facing away from camera';
 const vDesc = p <= -18
  ? 'extreme low worm-eye camera looking steeply upward from ground level'
  : p <= -5
   ? 'low-angle hero camera looking upward from below waist level'
   : p <= 10
    ? 'eye-level camera'
    : p <= 28
     ? 'slightly elevated camera looking gently down'
     : p <= 45
      ? 'elevated 35-degree isometric village camera looking down from above'
      : 'high overhead bird-eye camera looking steeply down from above';
 return `${vDesc}, ${hDesc}`;
}

const CONTENT_TYPES = [
 'Troop skin', 'Hero skin', 'Troop', 'Hero', 'Building', 'Merged defense',
 'Decoration', 'Spell', 'Hero equipment', 'Pet', 'Siege machine', 'Scenery'
];

const WORKFLOWS = [
 { id: 'promo-key-art', label: 'Promotional key art' },
 { id: 'village-asset', label: 'In-game building / village asset' },
 { id: 'character-showcase', label: 'Character showcase' },
 { id: 'turnaround', label: 'Character turnaround (4-view)' },
 { id: 'blueprint', label: 'Design blueprint' },
 { id: 'skin-redesign', label: 'Skin redesign' },
 { id: 'upgrade-progression', label: 'Building upgrade progression' },
 { id: 'social-poster', label: 'Social media poster' }
];

const THEME_PALETTES = {
 Emberworks: {
  primary: '#322B29', secondary: '#743D25', accent: '#FF8428',
  highlight: '#FFD579', shadow: '#242234', environment: '#5A4A3A', magicEffect: '#FF6A1A',
  summary: 'charcoal heat-treated cloth, dark brown leather, warm forged metal, recessed glowing ember seams'
 },
 Frostforge: {
  primary: '#2C3D55', secondary: '#5D8AA8', accent: '#6BE5FF',
  highlight: '#E6FAFF', shadow: '#162036', environment: '#3B5675', magicEffect: '#8BF2FF',
  summary: 'deep slate steel, frosted timber, brushed silver trim, translucent ice facets'
 },
 Moonvale: {
  primary: '#272643', secondary: '#4A557A', accent: '#6EE7F9',
  highlight: '#E9E7FF', shadow: '#15152B', environment: '#2D3A54', magicEffect: '#9F8CFF',
  summary: 'midnight indigo bark, carved pale stone, tarnished brass, soft cyan-violet lantern glow'
 },
 'Verdant Reach': {
  primary: '#365432', secondary: '#6D4C30', accent: '#E4B143',
  highlight: '#D9F29B', shadow: '#1E2E1D', environment: '#4E7A38', magicEffect: '#9CF569',
  summary: 'moss-tinted stone, warm oak planks, polished brass fittings, climbing ivy accents'
 },
 'Royal Gold': {
  primary: '#2B4C7E', secondary: '#8A522B', accent: '#F2B830',
  highlight: '#FFF0A8', shadow: '#1B2542', environment: '#679436', magicEffect: '#FFD95A',
  summary: 'royal cobalt fabric, warm leather, chunky forged gold trim, sunlit grass base'
 }
};

const MATERIAL_LIBRARY = {
 skin: 'smooth stylized skin with warm subsurface bounce, sculpted facial planes, zero photo pores',
 metal: 'thick forged metal with broad specular roll-off, rounded bevel highlights, dark crevices',
 wood: 'wide painted timber planks with simplified grain, rounded corners, dark iron-bolted joins',
 cloth: 'matte cloth with thick sculpted folds, deliberate fabric tension, readable heavy stitching',
 leather: 'broad satin-matte leather straps with rounded edges, thick seams, warm midtones',
 stone: 'chunky fitted masonry blocks with chipped beveled corners and dark mortar seams',
 crystal: 'faceted translucent crystal with thick colored rim, crisp white specular glint, inner glow',
 emissive: 'controlled inner luminescence recessed inside seams or cores, no outer bloom washout',
 foliage: 'layered sculpted leaf clusters with broad value planes and soft rim separation'
};

const LIGHTING_PRESETS = {
 'warm-daylight': { label: 'Home Village daylight', key: 'warm upper-left directional sunlight', fill: 'cool sky-blue ambient fill', rim: 'crisp golden rim light', shadow: 'soft grounded contact shadows' },
 'golden-morning': { label: 'Golden morning', key: 'soft warm morning sun from upper-left', fill: 'pale sky bounce', rim: 'warm honey edge highlight', shadow: 'long soft morning contact shadows' },
 'golden-hour': { label: 'Golden hour', key: 'low amber sunset key light', fill: 'peach and soft violet fill', rim: 'bright golden back-rim', shadow: 'warm-cool contrast shadows' },
 'sunset': { label: 'Sunset', key: 'warm tangerine-red side sun', fill: 'cool indigo twilight fill', rim: 'amber silhouette rim', shadow: 'deep violet contact shadows' },
 'moonlight': { label: 'Moonlight', key: 'cool pale-blue moonlight from above-right', fill: 'deep indigo ambient fill', rim: 'crisp silver-cyan rim', shadow: 'cool navy contact shadows' },
 'builder-night': { label: 'Builder Base night', key: 'cool moonlit overhead key with warm lantern bounce', fill: 'slate-teal ambient fill', rim: 'steel-blue edge rim', shadow: 'deep charcoal-blue shadows' },
 'magical': { label: 'Magical illumination', key: 'soft neutral key balanced with colored arcane bounce', fill: 'cool violet ambient fill', rim: 'bright arcane edge glow', shadow: 'controlled deep indigo shadows' },
 'volcanic': { label: 'Volcanic glow', key: 'warm directional key paired with molten amber underlight', fill: 'cool charcoal-slate fill', rim: 'crisp ember-orange rim', shadow: 'deep soot contact shadows' },
 'frost': { label: 'Ice and frost', key: 'crisp cool daylight key', fill: 'pale cyan ice bounce', rim: 'bright white-blue rim', shadow: 'clean cerulean shadows' },
 'festival': { label: 'Seasonal festival', key: 'warm festive lantern key', fill: 'soft twilight indigo fill', rim: 'golden-amber rim', shadow: 'warm grounded shadows' },
 'studio': { label: 'Studio showcase', key: 'large overhead softbox key light', fill: 'gentle neutral bounce fill', rim: 'clean subtle separation rim', shadow: 'soft studio floor contact shadow' },
 'dramatic': { label: 'Dramatic reveal', key: 'strong 45-degree hero key light', fill: 'controlled cool shadow fill', rim: 'high-contrast bright rim light', shadow: 'crisp dramatic ground shadow' },
 'soft-product': { label: 'Soft product lighting', key: 'diffused front-left studio key', fill: 'even wraparound bounce', rim: 'subtle satin edge highlight', shadow: 'clean soft-edged base shadow' }
};

const POSE_LIBRARY = [
 // Neutral
 { id: 'neutral-standing', group: 'Neutral', label: 'Ready stance', summary: 'feet planted wide, weight balanced, shoulders slightly angled, relaxed open hands', orientation: 'front three-quarter', expression: 'calm confident', joints: { torsoLean: 0, torsoTwist: 0.2, headYaw: -0.15, headPitch: 0, lArm: [0.25, 0, -0.25], rArm: [0.2, 0, 0.28], lLeg: [-0.08, 0, -0.12], rLeg: [0.1, 0, 0.12] } },
 { id: 'confident-stance', group: 'Neutral', label: 'Confident stance', summary: 'chest high, chin slightly up, weight settled on back foot, one hand resting near belt or weapon', orientation: 'low three-quarter', expression: 'determined grin', joints: { torsoLean: -0.05, torsoTwist: 0.28, headYaw: -0.22, headPitch: -0.05, lArm: [0.15, 0.3, -0.35], rArm: [-0.3, -0.2, 0.32], lLeg: [-0.12, 0, -0.15], rLeg: [0.14, 0, 0.15] } },
 { id: 'arms-crossed', group: 'Neutral', label: 'Arms crossed', summary: 'wide grounded stance with forearms folded across chest, broad shoulder silhouette', orientation: 'front three-quarter', expression: 'proud smirk', joints: { torsoLean: -0.04, torsoTwist: 0.18, headYaw: -0.12, headPitch: 0, lArm: [-0.75, 0.85, -0.2], rArm: [-0.75, -0.85, 0.2], lLeg: [-0.05, 0, -0.14], rLeg: [0.05, 0, 0.14] } },
 { id: 'hands-on-hips', group: 'Neutral', label: 'Hands on hips', summary: 'elbows flared outward, hands resting on belt, chest open for clear costume readability', orientation: 'front three-quarter', expression: 'cheerful grin', joints: { torsoLean: -0.03, torsoTwist: 0.15, headYaw: -0.1, headPitch: 0, lArm: [0.1, 0.4, -0.68], rArm: [0.1, -0.4, 0.68], lLeg: [-0.06, 0, -0.13], rLeg: [0.08, 0, 0.13] } },
 { id: 'a-pose', group: 'Neutral', label: 'A-pose sheet', summary: 'symmetrical neutral A-pose with arms angled 40 degrees from torso for costume clarity', orientation: 'front orthographic', expression: 'neutral alert', joints: { torsoLean: 0, torsoTwist: 0, headYaw: 0, headPitch: 0, lArm: [0, 0, -0.65], rArm: [0, 0, 0.65], lLeg: [0, 0, -0.12], rLeg: [0, 0, 0.12] } },
 // Heroic
 { id: 'hero-reveal', group: 'Heroic', label: 'Hero reveal', summary: 'weight forward on lead leg, primary weapon or prop raised at 45 degrees, off-hand clenched', orientation: 'low three-quarter', expression: 'fierce determined grin', joints: { torsoLean: 0.12, torsoTwist: 0.35, headYaw: -0.25, headPitch: -0.08, lArm: [0.3, 0, -0.4], rArm: [-0.85, -0.2, 0.55], lLeg: [0.35, 0, -0.14], rLeg: [-0.32, 0, 0.14] } },
 { id: 'victory', group: 'Heroic', label: 'Victory celebration', summary: 'one fist or weapon thrust high above shoulder, chest lifted, triumphant expression', orientation: 'low three-quarter', expression: 'triumphant laugh', joints: { torsoLean: -0.1, torsoTwist: 0.22, headYaw: -0.15, headPitch: -0.18, lArm: [0.1, 0.2, -0.5], rArm: [-2.4, 0, 0.35], lLeg: [-0.1, 0, -0.16], rLeg: [0.15, 0, 0.16] } },
 { id: 'power-awakening', group: 'Heroic', label: 'Power awakening', summary: 'wide planted stance, shoulders squared back, glowing energy or signature prop held forward', orientation: 'low front', expression: 'intense focused stare', joints: { torsoLean: -0.08, torsoTwist: 0.12, headYaw: -0.08, headPitch: 0.08, lArm: [-0.55, 0.3, -0.55], rArm: [-0.55, -0.3, 0.55], lLeg: [-0.15, 0, -0.24], rLeg: [0.15, 0, 0.24] } },
 { id: 'confident-walk', group: 'Heroic', label: 'Confident stride', summary: 'mid-stride forward walk, natural arm counter-swing, weight transferring cleanly', orientation: 'three-quarter', expression: 'confident smile', joints: { torsoLean: 0.08, torsoTwist: -0.2, headYaw: 0.18, headPitch: 0, lArm: [-0.45, 0, -0.22], rArm: [0.42, 0, 0.24], lLeg: [0.42, 0, -0.1], rLeg: [-0.38, 0, 0.1] } },
 // Dynamic
 { id: 'running', group: 'Dynamic', label: 'Forward rush', summary: 'dynamic forward lean, lead knee driving high, opposite arm forward, clear silhouette gaps', orientation: 'three-quarter', expression: 'focused battle grin', joints: { torsoLean: 0.36, torsoTwist: 0.35, headYaw: -0.28, headPitch: -0.18, lArm: [-0.95, 0, -0.3], rArm: [0.75, 0, 0.35], lLeg: [0.85, 0, -0.12], rLeg: [-0.75, 0, 0.14] } },
 { id: 'mid-jump', group: 'Dynamic', label: 'Mid-jump', summary: 'airborne apex, knees asymmetrically tucked, arms spread in a broad V, clear ground shadow below', orientation: 'low three-quarter', expression: 'exhilarated grin', joints: { torsoLean: 0.18, torsoTwist: 0.25, headYaw: -0.18, headPitch: -0.1, lArm: [-1.45, 0, -0.75], rArm: [-1.65, 0, 0.72], lLeg: [0.95, 0, -0.22], rLeg: [0.35, 0, 0.22] } },
 { id: 'magical-casting', group: 'Dynamic', label: 'Magical casting', summary: 'wide balanced stance, leading hand extended forward channeling arcane glow, off-arm pulled back', orientation: 'three-quarter', expression: 'focused intensity', joints: { torsoLean: 0.14, torsoTwist: 0.45, headYaw: -0.35, headPitch: -0.05, lArm: [-1.25, 0.25, -0.35], rArm: [0.45, -0.3, 0.48], lLeg: [0.35, 0, -0.16], rLeg: [-0.35, 0, 0.16] } },
 { id: 'defensive-stance', group: 'Dynamic', label: 'Defensive brace', summary: 'low centered stance, lead shoulder and forearm angled forward to guard, eyes locked ahead', orientation: 'three-quarter', expression: 'determined scowl', joints: { torsoLean: 0.22, torsoTwist: 0.48, headYaw: -0.4, headPitch: -0.12, lArm: [-0.85, 0.7, -0.45], rArm: [0.25, -0.3, 0.42], lLeg: [0.48, 0, -0.2], rLeg: [-0.42, 0, 0.2] } },
 { id: 'crouching', group: 'Dynamic', label: 'Crouching ready', summary: 'deep bent knees, torso angled low, one hand near ground for balance, eyes up at viewer', orientation: 'three-quarter', expression: 'alert sly grin', joints: { torsoLean: 0.48, torsoTwist: 0.28, headYaw: -0.22, headPitch: -0.32, lArm: [0.55, 0, -0.38], rArm: [-0.45, 0, 0.42], lLeg: [0.95, 0, -0.2], rLeg: [0.55, 0, 0.2] } },
 // Personality
 { id: 'cheerful-wave', group: 'Personality', label: 'Cheerful greeting', summary: 'lively open posture, one hand raised in a friendly wave or bell ring, warm expressive brows', orientation: 'front three-quarter', expression: 'bright cheerful smile', joints: { torsoLean: -0.05, torsoTwist: 0.18, headYaw: -0.12, headPitch: -0.04, lArm: [-1.9, 0.2, -0.55], rArm: [0.25, 0, 0.3], lLeg: [-0.08, 0, -0.14], rLeg: [0.12, 0, 0.14] } },
 { id: 'mischievous', group: 'Personality', label: 'Mischievous glance', summary: 'slight shoulder hunch, weight on one hip, head tilted with a knowing sideways smirk', orientation: 'three-quarter', expression: 'mischievous raised-brow smirk', joints: { torsoLean: 0.12, torsoTwist: -0.32, headYaw: 0.28, headPitch: -0.06, lArm: [-0.3, 0.35, -0.32], rArm: [0.2, -0.25, 0.38], lLeg: [-0.1, 0, -0.15], rLeg: [0.15, 0, 0.15] } },
 { id: 'curious', group: 'Personality', label: 'Curious tilt', summary: 'head tilted slightly, leaning forward with wide eyes inspecting a glowing object or prop', orientation: 'three-quarter', expression: 'wide-eyed wonder', joints: { torsoLean: 0.18, torsoTwist: 0.2, headYaw: -0.15, headPitch: 0.08, lArm: [-0.7, 0.35, -0.25], rArm: [0.15, 0, 0.3], lLeg: [0.1, 0, -0.13], rLeg: [-0.1, 0, 0.13] } }
];

const CAMERA_ANGLES = {
 'low-three-quarter': { label: 'Low three-quarter', prompt: 'low three-quarter hero angle (12 degrees upward)', pitch: -12, yaw: 32 },
 'eye-three-quarter': { label: 'Eye-level three-quarter', prompt: 'eye-level three-quarter view', pitch: 4, yaw: 34 },
 'village-isometric': { label: 'Village gameplay view', prompt: 'elevated 35-degree three-quarter isometric village view', pitch: 35, yaw: 40 },
 'front': { label: 'Front', prompt: 'straight-on front view', pitch: 0, yaw: 0 },
 'side': { label: 'Right profile', prompt: 'clean side profile view', pitch: 0, yaw: 90 },
 'rear': { label: 'Rear three-quarter', prompt: 'rear three-quarter view showing back details', pitch: 8, yaw: 145 },
 'high-angle': { label: 'High angle', prompt: 'high 55-degree overhead three-quarter angle', pitch: 55, yaw: 35 },
 'worm-eye': { label: "Worm's-eye", prompt: 'dramatic low worm-eye angle looking up', pitch: -24, yaw: 24 },
 'orthographic': { label: 'Orthographic', prompt: 'clean orthographic technical view', pitch: 0, yaw: 0 }
};

const FRAMING_PRESETS = {
 'full-body': { label: 'Full subject', prompt: 'full-body framing head to toe with generous margins' },
 'waist-up': { label: 'Waist-up', prompt: 'waist-up medium hero framing' },
 'bust': { label: 'Bust / Portrait', prompt: 'chest-up portrait framing emphasizing facial expression' },
 'wide-shot': { label: 'Wide environmental', prompt: 'wide environmental framing with village context' },
 'product-showcase': { label: 'Product showcase', prompt: 'centered asset showcase framing on clean tile/pedestal' }
};

const COMPOSITION_PRESETS = {
 'centered': { label: 'Centered', prompt: 'centered focal placement' },
 'rule-of-thirds': { label: 'Rule of thirds', prompt: 'balanced rule-of-thirds placement' },
 'character-left': { label: 'Subject left', prompt: 'subject positioned on the left third leaving breathing room on the right' },
 'character-right': { label: 'Subject right', prompt: 'subject positioned on the right third leaving breathing room on the left' },
 'headline-above': { label: 'Headline space above', prompt: 'subject framed in the lower two-thirds leaving clean negative sky space above for title typography' },
 'poster': { label: 'Poster composition', prompt: 'high-impact vertical poster composition with clean top and bottom safe zones' }
};

function detectTheme(text, explicitTheme) {
 if (explicitTheme && explicitTheme !== 'auto' && THEME_PALETTES[explicitTheme]) return explicitTheme;
 const t = String(text || '').toLowerCase();
 if (/ember|volcan|lava|molten|charcoal|magma|forge|flame|ash/.test(t)) return 'Emberworks';
 if (/frost|ice|snow|winter|glacier|frozen|blizzard|crystal/.test(t) && !/moon|lantern|observatory/.test(t)) return 'Frostforge';
 if (/moon|lantern|lunar|star|observatory|twilight|indigo|astral|night/.test(t)) return 'Moonvale';
 if (/verdant|vine|forest|moss|ivy|nature|root|oak|meadow/.test(t)) return 'Verdant Reach';
 return 'Royal Gold';
}

function detectContentType(text, explicitType) {
 if (explicitType && explicitType !== 'auto' && CONTENT_TYPES.includes(explicitType)) return explicitType;
 const t = String(text || '').toLowerCase();
 if (/\b(troop skin|skin for|barbarian.*skin|archer.*skin|wizard.*skin)\b/.test(t) || (/skin\b/.test(t) && !/\bhero\b|king|queen|warden|champion|prince/.test(t))) return 'Troop skin';
 if (/\bhero skin\b/.test(t) || (/skin\b/.test(t) && /\b(king|queen|warden|champion|hero)\b/.test(t))) return 'Hero skin';
 if (/\b(merged defense|defense|tower|cannon|turret|inferno|mortar|x-bow)\b/.test(t)) return 'Merged defense';
 if (/\b(decoration|lantern tree|statue|tree|shrine|banner|obstacle)\b/.test(t)) return 'Decoration';
 if (/\b(building|observatory|hut|workshop|laboratory|barracks|forge|hall|mill)\b/.test(t)) return 'Building';
 if (/\b(spell|potion|vial|elixir)\b/.test(t)) return 'Spell';
 if (/\b(equipment|gauntlet|arrow|shield|cape|amulet)\b/.test(t)) return 'Hero equipment';
 if (/\b(pet|companion|owl|yak|fox|unicorn)\b/.test(t)) return 'Pet';
 if (/\b(siege|ram|blimp|flinger|drill)\b/.test(t)) return 'Siege machine';
 if (/\b(scenery|village theme|landscape)\b/.test(t)) return 'Scenery';
 if (/\b(hero)\b/.test(t)) return 'Hero';
 return 'Troop';
}

function detectSubject(text, contentType) {
 const clean = String(text || '').trim();
 const known = ['Barbarian', 'Archer', 'Giant', 'Goblin', 'Wall Breaker', 'Balloon', 'Wizard', 'Healer', 'Dragon', 'P.E.K.K.A', 'Miner', 'Electro Dragon', 'Yeti', 'Root Rider', 'Barbarian King', 'Archer Queen', 'Grand Warden', 'Royal Champion'];
 for (const k of known) {
  if (new RegExp('\\b' + k.replace(/\./g, '\\.') + '\\b', 'i').test(clean)) return k;
 }
 return contentType;
}

function defaultWorkflowFor(contentType, requestedWorkflow) {
 if (requestedWorkflow && requestedWorkflow !== 'auto') return requestedWorkflow;
 if (contentType === 'Troop skin' || contentType === 'Hero skin') return 'skin-redesign';
 if (['Building', 'Merged defense', 'Decoration'].includes(contentType)) return 'village-asset';
 return 'character-showcase';
}

function pickMaterials(text, theme) {
 const t = String(text || '').toLowerCase();
 const pal = THEME_PALETTES[theme] || THEME_PALETTES['Royal Gold'];
 const active = [];
 if (/cloth|fabric|robe|cloak|wrap|tunic/.test(t)) active.push('cloth: ' + MATERIAL_LIBRARY.cloth);
 if (/leather|strap|belt|boot|backpack/.test(t)) active.push('leather: ' + MATERIAL_LIBRARY.leather);
 if (/metal|brass|gold|iron|steel|copper|sword|gear|bell/.test(t)) active.push('metal: ' + MATERIAL_LIBRARY.metal);
 if (/wood|timber|oak|plank|staff/.test(t)) active.push('wood: ' + MATERIAL_LIBRARY.wood);
 if (/stone|rock|masonry|carved|base/.test(t)) active.push('stone: ' + MATERIAL_LIBRARY.stone);
 if (/crystal|glass|lantern|telescope|vial/.test(t)) active.push('crystal: ' + MATERIAL_LIBRARY.crystal);
 if (/glow|ember|magic|arcane|rune|neon/.test(t)) active.push('emissive: ' + MATERIAL_LIBRARY.emissive);
 if (/tree|leaf|foliage|ivy|moss/.test(t)) active.push('foliage: ' + MATERIAL_LIBRARY.foliage);
 if (!active.length) active.push('primary: ' + pal.summary);
 return active;
}

function buildVisualSpec(input = {}) {
 const brief = String(input.brief || '').trim();
 const contentType = detectContentType(brief, input.contentType);
 const theme = detectTheme(brief, input.theme);
 const subject = input.subject || detectSubject(brief, contentType);
 const workflow = defaultWorkflowFor(contentType, input.workflow);
 const isStructure = ['Building', 'Merged defense', 'Decoration', 'Scenery'].includes(contentType);
 const isSkin = ['Troop skin', 'Hero skin'].includes(contentType);
 const isCosmetic = isSkin || ['Decoration', 'Scenery'].includes(contentType);
 const palette = { ...(THEME_PALETTES[theme] || THEME_PALETTES['Royal Gold']) };
 if (input.paletteOverride && typeof input.paletteOverride === 'object') Object.assign(palette, input.paletteOverride);

 const defaultLighting = theme === 'Emberworks' ? 'volcanic' : theme === 'Frostforge' ? 'frost' : theme === 'Moonvale' ? 'moonlight' : 'warm-daylight';
 const lightingId = input.lighting && LIGHTING_PRESETS[input.lighting] ? input.lighting : defaultLighting;
 const poseObj = POSE_LIBRARY.find(p => p.id === input.pose) || (isStructure ? null : POSE_LIBRARY.find(p => p.id === (/cast|magic|spell/.test(brief.toLowerCase()) ? 'magical-casting' : /run|rush|sprint|courier/.test(brief.toLowerCase()) ? 'running' : 'confident-stance')));
 const angleId = input.cameraAngle === 'custom'
  ? 'custom'
  : (input.cameraAngle && CAMERA_ANGLES[input.cameraAngle] ? input.cameraAngle : (workflow === 'turnaround' ? 'orthographic' : isStructure ? 'village-isometric' : 'low-three-quarter'));
 const camYaw = angleId === 'custom' ? Number(input.customYaw ?? 32) : CAMERA_ANGLES[angleId].yaw;
 const camPitch = angleId === 'custom' ? Number(input.customPitch ?? 10) : CAMERA_ANGLES[angleId].pitch;
 const anglePrompt = angleId === 'custom' ? describeCustomCamera(camYaw, camPitch) : CAMERA_ANGLES[angleId].prompt;
 const framingId = input.framing && FRAMING_PRESETS[input.framing] ? input.framing : (isStructure ? 'product-showcase' : 'full-body');
 const compId = input.composition && COMPOSITION_PRESETS[input.composition] ? input.composition : 'centered';

 return {
  projectName: input.projectName || (brief ? brief.split(/[,.;!?]/)[0].slice(0, 48).trim() : 'Untitled Concept'),
  contentType,
  subject,
  theme,
  workflow,
  creativeIntent: isSkin ? `Cosmetic ${theme.toLowerCase()} redesign` : `Original ${contentType.toLowerCase()} fan concept`,
  designDirection: 'Clash of Clans inspired 3D cartoon game art, chunky sculpted silhouette, rounded beveled edges, compact 1:4.5 heroic proportions, oversized hands and boots, bold expressive brows, smooth hand-painted matte-satin surfaces, vibrant saturated colors',
  identity: {
   preserveBaseSilhouette: isSkin || workflow === 'skin-redesign',
   preserveRecognizableFeatures: isSkin || workflow === 'skin-redesign',
   preserveGameplayRole: isCosmetic
  },
  materials: {
   summary: palette.summary,
   rules: pickMaterials(brief, theme)
  },
  palette,
  pose: isStructure ? null : {
   preset: poseObj.id,
   label: poseObj.label,
   summary: poseObj.summary,
   expression: input.expression || poseObj.expression,
   weightDistribution: 'Grounded'
  },
  camera: {
   angle: angleId,
   anglePrompt,
   pitch: camPitch,
   yaw: camYaw,
   lens: input.lens || (isStructure ? 'orthographic-35deg' : '50mm'),
   framing: framingId,
   framingPrompt: FRAMING_PRESETS[framingId].prompt,
   aspectRatio: workflow === 'turnaround' ? '16:9' : (input.aspectRatio || (isStructure ? '1:1' : '4:5'))
  },
  lighting: {
   preset: lightingId,
   ...LIGHTING_PRESETS[lightingId]
  },
  composition: {
   preset: compId,
   prompt: COMPOSITION_PRESETS[compId].prompt,
   background: input.background || (workflow === 'turnaround' ? 'neutral studio grey' : workflow === 'blueprint' ? 'deep blueprint grid' : isStructure ? 'square grassy village tile on clean sky studio backdrop' : 'warm ivory floor with defocused sunny green village backdrop')
  },
  constraints: {
   cosmeticOnly: isCosmetic,
   unofficialFanConcept: true,
   generateTextInsideArtwork: false,
   avoid: input.avoid || 'photorealism, plastic toy gloss, muddy shadows, extra limbs, text, watermarks, logos'
  }
 };
}

function enhancePrompt(brief, spec, mode = 'smart-auto') {
 const clean = String(brief || '').replace(/\s+/g, ' ').trim();
 if (!clean) return '';
 if (mode === 'simplify') return `${clean}. Stylized 3D game asset, ${spec.camera.anglePrompt}, ${spec.lighting.key}, clean silhouette, no text.`;
 if (mode === 'preserve') return `${clean}. Preserve exact requested features, ${spec.camera.anglePrompt}, ${spec.lighting.key}, ${spec.lighting.fill}, no text or watermarks.`;
 const blocks = [
  `Clash-style 3D cartoon mobile game render. Camera: ${spec.camera.anglePrompt}, ${spec.camera.framingPrompt}, ${spec.composition.prompt}.`,
  spec.workflow === 'turnaround'
   ? `2x2 aligned character turnaround sheet (front, three-quarter, side, rear) of ${clean}`
   : spec.workflow === 'blueprint'
    ? `Clean stylized 3D game design blueprint and proportion sheet of ${clean}`
    : `${spec.contentType}: ${clean}`,
  spec.identity.preserveBaseSilhouette ? `Preserve iconic ${spec.subject} cartoon proportions, face, and chunky silhouette; redesign only costume, materials, and signature trim.` : '',
  spec.pose ? `Pose & expression: ${spec.pose.summary}, ${spec.pose.expression}.` : '',
  `Style & proportions: ${spec.designDirection}.`,
  mode === 'materials' || mode === 'smart-auto' || mode === 'professional-detail'
   ? `Materials: ${spec.materials.rules.slice(0, 3).join('; ')}.`
   : '',
  mode === 'lighting' || mode === 'smart-auto' || mode === 'professional-detail'
   ? `Lighting: ${spec.lighting.key}, ${spec.lighting.fill}, ${spec.lighting.rim}, ${spec.lighting.shadow}.`
   : '',
  `Environment: ${spec.composition.background}.`
 ].filter(Boolean);
 return blocks.join(' ');
}

function compileProviderPrompt(brief, spec, options = {}) {
 const provider = options.provider || 'flux';
 const enhanceMode = options.enhanceMode || 'smart-auto';
 const hasRef = Boolean(options.hasReference);
 const refRole = options.referenceRole || 'character';

 if (hasRef && (provider === 'kontext' || provider === 'img2img')) {
  const keepLine = refRole === 'character'
   ? 'Preserve ONLY the character identity, face, hair, and proportions from the reference image (do not freeze the original pose).'
   : refRole === 'pose'
    ? 'Match the exact body pose and limb positions from the reference image.'
    : refRole === 'style'
     ? 'Apply the stylized 3D game lookdev and material finish of the reference.'
     : 'Borrow the color palette and surface materials from the reference image.';
  const poseLine = refRole !== 'pose' && spec.pose
   ? `New pose & expression: ${spec.pose.summary}, ${spec.pose.expression}.`
   : '';
  const dirLine = `${spec.lighting.key}, ${spec.lighting.rim}. Environment: ${spec.composition.background}.`;
  const camLine = `Change camera viewpoint to: ${spec.camera.anglePrompt}, ${spec.camera.framingPrompt}.`;
  const raw = `${camLine} ${keepLine} ${poseLine} Apply this change: ${String(brief || '').trim()}. ${dirLine} No text, logos, or watermarks.`.replace(/\s+/g, ' ').trim();
  return {
   positive: raw.length <= 1350 ? raw : raw.slice(0, 1320).replace(/\s+\S*$/, '') + '. No text or logos.',
   negative: spec.constraints.avoid
  };
 }

 const MAX_PROMPT = provider === 'comfyui' ? 2400 : 1350;
 const enhanced = enhancePrompt(brief, spec, enhanceMode);
 const suffix = ' No text, logos, or watermarks.';
 let positive = enhanced + suffix;
 if (positive.length > MAX_PROMPT) {
  const compact = enhancePrompt(brief, spec, 'preserve');
  positive = (compact.length + suffix.length <= MAX_PROMPT ? compact : compact.slice(0, MAX_PROMPT - suffix.length).replace(/\s+\S*$/, '')) + suffix;
 }
 return {
  positive,
  negative: spec.constraints.avoid
 };
}

module.exports = {
 CONTENT_TYPES,
 WORKFLOWS,
 THEME_PALETTES,
 MATERIAL_LIBRARY,
 LIGHTING_PRESETS,
 POSE_LIBRARY,
 CAMERA_ANGLES,
 FRAMING_PRESETS,
 COMPOSITION_PRESETS,
 detectTheme,
 detectContentType,
 detectSubject,
 buildVisualSpec,
 enhancePrompt,
 compileProviderPrompt
};
