export type CodexGroup =
  | 'forces'
  | 'nuclear'
  | 'cyber_space'
  | 'domains'
  | 'diplomacy'
  | 'history';

export interface CodexEntry {
  path: string;
  title: string;
  group: CodexGroup;
  description: string;
  tags?: string[];
}

export const CODEX_GROUP_LABELS: Record<CodexGroup, string> = {
  forces: 'Forces',
  nuclear: 'Nuclear',
  cyber_space: 'Cyber & Space',
  domains: 'Domains & Theater',
  diplomacy: 'Diplomacy & Intel',
  history: 'History & Doctrine',
};

export const CODEX_GROUP_ORDER: CodexGroup[] = [
  'forces',
  'nuclear',
  'cyber_space',
  'domains',
  'diplomacy',
  'history',
];

/** Canonical encyclopedia pages (old paths redirect to /codex/*). */
export const CODEX_ENTRIES: CodexEntry[] = [
  // Forces
  { path: '/orbat', title: 'Order of Battle', group: 'forces', description: 'Force structure and ORBAT comparisons.', tags: ['army', 'order of battle'] },
  { path: '/inventory', title: 'Arsenal / Inventory', group: 'forces', description: 'Equipment database and specifications.', tags: ['weapons', 'equipment'] },
  { path: '/force-browser', title: 'Force Browser', group: 'forces', description: 'Browse units and platforms by country.', tags: ['units'] },
  { path: '/force-posture', title: 'Force Posture', group: 'forces', description: 'Deployment posture and readiness snapshots.', tags: ['readiness'] },
  { path: '/military-balance', title: 'Military Balance', group: 'forces', description: 'IISS-style balance comparisons.', tags: ['balance'] },
  { path: '/units', title: 'Military Units', group: 'forces', description: 'Unit-level reference data.', tags: ['units'] },
  { path: '/reserves', title: 'Reserves', group: 'forces', description: 'Reserve component strengths.', tags: ['mobilization'] },
  { path: '/paramilitary', title: 'Paramilitary Forces', group: 'forces', description: 'Paramilitary and militia organizations.', tags: ['irregular'] },
  { path: '/special-forces', title: 'Special Forces', group: 'forces', description: 'SOF units and special operations reference.', tags: ['sof'] },
  { path: '/training', title: 'Training & Exercises', group: 'forces', description: 'Training pipelines and exercise catalogs.', tags: ['exercises'] },
  { path: '/exercises', title: 'Joint Exercises', group: 'forces', description: 'Named multinational exercises.', tags: ['exercises'] },
  { path: '/academies', title: 'Military Academies', group: 'forces', description: 'Officer education institutions.', tags: ['education'] },
  { path: '/task-force', title: 'Task Forces', group: 'forces', description: 'Ad-hoc and standing task force groupings.', tags: ['naval'] },
  { path: '/head-to-head', title: 'Head-to-Head', group: 'forces', description: 'Platform vs platform comparisons.', tags: ['compare'] },
  { path: '/missiles', title: 'Missiles Database', group: 'forces', description: 'Ballistic and cruise missile systems.', tags: ['missiles'] },
  { path: '/uavs', title: 'UAV / Drones', group: 'forces', description: 'Unmanned aerial systems.', tags: ['drones'] },
  { path: '/drones', title: 'Drone Warfare', group: 'forces', description: 'Drone employment and counter-UAS.', tags: ['drones'] },
  { path: '/air-ops', title: 'Air Operations', group: 'forces', description: 'Air tasking and air campaign reference.', tags: ['air'] },
  { path: '/air-defense', title: 'Air Defense', group: 'forces', description: 'SAM networks and IADS.', tags: ['air', 'defense'] },
  { path: '/airfields', title: 'Airfields', group: 'forces', description: 'Military airfield infrastructure.', tags: ['air'] },
  { path: '/submarines', title: 'Submarines', group: 'forces', description: 'Submarine fleets and undersea warfare.', tags: ['naval'] },
  { path: '/recon', title: 'Reconnaissance', group: 'forces', description: 'ISR and reconnaissance assets.', tags: ['isr'] },
  { path: '/satellite-recon', title: 'Satellite Recon', group: 'forces', description: 'Orbital ISR platforms.', tags: ['space', 'isr'] },
  { path: '/elint', title: 'ELINT', group: 'forces', description: 'Electronic intelligence collection.', tags: ['sigint'] },
  { path: '/ew', title: 'Electronic Warfare', group: 'forces', description: 'EW systems and employment.', tags: ['ew'] },
  { path: '/electronic-warfare', title: 'Electronic Warfare (Deep)', group: 'forces', description: 'Expanded EW doctrine and systems.', tags: ['ew'] },
  { path: '/directed-energy', title: 'Directed Energy', group: 'forces', description: 'Laser and HPM weapons programs.', tags: ['dew'] },
  { path: '/dew', title: 'DEW Systems', group: 'forces', description: 'Directed energy weapons reference.', tags: ['dew'] },
  { path: '/hypersonic', title: 'Hypersonic Weapons', group: 'forces', description: 'Hypersonic glide vehicles and scramjets.', tags: ['missiles'] },
  { path: '/urban-warfare', title: 'Urban Warfare', group: 'forces', description: 'MOUT and urban operations.', tags: ['land'] },
  { path: '/jungle-warfare', title: 'Jungle Warfare', group: 'forces', description: 'Jungle and tropical operations.', tags: ['land'] },
  { path: '/arctic-warfare', title: 'Arctic Warfare', group: 'forces', description: 'High-latitude military operations.', tags: ['arctic'] },
  { path: '/asymmetric-warfare', title: 'Asymmetric Warfare', group: 'forces', description: 'Irregular and asymmetric conflict patterns.', tags: ['irregular'] },

  // Nuclear
  { path: '/nuclear', title: 'Nuclear Forces', group: 'nuclear', description: 'Arsenal sizes, triad, and doctrine.', tags: ['deterrence'] },
  { path: '/nuclear-forces', title: 'Nuclear Order of Battle', group: 'nuclear', description: 'Delivery platforms and warhead counts.', tags: ['triad'] },
  { path: '/nuclear-c2', title: 'Nuclear C2', group: 'nuclear', description: 'Command, control, and NC3 systems.', tags: ['nc3'] },
  { path: '/proliferation', title: 'Proliferation Tracker', group: 'nuclear', description: 'Proliferation networks and breakout risk.', tags: ['wmd'] },
  { path: '/wmd-tracker', title: 'WMD Tracker', group: 'nuclear', description: 'Chemical, biological, and nuclear programs.', tags: ['wmd'] },
  { path: '/defcon', title: 'DEFCON / Alert Posture', group: 'nuclear', description: 'Strategic alert levels reference.', tags: ['readiness'] },
  { path: '/command-control', title: 'Command & Control', group: 'nuclear', description: 'Strategic C2 nodes and redundancy.', tags: ['c2'] },

  // Cyber & Space
  { path: '/cyber', title: 'Cyber Capabilities', group: 'cyber_space', description: 'Offensive/defensive cyber posture by nation.', tags: ['cyber'] },
  { path: '/cyber/incidents', title: 'Cyber Incidents', group: 'cyber_space', description: 'Notable cyber attacks and campaigns.', tags: ['incidents'] },
  { path: '/space', title: 'Space Domain', group: 'cyber_space', description: 'Orbital assets and space warfare.', tags: ['space'] },
  { path: '/space-domain', title: 'Space Domain Awareness', group: 'cyber_space', description: 'SSA, ASAT, and orbital threats.', tags: ['ssa'] },
  { path: '/sat-comms', title: 'Satellite Communications', group: 'cyber_space', description: 'MILSATCOM constellations.', tags: ['comms'] },
  { path: '/pnt', title: 'PNT / GPS Warfare', group: 'cyber_space', description: 'Positioning, navigation, and timing threats.', tags: ['gps'] },

  // Domains & Theater
  { path: '/terrain', title: 'Terrain Analysis', group: 'domains', description: 'Terrain factors affecting operations.', tags: ['geography'] },
  { path: '/theaters', title: 'Theaters of War', group: 'domains', description: 'Geographic combatant commands and theaters.', tags: ['theater'] },
  { path: '/flashpoints', title: 'Flashpoints', group: 'domains', description: 'Active and latent crisis zones.', tags: ['crisis'] },
  { path: '/active-conflicts', title: 'Active Conflicts', group: 'domains', description: 'Ongoing armed conflicts worldwide.', tags: ['conflict'] },
  { path: '/events', title: 'Geopolitical Events', group: 'domains', description: 'Event feed and crisis chronology.', tags: ['events'] },
  { path: '/escalation', title: 'Escalation Ladder', group: 'domains', description: 'Escalation rungs and nuclear thresholds.', tags: ['escalation'] },
  { path: '/decision-game', title: 'Decision Game', group: 'domains', description: 'Structured decision-tree exercises.', tags: ['wargame'] },
  { path: '/wargames', title: 'Wargame Scenarios', group: 'domains', description: 'Seed wargame scenario library.', tags: ['wargame'] },
  { path: '/logistics', title: 'Logistics', group: 'domains', description: 'Sustainment and supply lines.', tags: ['logistics'] },
  { path: '/supply-chains', title: 'Supply Chains', group: 'domains', description: 'Defense industrial supply chains.', tags: ['supply'] },
  { path: '/shipping', title: 'Shipping & SLOCs', group: 'domains', description: 'Sea lines of communication.', tags: ['naval'] },
  { path: '/chokepoints', title: 'Chokepoints', group: 'domains', description: 'Strategic maritime chokepoints.', tags: ['naval'] },
  { path: '/sanctions', title: 'Sanctions', group: 'domains', description: 'Sanctions regimes and economic pressure.', tags: ['economic'] },
  { path: '/economic-warfare', title: 'Economic Warfare', group: 'domains', description: 'Trade war and financial coercion.', tags: ['economic'] },
  { path: '/energy', title: 'Energy Security', group: 'domains', description: 'Energy dependencies and wartime fuel.', tags: ['energy'] },
  { path: '/food-security', title: 'Food Security', group: 'domains', description: 'Agricultural supply and famine risk.', tags: ['economic'] },
  { path: '/water-security', title: 'Water Security', group: 'domains', description: 'Transboundary water and hydro conflict.', tags: ['resources'] },
  { path: '/calculator', title: 'Force Calculator', group: 'domains', description: 'Quick force-ratio estimator.', tags: ['tools'] },
  { path: '/impact', title: 'Impact Assessment', group: 'domains', description: 'Casualty and damage modeling reference.', tags: ['analysis'] },
  { path: '/resources', title: 'Strategic Resources', group: 'domains', description: 'Critical mineral and resource maps.', tags: ['resources'] },
  { path: '/rare-earth', title: 'Rare Earth Minerals', group: 'domains', description: 'Rare earth supply chains.', tags: ['resources'] },
  { path: '/semiconductors', title: 'Semiconductors', group: 'domains', description: 'Chip supply and fab geography.', tags: ['tech'] },
  { path: '/power-grids', title: 'Power Grids', group: 'domains', description: 'Critical electrical infrastructure.', tags: ['infrastructure'] },
  { path: '/pipelines', title: 'Pipelines', group: 'domains', description: 'Oil and gas pipeline networks.', tags: ['energy'] },
  { path: '/undersea-cables', title: 'Undersea Cables', group: 'domains', description: 'Submarine cable routes and risk.', tags: ['infrastructure'] },
  { path: '/arctic-infra', title: 'Arctic Infrastructure', group: 'domains', description: 'Northern route bases and sensors.', tags: ['arctic'] },
  { path: '/global-bases', title: 'Global Bases', group: 'domains', description: 'Forward basing and access agreements.', tags: ['bases'] },
  { path: '/infrastructure', title: 'Military Infrastructure', group: 'domains', description: 'Ports, airfields, and hardened sites.', tags: ['infrastructure'] },
  { path: '/defense-industry', title: 'Defense Industry', group: 'domains', description: 'Prime contractors and production capacity.', tags: ['industry'] },
  { path: '/defense-budget', title: 'Defense Budgets', group: 'domains', description: 'National defense spending.', tags: ['budget'] },
  { path: '/arms-deals', title: 'Arms Deals', group: 'domains', description: 'Major arms transfer tracker.', tags: ['trade'] },
  { path: '/world-map', title: 'World Map', group: 'domains', description: 'Global strategic map view.', tags: ['map'] },
  { path: '/country', title: 'Countries', group: 'domains', description: 'Country profiles and metrics.', tags: ['countries'] },
  { path: '/analytics', title: 'Analytics', group: 'domains', description: 'Simulation and scenario analytics.', tags: ['analytics'] },

  // Diplomacy & Intel
  { path: '/diplomacy', title: 'Diplomacy Matrix', group: 'diplomacy', description: 'Bilateral relations and alignment.', tags: ['diplomacy'] },
  { path: '/alliances', title: 'Alliances', group: 'diplomacy', description: 'Alliance blocs and mutual defense.', tags: ['alliances'] },
  { path: '/alliance-network', title: 'Alliance Network', group: 'diplomacy', description: 'Graph of security partnerships.', tags: ['alliances'] },
  { path: '/treaties', title: 'Treaties', group: 'diplomacy', description: 'Arms control and security treaties.', tags: ['law'] },
  { path: '/peacekeeping', title: 'Peacekeeping', group: 'diplomacy', description: 'UN and regional peace operations.', tags: ['un'] },
  { path: '/proxy-wars', title: 'Proxy Wars', group: 'diplomacy', description: 'Indirect conflict and sponsor networks.', tags: ['proxy'] },
  { path: '/intel-agencies', title: 'Intel Agencies', group: 'diplomacy', description: 'National intelligence services.', tags: ['intel'] },
  { path: '/intel', title: 'Intelligence Overview', group: 'diplomacy', description: 'Intel community reference hub.', tags: ['intel'] },
  { path: '/intel-brief', title: 'Intel Briefings', group: 'diplomacy', description: 'Structured intelligence brief format.', tags: ['intel'] },
  { path: '/info-warfare', title: 'Information Warfare', group: 'diplomacy', description: 'Propaganda, IO, and perception ops.', tags: ['info'] },
  { path: '/national-power', title: 'National Power Index', group: 'diplomacy', description: 'Composite national power metrics.', tags: ['power'] },
  { path: '/global-trade', title: 'Global Trade', group: 'diplomacy', description: 'Trade flows and economic leverage.', tags: ['trade'] },

  // History & Doctrine
  { path: '/history', title: 'Historical Conflicts', group: 'history', description: 'Archive of major wars and campaigns.', tags: ['history'] },
  { path: '/doctrines', title: 'Military Doctrines', group: 'history', description: 'Published doctrine by nation and domain.', tags: ['doctrine'] },
  { path: '/reports', title: 'Reports Archive', group: 'history', description: 'After-action and analytic reports.', tags: ['aar'] },
  { path: '/aar', title: 'After-Action Reports', group: 'history', description: 'AAR templates and examples.', tags: ['aar'] },
  { path: '/refugees', title: 'Refugee Crises', group: 'history', description: 'Displacement and humanitarian impact.', tags: ['humanitarian'] },
  { path: '/missions', title: 'Named Operations', group: 'history', description: 'Historical named military operations.', tags: ['operations'] },
  { path: '/future-warfare', title: 'Future Warfare', group: 'history', description: 'Emerging concepts and next-war thinking.', tags: ['futures'] },
];

