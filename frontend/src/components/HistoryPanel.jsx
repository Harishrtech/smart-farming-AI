/**
 * HistoryPanel.jsx – Shows recent prediction history from MongoDB.
 */
import React, { useEffect, useState } from 'react'
import { History, RefreshCw } from 'lucide-react'
import { fetchHistory } from '../api/farmingApi'

const CROP_EMOJI = {
  rice: '🌾', maize: '🌽', chickpea: '🫘', kidneybeans: '🫘',
  banana: '🍌', mango: '🥭', grapes: '🍇', apple: '🍏',
  orange: '🍊', coffee: '☕', cotton: '🌸',
}

export default function HistoryPanel() {
  const [history, setHistory]   = useState([])
  const [loading, setLoading]   = useState(false)
  const [expanded, setExpanded] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const data = await fetchHistory(8)
      setHistory(data)
    } catch {
      // MongoDB might not be connected – silently skip
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  if (!expanded) {
    return (
      <button
        onClick={() => { setExpanded(true); load() }}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-green-600 transition font-medium"
      >
        <History className="w-4 h-4" />
        View Prediction History
      </button>
    )
  }

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <History className="w-4 h-4 text-gray-500" />
        <h3 className="font-bold text-gray-800 text-sm">Recent Predictions</h3>
        <button
          onClick={load}
          className="ml-auto p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 transition"
          title="Refresh"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
        <button
          onClick={() => setExpanded(false)}
          className="text-xs text-gray-400 hover:text-gray-600 ml-1"
        >
          Close
        </button>
      </div>

      {history.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-4">
          {loading ? 'Loading…' : 'No history yet. MongoDB might not be connected.'}
        </p>
      ) : (
        <div className="space-y-2">
          {history.map((h, i) => {
            const crop = h.output?.recommended_crop || 'Unknown'
            const conf = h.output?.confidence_score || 0
            const ts   = h.timestamp ? new Date(h.timestamp).toLocaleString() : '—'
            return (
              <div key={i} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl text-sm">
                <span className="text-xl">{CROP_EMOJI[crop.toLowerCase()] || '🌱'}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-800 capitalize">{crop}</p>
                  <p className="text-xs text-gray-400 truncate">{ts}</p>
                </div>
                <span className="badge bg-green-50 text-green-700 text-xs">{conf}%</span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
