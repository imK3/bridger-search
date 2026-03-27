import type { Transfer, ScoredTransfer, RiskLevel, AddressInfo } from '@/types/transfer'
import type { EntityType } from '@/types/entity'
import {
  MIXER_SERVICES, BRIDGE_SERVICES, INSTANT_SWAP_SERVICES,
  KNOWN_DEXES, KNOWN_EXCHANGES,
} from '@/constants/services'

export function getEntityId(o: AddressInfo | null | undefined): string | null {
  return o?.arkhamEntity?.id?.toLowerCase() || o?.predictedEntity?.id?.toLowerCase() || null
}

export function getEntityName(o: AddressInfo | null | undefined): string | null {
  return o?.arkhamEntity?.name || o?.predictedEntity?.name || null
}

export function getLabelName(o: AddressInfo | null | undefined): string | null {
  return o?.arkhamLabel?.name || null
}

function getTags(o: AddressInfo | null | undefined): Array<{ id: string }> {
  const t: Array<{ id: string }> = []
  if (o?.predictedEntity?.populatedTags) t.push(...o.predictedEntity.populatedTags)
  if (o?.arkhamEntity?.populatedTags) t.push(...o.arkhamEntity.populatedTags)
  return t
}

export function isServiceMatch(id: string | null, set: Set<string>): boolean {
  if (!id) return false
  for (const s of set) {
    if (id.includes(s) || s.includes(id)) return true
  }
  return false
}

export function getEntityType(id: string | null): EntityType {
  if (!id) return 'unknown'
  if (isServiceMatch(id, MIXER_SERVICES) || isServiceMatch(id, INSTANT_SWAP_SERVICES)) return 'mixer'
  if (isServiceMatch(id, KNOWN_EXCHANGES)) return 'exchange'
  if (isServiceMatch(id, KNOWN_DEXES)) return 'dex'
  if (isServiceMatch(id, BRIDGE_SERVICES)) return 'bridge'
  return 'other'
}

export function getDisplayName(addr: AddressInfo | null | undefined): string {
  return getEntityName(addr) || getLabelName(addr) || 'Unknown'
}

export function scoreTransfer(t: Transfer, targetAmt: number): Omit<ScoredTransfer, '_group' | '_groupLetter' | '_phase' | '_inputTs'> {
  let score = 0
  const reasons: string[] = []

  const fe = getEntityId(t.fromAddress)
  const te = getEntityId(t.toAddress)

  const serviceChecks: [Set<string>, number, string][] = [
    [MIXER_SERVICES, 40, 'Known mixer'],
    [INSTANT_SWAP_SERVICES, 35, 'Instant swap'],
    [BRIDGE_SERVICES, 20, 'Bridge service'],
  ]
  for (const [svc, pts, lbl] of serviceChecks) {
    if (isServiceMatch(fe, svc) || isServiceMatch(te, svc)) {
      score += pts
      reasons.push(lbl)
    }
  }

  const fu = !t.fromAddress?.arkhamEntity && !t.fromAddress?.arkhamLabel && !t.fromAddress?.contract
  const tu = !t.toAddress?.arkhamEntity && !t.toAddress?.arkhamLabel && !t.toAddress?.contract
  if (fu && tu) { score += 25; reasons.push('Both unlabeled') }
  else if (fu || tu) { score += 15; reasons.push('Unlabeled address') }

  const tags = [...getTags(t.fromAddress), ...getTags(t.toAddress)]
  if (tags.some((x) => x.id === 'high-transacting')) {
    score += 15; reasons.push('High-transacting')
  }

  if (
    (t.fromAddress?.predictedEntity && !t.fromAddress?.arkhamEntity) ||
    (t.toAddress?.predictedEntity && !t.toAddress?.arkhamEntity)
  ) {
    score += 10; reasons.push('Predicted entity')
  }

  if (targetAmt) {
    const d = Math.abs(t.historicalUSD - targetAmt) / targetAmt
    if (d < 0.01) { score += 5; reasons.push('Close match') }
  }

  if (isServiceMatch(fe, KNOWN_DEXES) && isServiceMatch(te, KNOWN_DEXES)) {
    score -= 10; reasons.push('DEX-to-DEX')
  }

  score = Math.max(0, Math.min(100, score))

  let rl: RiskLevel
  if (score >= 60) rl = 'critical'
  else if (score >= 40) rl = 'high'
  else if (score >= 20) rl = 'medium'
  else if (score >= 10) rl = 'low'
  else rl = 'clean'

  const diff = targetAmt ? (t.historicalUSD - targetAmt) : 0
  const feeRate = targetAmt ? (diff / t.historicalUSD) : 0

  return {
    ...t,
    _score: score,
    _riskLevel: rl,
    _reasons: reasons,
    _matched: false,
    _matchedFrom: false,
    _matchedTo: false,
    _targetAmount: targetAmt,
    _diff: diff,
    _feeRate: feeRate,
  }
}
