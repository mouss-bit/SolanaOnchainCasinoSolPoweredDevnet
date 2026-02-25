import React, { useState, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RotateCcw, X, Loader2, AlertTriangle } from 'lucide-react'
import ConnectWalletPrompt from './ConnectWalletPrompt.jsx'
import { formatSolShort } from '../lib/utils.js'

const WHEEL_ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26]
const RED_NUMBERS = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36])

function getColor(n) {
  if (n === 0) return 'green'
  return RED_NUMBERS.has(n) ? 'red' : 'black'
}

const BET_TYPES = [
  { id: 'red',    label: '🔴 Red',   payout: 2, check: n => n > 0 && RED_NUMBERS.has(n) },
  { id: 'black',  label: '⚫ Black', payout: 2, check: n => n > 0 && !RED_NUMBERS.has(n) },
  { id: 'odd',    label: 'Odd',      payout: 2, check: n => n > 0 && n % 2 === 1 },
  { id: 'even',   label: 'Even',     payout: 2, check: n => n > 0 && n % 2 === 0 },
  { id: '1to18',  label: '1–18',     payout: 2, check: n => n >= 1 && n <= 18 },
  { id: '19to36', label: '19–36',    payout: 2, check: n => n >= 19 && n <= 36 },
  { id: '1st12',  label: '1st 12',   payout: 3, check: n => n >= 1 && n <= 12 },
  { id: '2nd12',  label: '2nd 12',   payout: 3, check: n => n >= 13 && n <= 24 },
  { id: '3rd12',  label: '3rd 12',   payout: 3, check: n => n >= 25 && n <= 36 },
]

// Chip values in lamports
const CHIP_OPTIONS = [
  { label: '0.001', value: 1_000_000, color: '#6366f1' },
  { label: '0.005', value: 5_000_000, color: '#0ea5e9' },
  { label: '0.010', value: 10_000_000, color: '#22c55e' },
  { label: '0.025', value: 25_000_000, color: '#f59e0b' },
  { label: '0.050', value: 50_000_000, color: '#ef4444' },
]

