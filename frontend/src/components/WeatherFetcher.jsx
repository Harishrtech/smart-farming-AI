/**
 * WeatherFetcher.jsx – Auto-fill temperature & humidity.
 * Uses Open-Meteo (free, no API key) via the backend.
 * Supports: typed city name  OR  browser GPS auto-detect.
 */
import React, { useState, useEffect } from 'react'
import { CloudSun, MapPin, Loader2, Thermometer, Droplets, LocateFixed, RefreshCw } from 'lucide-react'
import { fetchWeather } from '../api/farmingApi'
import toast from 'react-hot-toast'

export default function WeatherFetcher({ onWeatherFetched }) {
  const [city,       setCity]       = useState('')
  const [loading,    setLoading]    = useState(false)
  const [geoLoading, setGeoLoading] = useState(false)
  const [weather,    setWeather]    = useState(null)

  // ── Fetch by city name ────────────────────────────────────────────────────
  const fetchByCity = async (e) => {
    e?.preventDefault()
    if (!city.trim()) return
    setLoading(true)
    await doFetch(city.trim())
    setLoading(false)
  }

  // ── Auto-detect via browser geolocation ──────────────────────────────────
  const fetchByLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser.')
      return
    }
    setGeoLoading(true)
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        await doFetch({ lat: coords.latitude, lon: coords.longitude })
        setGeoLoading(false)
      },
      (err) => {
        toast.error('Location access denied. Enter city manually.')
        setGeoLoading(false)
      },
      { timeout: 8000 }
    )
  }

  // ── Shared fetch logic ────────────────────────────────────────────────────
  const doFetch = async (cityOrCoords) => {
    try {
      const data = await fetchWeather(cityOrCoords)
      setWeather(data)
      onWeatherFetched({ temperature: data.temperature, humidity: data.humidity })
      toast.success(`🌤 Weather loaded for ${data.city}!`)
      if (typeof cityOrCoords === 'object') setCity(data.city)
    } catch (err) {
      toast.error(err.message || 'Failed to fetch weather. Check the city name.')
    }
  }

  // ── Auto-fetch on mount if geolocation is available ──────────────────────
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async ({ coords }) => {
          setGeoLoading(true)
          await doFetch({ lat: coords.latitude, lon: coords.longitude })
          setGeoLoading(false)
        },
        () => { /* silently skip – user hasn't typed anything yet */ },
        { timeout: 5000, maximumAge: 60000 }
      )
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="card border border-sky-100">
      {/* Header */}
      <div className="flex items-center gap-2 mb-4">
        <CloudSun className="w-5 h-5 text-sky-500" />
        <h3 className="font-bold text-gray-900 text-sm">Auto-Fill Weather</h3>
        <span className="badge bg-sky-100 text-sky-700 ml-auto text-xs">Open-Meteo · Free · No Key</span>
      </div>

      {/* Input row */}
      <form onSubmit={fetchByCity} className="flex gap-2">
        <div className="relative flex-1">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Enter city name…"
            className="input-field pl-9"
          />
        </div>

        {/* Search button */}
        <button
          type="submit"
          disabled={loading || geoLoading || !city.trim()}
          title="Fetch weather for typed city"
          className="btn-primary px-4 py-2.5 !bg-sky-600 hover:!bg-sky-700"
        >
          {loading
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <RefreshCw className="w-4 h-4" />
          }
        </button>

        {/* GPS button */}
        <button
          type="button"
          onClick={fetchByLocation}
          disabled={loading || geoLoading}
          title="Auto-detect my location"
          className="flex items-center justify-center px-3 py-2.5 rounded-xl border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 transition disabled:opacity-50"
        >
          {geoLoading
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <LocateFixed className="w-4 h-4" />
          }
        </button>
      </form>

      {/* Result */}
      {weather && (
        <div className="mt-4 space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-xl">
              <Thermometer className="w-5 h-5 text-orange-500 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-500">Temperature</p>
                <p className="font-bold text-gray-800">{weather.temperature}°C</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 bg-blue-50 rounded-xl">
              <Droplets className="w-5 h-5 text-blue-500 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-500">Humidity</p>
                <p className="font-bold text-gray-800">{weather.humidity}%</p>
              </div>
            </div>
          </div>
          <div className="text-center text-xs text-gray-500 bg-gray-50 rounded-lg p-2">
            📍 {weather.city} &mdash; {weather.description}
            <span className="ml-2 text-green-600 font-semibold">✓ Form auto-filled</span>
          </div>
        </div>
      )}

      <p className="mt-3 text-xs text-gray-400">
        Click <LocateFixed className="inline w-3 h-3 mx-0.5" /> to auto-detect your location,
        or type any city and press <RefreshCw className="inline w-3 h-3 mx-0.5" />.
        Temperature &amp; humidity are filled in the form automatically.
      </p>
    </div>
  )
}

