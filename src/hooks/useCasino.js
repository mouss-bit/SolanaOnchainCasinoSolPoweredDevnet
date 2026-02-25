import { useState, useEffect, useCallback, useMemo } from 'react'
import { useWallet, useConnection } from '@solana/wallet-adapter-react'
import * as anchor from '@coral-xyz/anchor'
import { SystemProgram, LAMPORTS_PER_SOL as WEB3_LAMPORTS } from '@solana/web3.js'
import {
  ADMIN_PUBKEY, getProgram, getConfigPda, getVaultPda, getBetPda, confirmWithPolling
} from '../lib/casinoProgram.js'

// ─── Shared tx helper — surfaces simulation logs on failure ──────────────────
async function sendAndConfirm(connection, wallet, tx) {
  const { blockhash } = await connection.getLatestBlockhash('confirmed')
  tx.recentBlockhash = blockhash
  tx.feePayer = wallet.publicKey
  const signed = await wallet.signTransaction(tx)
  let sig
  try {
    sig = await connection.sendRawTransaction(signed.serialize(), {
      skipPreflight: false,
      preflightCommitment: 'confirmed',
    })
  } catch (e) {
    // Pull simulation logs if available
    let logs = e?.logs ?? []
    if (!logs.length) {
      try { logs = (await e.getLogs?.(connection)) ?? [] } catch {}
    }
    const errLines = logs.filter(l => /error/i.test(l)).join('\n')
    const raw = e?.message ?? String(e)
    if (raw.includes('no record of a prior credit') || raw.includes('insufficient lamports')) {
      throw new Error('Insufficient SOL balance. Use the "Get Devnet SOL" button to fund your wallet.')
    }
    throw new Error(errLines ? `${raw}\n${errLines}` : raw)
  }
  await confirmWithPolling(connection, sig)
  return sig
}

const HISTORY_KEY = 'neon_casino_sol_history_v1'

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]') } catch { return [] }
}

