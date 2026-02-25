/**
 * Header.jsx – Top navigation bar.
 */
import React from 'react'
import { Sprout, Github, Activity } from 'lucide-react'

export default function Header({ serverStatus }) {
  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur border-b border-gray-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-green-600 flex items-center justify-center shadow">
            <Sprout className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-extrabold text-gray-900 leading-tight">SmartFarming AI</h1>
            <p className="text-xs text-gray-400 hidden sm:block">Climate-Aware Crop Prediction</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Server status indicator */}
          <div className="flex items-center gap-1.5 text-xs font-medium">
            <span
              className={`w-2 h-2 rounded-full ${
                serverStatus === 'ok' ? 'bg-green-500 animate-pulse' :
                serverStatus === 'error' ? 'bg-red-500' : 'bg-gray-300'
              }`}
            />
            <span className="text-gray-500 hidden sm:inline">
              {serverStatus === 'ok' ? 'API Online' : serverStatus === 'error' ? 'API Offline' : 'Checking…'}
            </span>
          </div>

          <a
            href="https://github.com"
            target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-semibold transition"
          >
            <Github className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">GitHub</span>
          </a>
        </div>
      </div>
    </header>
  )
}
