import React, { useState, useEffect, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Zap, Loader2, AlertTriangle } from 'lucide-react'
import ConnectWalletPrompt from './ConnectWalletPrompt.jsx'
import { formatSolShort, LAMPORTS_PER_SOL } from '../lib/utils.js'

const SYMBOLS = [
  { symbol: '🍒', name: 'Cherry',  value: 2  },
  { symbol: '🍋', name: 'Lemon',   value: 3  },
  { symbol: '🍊', name: 'Orange',  value: 4  },
  { symbol: '🍇', name: 'Grapes',  value: 5  },
  { symbol: '🔔', name: 'Bell',    value: 8  },
  { symbol: '⭐', name: 'Star',    value: 12 },
  { symbol: '💎', name: 'Diamond', value: 20 },
  { symbol: '7️⃣', name: 'Seven',   value: 50 },
]

const REEL_SIZE = 24
function buildReel() {
  const reel = []
  const weights = [5, 5, 4, 4, 3, 3, 2, 1]
  const total = weights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < REEL_SIZE; i++) {
    let rand = Math.random() * total
    let idx = 0
    for (let j = 0; j < weights.length; j++) {
      rand -= weights[j]
      if (rand <= 0) { idx = j; break }
    }
    reel.push(SYMBOLS[idx])
  }
  return reel
}

const REELS = [buildReel(), buildReel(), buildReel()]

const BET_OPTIONS = [
  { label: '0.001', value: 1_000_000 },
  { label: '0.005', value: 5_000_000 },
  { label: '0.010', value: 10_000_000 },
  { label: '0.050', value: 50_000_000 },
  { label: '0.100', value: 100_000_000 },
]

function ReelStrip({ symbols, spinning, finalIdx, delay }) {
  const [offset, setOffset] = useState(0)
  const [displaySymbols, setDisplaySymbols] = useState([symbols[0], symbols[1], symbols[2]])
  const rafRef = useRef()
  const startTimeRef = useRef()
  const spinDuration = 1500 + delay

  useEffect(() => {
    if (spinning) {
      startTimeRef.current = Date.now()
      const animate = () => {
        const elapsed = Date.now() - startTimeRef.current
        if (elapsed < spinDuration) {
          const speed = elapsed < spinDuration * 0.7 ? 80 : 80 + (elapsed - spinDuration * 0.7) / (spinDuration * 0.3) * 120
          setOffset(prev => (prev + 1) % REEL_SIZE)
          rafRef.current = setTimeout(animate, speed)
        } else {
          setOffset(finalIdx)
        }
      }
      rafRef.current = setTimeout(animate, 80)
      return () => clearTimeout(rafRef.current)
    }
  }, [spinning, finalIdx, spinDuration])

  useEffect(() => {
    const prev = ((offset - 1) + REEL_SIZE) % REEL_SIZE
    const next = (offset + 1) % REEL_SIZE
    setDisplaySymbols([symbols[prev], symbols[offset], symbols[next]])
  }, [offset, symbols])

  return (
    <div
      className="reel-slot rounded-xl overflow-hidden border border-rim w-24 h-52 flex flex-col items-center justify-center relative"
      style={{ boxShadow: 'inset 0 0 20px rgba(0,0,0,0.8)' }}
    >
      <div
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-16 border-y-2 border-neon/30 pointer-events-none z-10"
        style={{ boxShadow: '0 0 10px rgba(0,255,136,0.15)' }}
      />
      <div className="flex flex-col items-center gap-1 py-1">
        {displaySymbols.map((sym, i) => (
          <motion.div
            key={`${i}-${offset}`}
            className={`w-16 h-16 flex items-center justify-center rounded-lg text-4xl select-none ${
              i === 1 ? 'opacity-100 scale-110' : 'opacity-40 scale-90'
            }`}
            style={{
              filter: i === 1 ? 'brightness(1.2)' : 'brightness(0.5)',
              transition: 'all 0.08s',
            }}
          >
            {sym.symbol}
          </motion.div>
        ))}
      </div>
    </div>
  )
}

