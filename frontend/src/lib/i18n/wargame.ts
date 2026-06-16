/** Wargame UI strings — i18n stub (English-only at launch). */

export const wargameStrings = {
  en: {
    'mission.brief': 'Mission brief',
    'mission.turn': 'Turn',
    'mission.situationBrief': 'Situation brief',
    'mission.decisionObjectives': 'Decision objectives',
    'mission.enterTheater': 'Enter theater',
    'mission.briefing': 'Briefing…',
    'mission.generatingArt': 'Generating diagrammatic theater art…',
    'mission.adjudicatingDefault': 'Adjudicating theater… preparing your next decision set',
    'aar.title': 'After-action report',
    'aar.finalScore': 'Final score',
    'aar.turnsFought': 'Turns fought',
    'aar.belligerents': 'Belligerents',
    'aar.share': 'Share',
    'aar.copyLink': 'Copy link',
    'aar.creatingLink': 'Creating link…',
    'aar.startNewWar': 'Start new war',
    'aar.returnHub': 'Return to hub',
    'shared.replay': 'SHARED WAR REPLAY',
    'shared.copyLink': 'Copy replay link',
    'shared.copied': 'Link copied',
  },
} as const;

export type WargameStringKey = keyof (typeof wargameStrings)['en'];
export type WargameLocale = keyof typeof wargameStrings;

export function tWargame(
  key: WargameStringKey,
  locale: WargameLocale = 'en',
): string {
  return wargameStrings[locale][key] ?? wargameStrings.en[key];
}