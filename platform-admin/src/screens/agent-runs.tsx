import { useMemo, useState } from 'react'
import { Button, Modal, Pill, useToast } from '../ui'
import { type AgentPayloadPointer, type AgentRun, type AgentSpan, gaanugu } from '../api/types'
import { useList } from '../api/list'

const RUN_TONE: Record<string, 'green' | 'rust' | 'gold' | 'slate'> = {
  PASSED: 'green', FAILED: 'rust', ERROR: 'rust', RUNNING: 'gold',
}
const SPAN_TONE: Record<string, 'green' | 'rust' | 'gold' | 'slate'> = {
  PASS: 'green', FAIL: 'rust', RUNNING: 'gold', INFO: 'slate',
}

const fmtTime = (iso?: string) => iso == null ? '—' : new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
const duration = (r: AgentRun) => {
  if (!r.finishedAt) return '—'
  const ms = new Date(r.finishedAt).getTime() - new Date(r.startedAt).getTime()
  return ms < 1000 ? `${ms} ms` : `${(ms / 1000).toFixed(1)} s`
}

interface RunDetail extends AgentRun {
  spans: AgentSpan[]
  payloads: AgentPayloadPointer[]
}

/**
 * Agent runs (ADR-0042): the observability history of our own pipelines —
 * UI-perception audits, TRAP evaluations, future VLM judging. Latest-N list,
 * run detail with span events merged per span_key (highest seq wins), and a
 * late-materialized payload viewer (bodies fetch only on open).
 */
export function AgentRunsScreen() {
  const { data, error, loading, reload } = useList<AgentRun>('/agent-runs?limit=100')
  const [pipeline, setPipeline] = useState<string>('ALL')
  const [detail, setDetail] = useState<RunDetail | null>(null)
  const [payload, setPayload] = useState<{ pointer: AgentPayloadPointer; body: string } | null>(null)
  const toast = useToast()

  const pipelines = useMemo(() => [...new Set((data ?? []).map((r) => r.pipeline))], [data])
  const filtered = useMemo(() => !data ? null : pipeline === 'ALL' ? data : data.filter((r) => r.pipeline === pipeline), [data, pipeline])

  const openRun = async (runKey: string) => {
    try {
      setDetail(await gaanugu.get<RunDetail>(`/agent-runs/${encodeURIComponent(runKey)}`))
    } catch (e) {
      toast('error', e instanceof Error ? e.message : String(e))
    }
  }

  const openPayload = async (pointer: AgentPayloadPointer) => {
    if (!detail) return
    setPayload({ pointer, body: 'Loading…' })
    try {
      // Bodies are plain text, not JSON — authenticated raw fetch (same pattern
      // as CSV downloads in the orders screen).
      const { getAuth } = await import('../api/client')
      const base = (import.meta.env.VITE_API_BASE as string | undefined) ?? ''
      const res = await fetch(`${base}/g/agent-runs/${encodeURIComponent(detail.runKey)}/payloads/${pointer.id}`, {
        headers: { Authorization: getAuth() ?? '' },
      })
      if (!res.ok) throw new Error(`payload fetch failed (${res.status})`)
      setPayload({ pointer, body: await res.text() })
    } catch (e) {
      setPayload({ pointer, body: e instanceof Error ? e.message : String(e) })
    }
  }

  return (
    <section>
      <div className="toolbar">
        <div className="filter-row">
          <Pill tone={pipeline === 'ALL' ? 'forest' : 'plain'} selected={pipeline === 'ALL'} onClick={() => setPipeline('ALL')}>All pipelines · {data?.length ?? 0}</Pill>
          {pipelines.map((p) => (
            <Pill key={p} tone="plain" selected={pipeline === p} onClick={() => setPipeline(p)}>{p} · {data?.filter((r) => r.pipeline === p).length ?? 0}</Pill>
          ))}
        </div>
        <div className="spacer" />
        <Button variant="ghost" small onClick={reload}>Refresh</Button>
      </div>

      <div className="card">
        {loading ? <p>Loading…</p>
          : error ? <p role="alert">{error}</p>
          : !filtered || filtered.length === 0 ? <p>No agent runs recorded yet. Set FELDNSTEIN_AGENT_INGEST on the audit script.</p>
          : (
            <div className="table-scroll"><table className="data">
              <thead>
                <tr><th>Run</th><th>Pipeline</th><th>Origin</th><th>Status</th><th>Started</th><th>Duration</th><th></th></tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.runKey}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.runKey}</td>
                    <td>{r.pipeline}</td>
                    <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.origin ?? '—'}</td>
                    <td><Pill tone={RUN_TONE[r.status] ?? 'slate'}>{r.status}</Pill></td>
                    <td>{fmtTime(r.startedAt)}</td>
                    <td>{duration(r)}</td>
                    <td><Button variant="ghost" small onClick={() => openRun(r.runKey)}>Open</Button></td>
                  </tr>
                ))}
              </tbody>
            </table></div>
          )}
      </div>

      <Modal open={!!detail} title={detail ? `Run ${detail.runKey}` : ''} onClose={() => setDetail(null)}>
        {detail && (
          <>
            <p style={{ marginBottom: 12, fontSize: 13 }}>
              <Pill tone={RUN_TONE[detail.status] ?? 'slate'}>{detail.status}</Pill>{' '}
              <span style={{ opacity: 0.7 }}>{fmtTime(detail.startedAt)} · {duration(detail)} · {detail.origin ?? ''}</span>
            </p>
            {detail.summary && (
              <p style={{ marginBottom: 12, fontSize: 13, fontFamily: 'monospace' }}>{JSON.stringify(detail.summary)}</p>
            )}
            <h4 style={{ margin: '8px 0' }}>Spans (merged, latest event per check)</h4>
            <div style={{ maxHeight: 260, overflowY: 'auto', marginBottom: 12 }}>
              {detail.spans.length === 0 ? <p style={{ fontSize: 13, opacity: 0.7 }}>No span events.</p> : (
                <div className="table-scroll"><table className="data">
                  <thead><tr><th>Span</th><th>Status</th><th>Message</th></tr></thead>
                  <tbody>
                    {detail.spans.map((s) => (
                      <tr key={s.spanKey}>
                        <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{s.spanKey}</td>
                        <td><Pill tone={s.status ? SPAN_TONE[s.status] ?? 'slate' : 'slate'}>{s.status ?? s.kind}</Pill></td>
                        <td style={{ fontSize: 12 }}>{s.message ?? ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
              )}
            </div>
            <h4 style={{ margin: '8px 0' }}>Payloads (fetched on open)</h4>
            {detail.payloads.length === 0 ? <p style={{ fontSize: 13, opacity: 0.7 }}>No payloads recorded.</p> : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {detail.payloads.map((p) => (
                  <Button key={p.id} variant="ghost" small onClick={() => openPayload(p)}>
                    {p.kind} · {(p.sizeChars / 1024).toFixed(1)} KB
                  </Button>
                ))}
              </div>
            )}
          </>
        )}
      </Modal>

      <Modal open={!!payload} title={payload ? `${payload.pointer.kind} payload` : ''} onClose={() => setPayload(null)}>
        {payload && (
          <pre style={{ maxHeight: 320, overflow: 'auto', fontSize: 11, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>{payload.body}</pre>
        )}
      </Modal>
    </section>
  )
}