// 'idle' | 'placing' | 'spinning' | 'settling' | 'done' | 'error'
export default function SlotMachine({ casino }) {
  const [bet, setBet] = useState(BET_OPTIONS[1].value)
  const [spinning, setSpinning] = useState(false)
  const [finalIdxs, setFinalIdxs] = useState([0, 0, 0])
  const [results, setResults] = useState(null)
  const [message, setMessage] = useState(null)
  const [txStatus, setTxStatus] = useState('idle')
  const [txError, setTxError] = useState(null)

  const busy = txStatus === 'placing' || txStatus === 'spinning' || txStatus === 'settling'
  const canSpin = casino.connected && casino.balance >= bet && !busy

  const spin = useCallback(async () => {
    if (!canSpin) return
    setMessage(null)
    setResults(null)
    setTxError(null)

    // Pre-compute result
    const idxs = [
      Math.floor(Math.random() * REEL_SIZE),
      Math.floor(Math.random() * REEL_SIZE),
      Math.floor(Math.random() * REEL_SIZE),
    ]
    const syms = idxs.map((idx, r) => REELS[r][idx])

    let payout = 0
    let msg = ''
    let isWin = false
    if (syms[0].name === syms[1].name && syms[1].name === syms[2].name) {
      payout = bet * syms[0].value
      msg = `🎉 JACKPOT! Three ${syms[0].symbol} — Won ${formatSolShort(payout - bet)} SOL!`
      isWin = true
    } else if (syms[0].name === syms[1].name || syms[1].name === syms[2].name || syms[0].name === syms[2].name) {
      const matchSym = syms[0].name === syms[1].name ? syms[0] : syms[1].name === syms[2].name ? syms[1] : syms[0]
      payout = Math.floor(bet * matchSym.value * 0.3)
      msg = `✨ Two ${matchSym.symbol} — Won ${formatSolShort(payout)} SOL!`
      isWin = true
    } else {
      msg = '😞 No match. Try again!'
    }

    // Place bet on-chain
    setTxStatus('placing')
    let betPda, betId
    try {
      ;({ betPda, betId } = await casino.placeBet(0, bet))
    } catch (e) {
      setTxError(e.message)
      setTxStatus('error')
      return
    }

    // Start animation
    setFinalIdxs(idxs)
    setSpinning(true)
    setTxStatus('spinning')

    setTimeout(async () => {
      setSpinning(false)
      setResults({ syms, payout, isWin })
      setMessage(msg)
      setTxStatus('settling')
      try {
        await casino.settleBet(betPda, casino.publicKey, betId, payout)
        casino.addHistory({
          game: 'Slots',
          description: msg,
          bet,
          payout,
          net: payout - bet,
          timestamp: Date.now(),
        })
        setTxStatus('done')
      } catch (e) {
        setTxError(`Settlement error: ${e.message}`)
        setTxStatus('error')
      }
    }, 1900)
  }, [canSpin, bet, casino])

  if (!casino.connected) {
    return <ConnectWalletPrompt game="play Neon Slots" />
  }

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div
          className="card-felt rounded-3xl p-6 text-center relative"
          style={{ boxShadow: '0 0 40px rgba(0,255,136,0.08)' }}
        >
          <h2 className="text-2xl font-bold text-neon neon-text mb-1 tracking-widest uppercase">Neon Slots</h2>
          <p className="text-gray-500 text-sm mb-6">Match symbols to win big · Bets settle on-chain</p>

          {/* Reels */}
          <div className="flex justify-center gap-3 mb-6">
            {REELS.map((reel, i) => (
              <ReelStrip
                key={i}
                symbols={reel}
                spinning={spinning}
                finalIdx={finalIdxs[i]}
                delay={i * 300}
              />
            ))}
          </div>

          {/* Tx status bar */}
          <AnimatePresence>
            {(txStatus === 'placing' || txStatus === 'settling') && (
              <motion.div
                key="txbar"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mb-4 flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-electric/10 border border-electric/20 text-electric text-sm"
              >
                <Loader2 size={14} className="animate-spin" />
                {txStatus === 'placing' ? 'Placing bet on-chain…' : 'Settling payout on-chain…'}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Result message */}
          <AnimatePresence mode="wait">
            {message && (
              <motion.div
                key={message}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className={`mb-4 py-3 px-4 rounded-xl text-sm font-medium ${
                  results?.isWin
                    ? 'bg-neon/10 text-neon border border-neon/30'
                    : 'bg-rim text-gray-300 border border-rim'
                }`}
                style={results?.isWin ? { boxShadow: '0 0 20px rgba(0,255,136,0.2)' } : {}}
              >
                {message}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Error */}
          {txError && (
            <div className="mb-4 flex items-start gap-2 py-2 px-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-left">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              {txError}
            </div>
          )}

          {/* Bet selector */}
          <div className="mb-4">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Bet Amount (SOL)</p>
            <div className="flex gap-2 justify-center flex-wrap">
              {BET_OPTIONS.map(b => (
                <button
                  key={b.value}
                  onClick={() => setBet(b.value)}
                  disabled={busy}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    bet === b.value
                      ? 'bg-neon text-void font-bold shadow-neon'
                      : 'bg-void border border-rim text-gray-400 hover:border-neon/40 hover:text-neon disabled:opacity-50'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Balance */}
          <p className="text-xs text-gray-600 mb-3">
            Balance: <span className="text-gray-400">{formatSolShort(casino.balance)} SOL</span>
          </p>

          {/* Spin button */}
          <motion.button
            whileHover={canSpin ? { scale: 1.02 } : {}}
            whileTap={canSpin ? { scale: 0.97 } : {}}
            onClick={spin}
            disabled={!canSpin}
            className={`w-full py-4 rounded-2xl text-xl font-bold tracking-widest uppercase transition-all ${
              canSpin
                ? 'bg-neon text-void shadow-neon hover:bg-neon/90'
                : 'bg-gray-800 text-gray-500 cursor-not-allowed'
            }`}
          >
            {txStatus === 'placing' ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 size={20} className="animate-spin" /> Placing Bet…
              </span>
            ) : txStatus === 'settling' ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 size={20} className="animate-spin" /> Settling…
              </span>
            ) : spinning ? (
              <span className="flex items-center justify-center gap-2">
                <Zap size={20} className="animate-pulse" /> Spinning…
              </span>
            ) : (
              `SPIN — ${BET_OPTIONS.find(o => o.value === bet)?.label ?? '?'} SOL`
            )}
          </motion.button>

          {casino.balance < bet && !busy && (
            <p className="text-red-400 text-xs mt-2">Insufficient balance. Lower your bet or get devnet SOL.</p>
          )}
        </div>
      </motion.div>

      {/* Paytable */}
      <div className="card-felt rounded-2xl p-5">
        <p className="text-gray-300 font-medium mb-3 text-center">Paytable</p>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {SYMBOLS.slice().reverse().map(s => (
            <div key={s.name} className="flex items-center justify-between bg-void rounded-lg px-3 py-2">
              <span>{s.symbol} {s.symbol} {s.symbol}</span>
              <span className="text-gold font-bold">×{s.value}</span>
            </div>
          ))}
          <div className="col-span-2 flex items-center justify-between bg-void rounded-lg px-3 py-2">
            <span className="text-gray-400">Two of a kind</span>
            <span className="text-electric font-bold">×0.3 value</span>
          </div>
        </div>
      </div>
    </div>
  )
}
