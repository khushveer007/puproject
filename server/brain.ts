import { performance } from 'node:perf_hooks'

export type BrainInput = {
  roomId: string
  event: 'lure' | 'route' | 'obstacle'
  intensity: number
  repeated: number
  seed: number
}

export type BrainDecision = {
  investigate: boolean
  priority: number
  source: 'service' | 'fallback'
  latencyMs: number
}

/**
 * The room calls this boundary only on meaningful events. A missing or slow
 * Python service never blocks the match. The fallback is deterministic and
 * keeps the same input contract as the reduced circuit service.
 */
export async function requestBrain(input: BrainInput): Promise<BrainDecision> {
  const started = performance.now()
  const endpoint = process.env.BRAIN_SERVICE_URL
  if (endpoint) {
    try {
      const response = await fetch(`${endpoint.replace(/\/$/, '')}/decide`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(Number(process.env.BRAIN_TIMEOUT_MS ?? 180)),
      })
      if (!response.ok) throw new Error(`brain service ${response.status}`)
      const value = await response.json() as Partial<BrainDecision>
      if (typeof value.investigate !== 'boolean' || typeof value.priority !== 'number') throw new Error('invalid brain response')
      return {
        investigate: value.investigate,
        priority: Math.max(0, Math.min(1, value.priority)),
        source: 'service',
        latencyMs: Math.round((performance.now() - started) * 100) / 100,
      }
    } catch {
      // Continue to the deterministic fallback below.
    }
  }
  const score = Math.sin((input.seed + input.repeated * 17) * 0.0001) * .12 + input.intensity * .72 + Math.min(input.repeated, 4) * .04
  return {
    investigate: score >= .42,
    priority: Math.max(0, Math.min(1, score)),
    source: 'fallback',
    latencyMs: Math.round((performance.now() - started) * 100) / 100,
  }
}
