/** Build Next.js redirects/rewrites for /codex/* (used by next.config.js). */

const CODEX_EXCLUDED_PREFIXES = [
  '/play',
  '/my-wars',
  '/settings',
  '/admin',
  '/shared',
  '/login',
  '/register',
  '/onboarding',
  '/help',
  '/war-room',
  '/scenario',
  '/scenarios',
  '/simulation',
  '/compare',
  '/dashboard',
  '/docs',
  '/codex',
  '/api',
];

const CODEX_ALIASES = {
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
  '/drones': '/uavs',
  '/electronic-warfare': '/ew',
  '/dew': '/directed-energy',
  '/space': '/space-domain',
  '/nuclear-forces': '/nuclear',
  '/proliferation': '/wmd-tracker',
  '/intel': '/intel-agencies',
  '/alliance-network': '/alliances',
};

const CODEX_CANONICAL_PATHS = [
  '/orbat', '/inventory', '/force-browser', '/force-posture', '/military-balance', '/units',
  '/reserves', '/paramilitary', '/special-forces', '/training', '/exercises', '/academies',
  '/task-force', '/head-to-head', '/missiles', '/uavs', '/air-ops', '/air-defense',
  '/airfields', '/submarines', '/recon', '/satellite-recon', '/elint', '/ew',
  '/directed-energy', '/hypersonic', '/urban-warfare', '/jungle-warfare', '/arctic-warfare',
  '/asymmetric-warfare', '/nuclear', '/nuclear-c2', '/wmd-tracker',
  '/defcon', '/command-control', '/cyber', '/cyber/incidents', '/space-domain', '/sat-comms',
  '/pnt', '/terrain', '/theaters', '/flashpoints', '/active-conflicts', '/events', '/escalation',
  '/decision-game', '/wargames', '/logistics', '/supply-chains', '/shipping', '/chokepoints',
  '/sanctions', '/economic-warfare', '/energy', '/food-security', '/water-security', '/calculator',
  '/impact', '/resources', '/rare-earth', '/semiconductors', '/power-grids', '/pipelines',
  '/undersea-cables', '/arctic-infra', '/global-bases', '/infrastructure', '/defense-industry',
  '/defense-budget', '/arms-deals', '/world-map', '/country', '/analytics', '/diplomacy',
  '/alliances', '/treaties', '/peacekeeping', '/proxy-wars', '/intel-agencies',
  '/intel-brief', '/info-warfare', '/national-power', '/global-trade', '/history',
  '/doctrines', '/reports', '/aar', '/refugees', '/missions', '/future-warfare',
];

function isExcluded(path) {
  return CODEX_EXCLUDED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
}

export function getCodexRewrites() {
  return [
    {
      source: '/codex/:path*',
      destination: '/:path*',
    },
  ];
}

export function getCodexRedirects() {
  const redirects = [];

  for (const path of CODEX_CANONICAL_PATHS) {
    if (isExcluded(path)) continue;
    redirects.push({
      source: path,
      destination: `/codex${path}`,
      permanent: false,
    });
  }

  for (const [alias, target] of Object.entries(CODEX_ALIASES)) {
    redirects.push({
      source: alias,
      destination: `/codex${target}`,
      permanent: false,
    });
    redirects.push({
      source: `/codex${alias}`,
      destination: `/codex${target}`,
      permanent: false,
    });
  }

  return redirects;
}