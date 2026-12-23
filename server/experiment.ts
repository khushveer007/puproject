import { mkdir, appendFile } from 'node:fs/promises'
import { join } from 'node:path'

export type ExperimentEvent = {
  roomId: string
  at: number
  seed: number
  type: string
  payload: Record<string, unknown>
}

export class ExperimentLog {
  private readonly file: string
  private queue = Promise.resolve()

  constructor(roomId: string, root = process.env.EXPERIMENT_LOG_DIR ?? 'data/experiments') {
    this.file = join(root, `${roomId}.ndjson`)
  }

  record(event: ExperimentEvent) {
    this.queue = this.queue.then(async () => {
      await mkdir(join(this.file, '..'), { recursive: true })
      await appendFile(this.file, JSON.stringify(event) + '\n', 'utf8')
    }).catch(() => undefined)
  }

  async flush() {
    await this.queue
  }
}
