import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { TrendingUp, TrendingDown, Zap, Trophy, Target, Activity, Wallet, Droplets, CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import { formatSolShort, LAMPORTS_PER_SOL } from '../lib/utils.js'

// 0.01 SOL minimum to play (covers tx fees + min bet)
const LOW_BALANCE_THRESHOLD = 0.01 * LAMPORTS_PER_SOL

function StatCard({ label, value, icon: Icon, glow, prefix = '', suffix = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card-felt rounded-2xl p-5 flex items-center gap-4"
      style={{ boxShadow: `0 0 20px ${glow}22` }}
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ background: `${glow}22`, border: `1px solid ${glow}44` }}
      >
        <Icon size={22} style={{ color: glow }} />
      </div>
      <div>
        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">{label}</p>
        <p className="text-2xl font-bold" style={{ color: glow }}>
          {prefix}{value}{suffix}
        </p>
      </div>
    </motion.div>
  )
}

function WinRateBar({ totalWagered, totalWins }) {
  if (totalWagered === 0) return null
  const winPct = Math.min(100, (totalWins / totalWagered) * 100)
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-400 mb-1">
        <span>Payout Rate</span>
        <span>{winPct.toFixed(1)}%</span>
      </div>
      <div className="h-2 bg-void rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${winPct}%` }}
          transition={{ duration: 1, delay: 0.5 }}
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #00ff88, #00d4ff)' }}
        />
      </div>
    </div>
  )
}

