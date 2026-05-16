import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.models import OptimizeRequest, OptimizeResponse, CyclotomicRequest, CyclotomicPattern, OptimizeMetrics
from app.scenario import load_scenario
from app.optimizer import optimize_spots
from app.cyclotomic import generate_cyclotomic_patterns

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(message)s")
logger = logging.getLogger("anchorai")

app = FastAPI(title="AnchorAI Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_demo_cache: dict[str, OptimizeResponse] = {}


@app.get("/health")
def health():
    return {"status": "ok", "version": "1.0.0"}


@app.get("/api/scenario/piran")
def get_scenario():
    logger.info("GET /api/scenario/piran")
    return load_scenario("piran-demo-v1")


@app.post("/api/cyclotomic/patterns", response_model=list[CyclotomicPattern])
def cyclotomic_patterns(req: CyclotomicRequest):
    logger.info("POST /api/cyclotomic/patterns nRoot=%d", req.nRoot)
    return generate_cyclotomic_patterns(req.nRoot, req.maxPatterns)


@app.post("/api/optimize", response_model=OptimizeResponse)
def optimize(req: OptimizeRequest):
    logger.info("POST /api/optimize scenarioId=%s", req.scenarioId)
    try:
        scenario = load_scenario(req.scenarioId)
        result = optimize_spots(scenario, req)
        _demo_cache["latest"] = result
        return result
    except Exception as e:
        logger.exception("optimize failed: %s", e)
        return OptimizeResponse(
            metrics=OptimizeMetrics(
                totalCandidates=0, accepted=0, rejected=0,
                avgEcoScore=0.0, computeTimeMs=0.0,
                posidoniaAvoided=0, boatsInBay=0,
            )
        )


@app.get("/api/optimize/demo", response_model=OptimizeResponse)
def optimize_demo():
    logger.info("GET /api/optimize/demo")
    if "latest" in _demo_cache:
        return _demo_cache["latest"]
    try:
        scenario = load_scenario("piran-demo-v1")
        req = OptimizeRequest()
        result = optimize_spots(scenario, req)
        _demo_cache["latest"] = result
        return result
    except Exception as e:
        logger.exception("optimize_demo failed: %s", e)
        return OptimizeResponse(
            metrics=OptimizeMetrics(
                totalCandidates=0, accepted=0, rejected=0,
                avgEcoScore=0.0, computeTimeMs=0.0,
                posidoniaAvoided=0, boatsInBay=0,
            )
        )
