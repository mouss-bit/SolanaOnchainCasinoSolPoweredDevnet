import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'
import { useWallet } from '@solana/wallet-adapter-react'
import { Wallet, ChevronDown, LogOut, Shield, RefreshCw, AlertTriangle } from 'lucide-react'
import { formatSolShort } from '../lib/utils.js'

const TABS = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'slots',     label: '🎰 Slots' },
  { id: 'blackjack', label: '🃏 Blackjack' },
  { id: 'roulette',  label: '🎡 Roulette' },
  { id: 'history',   label: 'History' },
]

function WalletButton({ casino }) {
  const { setVisible } = useWalletModal()
  const { disconnect, connected, publicKey } = useWallet()
  const [open, setOpen]         = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  if (!connected || !publicKey) {
    return (
      <button
        onClick={() => setVisible(true)}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-neon/10 border border-neon/30 text-neon text-sm font-semibold hover:bg-neon/20 transition-all"
      >
        <Wallet size={15} />
        Connect Wallet
      </button>
    )
  }

  const short   = `${publicKey.toBase58().slice(0, 4)}…${publicKey.toBase58().slice(-4)}`
  const hasError = !!casino.balanceError
  const rpcUrl  = import.meta.env.VITE_HELIUS_RPC_URL || 'https://api.devnet.solana.com'
  const rpcHost = (() => { try { return new URL(rpcUrl).hostname } catch { return rpcUrl } })()

  async function handleRefresh(e) {
    e.stopPropagation()
    setRefreshing(true)
    await casino.refreshBalance()
    setRefreshing(false)
  }

  return (
    <div className="relative flex items-center gap-1.5">
      {/* Manual refresh */}
      <button
        onClick={handleRefresh}
        title="Refresh balance"
        className="p-1.5 rounded-lg text-gray-500 hover:text-neon hover:bg-neon/10 transition-all"
      >
        <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
      </button>

      <button
        onClick={() => setOpen(o => !o)}
        className={`flex items-center gap-2 px-3 py-2 rounded-xl bg-surface text-sm transition-all ${
          hasError
            ? 'border border-red-500/50 hover:border-red-400'
            : 'border border-rim hover:border-neon/40'
        }`}
      >
        {hasError
          ? <AlertTriangle size={13} className="text-red-400" />
          : <div className="w-2 h-2 rounded-full bg-neon animate-pulse" />
        }
        <span className={`font-bold ${hasError ? 'text-red-400' : 'text-neon'}`}>
          {hasError ? 'ERR' : `${formatSolShort(casino.balance)} SOL`}
        </span>
        <span className="text-gray-500 text-xs hidden sm:inline">{short}</span>
        <ChevronDown size={13} className="text-gray-500" />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-surface border border-rim rounded-xl shadow-2xl z-50 overflow-hidden">
          <div className="p-3 border-b border-rim">
            <p className="text-xs text-gray-500">Connected Wallet (Devnet)</p>
            <p className="text-white text-xs font-mono mt-0.5 truncate">{publicKey.toBase58()}</p>
          </div>
          <div className="p-3 border-b border-rim">
            <div className="flex items-center justify-between">
              <p className="text-xs text-gray-500">Balance</p>
              <button
                onClick={handleRefresh}
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-neon transition-colors"
              >
                <RefreshCw size={10} className={refreshing ? 'animate-spin' : ''} />
                Refresh
              </button>
            </div>
            {hasError
              ? <p className="text-red-400 text-xs mt-1">{casino.balanceError}</p>
              : <p className="text-neon font-bold">{formatSolShort(casino.balance)} SOL</p>
            }
          </div>
          <div className="px-3 py-2 border-b border-rim">
            <p className="text-xs text-gray-600">RPC: <span className="text-gray-500">{rpcHost}</span></p>
          </div>
          <button
            onClick={() => { disconnect(); setOpen(false) }}
            className="w-full flex items-center gap-2 p-3 text-red-400 text-sm hover:bg-red-500/10 transition-colors"
          >
            <LogOut size={14} />
            Disconnect
          </button>
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
      )}
    </div>
  )
}

export default function NavBar({ active, setActive, casino }) {
  return (
    <nav className="sticky top-0 z-50 border-b border-rim bg-void/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          {/* Logo */}
          <button
            onClick={() => setActive('dashboard')}
            className="text-xl font-bold shimmer-text tracking-widest shrink-0"
          >
            ♠ NEON CASINO
          </button>

          {/* Desktop Tabs */}
          <div className="hidden md:flex items-center gap-1">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActive(tab.id)}
                className={`relative px-4 py-2 text-sm rounded-lg transition-all ${
                  active === tab.id
                    ? 'text-neon'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {active === tab.id && (
                  <motion.div
                    layoutId="tabIndicator"
                    className="absolute inset-0 bg-neon/10 border border-neon/20 rounded-lg"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            ))}
            {casino.isAdmin && (
              <button
                onClick={() => setActive('admin')}
                className={`relative flex items-center gap-1.5 px-4 py-2 text-sm rounded-lg transition-all ${
                  active === 'admin'
                    ? 'text-gold'
                    : 'text-gray-400 hover:text-gold/80'
                }`}
              >
                {active === 'admin' && (
                  <motion.div
                    layoutId="tabIndicator"
                    className="absolute inset-0 bg-gold/10 border border-gold/20 rounded-lg"
                  />
                )}
                <Shield size={13} className="relative z-10" />
                <span className="relative z-10">Admin</span>
              </button>
            )}
          </div>

          {/* Wallet */}
          <WalletButton casino={casino} />
        </div>

        {/* Mobile Tabs */}
        <div className="flex md:hidden gap-1 pb-2 overflow-x-auto">
          {TABS.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              className={`shrink-0 px-3 py-1.5 text-xs rounded-lg transition-all ${
                active === tab.id
                  ? 'bg-neon/10 text-neon border border-neon/20'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
          {casino.isAdmin && (
            <button
              onClick={() => setActive('admin')}
              className={`shrink-0 flex items-center gap-1 px-3 py-1.5 text-xs rounded-lg transition-all ${
                active === 'admin'
                  ? 'bg-gold/10 text-gold border border-gold/20'
                  : 'text-gray-400 hover:text-gold/80'
              }`}
            >
              <Shield size={11} />
              Admin
            </button>
          )}
        </div>
      </div>
    </nav>
  )
}