/** Duplicate routes merged into canonical codex pages (redirect only). */
export const CODEX_ALIASES: Record<string, string> = {
  '/cyber-ops': '/cyber',
  '/cyber-warfare': '/cyber',
  '/asymmetric': '/asymmetric-warfare',
  '/future': '/future-warfare',
  '/special-operations': '/special-forces',
  '/special-ops': '/special-forces',
  '/diplomacy-deep': '/diplomacy',
  '/alliances-deep': '/alliances',
  '/treaties-detail': '/treaties',
  '/space-assets': '/space-domain',
};

/** Wargame active domain → primary codex article. */
export const DOMAIN_CODEX_PATHS: Record<string, string> = {
  land: '/codex/orbat',
  air: '/codex/air-ops',
  naval: '/codex/submarines',
  cyber: '/codex/cyber',
  space: '/codex/space-domain',
  nuclear: '/codex/nuclear',
  diplomacy: '/codex/diplomacy',
  economic: '/codex/sanctions',
};

export function codexHref(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (normalized.startsWith('/codex')) return normalized;
  return `/codex${normalized}`;
}

export function groupCodexEntries(entries: CodexEntry[]): Record<CodexGroup, CodexEntry[]> {
  const grouped = Object.fromEntries(
    CODEX_GROUP_ORDER.map((group) => [group, [] as CodexEntry[]])
  ) as Record<CodexGroup, CodexEntry[]>;
  for (const entry of entries) {
    grouped[entry.group].push(entry);
  }
  for (const group of CODEX_GROUP_ORDER) {
    grouped[group].sort((a, b) => a.title.localeCompare(b.title));
  }
  return grouped;
}

export function searchCodexEntries(query: string): CodexEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return CODEX_ENTRIES;
  return CODEX_ENTRIES.filter((entry) => {
    const haystack = [
      entry.title,
      entry.description,
      entry.path,
      ...(entry.tags ?? []),
      CODEX_GROUP_LABELS[entry.group],
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function allCodexRedirectSources(): string[] {
  const canonical = CODEX_ENTRIES.map((e) => e.path);
  const aliases = Object.keys(CODEX_ALIASES);
  return [...canonical, ...aliases];
}