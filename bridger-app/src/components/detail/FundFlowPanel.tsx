import { useResultStore } from '@/stores/resultStore'
import { getDisplayName } from '@/services/scorer'
import { truncAddr, formatNum } from '@/utils/format'
import { copyToClipboard } from '@/utils/toast'
import { X, Copy } from 'lucide-react'
import { useMemo, useState, useCallback, useRef, useEffect } from 'react'

interface NodePos {
  x: number
  y: number
}

interface GraphNode {
  address: string
  displayAddr: string
  label: string
  layer: number
}

interface GraphEdge {
  fromAddr: string
  toAddr: string
  totalUSD: number
  count: number
  chains: string[]
  tokens: string[]
  time: string // earliest tx time
}

export function FundFlowPanel({
  address,
  onClose,
}: {
  address: string
  onClose: () => void
  onSelectTransfer: (id: string) => void
}) {
  const allTransfers = useResultStore((s) => s.allTransfers)
  const startAddr = address.toLowerCase()

  const { initialNodes, graphEdges, svgW, svgH } = useMemo(() => {
    const edgeMap = new Map<string, { fromAddr: string; toAddr: string; totalUSD: number; count: number; chains: Set<string>; tokens: Set<string>; earliestTime: string }>()
    const addrInfo = new Map<string, { address: string; label: string }>()

    for (const t of allTransfers) {
      const fa = (t.fromAddress?.address || '').toLowerCase()
      const ta = (t.toAddress?.address || '').toLowerCase()
      if (!fa || !ta) continue
      if (!addrInfo.has(fa)) addrInfo.set(fa, { address: t.fromAddress?.address || '', label: getDisplayName(t.fromAddress) })
      if (!addrInfo.has(ta)) addrInfo.set(ta, { address: t.toAddress?.address || '', label: getDisplayName(t.toAddress) })
      const key = `${fa}->${ta}`
      if (!edgeMap.has(key)) edgeMap.set(key, { fromAddr: fa, toAddr: ta, totalUSD: 0, count: 0, chains: new Set(), tokens: new Set(), earliestTime: t.blockTimestamp })
      const edge = edgeMap.get(key)!
      edge.totalUSD += t.historicalUSD
      edge.count += 1
      if (t.chain) edge.chains.add(t.chain.toUpperCase())
      if (t.tokenSymbol) edge.tokens.add(t.tokenSymbol)
      if (t.blockTimestamp < edge.earliestTime) edge.earliestTime = t.blockTimestamp
    }

    // BFS
    const visited = new Set<string>()
    const layerMap = new Map<string, number>()
    const queue: Array<{ addr: string; layer: number }> = [{ addr: startAddr, layer: 0 }]
    visited.add(startAddr)
    layerMap.set(startAddr, 0)

    const outN = new Map<string, string[]>()
    const inN = new Map<string, string[]>()
    for (const e of edgeMap.values()) {
      if (!outN.has(e.fromAddr)) outN.set(e.fromAddr, [])
      outN.get(e.fromAddr)!.push(e.toAddr)
      if (!inN.has(e.toAddr)) inN.set(e.toAddr, [])
      inN.get(e.toAddr)!.push(e.fromAddr)
    }

    while (queue.length > 0) {
      const { addr, layer } = queue.shift()!
      for (const next of (outN.get(addr) || [])) {
        if (!visited.has(next)) { visited.add(next); layerMap.set(next, layer + 1); queue.push({ addr: next, layer: layer + 1 }) }
      }
      for (const prev of (inN.get(addr) || [])) {
        if (!visited.has(prev)) { visited.add(prev); layerMap.set(prev, layer - 1); queue.push({ addr: prev, layer: layer - 1 }) }
      }
    }

    const layerGroups = new Map<number, string[]>()
    for (const [addr, layer] of layerMap) {
      if (!layerGroups.has(layer)) layerGroups.set(layer, [])
      layerGroups.get(layer)!.push(addr)
    }

    const layers = [...layerGroups.keys()].sort((a, b) => a - b)
    const minLayer = layers[0] || 0
    const maxLayer = layers[layers.length - 1] || 0
    const layerCount = maxLayer - minLayer + 1

    let maxInLayer = 1
    for (const addrs of layerGroups.values()) maxInLayer = Math.max(maxInLayer, addrs.length)

    const lSpacing = 260
    const nSpacing = 80
    const padX = 140
    const padY = 60
    const w = layerCount * lSpacing + padX * 2
    const h = Math.max(maxInLayer * nSpacing + padY * 2, 320)

    const nodes: (GraphNode & { initX: number; initY: number })[] = []
    for (const layer of layers) {
      const addrs = layerGroups.get(layer) || []
      const colX = padX + (layer - minLayer) * lSpacing + lSpacing / 2
      addrs.forEach((addr, idx) => {
        const colY = h / 2 + (idx - (addrs.length - 1) / 2) * nSpacing
        const info = addrInfo.get(addr)
        nodes.push({
          address: info?.address || addr,
          displayAddr: truncAddr(info?.address || addr),
          label: info?.label || 'Unknown',
          layer,
          initX: colX,
          initY: colY,
        })
      })
    }

    const edges: GraphEdge[] = []
    for (const e of edgeMap.values()) {
      if (visited.has(e.fromAddr) && visited.has(e.toAddr)) {
        const d = new Date(e.earliestTime)
        const timeStr = d.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
        edges.push({ fromAddr: e.fromAddr, toAddr: e.toAddr, totalUSD: e.totalUSD, count: e.count, chains: [...e.chains], tokens: [...e.tokens], time: timeStr })
      }
    }

    return { initialNodes: nodes, graphEdges: edges, svgW: Math.max(w, 700), svgH: Math.max(h, 320) }
  }, [allTransfers, startAddr])

  // Draggable node positions
  const [positions, setPositions] = useState<Map<string, NodePos>>(() => {
    const m = new Map<string, NodePos>()
    for (const n of initialNodes) m.set(n.address.toLowerCase(), { x: n.initX, y: n.initY })
    return m
  })

  useEffect(() => {
    const m = new Map<string, NodePos>()
    for (const n of initialNodes) m.set(n.address.toLowerCase(), { x: n.initX, y: n.initY })
    setPositions(m)
  }, [initialNodes])

  const dragRef = useRef<{ addr: string; startX: number; startY: number; origX: number; origY: number } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  const handleMouseDown = useCallback((e: React.MouseEvent, addr: string) => {
    e.preventDefault()
    e.stopPropagation()
    const pos = positions.get(addr.toLowerCase())
    if (!pos) return
    dragRef.current = { addr: addr.toLowerCase(), startX: e.clientX, startY: e.clientY, origX: pos.x, origY: pos.y }
  }, [positions])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragRef.current) return
    const dx = e.clientX - dragRef.current.startX
    const dy = e.clientY - dragRef.current.startY
    setPositions((prev) => {
      const next = new Map(prev)
      next.set(dragRef.current!.addr, { x: dragRef.current!.origX + dx, y: dragRef.current!.origY + dy })
      return next
    })
  }, [])

  const handleMouseUp = useCallback(() => { dragRef.current = null }, [])

  const getPos = useCallback((addr: string): NodePos => {
    return positions.get(addr.toLowerCase()) || { x: 0, y: 0 }
  }, [positions])

  const maxAmt = Math.max(...graphEdges.map((e) => e.totalUSD), 1)
  const totalIn = graphEdges.filter((e) => e.toAddr === startAddr).reduce((s, e) => s + e.totalUSD, 0)
  const totalOut = graphEdges.filter((e) => e.fromAddr === startAddr).reduce((s, e) => s + e.totalUSD, 0)

  const nodeW = 160
  const nodeH = 52

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-[95vw] max-h-[90vh] overflow-hidden flex flex-col"
        style={{ width: Math.min(svgW + 48, window.innerWidth * 0.95) }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 flex-shrink-0 bg-white">
          <div className="flex items-center gap-6">
            <div>
              <h3 className="text-[16px] font-bold text-slate-800">Fund Flow Graph</h3>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[12px] font-mono text-slate-400">{address}</span>
                <button className="text-slate-300 hover:text-blue-500" onClick={(e) => { e.stopPropagation(); copyToClipboard(address) }}>
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="flex items-center gap-4 text-[13px]">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                <span className="text-slate-400">Inflow</span>
                <span className="font-mono font-bold text-slate-700">${formatNum(totalIn)}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-orange-400" />
                <span className="text-slate-400">Outflow</span>
                <span className="font-mono font-bold text-slate-700">${formatNum(totalOut)}</span>
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-slate-400">{initialNodes.length} addr · {graphEdges.length} flows</span>
            </div>
          </div>
          <button className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-400 hover:text-slate-600 hover:bg-slate-50" onClick={onClose}>
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Canvas */}
        <div className="flex-1 overflow-auto bg-gradient-to-br from-slate-50 to-slate-100/50">
          <svg
            ref={svgRef}
            width={svgW}
            height={svgH}
            className="select-none"
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <defs>
              <filter id="node-shadow" x="-10%" y="-10%" width="120%" height="130%">
                <feDropShadow dx="0" dy="2" stdDeviation="4" floodOpacity="0.08" />
              </filter>
              <filter id="center-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="3" stdDeviation="8" floodColor="#3b82f6" floodOpacity="0.25" />
              </filter>
            </defs>

            {/* Edges */}
            {graphEdges.map((edge, i) => {
              const fp = getPos(edge.fromAddr)
              const tp = getPos(edge.toAddr)
              const thick = Math.max(1.5, Math.min(5, (edge.totalUSD / maxAmt) * 5))

              const x1 = fp.x + nodeW / 2
              const y1 = fp.y
              const x2 = tp.x - nodeW / 2
              const y2 = tp.y
              const dx = x2 - x1

              const touchCenter = edge.fromAddr === startAddr || edge.toAddr === startAddr
              const isIn = edge.toAddr === startAddr
              const color = touchCenter ? (isIn ? '#06b6d4' : '#f97316') : '#94a3b8'
              const pathId = `edge-${i}`

              const midX = (x1 + x2) / 2
              const midY = (y1 + y2) / 2
              const curvePath = `M ${x1} ${y1} C ${x1 + dx * 0.4} ${y1}, ${x2 - dx * 0.4} ${y2}, ${x2} ${y2}`

              return (
                <g key={i}>
                  {/* Edge line */}
                  <path
                    id={pathId}
                    d={curvePath}
                    fill="none"
                    stroke={color}
                    strokeWidth={thick}
                    strokeOpacity={touchCenter ? 0.25 : 0.15}
                    strokeLinecap="round"
                  />
                  {/* Animated dot flowing along the path */}
                  <circle r={3} fill={color} opacity={touchCenter ? 0.8 : 0.4}>
                    <animateMotion dur={touchCenter ? '2s' : '3s'} repeatCount="indefinite" path={curvePath} />
                  </circle>
                  {/* End dot */}
                  <circle cx={x2} cy={y2} r={3.5} fill={color} opacity={touchCenter ? 0.5 : 0.25} />
                  {/* Amount + time label */}
                  <g transform={`translate(${midX}, ${midY})`}>
                    <rect x={-44} y={-16} width={88} height={32} rx={6} fill="white" stroke={color} strokeWidth={0.8} strokeOpacity={0.5} filter="url(#node-shadow)" />
                    <text y={-2} textAnchor="middle" fontSize={10} fontFamily="IBM Plex Mono, monospace" fontWeight={600} fill={touchCenter ? (isIn ? '#0891b2' : '#ea580c') : '#475569'}>
                      ${formatNum(edge.totalUSD)}
                    </text>
                    <text y={11} textAnchor="middle" fontSize={8} fontFamily="IBM Plex Mono, monospace" fill="#94a3b8">
                      {edge.time}
                    </text>
                  </g>
                </g>
              )
            })}

            {/* Nodes */}
            {initialNodes.map((node) => {
              const pos = getPos(node.address)
              const isCenter = node.address.toLowerCase() === startAddr
              const isUnknown = node.label === 'Unknown'

              return (
                <g
                  key={node.address}
                  transform={`translate(${pos.x}, ${pos.y})`}
                  onMouseDown={(e) => handleMouseDown(e, node.address)}
                  className="cursor-grab active:cursor-grabbing"
                >
                  {/* Node body */}
                  <rect
                    x={-nodeW / 2}
                    y={-nodeH / 2}
                    width={nodeW}
                    height={nodeH}
                    rx={isCenter ? 14 : 10}
                    fill={isCenter ? '#1e40af' : 'white'}
                    stroke={isCenter ? '#1e3a8a' : '#e2e8f0'}
                    strokeWidth={isCenter ? 0 : 1}
                    filter={isCenter ? 'url(#center-glow)' : 'url(#node-shadow)'}
                  />

                  {/* Address (clickable to copy) */}
                  <text
                    y={isCenter ? -4 : -6}
                    textAnchor="middle"
                    fontSize={12}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                    fill={isCenter ? 'white' : '#1e293b'}
                    className="pointer-events-none"
                  >
                    {node.displayAddr}
                  </text>

                  {/* Label */}
                  <text
                    y={isCenter ? 14 : 12}
                    textAnchor="middle"
                    fontSize={10}
                    fontWeight={500}
                    fill={isCenter ? 'rgba(255,255,255,0.5)' : isUnknown ? '#ef4444' : '#64748b'}
                    className="pointer-events-none"
                  >
                    {isCenter ? 'Target' : node.label}
                  </text>

                  {/* Copy button - visible on top-right */}
                  <g
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation()
                      e.preventDefault()
                      copyToClipboard(node.address)
                    }}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <rect x={nodeW / 2 - 24} y={-nodeH / 2 + 2} width={20} height={20} rx={5} fill={isCenter ? 'rgba(255,255,255,0.15)' : '#f1f5f9'} stroke={isCenter ? 'rgba(255,255,255,0.2)' : '#e2e8f0'} strokeWidth={0.5} className="hover:fill-blue-50 hover:stroke-blue-300" />
                    <text x={nodeW / 2 - 14} y={-nodeH / 2 + 15} textAnchor="middle" fontSize={11} fill={isCenter ? 'rgba(255,255,255,0.6)' : '#94a3b8'} className="pointer-events-none">⧉</text>
                  </g>
                </g>
              )
            })}
          </svg>
        </div>
      </div>
    </div>
  )
}
