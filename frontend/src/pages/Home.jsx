/**
 * Home.jsx – Main landing page.
 */
import React, { useState } from 'react'
import toast from 'react-hot-toast'
import CropForm        from '../components/CropForm'
import ResultCard      from '../components/ResultCard'
import NutrientChart   from '../components/NutrientChart'
import WeatherFetcher  from '../components/WeatherFetcher'
import ProfitEstimator from '../components/ProfitEstimator'
import HistoryPanel    from '../components/HistoryPanel'
import { predictCrop } from '../api/farmingApi'

export default function Home() {
  const [result,        setResult]        = useState(null)
  const [loading,       setLoading]       = useState(false)
  const [inputValues,   setInputValues]   = useState(null)
  const [weatherValues, setWeatherValues] = useState(null)

  const handleSubmit = async (formData) => {
    setLoading(true)
    setResult(null)
    try {
      const data = await predictCrop(formData)
      setResult(data)
      setInputValues(formData)
      toast.success(`Recommended: ${data.recommended_crop} (${data.confidence_score}% confidence)`)
      // Smooth scroll to result on mobile
      setTimeout(() => {
        document.getElementById('result-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 300)
    } catch (err) {
      toast.error(err.message || 'Prediction failed. Check the backend.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      {/* Hero Banner */}
      <div className="text-center mb-10">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-green-100 text-green-700 rounded-full text-sm font-semibold mb-4">
          🌱 AI-Powered Crop Recommendation
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 mb-3">
          What Should You <span className="text-green-600">Grow Next?</span>
        </h2>
        <p className="text-gray-500 max-w-xl mx-auto text-base">
          Enter your soil data and climate conditions. Our Random Forest ML model will
          recommend the most suitable crop and estimate profitability.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left Column: Form + Weather ─────────────────────── */}
        <div className="lg:col-span-1 space-y-5">
          {/* Weather Fetcher */}
          <WeatherFetcher onWeatherFetched={setWeatherValues} />

          {/* Input Form */}
          <div className="card">
            <h2 className="font-bold text-gray-900 mb-5 flex items-center gap-2">
              <span className="text-lg">🧪</span> Soil & Climate Inputs
            </h2>
            <CropForm
              onSubmit={handleSubmit}
              loading={loading}
              weatherValues={weatherValues}
            />
          </div>

          {/* History */}
          <HistoryPanel />
        </div>

        {/* ── Right Column: Results ────────────────────────────── */}
        <div id="result-section" className="lg:col-span-2 space-y-5">
          {!result && !loading && (
            <div className="flex flex-col items-center justify-center h-64 card border-dashed border-2 border-gray-200 text-gray-400">
              <span className="text-5xl mb-4">🌾</span>
              <p className="font-medium">Fill in the form and click <strong>Predict Crop</strong></p>
              <p className="text-sm mt-1">Your AI recommendation will appear here.</p>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center h-64 card">
              <svg className="animate-spin w-10 h-10 text-green-500 mb-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              <p className="text-gray-500 font-medium">Running prediction model…</p>
            </div>
          )}

          {result && (
            <>
              <ResultCard result={result} />
              <NutrientChart result={result} inputValues={inputValues} />
              <ProfitEstimator result={result} />
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-16 text-center text-xs text-gray-400 pb-4">
        Climate-Aware Smart Farming Prediction System &mdash; Built with FastAPI + React + Random Forest
      </footer>
    </main>
  )
}
