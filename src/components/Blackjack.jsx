import React, { useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RotateCcw, Loader2, AlertTriangle } from 'lucide-react'
import ConnectWalletPrompt from './ConnectWalletPrompt.jsx'
import { formatSolShort } from '../lib/utils.js'

const SUITS = ['♠', '♥', '♦', '♣']
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']

function buildDeck() {
  const deck = []
  for (const suit of SUITS)
    for (const rank of RANKS)
      deck.push({ suit, rank, hidden: false })
  return deck.sort(() => Math.random() - 0.5)
}

function cardValue(rank) {
  if (['J', 'Q', 'K'].includes(rank)) return 10
  if (rank === 'A') return 11
  return parseInt(rank)
}

function handTotal(cards) {
  let total = 0, aces = 0
  for (const card of cards) {
    if (card.hidden) continue
    total += cardValue(card.rank)
    if (card.rank === 'A') aces++
  }
  while (total > 21 && aces > 0) { total -= 10; aces-- }
  return total
}

function isSoft(cards) {
  let total = 0, aces = 0
  for (const card of cards) {
    if (card.hidden) continue
    total += cardValue(card.rank)
    if (card.rank === 'A') aces++
  }
  return aces > 0 && total <= 21 && total - 10 <= 21
}

function isBlackjack(cards) {
  return cards.length === 2 && handTotal(cards) === 21
}

const BET_OPTIONS = [
  { label: '0.005', value: 5_000_000 },
  { label: '0.010', value: 10_000_000 },
  { label: '0.025', value: 25_000_000 },
  { label: '0.050', value: 50_000_000 },
  { label: '0.100', value: 100_000_000 },
]

function PlayingCard({ card, delay = 0 }) {
  const isRed = card.suit === '♥' || card.suit === '♦'
  if (card.hidden) {
    return (
      <motion.div
        initial={{ opacity: 0, y: -30, rotateY: -90 }}
        animate={{ opacity: 1, y: 0, rotateY: 0 }}
        transition={{ delay, duration: 0.3 }}
        className="w-16 h-24 rounded-xl border border-electric/30 flex items-center justify-center relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #0d1a2e, #1a2e4a, #0d1a2e)', boxShadow: '0 4px 15px rgba(0,0,0,0.5)' }}
      >
        <div className="absolute inset-1 rounded-lg border border-electric/20 flex items-center justify-center">
          <span className="text-electric/50 text-xl">?</span>
        </div>
      </motion.div>
    )
  }
  return (
    <motion.div
      initial={{ opacity: 0, y: -30, rotateY: -90 }}
      animate={{ opacity: 1, y: 0, rotateY: 0 }}
      transition={{ delay, duration: 0.3 }}
      className="w-16 h-24 rounded-xl flex flex-col justify-between p-1.5 select-none"
      style={{ background: 'linear-gradient(135deg, #fff, #f0f0f0)', boxShadow: '0 4px 15px rgba(0,0,0,0.5)', color: isRed ? '#dc2626' : '#1a1a1a' }}
    >
      <div className="text-xs font-bold leading-none">{card.rank}</div>
      <div className="text-xl text-center leading-none">{card.suit}</div>
      <div className="text-xs font-bold leading-none self-end rotate-180">{card.rank}</div>
    </motion.div>
  )
}

function Hand({ cards, label, total, showTotal = true }) {
  return (
    <div className="text-center">
      <p className="text-gray-400 text-xs uppercase tracking-wider mb-3">
        {label}
        {showTotal && (
          <span className={`ml-2 font-bold px-2 py-0.5 rounded text-sm ${
            total > 21 ? 'text-red-400 bg-red-400/10' : total === 21 ? 'text-yellow-400 bg-yellow-400/10' : 'text-white bg-rim'
          }`}>
            {total > 21 ? 'BUST' : total}
          </span>
        )}
      </p>
      <div className="flex gap-2 justify-center flex-wrap min-h-[6rem]">
        {cards.map((card, i) => <PlayingCard key={i} card={card} delay={i * 0.1} />)}
      </div>
    </div>
  )
}

