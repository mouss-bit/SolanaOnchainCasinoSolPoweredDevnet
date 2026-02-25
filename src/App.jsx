import React, { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import NavBar from './components/NavBar.jsx'
import Dashboard from './components/Dashboard.jsx'
import SlotMachine from './components/SlotMachine.jsx'
import Blackjack from './components/Blackjack.jsx'
import Roulette from './components/Roulette.jsx'
import GameHistory from './components/GameHistory.jsx'
import AdminPanel from './components/AdminPanel.jsx'
import { useCasino } from './hooks/useCasino.js'

const pageVariants = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.25 } },
  exit: { opacity: 0, y: -8, transition: { duration: 0.15 } },
}

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const casino = useCasino()

  return (
    <div className="min-h-screen bg-void text-white">
      <NavBar active={activeTab} setActive={setActiveTab} casino={casino} />
      <main className="max-w-7xl mx-auto px-4 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            {activeTab === 'dashboard'  && <Dashboard casino={casino} onPlay={setActiveTab} />}
            {activeTab === 'slots'      && <SlotMachine casino={casino} />}
            {activeTab === 'blackjack'  && <Blackjack casino={casino} />}
            {activeTab === 'roulette'   && <Roulette casino={casino} />}
            {activeTab === 'history'    && <GameHistory casino={casino} />}
            {activeTab === 'admin' && casino.isAdmin && <AdminPanel casino={casino} />}
          </motion.div>
        </AnimatePresence>
      </main>
      <footer className="text-center py-6 text-gray-600 text-xs border-t border-rim mt-8">
        <p>🎰 Neon Casino · Solana Devnet · Play Responsibly</p>
        <p className="mt-1">
          Program:{' '}
          <a
            href="https://explorer.solana.com/address/6iypqKAEPbz7yKbp2hXGi7mBDEAiY5nwuHm6oWEk9iXZ?cluster=devnet"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-neon transition-colors"
          >
            6iypqK…9iXZ
          </a>
        </p>
      </footer>
    </div>
  )
}
