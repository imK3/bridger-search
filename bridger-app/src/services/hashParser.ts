import { fetchTxInfo, fetchTxTransfers } from './arkhamApi'

export interface ParsedHash {
  chain: string
  timestamp: number
  amount: number
  tokenSymbol: string
}

export async function parseTransactionHash(hash: string): Promise<ParsedHash> {
  const txData = await fetchTxInfo(hash)
  const chain = Object.keys(txData)[0]
  if (!chain) throw new Error('No chain found in tx response')

  const chainData = txData[chain] as Record<string, unknown>
  const blockTimestamp = chainData.blockTimestamp as string

  // Try token transfers first
  try {
    const transfers = await fetchTxTransfers(hash, chain)
    if (transfers.length) {
      const best = transfers.reduce((a, b) =>
        (b.historicalUSD || 0) > (a.historicalUSD || 0) ? b : a,
      )
      const ts = new Date(best.blockTimestamp || blockTimestamp).getTime()
      return {
        chain,
        timestamp: ts,
        amount: best.historicalUSD,
        tokenSymbol: best.tokenSymbol || '',
      }
    }
  } catch {
    // token transfers endpoint failed, fall through to native tx parsing
  }

  // Fallback: parse native tx data (e.g. TRX, ETH native transfers)
  // The /tx/{hash} response contains unitValue + price for native tokens
  const unitValue = chainData.unitValue as number | undefined
  const price = chainData.price as number | undefined
  const tokenSymbol = (chainData.tokenSymbol as string) || chain.toUpperCase()

  if (unitValue != null && price != null) {
    const usdAmount = unitValue * price
    const ts = new Date(blockTimestamp).getTime()
    return {
      chain,
      timestamp: ts,
      amount: usdAmount,
      tokenSymbol,
    }
  }

  // Last resort: just return time with 0 amount, user fills manually
  const ts = new Date(blockTimestamp).getTime()
  return {
    chain,
    timestamp: ts,
    amount: 0,
    tokenSymbol: '',
  }
}
