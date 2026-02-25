import * as anchor from '@coral-xyz/anchor'
import { PublicKey } from '@solana/web3.js'
import idl from '../idl.json'

export const PROGRAM_ID = new PublicKey('6iypqKAEPbz7yKbp2hXGi7mBDEAiY5nwuHm6oWEk9iXZ')
export const ADMIN_PUBKEY = 'CuZbdacL9HBpTidAE4CBezejFaS2rvzySXDjEc4kjSDi'

export function getProgram(connection, wallet) {
  const provider = new anchor.AnchorProvider(connection, wallet, {
    commitment: 'confirmed',
    preflightCommitment: 'confirmed',
  })
  return new anchor.Program(idl, provider)
}

export function getConfigPda() {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('config')],
    PROGRAM_ID
  )
}

export function getVaultPda() {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('vault')],
    PROGRAM_ID
  )
}

export function getBetPda(playerPubkey, betCounter) {
  const n = typeof betCounter === 'number' ? betCounter : Number(betCounter)
  const buf = new anchor.BN(n).toArrayLike(Buffer, 'le', 8)
  return PublicKey.findProgramAddressSync(
    [Buffer.from('bet'), playerPubkey.toBuffer(), buf],
    PROGRAM_ID
  )
}

export async function confirmWithPolling(connection, signature, timeout = 60000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      const { value } = await connection.getSignatureStatus(signature)
      if (
        value?.confirmationStatus === 'confirmed' ||
        value?.confirmationStatus === 'finalized'
      ) {
        if (value.err) throw new Error(`Transaction failed: ${JSON.stringify(value.err)}`)
        return value
      }
    } catch (e) {
      if (e.message.includes('Transaction failed')) throw e
    }
    await new Promise(r => setTimeout(r, 2000))
  }
  throw new Error('Transaction confirmation timeout (60s)')
}
