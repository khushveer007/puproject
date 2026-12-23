type Cue = 'step' | 'sprint' | 'lure' | 'flash' | 'medkit' | 'loot' | 'hurt' | 'alert' | 'won' | 'lost' | 'select'

/** Short, locally synthesized cues. Call unlock() from a user gesture. */
export class GameAudio {
  private context?: AudioContext
  private noise?: AudioBuffer
  private bus?: GainNode
  private muted = false
  private paused = false
  private nextStep = 0
  private nextAlert = 0

  unlock(): void {
    if (this.muted || typeof AudioContext === 'undefined') return
    try {
      if (!this.context) {
        const context = new AudioContext()
        const noise = context.createBuffer(1, context.sampleRate, context.sampleRate)
        const data = noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        this.context = context
        this.noise = noise
      }
      if (this.context.state === 'suspended') void this.context.resume().catch(() => {})
    } catch {
      // Audio may be disabled by browser policy or unavailable on this device.
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (muted) this.fadeOut()
  }

  setPaused(paused: boolean): void {
    this.paused = paused
    if (paused) this.fadeOut()
  }

  private fadeOut(): void {
    // Retire the old bus so delayed notes can't reappear after a quick resume.
    if (this.bus) {
      this.bus.gain.setTargetAtTime(0, this.bus.context.currentTime, 0.004)
      this.bus = undefined
    }
  }

  play(cue: Cue): void {
    const ctx = this.context
    const noise = this.noise
    if (!ctx || !noise || this.paused || this.muted || ctx.state === 'closed') return
    const now = ctx.currentTime
    if (!this.bus) {
      this.bus = ctx.createGain()
      this.bus.connect(ctx.destination)
    }
    const bus = this.bus

    const envelope = (start: number, duration: number, level: number, attack = 0.004) => {
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0, start)
      gain.gain.linearRampToValueAtTime(level, start + attack)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
      gain.connect(bus)
      return gain
    }

    const tone = (from: number, to: number, duration: number, level: number, delay = 0,
                  type: OscillatorType = 'sine', attack = 0.004) => {
      const start = now + delay
      const voice = ctx.createOscillator()
      voice.type = type
      voice.frequency.setValueAtTime(from, start)
      voice.frequency.exponentialRampToValueAtTime(to, start + duration)
      voice.connect(envelope(start, duration, level, attack))
      voice.start(start)
      voice.stop(start + duration)
    }
    const grain = (frequency: number, duration: number, level: number, delay = 0, attack = 0.003) => {
      const start = now + delay
      const voice = ctx.createBufferSource()
      voice.buffer = noise
      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = frequency
      voice.connect(filter).connect(envelope(start, duration, level, attack))
      voice.start(start, Math.random() * (noise.duration - duration), duration)
    }

    switch (cue) {
      case 'step':
      case 'sprint': {
        if (now < this.nextStep) return
        const running = cue === 'sprint'
        this.nextStep = now + (running ? 0.14 : 0.22)
        const pitch = 0.87 + Math.random() * 0.26
        tone(145 * pitch, 64, 0.10, running ? 0.083 : 0.05)
        grain(940 * pitch, 0.12, running ? 0.14 : 0.092)
        grain(2400 * pitch, 0.09, 0.033, 0.036)
        break
      }
      case 'lure':
        grain(1540, 0.12, 0.10)
        for (const delay of [0.03, 0.19, 0.35]) tone(685, 985, 0.155, 0.073, delay, 'triangle')
        break
      case 'flash':
        tone(190, 46, 0.35, 0.185)
        grain(2350, 0.32, 0.41)
        grain(540, 0.68, 0.24, 0.022)
        tone(1568, 1550, 0.72, 0.023, 0.055)
        break
      case 'medkit':
        grain(3400, 0.34, 0.075, 0, 0.06)
        tone(392, 392, 0.34, 0.075, 0.045)
        tone(587, 587, 0.47, 0.065, 0.17)
        break
      case 'loot':
        grain(1100, 0.13, 0.16)
        tone(250, 106, 0.09, 0.075, 0, 'triangle')
        tone(880, 870, 0.22, 0.05, 0.074)
        break
      case 'hurt':
        grain(810, 0.23, 0.31)
        tone(180, 48, 0.37, 0.18, 0, 'triangle')
        break
      case 'alert':
        if (now < this.nextAlert) return
        this.nextAlert = now + 2.5
        tone(113, 69, 0.88, 0.105, 0, 'triangle', 0.14)
        tone(117, 65, 0.92, 0.07, 0.035, 'triangle', 0.17)
        grain(430, 0.83, 0.14, 0, 0.2)
        break
      case 'won': {
        const notes = [294, 370, 440, 587]
        notes.forEach((hz, i) => tone(hz, hz, 1.1, 0.09, i * 0.145, 'triangle', 0.03))
        break
      }
      case 'lost':
        tone(147, 110, 1.7, 0.12, 0, 'triangle', 0.05)
        tone(110, 55, 1.6, 0.11, 0.21, 'sine', 0.14)
        break
      case 'select':
        tone(590, 450, 0.065, 0.048)
    }
  }
}
