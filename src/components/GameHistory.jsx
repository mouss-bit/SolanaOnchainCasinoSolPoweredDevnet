import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { Trash2, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { formatSolShort } from '../lib/utils.js'

const GAME_ICONS = { Slots: '🎰', Blackjack: '🃏', Roulette: '🎡' }

export default function GameHistory({ casino }) {
  const { history, clearHistory } = casino
  const [filter, setFilter] = useState('all')
  const [confirm, setConfirm] = useState(false)

  const filtered = filter === 'all'
    ? history
    : history.filter(h => h.game.toLowerCase() === filter)

  function handleClear() {
    if (confirm) {
      clearHistory()
      setConfirm(false)
    } else {
      setConfirm(true)
      setTimeout(() => setConfirm(false), 3000)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="card-felt rounded-3xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white tracking-wider">Game History</h2>
            <button
              onClick={handleClear}
              className={`flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-lg border transition-all ${
                confirm
                  ? 'border-red-500 text-red-400 bg-red-500/10'
                  : 'border-rim text-gray-500 hover:border-red-500/50 hover:text-red-400'
              }`}
            >
              <Trash2 size={14} />
              {confirm ? 'Confirm Clear?' : 'Clear History'}
            </button>
          </div>

          {/* Filters */}
          <div className="flex gap-2 mb-5 flex-wrap">
            {['all', 'slots', 'blackjack', 'roulette'].map(f => {
              const label = f === 'all'
                ? 'All Games'
                : `${GAME_ICONS[f.charAt(0).toUpperCase() + f.slice(1)]} ${f.charAt(0).toUpperCase() + f.slice(1)}`
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
                    filter === f
                      ? 'bg-neon text-void shadow-neon'
                      : 'bg-void border border-rim text-gray-400 hover:text-neon hover:border-neon/30'
                  }`}
                >
                  {label}
                </button>
              )
            })}
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-6xl mb-4">🎲</p>
              <p className="text-gray-400">No games played yet.</p>
              <p className="text-gray-600 text-sm mt-1">Start playing to build your history!</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filtered.map((h, i) => (
                <motion.div
                  key={h.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="flex items-center justify-between p-3 bg-void rounded-xl border border-rim/50 hover:border-rim transition-all"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm ${
                      h.net > 0 ? 'bg-neon/10 text-neon' :
                      h.net === 0 ? 'bg-yellow-400/10 text-yellow-400' :
                      'bg-red-500/10 text-red-400'
                    }`}>
                      {h.net > 0 ? <TrendingUp size={16} /> : h.net === 0 ? <Minus size={16} /> : <TrendingDown size={16} />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span>{GAME_ICONS[h.game]}</span>
                        <p className="text-white text-sm font-medium">{h.description}</p>
                      </div>
                      <p className="text-gray-500 text-xs">
                        Bet {formatSolShort(h.bet)} SOL ·{' '}
                        {new Date(h.timestamp).toLocaleDateString()}{' '}
                        {new Date(h.timestamp).toLocaleTimeString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <p className={`font-bold text-sm ${
                      h.net > 0 ? 'text-neon' : h.net === 0 ? 'text-yellow-400' : 'text-red-400'
                    }`}>
                      {h.net > 0 ? '+' : ''}{formatSolShort(h.net)} SOL
                    </p>
                    {h.payout > 0 && (
                      <p className="text-gray-500 text-xs">paid {formatSolShort(h.payout)} SOL</p>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
