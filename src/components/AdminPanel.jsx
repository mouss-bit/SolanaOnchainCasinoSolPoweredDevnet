import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Shield, RefreshCw, AlertTriangle, CheckCircle, Loader2, ExternalLink } from 'lucide-react'
import { formatSol, formatSolShort, solToLamports, LAMPORTS_PER_SOL } from '../lib/utils.js'

export default function AdminPanel({ casino }) {
  const [config, setConfig] = useState(null)
  const [vaultBalance, setVaultBalance] = useState(0)
  const [loading, setLoading] = useState(true)
  const [txBusy, setTxBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [depositAmt, setDepositAmt] = useState('')
  const [withdrawAmt, setWithdrawAmt] = useState('')

  const toast = (text, ok = true) => {
    setMsg({ text, ok })
    setTimeout(() => setMsg(null), 5000)
  }

  const refresh = async () => {
    setLoading(true)
    try {
      const [c, v] = await Promise.all([casino.fetchConfig(), casino.fetchVaultBalance()])
      setConfig(c)
      setVaultBalance(v)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [casino.program])

  const run = async (fn, label) => {
    setTxBusy(true)
    try {
      await fn()
      toast(`${label} successful`)
      await refresh()
    } catch (e) {
      toast(e.message || 'Transaction failed', false)
    } finally {
      setTxBusy(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gold/10 border border-gold/20 flex items-center justify-center">
              <Shield size={20} className="text-gold" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gold gold-text">Admin Panel</h1>
              <p className="text-gray-500 text-xs">Casino operator controls</p>
            </div>
          </div>
          <button
            onClick={refresh}
            disabled={loading}
            className="p-2 rounded-lg border border-rim text-gray-400 hover:text-neon hover:border-neon/30 transition-all"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </motion.div>

      {/* Toast */}
      {msg && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex items-center gap-2 p-3 rounded-xl text-sm ${
            msg.ok
              ? 'bg-neon/10 border border-neon/20 text-neon'
              : 'bg-red-500/10 border border-red-500/20 text-red-400'
          }`}
        >
          {msg.ok ? <CheckCircle size={15} /> : <AlertTriangle size={15} />}
          {msg.text}
        </motion.div>
      )}

      {/* Status Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="grid grid-cols-2 gap-3"
      >
        <div className="card-felt rounded-2xl p-4">
          <p className="text-gray-500 text-xs mb-1">Vault Balance</p>
          <p className="text-2xl font-bold text-neon neon-text">{formatSolShort(vaultBalance)} SOL</p>
        </div>
        <div className="card-felt rounded-2xl p-4">
          <p className="text-gray-500 text-xs mb-1">Status</p>
          <div className="flex items-center gap-2 mt-1">
            <div className={`w-2.5 h-2.5 rounded-full ${config?.paused ? 'bg-red-400' : 'bg-neon animate-pulse'}`} />
            <span className={`font-bold text-sm ${config?.paused ? 'text-red-400' : 'text-neon'}`}>
              {config === null
                ? loading ? 'Loading…' : 'NOT INITIALIZED'
                : config.paused ? 'PAUSED' : 'LIVE'}
            </span>
          </div>
        </div>
        {config && (
          <>
            <div className="card-felt rounded-2xl p-4">
              <p className="text-gray-500 text-xs mb-1">Total Bets Placed</p>
              <p className="text-xl font-bold text-electric electric-text">{config.betCounter?.toNumber?.() ?? '—'}</p>
            </div>
            <div className="card-felt rounded-2xl p-4">
              <p className="text-gray-500 text-xs mb-1">Total Wagered</p>
              <p className="text-xl font-bold text-gold gold-text">{formatSol(config.totalWagered?.toNumber?.() ?? 0)} SOL</p>
            </div>
          </>
        )}
      </motion.div>

      {/* Explorer link */}
      <motion.a
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        href="https://explorer.solana.com/address/6iypqKAEPbz7yKbp2hXGi7mBDEAiY5nwuHm6oWEk9iXZ?cluster=devnet"
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-2 text-xs text-gray-500 hover:text-electric transition-colors"
      >
        <ExternalLink size={12} />
        View program on Solana Explorer (devnet)
      </motion.a>

      {/* Initialize (if not deployed) */}
      {!loading && config === null && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-felt rounded-2xl p-5 border-gold/20"
        >
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={16} className="text-gold" />
            <h3 className="font-bold text-gold">Casino Not Initialized</h3>
          </div>
          <p className="text-gray-400 text-sm mb-4">
            The casino program is deployed but not yet initialized on-chain. Click below to create the config and vault accounts.
          </p>
          <button
            onClick={() => run(casino.initializeCasino, 'Initialize')}
            disabled={txBusy}
            className="flex items-center gap-2 px-5 py-2.5 bg-gold text-black font-bold rounded-xl hover:bg-gold/80 disabled:opacity-50 transition-all"
          >
            {txBusy ? <Loader2 size={15} className="animate-spin" /> : <Shield size={15} />}
            Initialize Casino
          </button>
        </motion.div>
      )}

      {/* Controls (only when initialized) */}
      {config !== null && (
        <>
          {/* Deposit */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card-felt rounded-2xl p-5"
          >
            <h3 className="font-bold text-white mb-3">Deposit SOL to Vault</h3>
            <p className="text-gray-500 text-xs mb-4">Fund the vault so it can pay out player winnings.</p>
            <div className="flex gap-3">
              <input
                type="number"
                min="0.001"
                step="0.1"
                value={depositAmt}
                onChange={e => setDepositAmt(e.target.value)}
                placeholder="Amount in SOL"
                className="flex-1 bg-void border border-rim rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-neon/40 placeholder-gray-600"
              />
              <button
                onClick={() => {
                  const l = solToLamports(parseFloat(depositAmt) || 0)
                  if (l <= 0) return toast('Enter a valid amount', false)
                  run(() => casino.depositToVault(l), 'Deposit')
                  setDepositAmt('')
                }}
                disabled={txBusy}
                className="px-5 py-2.5 bg-neon text-void font-bold rounded-xl hover:bg-neon/80 disabled:opacity-50 transition-all text-sm"
              >
                {txBusy ? <Loader2 size={14} className="animate-spin" /> : 'Deposit'}
              </button>
            </div>
            <div className="flex gap-2 mt-2 flex-wrap">
              {[1, 2, 5, 10].map(n => (
                <button
                  key={n}
                  onClick={() => setDepositAmt(String(n))}
                  className="px-3 py-1 text-xs rounded-lg bg-void border border-rim text-gray-400 hover:border-neon/30 hover:text-neon transition-all"
                >
                  {n} SOL
                </button>
              ))}
            </div>
          </motion.div>

          {/* Withdraw */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="card-felt rounded-2xl p-5"
          >
            <h3 className="font-bold text-white mb-3">Withdraw from Vault</h3>
            <p className="text-gray-500 text-xs mb-4">
              Available: <span className="text-neon">{formatSolShort(vaultBalance)} SOL</span>
            </p>
            <div className="flex gap-3">
              <input
                type="number"
                min="0.001"
                step="0.1"
                value={withdrawAmt}
                onChange={e => setWithdrawAmt(e.target.value)}
                placeholder="Amount in SOL"
                className="flex-1 bg-void border border-rim rounded-xl px-4 py-2.5 text-white text-sm focus:outline-none focus:border-neon/40 placeholder-gray-600"
              />
              <button
                onClick={() => {
                  const l = solToLamports(parseFloat(withdrawAmt) || 0)
                  if (l <= 0) return toast('Enter a valid amount', false)
                  if (l > vaultBalance) return toast('Exceeds vault balance', false)
                  run(() => casino.withdrawFromVault(l), 'Withdraw')
                  setWithdrawAmt('')
                }}
                disabled={txBusy}
                className="px-5 py-2.5 bg-plasma text-white font-bold rounded-xl hover:bg-plasma/80 disabled:opacity-50 transition-all text-sm"
              >
                {txBusy ? <Loader2 size={14} className="animate-spin" /> : 'Withdraw'}
              </button>
            </div>
          </motion.div>

          {/* Pause / Unpause */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card-felt rounded-2xl p-5"
          >
            <h3 className="font-bold text-white mb-2">Casino Operations</h3>
            <p className="text-gray-500 text-xs mb-4">
              {config.paused
                ? 'Casino is currently PAUSED. Players cannot place new bets.'
                : 'Casino is LIVE. Players can place bets normally.'}
            </p>
            <button
              onClick={() => run(() => casino.setPaused(!config.paused), config.paused ? 'Resume' : 'Pause')}
              disabled={txBusy}
              className={`flex items-center gap-2 px-5 py-2.5 font-bold rounded-xl transition-all disabled:opacity-50 text-sm ${
                config.paused
                  ? 'bg-neon text-void hover:bg-neon/80'
                  : 'bg-red-500/20 border border-red-500/30 text-red-400 hover:bg-red-500/30'
              }`}
            >
              {txBusy && <Loader2 size={14} className="animate-spin" />}
              {config.paused ? '▶ Resume Casino' : '⏸ Pause Casino'}
            </button>
          </motion.div>
        </>
      )}
    </div>
  )
}