export default function Dashboard({ casino, onPlay }) {
  const { setVisible } = useWalletModal()
  const {
    balance, balanceError, connected, history,
    gamesPlayed, totalWagered, totalWins, totalLosses, biggestWin,
    requestAirdrop, airdropLoading, airdropMsg, refreshBalance,
  } = casino

  const netProfit   = totalWins - totalWagered
  const recentGames = history.slice(0, 5)
  const needsFunds  = connected && balance < LOW_BALANCE_THRESHOLD

  const gameStats = history.reduce((acc, h) => {
    if (!acc[h.game]) acc[h.game] = { plays: 0, wagered: 0, won: 0 }
    acc[h.game].plays++
    acc[h.game].wagered += h.bet
    acc[h.game].won += h.payout
    return acc
  }, {})

  return (
    <div className="space-y-6">
      {/* Devnet Airdrop Banner */}
      <AnimatePresence>
        {needsFunds && (
          <motion.div
            key="airdrop-banner"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-3"
            style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.3)' }}
          >
            <div className="flex items-start gap-3 flex-1">
              <Droplets size={18} className="text-yellow-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-yellow-300 text-sm font-semibold">Your wallet is empty on devnet</p>
                <p className="text-yellow-400/70 text-xs mt-0.5">
                  You need SOL to place bets. Click below to receive 2 free devnet SOL.
                </p>
              </div>
            </div>
            <button
              onClick={requestAirdrop}
              disabled={airdropLoading}
              className="shrink-0 flex items-center gap-2 px-4 py-2 rounded-lg bg-yellow-400/20 border border-yellow-400/40 text-yellow-300 text-sm font-bold hover:bg-yellow-400/30 transition-all disabled:opacity-60"
            >
              {airdropLoading
                ? <><Loader2 size={14} className="animate-spin" /> Requesting…</>
                : <><Droplets size={14} /> Get Devnet SOL</>
              }
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Airdrop toast */}
      <AnimatePresence>
        {airdropMsg && (
          <motion.div
            key="airdrop-toast"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className={`rounded-xl p-3 flex items-center gap-2 text-sm ${
              airdropMsg.ok
                ? 'bg-neon/10 border border-neon/30 text-neon'
                : 'bg-red-500/10 border border-red-500/30 text-red-400'
            }`}
          >
            {airdropMsg.ok ? <CheckCircle size={15} /> : <XCircle size={15} />}
            {airdropMsg.text}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hero */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl p-8 text-center relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, #0d0d1a 0%, #111122 50%, #0d0d1a 100%)',
          border: '1px solid rgba(0,255,136,0.2)',
          boxShadow: '0 0 40px rgba(0,255,136,0.1)',
        }}
      >
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, transparent, transparent 30px, rgba(0,255,136,0.5) 30px, rgba(0,255,136,0.5) 31px), repeating-linear-gradient(90deg, transparent, transparent 30px, rgba(0,255,136,0.5) 30px, rgba(0,255,136,0.5) 31px)',
          }}
        />

        {connected ? (
          <>
            <p className="text-gray-400 uppercase tracking-widest text-sm mb-2">Your Solana Balance</p>
            {balanceError ? (
              <div className="mb-3">
                <p className="text-red-400 text-sm mb-2 font-mono break-all">{balanceError}</p>
                <button
                  onClick={refreshBalance}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm hover:bg-red-500/20 transition-all"
                >
                  <Loader2 size={13} /> Retry fetch
                </button>
              </div>
            ) : (
              <>
                <p className="text-6xl font-bold neon-text text-neon mb-1">
                  {formatSolShort(balance)}
                </p>
                <p className="text-gray-400">SOL (devnet)</p>
              </>
            )}
            <div
              className={`mt-3 inline-flex items-center gap-1 text-sm font-medium px-3 py-1 rounded-full ${
                netProfit >= 0
                  ? 'bg-neon/10 text-neon border border-neon/20'
                  : 'bg-red-500/10 text-red-400 border border-red-500/20'
              }`}
            >
              {netProfit >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {netProfit >= 0 ? '+' : ''}{formatSolShort(Math.abs(netProfit))} SOL overall
            </div>
          </>
        ) : (
          <>
            <p className="text-gray-400 uppercase tracking-widest text-sm mb-4">Welcome to Neon Casino</p>
            <p className="text-5xl mb-4">♠ ♥ ♦ ♣</p>
            <p className="text-gray-500 text-sm mb-6">
              On-chain casino on Solana Devnet. Bets and payouts are real transactions.
            </p>
            <button
              onClick={() => setVisible(true)}
              className="flex items-center gap-2 mx-auto px-8 py-3 bg-neon text-void font-bold rounded-xl shadow-neon hover:bg-neon/90 transition-all"
            >
              <Wallet size={18} />
              Connect Wallet to Play
            </button>
          </>
        )}
      </motion.div>

      {/* Stats (only when wallet connected and played) */}
      {gamesPlayed > 0 && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard label="Games Played"  value={gamesPlayed} icon={Activity} glow="#00d4ff" />
            <StatCard label="Biggest Win"   value={`${formatSolShort(biggestWin)} SOL`} icon={Trophy}    glow="#fbbf24" />
            <StatCard label="Total Wagered" value={`${formatSolShort(totalWagered)} SOL`} icon={Target}    glow="#c026d3" />
            <StatCard label="Total Won"     value={`${formatSolShort(totalWins)} SOL`}    icon={TrendingUp} glow="#00ff88" />
            <StatCard label="Total Lost"    value={`${formatSolShort(totalLosses)} SOL`}  icon={TrendingDown} glow="#ff4444" />
            <StatCard
              label="Net P&L"
              value={`${netProfit >= 0 ? '+' : '-'}${formatSolShort(Math.abs(netProfit))} SOL`}
              icon={Zap}
              glow={netProfit >= 0 ? '#00ff88' : '#ff4444'}
            />
          </div>

          <div className="card-felt rounded-2xl p-5">
            <p className="text-gray-300 font-medium mb-3">Performance</p>
            <WinRateBar totalWagered={totalWagered} totalWins={totalWins} />
          </div>
        </>
      )}

      {/* Game breakdown */}
      {Object.keys(gameStats).length > 0 && (
        <div className="card-felt rounded-2xl p-5">
          <p className="text-gray-300 font-medium mb-4">Game Breakdown</p>
          <div className="space-y-3">
            {Object.entries(gameStats).map(([game, stats]) => {
              const net = stats.won - stats.wagered
              return (
                <div key={game} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">
                      {game === 'Slots' ? '🎰' : game === 'Blackjack' ? '🃏' : '🎡'}
                    </span>
                    <div>
                      <p className="text-white text-sm font-medium">{game}</p>
                      <p className="text-gray-500 text-xs">
                        {stats.plays} plays · {formatSolShort(stats.wagered)} SOL wagered
                      </p>
                    </div>
                  </div>
                  <span className={`text-sm font-bold ${net >= 0 ? 'text-neon' : 'text-red-400'}`}>
                    {net >= 0 ? '+' : ''}{formatSolShort(net)} SOL
                  </span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Recent activity */}
      {recentGames.length > 0 && (
        <div className="card-felt rounded-2xl p-5">
          <p className="text-gray-300 font-medium mb-4">Recent Activity</p>
          <div className="space-y-2">
            {recentGames.map(h => (
              <div key={h.id} className="flex items-center justify-between py-2 border-b border-rim/50 last:border-0">
                <div className="flex items-center gap-3">
                  <span className="text-lg">
                    {h.game === 'Slots' ? '🎰' : h.game === 'Blackjack' ? '🃏' : '🎡'}
                  </span>
                  <div>
                    <p className="text-white text-sm">{h.description}</p>
                    <p className="text-gray-500 text-xs">{new Date(h.timestamp).toLocaleTimeString()}</p>
                  </div>
                </div>
                <span className={`text-sm font-bold ${h.net > 0 ? 'text-neon' : h.net === 0 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {h.net > 0 ? '+' : ''}{formatSolShort(h.net)} SOL
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick play buttons */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { game: 'slots',     label: 'Play Slots',     icon: '🎰', color: 'neon' },
          { game: 'blackjack', label: 'Play Blackjack', icon: '🃏', color: 'electric' },
          { game: 'roulette',  label: 'Play Roulette',  icon: '🎡', color: 'plasma' },
        ].map(({ game, label, icon, color }) => (
          <motion.button
            key={game}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => onPlay(game)}
            className={`card-felt rounded-2xl p-5 text-center transition-all group border border-transparent hover:border-${color}/30`}
          >
            <span className="text-4xl block mb-2">{icon}</span>
            <span className={`text-sm font-medium text-gray-300 group-hover:text-${color} transition-colors`}>
              {label}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  )
}
