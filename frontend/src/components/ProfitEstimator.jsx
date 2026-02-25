/**
 * ProfitEstimator.jsx – Mock profit estimation panel.
 */
import React, { useState } from 'react'
import { DollarSign, TrendingUp, Calculator } from 'lucide-react'

export default function ProfitEstimator({ result }) {
  const [hectares, setHectares] = useState(1)

  if (!result?.profit_estimate) return null

  const { profit_estimate, recommended_crop } = result
  const { price_per_ton_usd, estimated_yield_tons_per_ha, note } = profit_estimate

  const totalRevenue = (price_per_ton_usd * estimated_yield_tons_per_ha * hectares).toFixed(0)
  const estimatedCost = (totalRevenue * 0.35).toFixed(0)
  const netProfit     = (totalRevenue - estimatedCost).toFixed(0)

  const fmt = (n) =>
    Number(n).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

  return (
    <div className="card border border-emerald-100">
      <div className="flex items-center gap-2 mb-5">
        <DollarSign className="w-5 h-5 text-emerald-600" />
        <h3 className="font-bold text-gray-900">Profit Estimator</h3>
        <span className="badge bg-emerald-50 text-emerald-700 ml-auto text-xs">Mock Data</span>
      </div>

      {/* Hectare slider */}
      <div className="mb-5">
        <label className="label flex justify-between">
          <span>Farm Area</span>
          <span className="text-green-600 font-bold normal-case">{hectares} ha</span>
        </label>
        <input
          type="range" min={1} max={100} value={hectares}
          onChange={(e) => setHectares(Number(e.target.value))}
          className="w-full accent-green-600"
        />
        <div className="flex justify-between text-xs text-gray-400 mt-1">
          <span>1 ha</span><span>100 ha</span>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <Metric icon="🏷" label="Market Price" value={fmt(price_per_ton_usd)} sub="per ton" color="text-gray-800" />
        <Metric icon="📦" label="Est. Yield" value={`${estimated_yield_tons_per_ha} t/ha`} sub="average" color="text-gray-800" />
        <Metric icon="💰" label="Gross Revenue" value={fmt(totalRevenue)} sub={`for ${hectares} ha`} color="text-blue-700" />
        <Metric icon="🏭" label="Input Costs" value={fmt(estimatedCost)} sub="≈ 35% of revenue" color="text-red-600" />
      </div>

      {/* Net Profit Highlight */}
      <div className="flex items-center gap-4 p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl">
        <TrendingUp className="w-8 h-8 text-green-600 flex-shrink-0" />
        <div>
          <p className="text-xs text-gray-500 font-medium">Estimated Net Profit</p>
          <p className="text-2xl font-extrabold text-green-700">{fmt(netProfit)}</p>
          <p className="text-xs text-gray-400">for {hectares} ha of <span className="capitalize font-semibold">{recommended_crop}</span></p>
        </div>
      </div>

      <p className="mt-3 text-xs text-gray-400 italic">{note}</p>
    </div>
  )
}

function Metric({ icon, label, value, sub, color }) {
  return (
    <div className="bg-gray-50 rounded-xl p-3">
      <p className="text-xs text-gray-400 mb-1">{icon} {label}</p>
      <p className={`font-bold text-sm ${color}`}>{value}</p>
      <p className="text-xs text-gray-400">{sub}</p>
    </div>
  )
}
