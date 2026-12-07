import { useMemo, useState } from 'react'
import { Button, ConfirmModal, Field, Modal, Pill, useToast } from '../ui'
import { type ProductionBatch, type YieldClaim, gaanugu } from '../api/types'
import { useList, View } from '../api/list'

const TONE: Record<string, 'slate' | 'gold' | 'green' | 'rust'> = {
  DRAFT: 'slate', PENDING: 'gold', APPROVED: 'green', REJECTED: 'rust',
}

const fmt = (n?: number | null) => n == null ? '—' : n.toLocaleString('en-IN', { maximumFractionDigits: 2 })

/**
 * Yield claims (ADR-0041): the seed → oil figures that may appear on the
 * public PDP. Every number a customer can see passes this gate:
 * OPERATOR snapshots the batch figures → submits → ADMIN approves (four-eyes,
 * figures re-checked against the batch at approval) → only then does the
 * storefront render them.
 */
export function YieldClaimsScreen() {
  const { data, error, loading, reload } = useList<YieldClaim>('/batch-yield-claims')
  const { data: batches } = useList<ProductionBatch>('/production-batches?size=500')
  const [filter, setFilter] = useState<string>('ALL')
  const [open, setOpen] = useState(false)
  const [pick, setPick] = useState<number | ''>('')
  const [reject, setReject] = useState<YieldClaim | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  const filtered = useMemo(() => !data ? null : filter === 'ALL' ? data : data.filter((c) => c.status === filter), [data, filter])
  const count = (s: string) => data?.filter((c) => c.status === s).length ?? 0

  // Claimable: released batches with a recorded yield and no open claim yet
  // (DRAFT = someone already working it, PENDING = awaiting review, APPROVED = published).
  const claimable = useMemo(() => {
    if (!batches) return []
    const live = new Set((data ?? []).filter((c) => c.status !== 'REJECTED').map((c) => c.batchId))
    return batches.filter((b) => b.status === 'RELEASED' && b.oilYieldLitres != null && !live.has(b.id))
  }, [batches, data])

  const act = async (claim: YieldClaim, action: 'submit' | 'approve') => {
    setBusy(true)
    try {
      await gaanugu.post(`/batch-yield-claims/${claim.id}/${action}`)
      toast('success', `${claim.batchCode}: ${action === 'submit' ? 'submitted for approval' : 'approved — figures are now public'}`)
      reload()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : String(e))
    } finally { setBusy(false) }
  }

  const doReject = async () => {
    if (!reject) return
    setBusy(true)
    try {
      await gaanugu.post(`/batch-yield-claims/${reject.id}/reject`, { reason })
      toast('success', `${reject.batchCode} rejected${reason ? ' — ' + reason : ''}`)
      setReject(null); setReason('')
      reload()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : String(e))
    } finally { setBusy(false) }
  }

  const doCreate = async () => {
    if (pick === '') return
    setBusy(true)
    try {
      await gaanugu.post(`/batch-yield-claims/from-batch/${pick}`)
      toast('success', 'Claim created — review the figures, then submit.')
      setOpen(false); setPick('')
      reload()
    } catch (e) {
      toast('error', e instanceof Error ? e.message : String(e))
    } finally { setBusy(false) }
  }

  return (
    <section>
      <div className="toolbar">
        <div className="filter-row">
          <Pill tone={filter === 'ALL' ? 'forest' : 'plain'} selected={filter === 'ALL'} onClick={() => setFilter('ALL')}>All · {data?.length ?? 0}</Pill>
          {Object.keys(TONE).map((s) => (
            <Pill key={s} tone={TONE[s]} selected={filter === s} onClick={() => setFilter(s)}>{s} · {count(s)}</Pill>
          ))}
        </div>
        <div className="spacer" />
        <Button variant="ghost" small onClick={reload}>Refresh</Button>
        <Button variant="gold" small onClick={() => setOpen(true)}>+ Create from batch</Button>
      </div>
      <div className="card">
        <View loading={loading} error={error} rows={filtered as never[] | null}
          empty={filter === 'ALL' ? 'No yield claims yet.' : `No ${filter.toLowerCase()} claims.`} onRetry={reload}
          cols={[
            { key: 'batchCode', label: 'Batch', render: (c: YieldClaim) => c.batchCode },
            { key: 'product', label: 'Oil', render: (c: YieldClaim) => c.productName },
            { key: 'seedsKg', label: 'Seeds (kg)', numeric: true, render: (c: YieldClaim) => fmt(c.seedsKg) },
            { key: 'oilMl', label: 'Oil (ml)', numeric: true, render: (c: YieldClaim) => fmt(c.oilMl) },
            { key: 'mlPerKg', label: 'ml / kg', numeric: true, render: (c: YieldClaim) => fmt(c.mlPerKg) },
            { key: 'status', label: 'Status', render: (c: YieldClaim) => <Pill tone={TONE[c.status] ?? 'plain'}>{c.status}</Pill> },
            { key: 'submitted', label: 'Submitted', render: (c: YieldClaim) => c.submittedBy ? `${c.submittedBy}` : '—' },
            { key: 'reviewed', label: 'Reviewed', render: (c: YieldClaim) => c.reviewedBy ? `${c.reviewedBy}${c.rejectReason ? ' · ' + c.rejectReason : ''}` : '—' },
            { key: 'actions', label: '', render: (c: YieldClaim) => (
              <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                {c.status === 'DRAFT' && <Button variant="ghost" small disabled={busy} onClick={() => act(c, 'submit')}>Submit</Button>}
                {c.status === 'PENDING' && <>
                  <Button variant="gold" small disabled={busy} onClick={() => act(c, 'approve')}>Approve</Button>
                  <Button variant="ghost" small onClick={() => { setReject(c); setReason('') }}>Reject</Button>
                </>}
              </div>
            ) },
          ]} />
      </div>

      <Modal open={open} title="Create yield claim" onClose={() => setOpen(false)}>
        <Field label="Released batch with a recorded yield">
          <select value={pick} onChange={(e) => setPick(e.target.value === '' ? '' : Number(e.target.value))}>
            <option value="">Choose a batch…</option>
            {claimable.map((b) => (
              <option key={b.id} value={b.id}>{b.batchCode} — {b.product?.name ?? ''} ({b.seedQtyKg} kg → {b.oilYieldLitres} L)</option>
            ))}
          </select>
        </Field>
        <p style={{ marginTop: 8, fontSize: 12, color: "var(--ink-60, #5b5546)" }}>
          The claim snapshots the batch&apos;s recorded figures as seed kg, oil ml, and ml/kg.
          Nothing reaches the storefront until an admin approves it.
        </p>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 12 }}>
          <Button variant="ghost" small onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="gold" small disabled={busy || pick === ''} onClick={doCreate}>Create claim</Button>
        </div>
      </Modal>

      <ConfirmModal open={!!reject} title={`Reject ${reject?.batchCode ?? ''}?`}
        sub="The figures stay off the storefront. The batch can be re-claimed after correction."
        confirmLabel="Reject" busy={busy} onClose={() => setReject(null)} onConfirm={doReject}>
        <Field label="Reason (optional, shown in the review column)">
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. yield unverifiable against press log" />
        </Field>
      </ConfirmModal>
    </section>
  )
}
