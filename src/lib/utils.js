export const LAMPORTS_PER_SOL = 1_000_000_000

export function formatSol(lamports, decimals = 4) {
  if (!lamports) return (0).toFixed(decimals)
  return (lamports / LAMPORTS_PER_SOL).toFixed(decimals)
}

export function formatSolShort(lamports) {
  if (!lamports) return '0'
  const sol = lamports / LAMPORTS_PER_SOL
  if (sol >= 10) return sol.toFixed(2)
  if (sol >= 1) return sol.toFixed(3)
  if (sol >= 0.001) return sol.toFixed(4)
  return sol.toFixed(6)
}

export function lamportsToSol(lamports) {
  return lamports / LAMPORTS_PER_SOL
}

export function solToLamports(sol) {
  return Math.floor(sol * LAMPORTS_PER_SOL)
}
