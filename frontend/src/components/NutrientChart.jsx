/**
 * NutrientChart.jsx – Bar chart for input values + confidence scores.
 */
import React from 'react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell, Legend,
} from 'recharts'
import { BarChart2 } from 'lucide-react'

const COLORS = ['#16a34a', '#4ade80', '#86efac', '#bbf7d0']

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-gray-100 rounded-xl px-4 py-3 shadow-lg text-sm">
        <p className="font-semibold text-gray-700 mb-1">{label}</p>
        <p className="text-green-600 font-bold">{payload[0].value}%</p>
      </div>
    )
  }
  return null
}

function NutrientChart({ result, inputValues }) {
  if (!result) return null

  const { all_probabilities, recommended_crop } = result

  // Probability chart data
  const probData = Object.entries(all_probabilities || {}).map(([crop, pct]) => ({
    crop: crop.charAt(0).toUpperCase() + crop.slice(1),
    probability: pct,
    isTop: crop === recommended_crop,
  }))

  // Soil nutrient chart data
  const soilData = inputValues
    ? [
        { name: 'Nitrogen',    value: Number(inputValues.nitrogen),   unit: 'kg/ha', fill: '#16a34a' },
        { name: 'Phosphorus',  value: Number(inputValues.phosphorus), unit: 'kg/ha', fill: '#4ade80' },
        { name: 'Potassium',   value: Number(inputValues.potassium),  unit: 'kg/ha', fill: '#86efac' },
        { name: 'pH × 10',     value: Number(inputValues.ph) * 10,   unit: 'pH',    fill: '#a3e635' },
        { name: 'Temperature', value: Number(inputValues.temperature),unit: '°C',    fill: '#facc15' },
        { name: 'Humidity',    value: Number(inputValues.humidity),   unit: '%',     fill: '#38bdf8' },
        { name: 'Rainfall',    value: Number(inputValues.rainfall),   unit: 'mm',    fill: '#818cf8' },
      ]
    : []

  return (
    <div className="card space-y-6">
      <div className="flex items-center gap-2">
        <BarChart2 className="w-5 h-5 text-green-600" />
        <h3 className="font-bold text-gray-900">Visualizations</h3>
      </div>

      {/* Crop Probability Chart */}
      <div>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Crop Probability Distribution</p>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={probData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
            <XAxis dataKey="crop" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} domain={[0, 100]} unit="%" />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="probability" radius={[6, 6, 0, 0]}>
              {probData.map((entry, idx) => (
                <Cell
                  key={entry.crop}
                  fill={entry.isTop ? '#16a34a' : COLORS[idx % COLORS.length]}
                  opacity={entry.isTop ? 1 : 0.65}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Soil & Climate Input Chart */}
      {soilData.length > 0 && (
        <div>
          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Input Parameter Overview</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={soilData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip
                formatter={(value, name, props) => [`${value} ${props.payload.unit}`, props.payload.name]}
              />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {soilData.map((entry) => (
                  <Cell key={entry.name} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}

export default NutrientChart
