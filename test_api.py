import urllib.request, json

data = json.dumps({
    "nitrogen": 80, "phosphorus": 45, "potassium": 40,
    "ph": 6.0, "temperature": 25.0, "humidity": 82.0, "rainfall": 200.0
}).encode()

req = urllib.request.Request(
    "http://localhost:8000/predict",
    data=data,
    headers={"Content-Type": "application/json"},
    method="POST"
)
with urllib.request.urlopen(req) as r:
    result = json.loads(r.read())

print("✅ Recommended crop  :", result["recommended_crop"])
print("📊 Confidence        :", result["confidence_score"], "%")
print("💰 Profit est.       :", result["profit_estimate"]["estimated_profit_usd_per_ha"], "USD/ha")
print("🌱 Reason            :", result["reason"][:90])
