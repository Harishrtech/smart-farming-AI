/**
 * farmingApi.js – Axios wrapper for Smart Farming backend API.
 */
import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// ─── Request Interceptor ──────────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    // Attach token if available
    const token = localStorage.getItem('auth_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
    return config
  },
  (error) => Promise.reject(error),
)

// ─── Response Interceptor ─────────────────────────────────────────────────────
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'Unknown error'
    return Promise.reject(new Error(message))
  },
)

// ─── API Methods ──────────────────────────────────────────────────────────────

/**
 * POST /predict – Get crop recommendation.
 * @param {Object} formData - { nitrogen, phosphorus, potassium, ph, temperature, humidity, rainfall }
 */
export const predictCrop = async (formData) => {
  const { data } = await api.post('/predict', {
    nitrogen:    Number(formData.nitrogen),
    phosphorus:  Number(formData.phosphorus),
    potassium:   Number(formData.potassium),
    ph:          Number(formData.ph),
    temperature: Number(formData.temperature),
    humidity:    Number(formData.humidity),
    rainfall:    Number(formData.rainfall),
  })
  return data
}

/**
 * GET /weather – Fetch weather data from backend.
 * Accepts city name OR { lat, lon } coordinates.
 * @param {string|{lat:number,lon:number}} cityOrCoords
 */
export const fetchWeather = async (cityOrCoords) => {
  const params =
    typeof cityOrCoords === 'string'
      ? { city: cityOrCoords }
      : { lat: cityOrCoords.lat, lon: cityOrCoords.lon }
  const { data } = await api.get('/weather', { params })
  return data
}

/**
 * GET /history – Fetch recent prediction history.
 * @param {number} limit
 */
export const fetchHistory = async (limit = 10) => {
  const { data } = await api.get('/history', { params: { limit } })
  return data.data || []
}

/**
 * GET /health – Backend health check.
 */
export const healthCheck = async () => {
  const { data } = await api.get('/health')
  return data
}

/**
 * GET /crops – List all supported crops.
 */
export const fetchCrops = async () => {
  const { data } = await api.get('/crops')
  return data
}
