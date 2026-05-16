export type SafetyClass = 'safe' | 'caution' | 'blocked';
export type GeneratedBy = 'cyclotomic' | 'grid' | 'manual';
export type BoraRisk = 'low' | 'medium' | 'moderate' | 'high';

export interface LatLng {
  lat: number;
  lon: number;
}

export interface GeoPolygon {
  id: string;
  polygon: LatLng[];
  avgDepthM?: number;
  bottomType?: string;
}

export interface BoatProfile {
  lengthM: number;
  beamM: number;
  chainLengthM: number;
  requestedDepthM: number;
}

export interface Vessel {
  id: string;
  name: string;
  position: LatLng;
  lengthM: number;
  chainLengthM: number;
  safetyBufferM: number;
}

export interface WindState {
  directionDeg: number;
  speedKnots: number;
  boraRisk: BoraRisk;
  forecastShiftDeg: number;
}

export interface BackendWindState {
  currentDirection: number;
  currentSpeedKts: number;
  forecast: {
    boraRisk: BoraRisk;
    shiftDirection: number;
    shiftSpeedKts: number;
  };
}

export interface BayScenario {
  scenarioId: string;
  name: string;
  center: LatLng;
  bayBoundary: LatLng[];
  sandPatches: GeoPolygon[];
  posidoniaZones: GeoPolygon[];
  existingVessels: Vessel[];
  wind: BackendWindState;
  defaults: {
    minDepthM: number;
    maxDepthM: number;
    safetyBufferM: number;
  };
}

export interface CyclotomicPatternRequest {
  nRoot: number;
  maxPatterns: number;
}

export interface RootVector {
  x: number;
  y: number;
}

export interface CyclotomicPattern {
  id: string;
  nRoot: number;
  exponents: number[];
  vectors: number[][];
  residualAbs: number;
  isMinimal: boolean;
  balanceScore: number;
  explanation: string;
}

export interface OptimizeRequest {
  scenarioId: string;
  incomingBoat: BoatProfile;
  requestedBoatCount: number;
  wind: WindState;
  options: {
    useCyclotomic: boolean;
    nRoot: number;
    showRejectedCandidates: boolean;
    safetyBufferM: number;
    maxSpots: number;
    gridSpacingM: number;
  };
}

export interface AnchorSpot {
  id: string;
  position: LatLng;
  ecoScore: number;
  safetyClass: SafetyClass;
  swingRadiusM: number;
  warnings: string[];
  generatedBy?: GeneratedBy;
  clearanceToPosidoniaM?: number;
  clearanceToNearestBoatM?: number;
  cyclotomicPatternId?: string | null;
  patternId?: string | null;
}

export interface RejectedCandidate {
  position: LatLng;
  reason: string;
}

export interface OptimizeResponse {
  recommendedSpots: AnchorSpot[];
  rejectedCandidates: RejectedCandidate[];
  existingVessels: Vessel[];
  cyclotomicPatternsUsed: CyclotomicPattern[];
  metrics: {
    totalCandidates: number;
    accepted: number;
    rejected: number;
    avgEcoScore: number;
    computeTimeMs: number;
    posidoniaAvoided?: number;
    boatsInBay?: number;
  };
}
