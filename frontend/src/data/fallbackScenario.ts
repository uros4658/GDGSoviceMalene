import { AnchorSpot, BayScenario, CyclotomicPattern, OptimizeRequest, OptimizeResponse } from '../api/types';

export const fallbackScenario: BayScenario = {
  scenarioId: 'piran-demo-v1',
  name: 'Piran / Strunjan Bay',
  center: { lat: 45.508, lon: 13.575 },
  bayBoundary: [
    { lat: 45.514, lon: 13.567 },
    { lat: 45.514, lon: 13.582 },
    { lat: 45.512, lon: 13.586 },
    { lat: 45.505, lon: 13.585 },
    { lat: 45.501, lon: 13.58 },
    { lat: 45.5, lon: 13.57 },
    { lat: 45.503, lon: 13.564 },
    { lat: 45.51, lon: 13.563 },
  ],
  sandPatches: [
    {
      id: 'sand-1',
      polygon: [
        { lat: 45.51, lon: 13.571 },
        { lat: 45.511, lon: 13.575 },
        { lat: 45.509, lon: 13.577 },
        { lat: 45.508, lon: 13.573 },
      ],
      avgDepthM: 5,
      bottomType: 'sand',
    },
    {
      id: 'sand-2',
      polygon: [
        { lat: 45.506, lon: 13.576 },
        { lat: 45.507, lon: 13.58 },
        { lat: 45.505, lon: 13.581 },
        { lat: 45.504, lon: 13.577 },
      ],
      avgDepthM: 7,
      bottomType: 'sand',
    },
  ],
  posidoniaZones: [
    {
      id: 'posidonia-1',
      polygon: [
        { lat: 45.512, lon: 13.568 },
        { lat: 45.513, lon: 13.572 },
        { lat: 45.511, lon: 13.573 },
        { lat: 45.51, lon: 13.569 },
      ],
    },
  ],
  existingVessels: [
    {
      id: 'ais-vessel-1',
      name: 'SV Adriatic Wind',
      position: { lat: 45.509, lon: 13.574 },
      lengthM: 12,
      chainLengthM: 25,
      safetyBufferM: 5,
    },
  ],
  wind: {
    currentDirection: 225,
    currentSpeedKts: 8,
    forecast: {
      boraRisk: 'moderate',
      shiftDirection: 45,
      shiftSpeedKts: 25,
    },
  },
  defaults: {
    minDepthM: 3,
    maxDepthM: 15,
    safetyBufferM: 5,
  },
};

export const fallbackPatterns: CyclotomicPattern[] = [
  {
    id: 'fallback-n12-0',
    nRoot: 12,
    exponents: [0, 6],
    vectors: [
      [1, 0],
      [-1, 0],
    ],
    residualAbs: 0,
    isMinimal: true,
    balanceScore: 1,
    explanation: 'Fallback balanced pair for N=12.',
  },
  {
    id: 'fallback-n12-6',
    nRoot: 12,
    exponents: [0, 4, 8],
    vectors: [
      [1, 0],
      [-0.5, 0.866],
      [-0.5, -0.866],
    ],
    residualAbs: 0,
    isMinimal: false,
    balanceScore: 1,
    explanation: 'Fallback triangular root-of-unity layout.',
  },
];

export function createMockOptimizeResponse(req: OptimizeRequest): OptimizeResponse {
  const swingRadiusM = req.incomingBoat.chainLengthM + 0.5 * req.incomingBoat.lengthM + req.options.safetyBufferM;
  const crowdedPenalty = Math.max(0, req.requestedBoatCount - 6) * 3;
  const boraPenalty = req.wind.boraRisk === 'high' ? 9 : req.wind.boraRisk === 'medium' || req.wind.boraRisk === 'moderate' ? 3 : 0;
  const maxSpots = Math.min(req.options.maxSpots, Math.max(2, 9 - Math.floor(req.requestedBoatCount / 2)));
  const baseSpots = [
    { lat: 45.5095, lon: 13.574, clearanceToPosidoniaM: 180, clearanceToNearestBoatM: 90 },
    { lat: 45.5085, lon: 13.576, clearanceToPosidoniaM: 220, clearanceToNearestBoatM: 75 },
    { lat: 45.5055, lon: 13.578, clearanceToPosidoniaM: 420, clearanceToNearestBoatM: 280 },
    { lat: 45.5045, lon: 13.579, clearanceToPosidoniaM: 450, clearanceToNearestBoatM: 310 },
    { lat: 45.5065, lon: 13.577, clearanceToPosidoniaM: 350, clearanceToNearestBoatM: 200 },
    { lat: 45.5035, lon: 13.578, clearanceToPosidoniaM: 480, clearanceToNearestBoatM: 340 },
  ];

  const recommendedSpots: AnchorSpot[] = baseSpots.slice(0, maxSpots).map((spot, index) => {
    const ecoScore = Math.max(61, 92 - index * 4 - crowdedPenalty - boraPenalty);
    return {
      id: `mock-spot-${index + 1}`,
      position: { lat: spot.lat, lon: spot.lon },
      ecoScore,
      safetyClass: ecoScore >= 80 ? 'safe' : 'caution',
      swingRadiusM,
      warnings: req.wind.boraRisk === 'high' ? ['Bora overnight shift: verify holding and extra scope'] : [],
      generatedBy: req.options.useCyclotomic ? 'cyclotomic' : 'grid',
      clearanceToPosidoniaM: spot.clearanceToPosidoniaM,
      clearanceToNearestBoatM: spot.clearanceToNearestBoatM,
      cyclotomicPatternId: req.options.useCyclotomic ? fallbackPatterns[index % fallbackPatterns.length].id : null,
      patternId: req.options.useCyclotomic ? fallbackPatterns[index % fallbackPatterns.length].id : null,
    };
  });

  const rejectedCandidates = [
    { position: { lat: 45.5115, lon: 13.570 }, reason: 'swing circle intersects Posidonia' },
    { position: { lat: 45.5092, lon: 13.5735 }, reason: 'swing circle overlaps existing vessel' },
    { position: { lat: 45.513, lon: 13.58 }, reason: 'outside sand patch' },
    { position: { lat: 45.499, lon: 13.582 }, reason: 'outside bay' },
    { position: { lat: 45.511, lon: 13.5695 }, reason: 'protected seagrass buffer' },
  ];

  return {
    recommendedSpots,
    rejectedCandidates,
    existingVessels: fallbackScenario.existingVessels,
    cyclotomicPatternsUsed: req.options.useCyclotomic ? fallbackPatterns : [],
    metrics: {
      totalCandidates: 42,
      accepted: recommendedSpots.length,
      rejected: rejectedCandidates.length,
      avgEcoScore: Math.round(recommendedSpots.reduce((sum, spot) => sum + spot.ecoScore, 0) / recommendedSpots.length),
      computeTimeMs: 18.7,
      posidoniaAvoided: rejectedCandidates.filter((candidate) => candidate.reason.toLowerCase().includes('posidonia')).length,
      boatsInBay: fallbackScenario.existingVessels.length + recommendedSpots.length,
    },
  };
}
