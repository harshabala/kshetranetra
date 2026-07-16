export interface ScenarioPreset {
  id: string;
  title: string;
  subtitle: string;
  /** One-line "why play this" hook for hub cards. */
  hook?: string;
  prompt: string;
  region: { lat: number; lng: number };
  tags: string[];
  /** ISO codes the player may command (used by /play side selector). */
  sides?: string[];
  defaultSide?: string;
  triggers?: import('./wargame').TriggerCard[];
  curation?: import('./wargame').WargamePresetSummary['curation'];
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "errant-missile",
    title: "ERRANT MISSILE",
    subtitle: "BrahMos misfire — India / Pakistan",
    hook: "Command the 2022 BrahMos crisis — nuclear hair-triggers, hour by hour.",
    prompt:
      "An Indian BrahMos cruise missile accidentally lands in Pakistan near the Line of Control (March 2022 incident). Play out the escalation: Pakistan's response, potential Chinese involvement, nuclear thresholds, and who prevails based on each side's actual forces.",
    region: { lat: 32.5, lng: 74.5 },
    tags: ["asia", "missile", "nuclear-risk"],
    sides: ["IND", "PAK"],
    defaultSide: "IND",
  },
  {
    id: "india-china-lac",
    title: "LAC ESCALATION",
    subtitle: "India vs China — Ladakh Border",
    hook: "High-altitude armor and air duels along the LAC — can diplomats stop Galwan 2.0?",
    prompt:
      "Simulate a military escalation between India and China along the Line of Actual Control in Ladakh, including air force deployments and naval positioning in the Indian Ocean",
    region: { lat: 34.5, lng: 77.5 },
    tags: ["asia", "border", "conventional"],
    sides: ["IND", "CHN"],
    defaultSide: "IND",
  },
  {
    id: "taiwan-strait",
    title: "TAIWAN STRAIT CRISIS",
    subtitle: "China vs Taiwan + US Intervention",
    hook: "Blockade, carriers, and alliance signaling in the world's hottest strait.",
    prompt:
      "Simulate a Chinese military blockade of Taiwan with US Navy carrier group intervention in the Taiwan Strait",
    region: { lat: 24.0, lng: 121.0 },
    tags: ["asia", "naval", "great-power"],
    sides: ["TWN", "CHN", "USA"],
    defaultSide: "TWN",
  },
  {
    id: "india-pakistan-two-front",
    title: "TWO-FRONT WAR",
    subtitle: "India vs China + Pakistan",
    hook: "Fight China on the LAC and Pakistan on the LoC simultaneously — India's nightmare.",
    prompt:
      "Simulate a two-front war where India faces simultaneous military pressure from China along the LAC and Pakistan along the Line of Control, with naval engagements in the Arabian Sea",
    region: { lat: 28.5, lng: 77.0 },
    tags: ["asia", "multi-front", "conventional"],
    sides: ["IND", "CHN", "PAK"],
    defaultSide: "IND",
  },
  {
    id: "nato-russia-ukraine",
    title: "NATO-RUSSIA ESCALATION",
    subtitle: "Ukraine Theater — NATO Article 5",
    hook: "Article 5 invoked — Baltic mobilization meets Russian escalation calculus.",
    prompt:
      "Simulate a NATO-Russia escalation originating from the Ukraine conflict, with Russian strikes on NATO logistics in Poland triggering Article 5 collective defense and Baltic theater mobilization",
    region: { lat: 50.4, lng: 30.5 },
    tags: ["europe", "nuclear-risk", "great-power"],
    sides: ["USA", "RUS", "UKR"],
    defaultSide: "USA",
  },
  {
    id: "iran-israel",
    title: "PERSIAN GULF FLASHPOINT",
    subtitle: "Iran vs Israel + Gulf States",
    hook: "Missile barrages, Hormuz closure, and a northern front from Lebanon.",
    prompt:
      "Simulate an Iran-Israel conflict with Iranian missile barrages, Israeli air strikes on nuclear facilities, Strait of Hormuz blockade, and Hezbollah opening a northern front from Lebanon",
    region: { lat: 32.0, lng: 50.0 },
    tags: ["middle-east", "missile", "proxy"],
    sides: ["ISR", "IRN"],
    defaultSide: "ISR",
  },
  {
    id: "south-china-sea",
    title: "SOUTH CHINA SEA STANDOFF",
    subtitle: "China vs Philippines + ASEAN",
    prompt:
      "Simulate a South China Sea standoff where China enforces territorial claims around the Spratly Islands, Philippines invokes mutual defense treaty with the US, and ASEAN naval patrols escalate tensions",
    region: { lat: 14.6, lng: 114.3 },
    tags: ["asia", "naval", "territorial"],
    sides: ["PHL", "CHN", "USA"],
    defaultSide: "PHL",
  },
  {
    id: "korean-peninsula",
    title: "KOREAN PENINSULA CRISIS",
    subtitle: "North Korea vs South Korea + US",
    prompt:
      "Simulate a North Korean artillery bombardment of Seoul triggering US-South Korean combined forces response, with potential Chinese intervention along the Yalu River and Japanese Self-Defense Force activation",
    region: { lat: 37.5, lng: 127.0 },
    tags: ["asia", "nuclear-risk", "alliance"],
    sides: ["KOR", "PRK", "USA"],
    defaultSide: "KOR",
  },
  {
    id: "arctic-resource-war",
    title: "ARCTIC RESOURCE WAR",
    subtitle: "Russia vs NATO — Northern Sea Route",
    prompt:
      "Simulate a conflict over Arctic resource claims and the Northern Sea Route, with Russian Northern Fleet operations, NATO submarine patrols under the ice cap, and Norwegian and Canadian territorial disputes",
    region: { lat: 71.7, lng: 25.0 },
    tags: ["arctic", "naval", "resource"],
    sides: ["RUS", "USA", "NOR"],
    defaultSide: "NOR",
  },
];

/** Default belligerent ISO codes when a custom prompt is used. */
export const DEFAULT_WARGAME_SIDES = [
  'IND', 'PAK', 'CHN', 'USA', 'RUS', 'TWN', 'ISR', 'IRN', 'KOR', 'JPN',
] as const;
