import React from 'react'
import { motion } from 'framer-motion'
import { Wallet } from 'lucide-react'
import { useWalletModal } from '@solana/wallet-adapter-react-ui'

export default function ConnectWalletPrompt({ game = 'play' }) {
  const { setVisible } = useWalletModal()
  return (
    <div className="max-w-md mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card-felt rounded-3xl p-12 text-center"
        style={{ boxShadow: '0 0 40px rgba(0,255,136,0.06)' }}
      >
        <div className="text-7xl mb-6">🔐</div>
        <h2 className="text-2xl font-bold text-white mb-3">Connect Wallet to Play</h2>
        <p className="text-gray-500 text-sm mb-2">
          Connect your Solana wallet to {game} with real SOL on devnet.
        </p>
        <p className="text-gray-600 text-xs mb-8">
          Bets and payouts settle on-chain. Make sure you're on <span className="text-electric">Devnet</span>.
        </p>
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setVisible(true)}
          className="flex items-center gap-2 mx-auto px-8 py-3 bg-neon text-void font-bold rounded-xl shadow-neon hover:bg-neon/90 transition-all"
        >
          <Wallet size={18} />
          Connect Wallet
        </motion.button>
      </motion.div>
    </div>
  )
}
