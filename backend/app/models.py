from pydantic import BaseModel, Field, field_validator
from typing import Optional


class LatLon(BaseModel):
    lat: float
    lon: float


class VesselInfo(BaseModel):
    id: str
    name: str = ""
    position: LatLon
    lengthM: float = 10.0
    chainLengthM: float = 20.0
    safetyBufferM: float = 5.0


class IncomingBoat(BaseModel):
    lengthM: float = 10.0
    beamM: float = 3.2
    chainLengthM: float = 30.0
    requestedDepthM: float = 5.0


class WindState(BaseModel):
    directionDeg: float = 60.0
    speedKnots: float = 12.0
    boraRisk: str = "low"
    forecastShiftDeg: float = 180.0


class OptimizeOptions(BaseModel):
    useCyclotomic: bool = True
    nRoot: int = 6
    showRejectedCandidates: bool = True
    safetyBufferM: float = 8.0
    maxSpots: int = 6
    gridSpacingM: float = 30.0


class OptimizeRequest(BaseModel):
    scenarioId: str = "piran-demo-v1"
    incomingBoat: Optional[IncomingBoat] = None
    requestedBoatCount: int = 6
    wind: Optional[WindState] = None
    options: Optional[OptimizeOptions] = None
    boatLengthM: float = 10.0
    chainLengthM: float = 25.0
    safetyBufferM: float = 5.0
    maxSpots: int = 5
    useCyclotomic: bool = True
    nRoot: int = 6
    gridSpacingM: float = 30.0

    @field_validator("boatLengthM")
    @classmethod
    def clamp_boat_length(cls, v: float) -> float:
        return max(3.0, min(50.0, v))

    @field_validator("chainLengthM")
    @classmethod
    def clamp_chain_length(cls, v: float) -> float:
        return max(5.0, min(150.0, v))

    @field_validator("safetyBufferM")
    @classmethod
    def clamp_safety_buffer(cls, v: float) -> float:
        return max(0.0, min(50.0, v))

    @field_validator("maxSpots")
    @classmethod
    def clamp_max_spots(cls, v: int) -> int:
        return max(1, min(20, v))

    @field_validator("nRoot")
    @classmethod
    def clamp_n_root(cls, v: int) -> int:
        return max(3, min(24, v))

    def resolve(self) -> "ResolvedRequest":
        if self.incomingBoat:
            boat_length = max(3.0, min(50.0, self.incomingBoat.lengthM))
            chain_length = max(5.0, min(150.0, self.incomingBoat.chainLengthM))
        else:
            boat_length = self.boatLengthM
            chain_length = self.chainLengthM

        if self.options:
            use_cyclotomic = self.options.useCyclotomic
            n_root = max(3, min(24, self.options.nRoot))
            safety_buffer = max(0.0, min(50.0, self.options.safetyBufferM))
            max_spots = max(1, min(20, self.options.maxSpots))
            grid_spacing = max(10.0, min(100.0, self.options.gridSpacingM))
        else:
            use_cyclotomic = self.useCyclotomic
            n_root = self.nRoot
            safety_buffer = self.safetyBufferM
            max_spots = self.maxSpots
            grid_spacing = self.gridSpacingM

        if self.wind:
            bora_risk = self.wind.boraRisk
        else:
            bora_risk = None

        return ResolvedRequest(
            scenarioId=self.scenarioId,
            boatLengthM=boat_length,
            chainLengthM=chain_length,
            safetyBufferM=safety_buffer,
            maxSpots=max_spots,
            useCyclotomic=use_cyclotomic,
            nRoot=n_root,
            gridSpacingM=grid_spacing,
            boraRiskOverride=bora_risk,
        )


class ResolvedRequest(BaseModel):
    scenarioId: str
    boatLengthM: float
    chainLengthM: float
    safetyBufferM: float
    maxSpots: int
    useCyclotomic: bool
    nRoot: int
    gridSpacingM: float
    boraRiskOverride: Optional[str] = None


class CyclotomicPattern(BaseModel):
    id: str
    nRoot: int
    exponents: list[int]
    vectors: list[list[float]]
    residualAbs: float
    isMinimal: bool
    balanceScore: float
    explanation: str


class CyclotomicRequest(BaseModel):
    nRoot: int = 6
    maxPatterns: int = 10


class RecommendedSpot(BaseModel):
    id: str
    position: LatLon
    ecoScore: float
    safetyClass: str
    swingRadiusM: float
    warnings: list[str] = Field(default_factory=list)
    cyclotomicPatternId: Optional[str] = None
    generatedBy: str = "grid"
    clearanceToPosidoniaM: float = 0.0
    clearanceToNearestBoatM: float = 0.0


class RejectedCandidate(BaseModel):
    position: LatLon
    reason: str


class OptimizeMetrics(BaseModel):
    totalCandidates: int
    accepted: int
    rejected: int
    avgEcoScore: float
    computeTimeMs: float
    posidoniaAvoided: int = 0
    boatsInBay: int = 0


class OptimizeResponse(BaseModel):
    recommendedSpots: list[RecommendedSpot] = Field(default_factory=list)
    rejectedCandidates: list[RejectedCandidate] = Field(default_factory=list)
    existingVessels: list[VesselInfo] = Field(default_factory=list)
    cyclotomicPatternsUsed: list[CyclotomicPattern] = Field(default_factory=list)
    metrics: OptimizeMetrics
