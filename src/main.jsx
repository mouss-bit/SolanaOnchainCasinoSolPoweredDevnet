import '@solana/wallet-adapter-react-ui/styles.css'
import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react'
import { WalletModalProvider } from '@solana/wallet-adapter-react-ui'
import App from './App.jsx'
import './index.css'

const HELIUS_RPC = import.meta.env.VITE_HELIUS_RPC_URL || 'https://api.devnet.solana.com'

// Do NOT set wsEndpoint — some providers reject empty strings and it breaks
// HTTP calls too. We never use WebSocket confirmations (polling instead).
const connectionConfig = {
  commitment: 'confirmed',
  disableRetryOnRateLimit: false,
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ConnectionProvider endpoint={HELIUS_RPC} config={connectionConfig}>
      <WalletProvider wallets={[]} autoConnect>
        <WalletModalProvider>
          <App />
        </WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  </React.StrictMode>
)
