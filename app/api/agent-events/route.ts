import { NextRequest } from 'next/server'
import WebSocket from 'ws'

const LYZR_API_KEY = process.env.LYZR_API_KEY || ''

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

/**
 * Agent Events SSE Stream
 *
 * Connects to Lyzr's WebSocket on behalf of the client and streams events via SSE.
 * API key stays on the server - never exposed to the browser.
 *
 * GET /api/agent-events?session_id=xxx
 *
 * Works on Vercel/Netlify (subject to serverless timeout ~60s).
 * Client should reconnect when stream ends.
 */
export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get('session_id')

  if (!sessionId) {
    return new Response(
      JSON.stringify({ error: 'session_id required' }),
      { status: 400 }
    )
  }

  if (!LYZR_API_KEY) {
    return new Response(
      JSON.stringify({ error: 'LYZR_API_KEY not configured on server' }),
      { status: 500 }
    )
  }

  const lyzrUrl = `wss://metrics.studio.lyzr.ai/session/${sessionId}?x-api-key=${encodeURIComponent(LYZR_API_KEY)}`

  const stream = new ReadableStream({
    start(controller) {
      const lyzrWs = new WebSocket(lyzrUrl)

      const cleanup = () => {
        try {
          if (lyzrWs.readyState === WebSocket.OPEN || lyzrWs.readyState === WebSocket.CONNECTING) {
            lyzrWs.close()
          }
        } catch (_) {
          /* ignore */
        }
      }

      // Abort when client disconnects
      request.signal?.addEventListener('abort', () => {
        cleanup()
        try {
          controller.close()
        } catch (_) {
          /* already closed */
        }
      })

      lyzrWs.on('open', () => {
        const msg = JSON.stringify({ type: 'connected' })
        controller.enqueue(new TextEncoder().encode(`data: ${msg}\n\n`))
      })

      lyzrWs.on('message', (data: Buffer | string) => {
        try {
          const text = typeof data === 'string' ? data : data.toString()
          controller.enqueue(new TextEncoder().encode(`data: ${text}\n\n`))
        } catch (_) {
          /* skip malformed */
        }
      })

      lyzrWs.on('error', (err) => {
        const msg = JSON.stringify({
          type: 'error',
          error: err instanceof Error ? err.message : 'Upstream error',
        })
        controller.enqueue(new TextEncoder().encode(`data: ${msg}\n\n`))
        cleanup()
        controller.close()
      })

      lyzrWs.on('close', () => {
        controller.close()
      })
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
