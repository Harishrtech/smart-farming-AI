"""
Climate-Aware Smart Farming Prediction System
FastAPI Backend - main.py
"""

import os
import pickle
import logging
import traceback
from contextlib import asynccontextmanager
from datetime import datetime
from typing import Optional

import numpy as np
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field, field_validator
from sklearn.preprocessing import LabelEncoder
from sklearn.pipeline import Pipeline
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
import httpx

# ─── Load Environment ──────────────────────────────────────────────────────────
load_dotenv()

# ─── Logging Setup ────────────────────────────────────────────────────────────
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()
logging.basicConfig(
    level=getattr(logging, LOG_LEVEL, logging.INFO),
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("smart_farming")

# ─── Constants ────────────────────────────────────────────────────────────────
MODEL_PATH = os.getenv("MODEL_PATH", "crop_model.pkl")
MONGO_URI  = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DB_NAME    = os.getenv("DB_NAME", "smart_farming")
# Weather now uses Open-Meteo (free, no API key required)
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:3000").split(",")

# ─── Crop Profit Estimates (USD / ton) ────────────────────────────────────────
PROFIT_MAP = {
    "rice": 320, "maize": 180, "chickpea": 550, "kidneybeans": 600,
    "pigeonpeas": 480, "mothbeans": 510, "mungbean": 530, "blackgram": 520,
    "lentil": 620, "pomegranate": 1400, "banana": 400, "mango": 900,
    "grapes": 1100, "watermelon": 250, "muskmelon": 300, "apple": 1200,
    "orange": 700, "papaya": 350, "coconut": 600, "cotton": 750,
    "jute": 300, "coffee": 3000,
}

CROP_REASONS = {
    "rice":        "Thrives in high humidity and waterlogged soil; ideal with pH 5.5–6.5.",
    "maize":       "Prefers moderate rainfall and well-drained loamy soil.",
    "chickpea":    "Drought-tolerant legume; fixes atmospheric nitrogen, boosting soil fertility.",
    "kidneybeans": "Requires cool temperatures and moderate rainfall with well-drained soil.",
    "pigeonpeas":  "Heat-tolerant and deep-rooted; excellent for semi-arid zones.",
    "mothbeans":   "Extremely drought-resistant; thrives in hot, arid conditions.",
    "mungbean":    "Fast growing; good for warm climates with low-to-moderate rainfall.",
    "blackgram":   "Nitrogen-fixing legume; grows well in tropical climates.",
    "lentil":      "Cold-tolerant; performs best in well-drained alkaline soils.",
    "pomegranate": "Thrives in hot, dry climates; tolerant of saline and alkaline soils.",
    "banana":      "Requires high humidity, warm temperatures, and high potassium.",
    "mango":       "Loves dry winters and wet summers; sensitive to frost.",
    "grapes":      "Prefers well-drained, slightly acidic soil with a long dry summer.",
    "watermelon":  "Needs warm temperatures, sandy loam, and moderate rainfall.",
    "muskmelon":   "Best in warm, dry climates with sandy loam and good drainage.",
    "apple":       "Requires cold winters (chilling hours); prefers sandy loam with good pH.",
    "orange":      "Subtropical fruit; needs well-drained soil and moderate humidity.",
    "papaya":      "Tropical crop; extremely sensitive to waterlogging and frost.",
    "coconut":     "Coastal crop; tolerates saline soil and high humidity.",
    "cotton":      "Requires warm temperatures, moderate rainfall, deep alluvial soil.",
    "jute":        "Monsoon crop; thrives in warm, humid climates with alluvial soil.",
    "coffee":      "Requires shade, high humidity, acidic soil, and ideal altitude.",
}

# ─── Global State ─────────────────────────────────────────────────────────────
model: Optional[Pipeline]      = None
label_encoder: Optional[LabelEncoder] = None
db_client = None
db = None


# ─── Lifespan (replaces deprecated on_event) ─────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    global model, label_encoder, db_client, db

    # Load ML model
    if not os.path.exists(MODEL_PATH):
        logger.warning("Model file '%s' not found. Run train_model.py first.", MODEL_PATH)
    else:
        with open(MODEL_PATH, "rb") as f:
            payload = pickle.load(f)
        model = payload["model"]
        label_encoder = payload["label_encoder"]
        logger.info("Model loaded successfully from '%s'.", MODEL_PATH)

    # Connect to MongoDB
    try:
        db_client = AsyncIOMotorClient(MONGO_URI, serverSelectionTimeoutMS=3000)
        await db_client.server_info()
        db = db_client[DB_NAME]
        logger.info("MongoDB connected → %s / %s", MONGO_URI, DB_NAME)
    except Exception as exc:
        logger.warning("MongoDB not available (%s). Predictions will not be persisted.", exc)

    yield  # ← app runs here

    if db_client:
        db_client.close()
        logger.info("MongoDB connection closed.")


# ─── App Initialization (after lifespan is defined) ───────────────────────────
app = FastAPI(
    title="Climate-Aware Smart Farming Prediction API",
    description="ML-powered crop recommendation system",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Schemas ──────────────────────────────────────────────────────────────────
class PredictRequest(BaseModel):
    nitrogen:    float = Field(..., ge=0, le=200, description="Nitrogen content in soil (kg/ha)")
    phosphorus:  float = Field(..., ge=0, le=200, description="Phosphorus content in soil (kg/ha)")
    potassium:   float = Field(..., ge=0, le=200, description="Potassium content in soil (kg/ha)")
    ph:          float = Field(..., ge=0.0, le=14.0, description="Soil pH (0–14)")
    temperature: float = Field(..., ge=-10, le=60,  description="Temperature in °C")
    humidity:    float = Field(..., ge=0, le=100,   description="Relative humidity (%)")
    rainfall:    float = Field(..., ge=0, le=500,   description="Rainfall in mm")

    @field_validator("ph")
    @classmethod
    def validate_ph(cls, v):
        if not (0 <= v <= 14):
            raise ValueError("pH must be between 0 and 14.")
        return round(v, 2)


class PredictResponse(BaseModel):
    recommended_crop:  str
    confidence_score:  float
    all_probabilities: dict
    reason:            str
    profit_estimate:   dict


class WeatherResponse(BaseModel):
    temperature: float
    humidity:    float
    city:        str
    description: str


# ─── Exception Handlers ───────────────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled exception: %s\n%s", exc, traceback.format_exc())
    return JSONResponse(status_code=500, content={"detail": "Internal server error."})


# ─── Routes ───────────────────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
async def root():
    return {"status": "ok", "service": "Smart Farming Prediction API", "version": "1.0.0"}


@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "status": "ok",
        "model_loaded": model is not None,
        "db_connected": db is not None,
        "timestamp": datetime.utcnow().isoformat(),
    }


@app.post("/predict", response_model=PredictResponse, tags=["Prediction"])
async def predict_crop(request: PredictRequest):
    if model is None or label_encoder is None:
        raise HTTPException(status_code=503, detail="ML model not loaded. Run train_model.py first.")

    le: LabelEncoder = label_encoder  # narrowed type for type checkers

    features = np.array([[
        request.nitrogen,
        request.phosphorus,
        request.potassium,
        request.temperature,
        request.humidity,
        request.ph,
        request.rainfall,
    ]])

    try:
        proba   = model.predict_proba(features)[0]
        top_idx = int(np.argmax(proba))
        crop_encoded = model.classes_[top_idx]
        crop_name    = le.inverse_transform([crop_encoded])[0]
        confidence   = round(float(proba[top_idx]) * 100, 2)

        # Build full probability dict (top 5 only for readability)
        sorted_indices = np.argsort(proba)[::-1][:5]
        all_proba = {
            le.inverse_transform([model.classes_[i]])[0]: round(float(proba[i]) * 100, 2)
            for i in sorted_indices
        }

        profit_per_ton = PROFIT_MAP.get(crop_name.lower(), 400)
        reason         = CROP_REASONS.get(crop_name.lower(), "Soil and climate conditions match this crop profile.")

        response_data = PredictResponse(
            recommended_crop=crop_name,
            confidence_score=confidence,
            all_probabilities=all_proba,
            reason=reason,
            profit_estimate={
                "price_per_ton_usd": profit_per_ton,
                "estimated_yield_tons_per_ha": 2.5,
                "estimated_profit_usd_per_ha": round(profit_per_ton * 2.5, 2),
                "note": "Based on average yield. Actual results vary.",
            },
        )

        # Persist to MongoDB (non-blocking)
        if db is not None:
            try:
                await db.predictions.insert_one({
                    "input":  request.dict(),
                    "output": response_data.dict(),
                    "timestamp": datetime.utcnow(),
                })
            except Exception as db_exc:
                logger.warning("Failed to persist prediction: %s", db_exc)

        logger.info("Prediction → %s (%.2f%%) for input: %s", crop_name, confidence, request.dict())
        return response_data

    except Exception as exc:
        logger.error("Prediction error: %s\n%s", exc, traceback.format_exc())
        raise HTTPException(status_code=500, detail=f"Prediction failed: {str(exc)}")


@app.get("/weather", response_model=WeatherResponse, tags=["Weather"])
async def get_weather(city: Optional[str] = None, lat: Optional[float] = None, lon: Optional[float] = None):
    """
    Fetch live weather using Open-Meteo (100% free, no API key required).
    Accepts either ?city=London  OR  ?lat=51.5&lon=-0.12 (coordinates from browser geolocation).
    """
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:

            # ── Resolve city name → coordinates via Open-Meteo geocoding ──────
            if city and lat is None:
                geo_url = (
                    f"https://geocoding-api.open-meteo.com/v1/search"
                    f"?name={city}&count=1&language=en&format=json"
                )
                geo_resp = await client.get(geo_url)
                geo_data = geo_resp.json()
                results  = geo_data.get("results")
                if not results:
                    raise HTTPException(status_code=404, detail=f"City '{city}' not found.")
                lat      = results[0]["latitude"]
                lon      = results[0]["longitude"]
                city     = results[0].get("name", city)

            elif lat is None or lon is None:
                raise HTTPException(status_code=422, detail="Provide either ?city=Name or ?lat=&lon=")

            # ── Fetch current weather from Open-Meteo ─────────────────────────
            wx_url = (
                f"https://api.open-meteo.com/v1/forecast"
                f"?latitude={lat}&longitude={lon}"
                f"&current=temperature_2m,relative_humidity_2m,weathercode"
                f"&forecast_days=1"
            )
            wx_resp = await client.get(wx_url)
            if wx_resp.status_code != 200:
                raise HTTPException(status_code=502, detail="Weather service unavailable.")

            wx = wx_resp.json()["current"]

            # Map WMO weather codes to human-readable descriptions
            wmo_code = wx.get("weathercode", 0)
            WMO = {
                0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
                45: "Foggy", 48: "Depositing rime fog",
                51: "Light drizzle", 53: "Moderate drizzle", 55: "Dense drizzle",
                61: "Slight rain", 63: "Moderate rain", 65: "Heavy rain",
                71: "Slight snow", 73: "Moderate snow", 75: "Heavy snow",
                80: "Slight rain showers", 81: "Moderate rain showers", 82: "Violent rain showers",
                95: "Thunderstorm", 96: "Thunderstorm with hail",
            }
            description = WMO.get(wmo_code, f"Code {wmo_code}")

            city_name = city if city else f"{lat:.2f}°, {lon:.2f}°"
            return WeatherResponse(
                temperature=round(wx["temperature_2m"], 1),
                humidity=int(wx["relative_humidity_2m"]),
                city=city_name,
                description=description,
            )

    except HTTPException:
        raise
    except Exception as exc:
        logger.error("Weather fetch error: %s", exc)
        raise HTTPException(status_code=502, detail=f"Failed to fetch weather: {str(exc)}")


@app.get("/history", tags=["History"])
async def get_history(limit: int = 10):
    if db is None:
        return {"message": "MongoDB not connected.", "data": []}
    cursor = db.predictions.find({}, {"_id": 0}).sort("timestamp", -1).limit(limit)
    history = await cursor.to_list(length=limit)
    return {"data": history}


@app.get("/crops", tags=["Info"])
async def list_crops():
    return {
        "crops": list(CROP_REASONS.keys()),
        "profit_estimates": PROFIT_MAP,
    }
