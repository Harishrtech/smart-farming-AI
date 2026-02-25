/**
 * CropForm.jsx – Main input form for soil and climate parameters.
 */
import React, { useState } from 'react'
import { Leaf, FlaskConical, Droplets, Thermometer, Wind, CloudRain } from 'lucide-react'

const INITIAL = {
  nitrogen: '', phosphorus: '', potassium: '',
  ph: '', temperature: '', humidity: '', rainfall: '',
}

const FIELDS = [
  {
    group: 'Soil Nutrients',
    icon: <FlaskConical className="w-4 h-4" />,
    color: 'text-amber-600',
    items: [
      { key: 'nitrogen',   label: 'Nitrogen (N)',   unit: 'kg/ha', min: 0, max: 200, step: 1,   placeholder: '0 – 200' },
      { key: 'phosphorus', label: 'Phosphorus (P)', unit: 'kg/ha', min: 0, max: 200, step: 1,   placeholder: '0 – 200' },
      { key: 'potassium',  label: 'Potassium (K)',  unit: 'kg/ha', min: 0, max: 200, step: 1,   placeholder: '0 – 200' },
      { key: 'ph',         label: 'Soil pH',        unit: '',      min: 0, max: 14,  step: 0.1, placeholder: '0 – 14' },
    ],
  },
  {
    group: 'Climate Conditions',
    icon: <Thermometer className="w-4 h-4" />,
    color: 'text-sky-600',
    items: [
      { key: 'temperature', label: 'Temperature', unit: '°C',  min: -10, max: 60,  step: 0.1, placeholder: '-10 – 60' },
      { key: 'humidity',    label: 'Humidity',    unit: '%',   min: 0,   max: 100, step: 0.1, placeholder: '0 – 100' },
      { key: 'rainfall',    label: 'Rainfall',    unit: 'mm',  min: 0,   max: 500, step: 0.1, placeholder: '0 – 500' },
    ],
  },
]

export default function CropForm({ onSubmit, loading, weatherValues }) {
  const [values, setValues] = useState(INITIAL)
  const [errors, setErrors] = useState({})

  // Merge weather values when they arrive
  React.useEffect(() => {
    if (weatherValues) {
      setValues((prev) => ({
        ...prev,
        temperature: weatherValues.temperature ?? prev.temperature,
        humidity:    weatherValues.humidity    ?? prev.humidity,
      }))
    }
  }, [weatherValues])

  const validate = (vals) => {
    const errs = {}
    FIELDS.flatMap((g) => g.items).forEach(({ key, min, max, label }) => {
      const v = parseFloat(vals[key])
      if (vals[key] === '' || isNaN(v)) errs[key] = `${label} is required.`
      else if (v < min || v > max)       errs[key] = `${label} must be ${min}–${max}.`
    })
    return errs
  }

  const handleChange = (key, val) => {
    setValues((prev) => ({ ...prev, [key]: val }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = validate(values)
    if (Object.keys(errs).length) { setErrors(errs); return }
    onSubmit(values)
  }

  const handleReset = () => { setValues(INITIAL); setErrors({}) }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {FIELDS.map((group) => (
        <div key={group.group}>
          <h3 className={`flex items-center gap-2 text-sm font-bold mb-3 ${group.color}`}>
            {group.icon}{group.group}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {group.items.map(({ key, label, unit, min, max, step, placeholder }) => (
              <div key={key}>
                <label className="label">{label}{unit && <span className="ml-1 text-gray-400 normal-case font-normal">({unit})</span>}</label>
                <input
                  type="number"
                  min={min} max={max} step={step}
                  value={values[key]}
                  onChange={(e) => handleChange(key, e.target.value)}
                  placeholder={placeholder}
                  className={`input-field ${errors[key] ? 'border-red-400 ring-1 ring-red-300' : ''}`}
                />
                {errors[key] && (
                  <p className="mt-1 text-xs text-red-500">{errors[key]}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={loading} className="btn-primary flex-1">
          {loading ? (
            <span className="flex items-center gap-2">
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
              </svg>
              Predicting…
            </span>
          ) : (
            <><Leaf className="w-4 h-4" /> Predict Crop</>
          )}
        </button>
        <button
          type="button" onClick={handleReset}
          className="px-5 py-3 rounded-xl border border-gray-200 text-gray-500 hover:bg-gray-50 font-semibold text-sm transition"
        >
          Reset
        </button>
      </div>
    </form>
  )
}