function Chip({ option, selected, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-12 h-12 rounded-full font-bold text-white text-xs flex items-center justify-center transition-all border-2 ${
        selected ? 'scale-110 brightness-125 border-white' : 'border-transparent hover:scale-105'
      }`}
      style={{
        background: `radial-gradient(circle at 35% 35%, ${option.color}dd, ${option.color})`,
        boxShadow: selected ? `0 0 15px ${option.color}88` : `0 2px 6px rgba(0,0,0,0.5)`,
      }}
    >
      {option.label}
    </button>
  )
}

function RouletteWheel({ spinning, result }) {
  const animRef = useRef()
  const angleRef = useRef(0)
  const [displayAngle, setDisplayAngle] = useState(0)

  useEffect(() => {
    if (spinning) {
      const start = Date.now()
      const duration = 3500
      const totalRotation = 360 * 8 + Math.random() * 360
      const startAngle = angleRef.current

      const animate = () => {
        const elapsed = Date.now() - start
        const progress = Math.min(elapsed / duration, 1)
        const ease = progress < 0.7 ? progress / 0.7 : 1 - ((progress - 0.7) / 0.3) * 0.3
        const currentAngle = startAngle + totalRotation * ease
        angleRef.current = currentAngle % 360
        setDisplayAngle(currentAngle % 360)
        if (progress < 1) animRef.current = requestAnimationFrame(animate)
      }
      animRef.current = requestAnimationFrame(animate)
      return () => cancelAnimationFrame(animRef.current)
    }
  }, [spinning])

  const segAngle = 360 / WHEEL_ORDER.length

  return (
    <div className="relative w-56 h-56 mx-auto">
      <motion.div
        className="w-full h-full rounded-full relative overflow-hidden"
        style={{
          rotate: displayAngle,
          border: '4px solid rgba(251,191,36,0.4)',
          boxShadow: '0 0 30px rgba(251,191,36,0.2)',
        }}
      >
        <svg viewBox="0 0 200 200" className="w-full h-full">
          {WHEEL_ORDER.map((num, i) => {
            const angle = (i * segAngle - 90) * (Math.PI / 180)
            const nextAngle = ((i + 1) * segAngle - 90) * (Math.PI / 180)
            const r = 98
            const x1 = 100 + r * Math.cos(angle)
            const y1 = 100 + r * Math.sin(angle)
            const x2 = 100 + r * Math.cos(nextAngle)
            const y2 = 100 + r * Math.sin(nextAngle)
            const midAngle = ((i + 0.5) * segAngle - 90) * (Math.PI / 180)
            const tx = 100 + 72 * Math.cos(midAngle)
            const ty = 100 + 72 * Math.sin(midAngle)
            const color = num === 0 ? '#16a34a' : RED_NUMBERS.has(num) ? '#dc2626' : '#111'
            return (
              <g key={i}>
                <path
                  d={`M 100 100 L ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2} Z`}
                  fill={color}
                  stroke="rgba(251,191,36,0.3)"
                  strokeWidth="0.5"
                />
                <text x={tx} y={ty} textAnchor="middle" dominantBaseline="middle"
                  fill="white" fontSize="7" fontWeight="bold"
                  transform={`rotate(${(i + 0.5) * segAngle + 90}, ${tx}, ${ty})`}>
                  {num}
                </text>
              </g>
            )
          })}
          <circle cx="100" cy="100" r="18" fill="#1a1a2e" stroke="rgba(251,191,36,0.5)" strokeWidth="2" />
          <circle cx="100" cy="100" r="8" fill="#fbbf24" />
        </svg>
      </motion.div>

      <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 w-4 h-4">
        <div className="w-3 h-3 bg-white rounded-full shadow-lg border border-gray-300" />
      </div>

      <AnimatePresence>
        {result !== null && !spinning && (
          <motion.div
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <div
              className={`w-16 h-16 rounded-full flex flex-col items-center justify-center font-bold text-white border-2 ${
                result === 0 ? 'border-green-400' : RED_NUMBERS.has(result) ? 'border-red-400' : 'border-gray-300'
              }`}
              style={{
                background: result === 0 ? '#16a34a' : RED_NUMBERS.has(result) ? '#dc2626' : '#222',
                boxShadow: '0 0 20px rgba(0,0,0,0.8)',
              }}
            >
              <span className="text-2xl">{result}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function NumberGrid({ bets, chipValue, onBetNumber, disabled }) {
  return (
    <div>
      <div className="flex mb-1">
        <button
          onClick={() => !disabled && onBetNumber(0)}
          className="relative w-full py-2 rounded-lg text-white font-bold text-sm transition-all hover:brightness-125 border border-green-600/30"
          style={{ background: '#16a34a' }}
          disabled={disabled}
        >
          0
          {bets[0] > 0 && (
            <span className="absolute -top-1 -right-1 w-5 h-5 bg-yellow-400 rounded-full text-xs text-black font-bold flex items-center justify-center">•</span>
          )}
        </button>
      </div>
      <div className="grid grid-cols-6 gap-0.5">
        {Array.from({ length: 36 }, (_, i) => i + 1).map(n => {
          const isRed = RED_NUMBERS.has(n)
          const hasBet = bets[n] > 0
          return (
            <button
              key={n}
              onClick={() => !disabled && onBetNumber(n)}
              disabled={disabled}
              className="relative py-2 rounded text-white font-bold text-xs transition-all hover:brightness-125 border"
              style={{
                background: isRed ? '#dc2626' : '#222',
                borderColor: hasBet ? '#fbbf24' : 'transparent',
                boxShadow: hasBet ? '0 0 6px rgba(251,191,36,0.5)' : 'none',
              }}
            >
              {n}
              {hasBet && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-yellow-400 rounded-full" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export default function Roulette({ casino }) {
  const [chipOption, setChipOption] = useState(CHIP_OPTIONS[1])
  const [bets, setBets] = useState({}) // { betId: lamports }
  const [spinning, setSpinning] = useState(false)
  const [spinResult, setSpinResult] = useState(null)
  const [winInfo, setWinInfo] = useState(null)
  const [txStatus, setTxStatus] = useState('idle')
  const [txError, setTxError] = useState(null)

  const totalBet = Object.values(bets).reduce((a, b) => a + b, 0)
  const busy = txStatus === 'placing' || txStatus === 'settling'
  const canSpin = casino.connected && totalBet > 0 && totalBet <= casino.balance && !spinning && !busy

  const placeBetOnBoard = useCallback((betId) => {
    setBets(prev => ({ ...prev, [betId]: (prev[betId] || 0) + chipOption.value }))
  }, [chipOption.value])

  const clearBets = useCallback(() => {
    setBets({})
    setSpinResult(null)
    setWinInfo(null)
    setTxError(null)
  }, [])

  const spin = useCallback(async () => {
    if (!canSpin) return
    setTxError(null)

    // Place bet on-chain first
    setTxStatus('placing')
    let betPda, betId
    try {
      ;({ betPda, betId } = await casino.placeBet(2, totalBet))
    } catch (e) {
      setTxError(e.message)
      setTxStatus('error')
      return
    }
    setTxStatus('idle')

    // Start wheel animation
    setSpinning(true)
    setSpinResult(null)
    setWinInfo(null)

    setTimeout(async () => {
      const num = WHEEL_ORDER[Math.floor(Math.random() * WHEEL_ORDER.length)]
      setSpinResult(num)
      setSpinning(false)

      let totalPayout = 0
      const winningBets = []

      for (const bt of BET_TYPES) {
        const amount = bets[bt.id] || 0
        if (amount > 0 && bt.check(num)) {
          const payout = amount * bt.payout
          totalPayout += payout
          winningBets.push(`${bt.label}: +${formatSolShort(payout - amount)} SOL`)
        }
      }

      const numberBet = bets[num] || 0
      if (numberBet > 0) {
        const payout = numberBet * 36
        totalPayout += payout
        winningBets.push(`Number ${num}: +${formatSolShort(payout - numberBet)} SOL`)
      }

      const color = getColor(num)
      const colorLabel = color === 'red' ? '🔴' : color === 'black' ? '⚫' : '🟢'
      const netGain = totalPayout - totalBet

      const info = {
        number: num,
        color,
        totalPayout,
        netGain,
        winningBets,
        msg: winningBets.length > 0
          ? `${colorLabel} ${num} — Won ${formatSolShort(netGain)} SOL!`
          : `${colorLabel} ${num} — Lost ${formatSolShort(totalBet)} SOL`,
      }
      setWinInfo(info)

      // Settle on-chain
      setTxStatus('settling')
      try {
        await casino.settleBet(betPda, casino.publicKey, betId, totalPayout)
        casino.addHistory({
          game: 'Roulette',
          description: info.msg,
          bet: totalBet,
          payout: totalPayout,
          net: netGain,
          timestamp: Date.now(),
        })
        setTxStatus('done')
      } catch (e) {
        setTxError(`Settlement failed: ${e.message}`)
        setTxStatus('error')
      }
    }, 3700)
  }, [canSpin, bets, totalBet, casino])

  if (!casino.connected) {
    return <ConnectWalletPrompt game="play Roulette" />
  }

  return (
    <div className="max-w-3xl mx-auto space-y-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="card-felt rounded-3xl p-6" style={{ boxShadow: '0 0 40px rgba(192,38,211,0.08)' }}>
          <h2 className="text-2xl font-bold text-plasma plasma-text text-center mb-1 tracking-widest uppercase">Roulette</h2>
          <p className="text-gray-500 text-sm text-center mb-5">European Single Zero · Place your bets · Bets settle on-chain</p>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* Left: wheel + result */}
            <div className="space-y-4">
              <RouletteWheel spinning={spinning} result={spinResult} />

              {/* Win info */}
              <AnimatePresence>
                {winInfo && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className={`rounded-xl p-3 text-center border ${
                      winInfo.netGain > 0
                        ? 'bg-neon/10 border-neon/30 text-neon'
                        : winInfo.netGain === 0
                        ? 'bg-yellow-400/10 border-yellow-400/30 text-yellow-400'
                        : 'bg-red-500/10 border-red-500/30 text-red-400'
                    }`}
                  >
                    <p className="font-bold">{winInfo.msg}</p>
                    {winInfo.winningBets.map((w, i) => (
                      <p key={i} className="text-xs mt-1 opacity-80">{w}</p>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Tx status */}
              <AnimatePresence>
                {busy && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-electric/10 border border-electric/20 text-electric text-sm"
                  >
                    <Loader2 size={13} className="animate-spin" />
                    {txStatus === 'placing' ? 'Placing bet on-chain…' : 'Settling payout on-chain…'}
                  </motion.div>
                )}
              </AnimatePresence>

              {txError && (
                <div className="flex items-start gap-2 py-2 px-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
                  <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                  {txError}
                </div>
              )}

              {/* Spin button */}
              <div className="flex gap-2">
                <motion.button
                  whileHover={canSpin ? { scale: 1.02 } : {}}
                  whileTap={canSpin ? { scale: 0.97 } : {}}
                  onClick={spin}
                  disabled={!canSpin}
                  className={`flex-1 py-3 rounded-xl font-bold tracking-wider uppercase transition-all ${
                    canSpin
                      ? 'bg-plasma text-white hover:bg-plasma/90'
                      : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                  }`}
                  style={canSpin ? { boxShadow: '0 0 20px rgba(192,38,211,0.4)' } : {}}
                >
                  {busy ? (
                    <span className="flex items-center justify-center gap-2">
                      <Loader2 size={15} className="animate-spin" />
                      {txStatus === 'placing' ? 'Placing…' : txStatus === 'settling' ? 'Settling…' : '…'}
                    </span>
                  ) : spinning ? '🎡 Spinning…' : (
                    `SPIN — ${formatSolShort(totalBet)} SOL`
                  )}
                </motion.button>
                <button
                  onClick={clearBets}
                  disabled={spinning || busy}
                  className="px-3 py-3 bg-void border border-rim rounded-xl text-gray-400 hover:text-red-400 hover:border-red-400/30 transition-all disabled:opacity-40"
                >
                  <X size={18} />
                </button>
              </div>
              {totalBet > 0 && (
                <p className="text-xs text-gray-500 text-center">
                  Total bet: <span className="text-white">{formatSolShort(totalBet)} SOL</span>
                  {' · '}Balance: <span className="text-gray-400">{formatSolShort(casino.balance)} SOL</span>
                </p>
              )}
              {totalBet > casino.balance && (
                <p className="text-red-400 text-xs text-center">Bet exceeds balance</p>
              )}
            </div>

            {/* Right: betting board */}
            <div className="space-y-3">
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Select Chip (SOL)</p>
                <div className="flex gap-2 flex-wrap">
                  {CHIP_OPTIONS.map(opt => (
                    <Chip key={opt.value} option={opt} selected={chipOption.value === opt.value} onClick={() => setChipOption(opt)} />
                  ))}
                </div>
              </div>

              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Outside Bets (1:1 or 2:1)</p>
                <div className="grid grid-cols-3 gap-1.5 mb-1.5">
                  {BET_TYPES.slice(0, 6).map(bt => {
                    const hasBet = bets[bt.id] > 0
                    return (
                      <button
                        key={bt.id}
                        onClick={() => !spinning && !busy && placeBetOnBoard(bt.id)}
                        disabled={spinning || busy}
                        className="relative py-2.5 rounded-lg text-sm font-medium transition-all border"
                        style={{
                          background: bt.id === 'red' ? '#dc2626' : bt.id === 'black' ? '#222' : '#1a1a2e',
                          borderColor: hasBet ? '#fbbf24' : '#1a1a2e',
                          color: 'white',
                          boxShadow: hasBet ? '0 0 8px rgba(251,191,36,0.4)' : 'none',
                        }}
                      >
                        {bt.label}
                        {hasBet && (
                          <span className="absolute -top-1 -right-1 bg-yellow-400 text-black text-xs font-bold rounded-full px-1 min-w-[18px] text-center">•</span>
                        )}
                      </button>
                    )
                  })}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {BET_TYPES.slice(6).map(bt => {
                    const hasBet = bets[bt.id] > 0
                    return (
                      <button
                        key={bt.id}
                        onClick={() => !spinning && !busy && placeBetOnBoard(bt.id)}
                        disabled={spinning || busy}
                        className="relative py-2.5 rounded-lg text-sm font-medium transition-all border text-gray-200"
                        style={{
                          background: '#1a1a2e',
                          borderColor: hasBet ? '#fbbf24' : '#1a1a2e',
                          boxShadow: hasBet ? '0 0 8px rgba(251,191,36,0.4)' : 'none',
                        }}
                      >
                        {bt.label}
                        {hasBet && (
                          <span className="absolute -top-1 -right-1 bg-yellow-400 text-black text-xs font-bold rounded-full px-1 min-w-[18px] text-center">•</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider mb-2">Straight Up (pays 35:1)</p>
                <NumberGrid bets={bets} chipValue={chipOption.value} onBetNumber={n => placeBetOnBoard(n)} disabled={spinning || busy} />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
