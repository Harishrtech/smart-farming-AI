/**
 * ResultCard.jsx – Displays the crop prediction result.
 */
import React from 'react'
import { CheckCircle, Star, Info } from 'lucide-react'

const CROP_EMOJI = {
  rice: '🌾', maize: '🌽', chickpea: '🫘', kidneybeans: '🫘',
  pigeonpeas: '🌿', mothbeans: '🌱', mungbean: '🌿', blackgram: '🌑',
  lentil: '🟤', pomegranate: '🍎', banana: '🍌', mango: '🥭',
  grapes: '🍇', watermelon: '🍉', muskmelon: '🍈', apple: '🍏',
  orange: '🍊', papaya: '🍈', coconut: '🥥', cotton: '🌸',
  jute: '🌿', coffee: '☕',
}

const CONFIDENCE_COLOR = (score) => {
  if (score >= 80) return 'text-green-600 bg-green-50'
  if (score >= 60) return 'text-amber-600 bg-amber-50'
  return 'text-red-500 bg-red-50'
}

export default function ResultCard({ result }) {
  if (!result) return null

  const { recommended_crop, confidence_score, reason, all_probabilities } = result
  const emoji = CROP_EMOJI[recommended_crop?.toLowerCase()] || '🌱'
  const confColor = CONFIDENCE_COLOR(confidence_score)

  return (
    <div className="card border border-green-100 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle className="w-5 h-5 text-green-600" />
        </div>
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">AI Recommendation</p>
          <h2 className="text-lg font-bold text-gray-900">Crop Prediction Result</h2>
        </div>
      </div>

      {/* Main Result */}
      <div className="flex flex-col sm:flex-row items-center gap-4 p-5 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl mb-5">
        <span className="text-6xl">{emoji}</span>
        <div className="text-center sm:text-left">
          <p className="text-sm text-gray-500 font-medium">Recommended Crop</p>
          <h3 className="text-3xl font-extrabold text-green-700 capitalize">{recommended_crop}</h3>
          <div className={`badge mt-2 text-sm font-bold ${confColor}`}>
            <Star className="inline w-3.5 h-3.5 mr-1" />
            {confidence_score}% Confidence
          </div>
        </div>
      </div>

      {/* Confidence Bar */}
      <div className="mb-5">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>Confidence</span><span>{confidence_score}%</span>
        </div>
        <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-green-400 to-emerald-500 rounded-full transition-all duration-700"
            style={{ width: `${confidence_score}%` }}
          />
        </div>
      </div>

      {/* Reason */}
      {reason && (
        <div className="flex gap-3 p-4 bg-blue-50 rounded-xl mb-5">
          <Info className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-bold text-blue-700 mb-1">Why This Crop?</p>
            <p className="text-sm text-blue-800 leading-relaxed">{reason}</p>
          </div>
        </div>
      )}

      {/* Top Alternatives */}
      {all_probabilities && Object.keys(all_probabilities).length > 1 && (
        <div>
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Top Alternatives</p>
          <div className="space-y-2">
            {Object.entries(all_probabilities)
              .filter(([crop]) => crop !== recommended_crop)
              .slice(0, 4)
              .map(([crop, pct]) => (
                <div key={crop} className="flex items-center gap-3">
                  <span className="text-base w-7">{CROP_EMOJI[crop.toLowerCase()] || '🌱'}</span>
                  <span className="text-sm text-gray-700 capitalize w-28">{crop}</span>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gray-300 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 w-12 text-right">{pct}%</span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  )
}
