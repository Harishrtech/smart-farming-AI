/**
 * App.jsx – Root application component.
 */
import React, { useEffect, useState } from 'react'
import Header from './components/Header'
import Home   from './pages/Home'
import { healthCheck } from './api/farmingApi'

export default function App() {
  const [serverStatus, setServerStatus] = useState('checking')

  useEffect(() => {
    healthCheck()
      .then(() => setServerStatus('ok'))
      .catch(() => setServerStatus('error'))
  }, [])

  return (
    <div className="min-h-screen bg-surface">
      <Header serverStatus={serverStatus} />
      {serverStatus === 'error' && (
        <div className="bg-red-50 border-b border-red-100 px-4 py-2 text-center text-sm text-red-600 font-medium">
          ⚠️ Backend API is offline. Start the FastAPI server to use predictions.
        </div>
      )}
      <Home />
    </div>
  )
}