const OUTCOME_COLORS = {
  blackjack: 'text-yellow-400 border-yellow-400/30 bg-yellow-400/10',
  win:       'text-neon border-neon/30 bg-neon/10',
  push:      'text-electric border-electric/30 bg-electric/10',
  bust:      'text-red-400 border-red-400/30 bg-red-400/10',
  lose:      'text-red-400 border-red-400/30 bg-red-400/10',
}

export default function Blackjack({ casino }) {
  const [deck, setDeck] = useState([])
  const [playerHand, setPlayerHand] = useState([])
  const [dealerHand, setDealerHand] = useState([])
  const [bet, setBet] = useState(BET_OPTIONS[1].value)
  const [phase, setPhase] = useState('betting') // betting | playing | dealer | result
  const [result, setResult] = useState(null)
  const [doubled, setDoubled] = useState(false)
  const [txStatus, setTxStatus] = useState('idle')
  const [txError, setTxError] = useState(null)
  const betRef = useRef(null) // { betPda, betId }

  const busy = txStatus === 'placing' || txStatus === 'settling'
  const canDeal = casino.connected && casino.balance >= bet && phase === 'betting' && !busy

  // ─── End game (async — settles on-chain) ───────────────────────────────────
  const endGame = useCallback(async (pHand, dHand, betAmt, forceResult) => {
    const pTotal = handTotal(pHand)
    const dTotal = handTotal(dHand)
    let outcome, payout, msg

    if (forceResult === 'blackjack') {
      outcome = 'blackjack'
      payout = Math.floor(betAmt * 2.5)
      msg = `🃏 Blackjack! Won ${formatSolShort(payout - betAmt)} SOL`
    } else if (forceResult === 'push' || (!forceResult && pTotal === dTotal)) {
      outcome = 'push'
      payout = betAmt
      msg = '🤝 Push! Bet returned'
    } else if (forceResult === 'bust' || pTotal > 21) {
      outcome = 'bust'
      payout = 0
      msg = `💥 Bust! Lost ${formatSolShort(betAmt)} SOL`
    } else if (dTotal > 21 || pTotal > dTotal) {
      outcome = 'win'
      payout = betAmt * 2
      msg = `✅ Win! +${formatSolShort(payout - betAmt)} SOL`
    } else {
      outcome = 'lose'
      payout = 0
      msg = `❌ Dealer wins. Lost ${formatSolShort(betAmt)} SOL`
    }

    setResult({ outcome, payout, msg })
    setPhase('result')

    if (!betRef.current) return
    const { betPda, betId } = betRef.current
    betRef.current = null

    setTxStatus('settling')
    try {
      await casino.settleBet(betPda, casino.publicKey, betId, payout)
      casino.addHistory({
        game: 'Blackjack',
        description: msg,
        bet: betAmt,
        payout,
        net: payout - betAmt,
        timestamp: Date.now(),
      })
      setTxStatus('done')
    } catch (e) {
      setTxError(`Settlement failed: ${e.message}`)
      setTxStatus('error')
    }
  }, [casino])

  const deal = useCallback(async () => {
    if (!canDeal) return
    setTxError(null)
    setTxStatus('placing')

    let betPda, betId
    try {
      ;({ betPda, betId } = await casino.placeBet(1, bet))
    } catch (e) {
      setTxError(e.message)
      setTxStatus('error')
      return
    }
    betRef.current = { betPda, betId }
    setTxStatus('idle')

    const d = buildDeck()
    const p = [d[0], d[2]]
    const dealer = [d[1], { ...d[3], hidden: true }]
    setDeck(d.slice(4))
    setPlayerHand(p)
    setDealerHand(dealer)
    setDoubled(false)
    setResult(null)

    if (isBlackjack(p)) {
      const dealerRevealed = [d[1], d[3]]
      setDealerHand(dealerRevealed)
      setTimeout(() => {
        if (isBlackjack(dealerRevealed)) {
          endGame(p, dealerRevealed, bet, 'push')
        } else {
          endGame(p, dealerRevealed, bet, 'blackjack')
        }
      }, 600)
      setPhase('result')
    } else {
      setPhase('playing')
    }
  }, [canDeal, bet, casino, endGame])

  const hit = useCallback(() => {
    if (phase !== 'playing' || deck.length === 0 || busy) return
    const newCard = deck[0]
    const newHand = [...playerHand, newCard]
    setDeck(deck.slice(1))
    setPlayerHand(newHand)
    if (handTotal(newHand) >= 21) {
      const dHand = dealerHand.map(c => ({ ...c, hidden: false }))
      setDealerHand(dHand)
      setPhase('result')
      setTimeout(() => endGame(newHand, dHand, bet), 300)
    }
  }, [phase, deck, playerHand, dealerHand, bet, busy, endGame])

  const stand = useCallback(() => {
    if (phase !== 'playing' || busy) return
    setPhase('dealer')
    let dHand = dealerHand.map(c => ({ ...c, hidden: false }))
    let d = [...deck]
    setDealerHand(dHand)

    const runDealer = (hand, dk) => {
      const total = handTotal(hand)
      const soft = isSoft(hand)
      if (total < 17 || (total === 17 && soft)) {
        setTimeout(() => {
          const newCard = dk[0]
          const newHand = [...hand, newCard]
          const newDk = dk.slice(1)
          setDealerHand(newHand)
          setDeck(newDk)
          runDealer(newHand, newDk)
        }, 600)
      } else {
        setTimeout(() => endGame(playerHand, hand, bet), 600)
      }
    }

    setTimeout(() => runDealer(dHand, d), 400)
  }, [phase, dealerHand, deck, playerHand, bet, busy, endGame])

  const doubleDown = useCallback(() => {
    if (phase !== 'playing' || playerHand.length !== 2 || casino.balance < bet * 2 || busy) return
    const newCard = deck[0]
    const newHand = [...playerHand, newCard]
    setDeck(deck.slice(1))
    setPlayerHand(newHand)
    setDoubled(true)
    const dHand = dealerHand.map(c => ({ ...c, hidden: false }))
    setDealerHand(dHand)
    setPhase('result')
    setTimeout(() => endGame(newHand, dHand, bet * 2), 400)
  }, [phase, deck, playerHand, dealerHand, bet, casino.balance, busy, endGame])

  const reset = () => {
    setPhase('betting')
    setPlayerHand([])
    setDealerHand([])
    setResult(null)
    setDoubled(false)
    setTxStatus('idle')
    setTxError(null)
    betRef.current = null
  }

  const playerTotal = handTotal(playerHand)
  const dealerVisible = dealerHand.filter(c => !c.hidden)
  const dealerTotal = handTotal(dealerVisible)

  if (!casino.connected) {
    return <ConnectWalletPrompt game="play Blackjack" />
  }

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="card-felt rounded-3xl p-6" style={{ boxShadow: '0 0 40px rgba(0,212,255,0.08)' }}>
          <h2 className="text-2xl font-bold text-electric electric-text text-center mb-1 tracking-widest uppercase">Blackjack</h2>
          <p className="text-gray-500 text-sm text-center mb-6">Dealer hits soft 17 · Blackjack pays 3:2 · Bets settle on-chain</p>

          {/* Table */}
          <div
            className="rounded-2xl p-6 mb-4 min-h-[320px] flex flex-col justify-between"
            style={{
              background: 'radial-gradient(ellipse at center, #0a2a1a 0%, #06150e 100%)',
              border: '2px solid rgba(0,255,136,0.15)',
            }}
          >
            {/* Dealer */}
            <div>
              {dealerHand.length > 0 ? (
                <Hand cards={dealerHand} label="Dealer" total={dealerTotal} showTotal={phase !== 'playing'} />
              ) : (
                <div className="text-center text-gray-600 text-sm">Dealer's hand appears here</div>
              )}
            </div>

            {/* Result banner */}
            <AnimatePresence>
              {result && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.7 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className={`text-center text-lg font-bold py-2 px-4 rounded-xl border mx-auto ${OUTCOME_COLORS[result.outcome]}`}
                >
                  {result.msg}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Player */}
            <div>
              {playerHand.length > 0 ? (
                <Hand cards={playerHand} label={`Player${doubled ? ' (Doubled)' : ''}`} total={playerTotal} />
              ) : (
                <div className="text-center text-gray-600 text-sm">Your hand appears here</div>
              )}
            </div>
          </div>

          {/* Tx status */}
          <AnimatePresence>
            {busy && (
              <motion.div
                key="txbar"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="mb-3 flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-electric/10 border border-electric/20 text-electric text-sm"
              >
                <Loader2 size={14} className="animate-spin" />
                {txStatus === 'placing' ? 'Placing bet on-chain…' : 'Settling payout on-chain…'}
              </motion.div>
            )}
          </AnimatePresence>

          {txError && (
            <div className="mb-3 flex items-start gap-2 py-2 px-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
              <AlertTriangle size={13} className="mt-0.5 shrink-0" />
              {txError}
            </div>
          )}

          {/* Controls */}
          {phase === 'betting' && (
            <div className="space-y-4">
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider mb-2 text-center">Bet Amount (SOL)</p>
                <div className="flex gap-2 justify-center flex-wrap">
                  {BET_OPTIONS.map(b => (
                    <button
                      key={b.value}
                      onClick={() => setBet(b.value)}
                      disabled={busy}
                      className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        bet === b.value
                          ? 'bg-electric text-void font-bold'
                          : 'bg-void border border-rim text-gray-400 hover:border-electric/40 hover:text-electric disabled:opacity-50'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-gray-600 text-center">
                Balance: <span className="text-gray-400">{formatSolShort(casino.balance)} SOL</span>
              </p>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                onClick={deal}
                disabled={!canDeal}
                className={`w-full py-4 rounded-2xl text-xl font-bold tracking-widest uppercase transition-all ${
                  canDeal
                    ? 'text-void bg-electric hover:bg-electric/90'
                    : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                }`}
                style={canDeal ? { boxShadow: '0 0 20px rgba(0,212,255,0.4)' } : {}}
              >
                {busy ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader2 size={20} className="animate-spin" /> Placing Bet…
                  </span>
                ) : (
                  `Deal — ${BET_OPTIONS.find(o => o.value === bet)?.label ?? '?'} SOL`
                )}
              </motion.button>
              {casino.balance < bet && <p className="text-red-400 text-xs text-center">Insufficient balance</p>}
            </div>
          )}

          {phase === 'playing' && (
            <div className="grid grid-cols-3 gap-3">
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={hit}
                className="py-3 rounded-xl font-bold text-void bg-neon hover:bg-neon/90 transition-all shadow-neon">
                Hit
              </motion.button>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={stand}
                className="py-3 rounded-xl font-bold text-void bg-electric hover:bg-electric/90 transition-all">
                Stand
              </motion.button>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={doubleDown}
                disabled={playerHand.length !== 2 || casino.balance < bet * 2}
                className={`py-3 rounded-xl font-bold transition-all ${
                  playerHand.length === 2 && casino.balance >= bet * 2
                    ? 'text-void bg-gold hover:bg-gold/90'
                    : 'bg-gray-800 text-gray-500 cursor-not-allowed'
                }`}>
                Double
              </motion.button>
            </div>
          )}

          {phase === 'dealer' && (
            <div className="text-center py-3">
              <p className="text-electric animate-pulse">Dealer is playing…</p>
            </div>
          )}

          {phase === 'result' && !busy && (
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={reset}
              className="w-full py-4 rounded-2xl text-xl font-bold tracking-wider text-void bg-neon hover:bg-neon/90 transition-all shadow-neon flex items-center justify-center gap-2"
            >
              <RotateCcw size={20} />
              New Hand
            </motion.button>
          )}

          {phase === 'result' && busy && (
            <div className="text-center py-4 text-electric animate-pulse text-sm">
              <Loader2 size={16} className="inline animate-spin mr-2" />
              Settling on-chain…
            </div>
          )}
        </div>
      </motion.div>

      {/* Rules */}
      <div className="card-felt rounded-2xl p-4 text-xs text-gray-500 grid grid-cols-2 gap-2">
        <div className="bg-void rounded-lg p-3">
          <p className="text-gray-300 font-medium mb-1">Payouts</p>
          <p>Blackjack: 3:2</p>
          <p>Win: 2:1</p>
          <p>Push: bet back</p>
        </div>
        <div className="bg-void rounded-lg p-3">
          <p className="text-gray-300 font-medium mb-1">Rules</p>
          <p>Dealer hits soft 17</p>
          <p>Double on first 2</p>
          <p>Beat dealer's 21</p>
        </div>
      </div>
    </div>
  )
}
