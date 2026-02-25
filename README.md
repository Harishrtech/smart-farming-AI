# 🌾 Climate-Aware Smart Farming Prediction System

> AI-powered crop recommendation using soil, climate, and market data.

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI-009688?logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React+Vite-61DAFB?logo=react)](https://react.dev)
[![ML](https://img.shields.io/badge/ML-Random%20Forest-F7931E?logo=scikit-learn)](https://scikit-learn.org)
[![MongoDB](https://img.shields.io/badge/DB-MongoDB-47A248?logo=mongodb)](https://mongodb.com)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🌱 **Crop Prediction** | Random Forest model recommends the best crop |
| 📊 **Confidence Score** | Shows prediction confidence with visual bar |
| 🌤 **Live Weather** | Auto-fills temperature & humidity via OpenWeatherMap |
| 💰 **Profit Estimator** | Mock profitability analysis per hectare |
| 📈 **Interactive Charts** | Bar charts via Recharts |
| 🗄 **History** | Prediction history stored in MongoDB |
| 🐳 **Docker Ready** | Full docker-compose for one-command startup |
| ☁️ **AWS Deployable** | EC2, ECS Fargate, and Elastic Beanstalk guides |

---

## 🏗 Project Structure

```
├── backend/
│   ├── main.py              ← FastAPI app (predict, weather, history)
│   ├── train_model.py       ← Train & save Random Forest model
│   ├── generate_dataset.py  ← Generate synthetic crop dataset
│   ├── crop_dataset.csv     ← Generated after running generate_dataset.py
│   ├── crop_model.pkl       ← Trained model (generated after training)
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── farmingApi.js       ← Axios API client
│   │   ├── components/
│   │   │   ├── CropForm.jsx        ← Input form
│   │   │   ├── ResultCard.jsx      ← Prediction result display
│   │   │   ├── NutrientChart.jsx   ← Recharts bar charts
│   │   │   ├── WeatherFetcher.jsx  ← OpenWeatherMap integration
│   │   │   ├── ProfitEstimator.jsx ← Profit estimation UI
│   │   │   ├── HistoryPanel.jsx    ← MongoDB prediction history
│   │   │   └── Header.jsx          ← Nav bar
│   │   ├── pages/
│   │   │   └── Home.jsx            ← Main page
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .env
│
├── docker-compose.yml
├── DEPLOYMENT.md
└── README.md
```

---

## 🚀 Quick Start (Local Development)

### Prerequisites

- Python 3.10+
- Node.js 20+
- MongoDB (optional – predictions won't be saved without it)
- OpenWeatherMap API key (optional – for live weather)

---

### 1. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Linux/macOS

# Install dependencies
pip install -r requirements.txt

# Generate sample dataset
python generate_dataset.py

# Train the model (creates crop_model.pkl)
python train_model.py

# Configure environment
copy .env .env.local       # Windows
# cp .env .env.local       # Linux/macOS
# Edit .env and set your OPENWEATHERMAP_API_KEY

# Start the API server
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

API will be live at: http://localhost:8000
Interactive docs: http://localhost:8000/docs

---

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Configure (optional)
# Edit .env and set VITE_API_BASE_URL if backend is on a different host

# Start dev server
npm run dev
```

Frontend will be live at: http://localhost:5173

---

### 3. Docker Compose (All-in-One)

```bash
# From the root directory
docker compose up -d --build

# Services:
#   Frontend:  http://localhost
#   Backend:   http://localhost:8000
#   MongoDB:   localhost:27017
```

---

## 🔌 API Reference

### POST /predict

Predict the best crop for given soil and climate conditions.

**Request:**
```json
{
  "nitrogen":    80,
  "phosphorus":  45,
  "potassium":   40,
  "ph":          6.0,
  "temperature": 25.0,
  "humidity":    82.0,
  "rainfall":    200.0
}
```

**Response:**
```json
{
  "recommended_crop":  "rice",
  "confidence_score":  94.5,
  "all_probabilities": { "rice": 94.5, "maize": 3.2, "jute": 1.5, ... },
  "reason":            "Thrives in high humidity and waterlogged soil...",
  "profit_estimate": {
    "price_per_ton_usd": 320,
    "estimated_yield_tons_per_ha": 2.5,
    "estimated_profit_usd_per_ha": 800.0,
    "note": "Based on average yield."
  }
}
```

### GET /weather?city=London

Fetch live temperature & humidity.

### GET /history?limit=10

Get recent predictions from MongoDB.

### GET /health

Server health and model status.

---

## 🌡 Supported Crops (22)

| Crop | Ideal Conditions |
|------|----------------|
| Rice | High humidity, waterlogged soil |
| Maize | Moderate rainfall, loamy soil |
| Chickpea | Drought-tolerant, nitrogen-fixing |
| Kidney Beans | Cool temperatures, well-drained |
| Pigeon Peas | Heat-tolerant, semi-arid |
| Moth Beans | Extremely drought-resistant |
| Mung Bean | Warm, low-moderate rainfall |
| Black Gram | Tropical climate |
| Lentil | Cold-tolerant, alkaline soil |
| Pomegranate | Hot, dry, saline-tolerant |
| Banana | High humidity, high K |
| Mango | Dry winters, wet summers |
| Grapes | Well-drained, dry summer |
| Watermelon | Warm, sandy loam |
| Muskmelon | Dry, sandy loam |
| Apple | Cold winters, sandy loam |
| Orange | Subtropical, moderate humidity |
| Papaya | Tropical, no waterlogging |
| Coconut | Coastal, saline-tolerant |
| Cotton | Warm, alluvial soil |
| Jute | Monsoon, humid climate |
| Coffee | Shade, high humidity, acidic |

---

## ⚙️ Model Details

| Parameter | Value |
|---|---|
| Algorithm | Random Forest Classifier |
| Features | N, P, K, Temperature, Humidity, pH, Rainfall |
| Training Size | ~2200 samples (augmented 4×) |
| CV Accuracy | ~97%+ |
| Test Accuracy | ~97%+ |
| Output | Crop label + class probabilities |

---

## 🔒 Environment Variables

**backend/.env**

| Variable | Default | Description |
|---|---|---|
| `OPENWEATHERMAP_API_KEY` | *(empty)* | Free key from openweathermap.org |
| `MONGO_URI` | `mongodb://localhost:27017` | MongoDB connection |
| `DB_NAME` | `smart_farming` | MongoDB database |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | CORS allowed origins |
| `LOG_LEVEL` | `INFO` | Logging level |
| `MODEL_PATH` | `crop_model.pkl` | Path to trained model |

**frontend/.env**

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend API URL |

---

## ☁️ AWS Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for full guides:
- **Option A**: Single EC2 with Docker Compose (~$32/month)
- **Option B**: ECS Fargate (production-grade, ~$35/month)
- **Option C**: Elastic Beanstalk (simplest)

---

## 🧪 Testing the API

```bash
# Health check
curl http://localhost:8000/health

# Predict crop
curl -X POST http://localhost:8000/predict \
  -H "Content-Type: application/json" \
  -d '{
    "nitrogen": 80, "phosphorus": 45, "potassium": 40,
    "ph": 6.0, "temperature": 25.0, "humidity": 82.0, "rainfall": 200.0
  }'

# Get weather
curl "http://localhost:8000/weather?city=Mumbai"

# Prediction history
curl http://localhost:8000/history?limit=5
```

---

## 📄 License

MIT License — feel free to use, modify, and distribute.