export function useCasino() {
  const { connection } = useConnection()
  const wallet = useWallet()
  const { publicKey, connected } = wallet

  const [balance, setBalance]               = useState(0)
  const [balanceError, setBalanceError]     = useState(null)
  const [history, setHistory]               = useState(loadHistory)
  const [txLoading, setTxLoading]           = useState(false)
  const [airdropLoading, setAirdropLoading] = useState(false)
  const [airdropMsg, setAirdropMsg]         = useState(null)

  const isAdmin = useMemo(() =>
    publicKey?.toBase58() === ADMIN_PUBKEY,
    [publicKey]
  )

  const program = useMemo(() => {
    if (!connected || !publicKey) return null
    try { return getProgram(connection, wallet) } catch { return null }
  }, [connection, wallet, connected, publicKey])

  const refreshBalance = useCallback(async () => {
    if (!publicKey) { setBalance(0); setBalanceError(null); return }

    const address = publicKey.toBase58()
    const rpcUrl  = import.meta.env.VITE_HELIUS_RPC_URL || 'https://api.devnet.solana.com'
    console.log('[useCasino] refreshBalance for', address, 'via', rpcUrl)

    // Try direct JSON-RPC fetch with up to 3 retries
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res  = await fetch(rpcUrl, {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body:    JSON.stringify({
            jsonrpc: '2.0', id: attempt, method: 'getBalance',
            params:  [address, { commitment: 'confirmed' }],
          }),
        })
        const json = await res.json()
        console.log('[useCasino] getBalance attempt', attempt, '->', json)
        if (json?.result?.value != null) {
          setBalance(json.result.value)
          setBalanceError(null)
          return
        }
        throw new Error(json?.error?.message ?? `Unexpected RPC response: ${JSON.stringify(json)}`)
      } catch (e) {
        console.warn(`[useCasino] attempt ${attempt} failed:`, e?.message)
        if (attempt < 3) await new Promise(r => setTimeout(r, 1500 * attempt))
      }
    }

    // Final fallback: use the connection object directly
    try {
      const bal = await connection.getBalance(publicKey, 'confirmed')
      console.log('[useCasino] connection.getBalance fallback ->', bal)
      setBalance(bal)
      setBalanceError(null)
    } catch (connErr) {
      const msg = connErr?.message ?? String(connErr)
      console.error('[useCasino] all balance paths failed:', msg)
      setBalanceError(`Balance unavailable: ${msg}`)
    }
  }, [connection, publicKey])

  useEffect(() => {
    refreshBalance()
    if (!publicKey) return
    const id = setInterval(refreshBalance, 10000)
    return () => clearInterval(id)
  }, [publicKey, refreshBalance])

  const addHistory = useCallback((entry) => {
    setHistory(prev => {
      const next = [{ id: Date.now(), ...entry }, ...prev.slice(0, 99)]
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)) } catch {}
      return next
    })
  }, [])

  const clearHistory = useCallback(() => {
    setHistory([])
    try { localStorage.removeItem(HISTORY_KEY) } catch {}
  }, [])

  // ─── Devnet airdrop ─────────────────────────────────────────────────────────
  const requestAirdrop = useCallback(async () => {
    if (!publicKey) return
    setAirdropLoading(true)
    setAirdropMsg(null)
    try {
      const sig = await connection.requestAirdrop(publicKey, 2 * WEB3_LAMPORTS)
      await confirmWithPolling(connection, sig)
      await refreshBalance()
      setAirdropMsg({ ok: true, text: 'Success! 2 SOL airdropped to your wallet.' })
    } catch (e) {
      const msg = e?.message ?? ''
      if (msg.toLowerCase().includes('airdrop limit')) {
        setAirdropMsg({ ok: false, text: 'Daily airdrop limit reached. Try faucet.solana.com or wait ~24 h.' })
      } else {
        setAirdropMsg({ ok: false, text: `Airdrop failed: ${msg}` })
      }
    } finally {
      setAirdropLoading(false)
      setTimeout(() => setAirdropMsg(null), 8000)
    }
  }, [publicKey, connection, refreshBalance])

  // ─── On-chain: place bet ────────────────────────────────────────────────────
  const placeBet = useCallback(async (gameId, amountLamports) => {
    if (!program || !publicKey) throw new Error('Wallet not connected')
    setTxLoading(true)
    try {
      const [configPda] = getConfigPda()
      const [vaultPda]  = getVaultPda()

      const config     = await program.account.casinoConfig.fetch(configPda)
      const betCounter = config.betCounter.toNumber()
      const [betPda]   = getBetPda(publicKey, betCounter)

      const tx = await program.methods
        .placeBet(gameId, new anchor.BN(amountLamports))
        .accounts({
          config: configPda,
          bet:    betPda,
          vault:  vaultPda,
          player: publicKey,
          systemProgram: SystemProgram.programId,
        })
        .transaction()

      await sendAndConfirm(connection, wallet, tx)
      return { betPda, betId: betCounter }
    } finally {
      setTxLoading(false)
    }
  }, [program, publicKey, connection, wallet])

  // ─── On-chain: settle bet ───────────────────────────────────────────────────
  const settleBet = useCallback(async (betPda, playerPubkey, betId, payoutLamports) => {
    if (!program || !publicKey) throw new Error('Wallet not connected')
    setTxLoading(true)
    try {
      const [configPda] = getConfigPda()
      const [vaultPda]  = getVaultPda()

      const tx = await program.methods
        .settleBet(new anchor.BN(payoutLamports))
        .accounts({
          config: configPda,
          bet:    betPda,
          vault:  vaultPda,
          player: playerPubkey,
          caller: publicKey,
          systemProgram: SystemProgram.programId,
        })
        .transaction()

      await sendAndConfirm(connection, wallet, tx)
      await refreshBalance()
    } finally {
      setTxLoading(false)
    }
  }, [program, publicKey, connection, wallet, refreshBalance])

  // ─── Admin functions ─────────────────────────────────────────────────────────
  const initializeCasino = useCallback(async () => {
    if (!program || !publicKey) throw new Error('Not connected')
    const [configPda] = getConfigPda()
    const [vaultPda]  = getVaultPda()
    const tx = await program.methods.initialize().accounts({
      config: configPda, vault: vaultPda, admin: publicKey,
      systemProgram: SystemProgram.programId,
    }).transaction()
    await sendAndConfirm(connection, wallet, tx)
    await refreshBalance()
  }, [program, publicKey, connection, wallet, refreshBalance])

  const depositToVault = useCallback(async (lamports) => {
    if (!program || !publicKey) throw new Error('Not connected')
    const [configPda] = getConfigPda()
    const [vaultPda]  = getVaultPda()
    const tx = await program.methods.deposit(new anchor.BN(lamports)).accounts({
      config: configPda, vault: vaultPda, admin: publicKey,
      systemProgram: SystemProgram.programId,
    }).transaction()
    await sendAndConfirm(connection, wallet, tx)
    await refreshBalance()
  }, [program, publicKey, connection, wallet, refreshBalance])

  const withdrawFromVault = useCallback(async (lamports) => {
    if (!program || !publicKey) throw new Error('Not connected')
    const [configPda] = getConfigPda()
    const [vaultPda]  = getVaultPda()
    const tx = await program.methods.withdraw(new anchor.BN(lamports)).accounts({
      config: configPda, vault: vaultPda, admin: publicKey,
      systemProgram: SystemProgram.programId,
    }).transaction()
    await sendAndConfirm(connection, wallet, tx)
    await refreshBalance()
  }, [program, publicKey, connection, wallet, refreshBalance])

  const setPaused = useCallback(async (paused) => {
    if (!program || !publicKey) throw new Error('Not connected')
    const [configPda] = getConfigPda()
    const tx = await program.methods.setPaused(paused).accounts({
      config: configPda, admin: publicKey,
    }).transaction()
    await sendAndConfirm(connection, wallet, tx)
  }, [program, publicKey, connection, wallet])

  const fetchConfig = useCallback(async () => {
    if (!program) return null
    try {
      const [configPda] = getConfigPda()
      return await program.account.casinoConfig.fetch(configPda)
    } catch { return null }
  }, [program])

  const fetchVaultBalance = useCallback(async () => {
    try {
      const [vaultPda] = getVaultPda()
      return await connection.getBalance(vaultPda)
    } catch { return 0 }
  }, [connection])

  // ─── Derived stats from local history ──────────────────────────────────────
  const stats = useMemo(() => history.reduce((acc, h) => ({
    gamesPlayed:  acc.gamesPlayed + 1,
    totalWagered: acc.totalWagered + (h.bet || 0),
    totalWins:    acc.totalWins   + (h.payout > 0 ? h.payout : 0),
    totalLosses:  acc.totalLosses + (h.payout === 0 ? (h.bet || 0) : 0),
    biggestWin:   Math.max(acc.biggestWin, (h.net || 0) > 0 ? (h.net || 0) : 0),
  }), { gamesPlayed: 0, totalWagered: 0, totalWins: 0, totalLosses: 0, biggestWin: 0 }), [history])

  return {
    balance, balanceError, connected, publicKey, isAdmin, txLoading, program,
    history, addHistory, clearHistory, refreshBalance,
    placeBet, settleBet,
    requestAirdrop, airdropLoading, airdropMsg,
    initializeCasino, depositToVault, withdrawFromVault, setPaused,
    fetchConfig, fetchVaultBalance,
    ...stats,
  }
}
