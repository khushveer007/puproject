import { Server } from '@colyseus/core'
import { WebSocketTransport } from '@colyseus/ws-transport'
import express from 'express'
import { join } from 'node:path'
import { AfterfallRoom } from './room'

const port = Number(process.env.PORT ?? 2567)
const staticRoot = process.env.STATIC_DIR ?? join(process.cwd(), 'dist')
const server = new Server({
  transport: new WebSocketTransport(),
  express: app => {
    app.get('/health', (_request, response) => response.json({ ok: true, service: 'afterfall-room-server' }))
    app.use((request, _response, next) => {
      if (request.path.startsWith('/matchmake')) return next()
      return next()
    })
    // The same process serves the production Vite build and the Colyseus API.
    // Development still uses `npm run dev` for Vite's fast refresh.
    app.use(express.static(staticRoot))
  },
})
server.define('afterfall', AfterfallRoom)
await server.listen(port)
console.log(`Afterfall multiplayer server listening on ws://localhost:${port}`)
