import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Info, RotateCcw, Search } from 'lucide-react'

import { showToast } from '../../utils/toast'
import { downloadCsv } from '../../utils/exportCsv'
import { useAuth } from '../../auth/AuthContext'
import { ExportExcelMenu } from '../../components/all-orders/ExportExcelMenu'
import { PaginationControls } from '../../components/common/PaginationControls'
import { ReportsPageShell } from '../../components/layout/ReportsPageShell'
import { OutlineButton, PrimaryButton } from '../../components/menu/MenuActionButtons'
import {
  getStoreLogFiltersApi,
  listAuditLogsApi,
  type AuditLog,
  type StoreLogFilters,
} from '../../services/storeLogService'

const ALL_OUTLETS = 'all'

const fieldClass =
  'mt-1 block h-10 w-full rounded-md border border-line bg-card px-3 text-sm text-ink outline-none transition-colors focus:border-primary'

const CSV_HEADERS = ['Date & Time', 'User', 'Outlet', 'Action', 'Record', 'Data Sent', 'IP Address']

function isoToday(): string {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  })
}

interface Filters {
  outlet: string
  from: string
  to: string
  user: string
  search: string
}

// All outlets by default: sign-ins and user changes belong to no outlet.
function freshFilters(): Filters {
  return { outlet: ALL_OUTLETS, from: isoToday(), to: isoToday(), user: '', search: '' }
}

function csvRows(list: AuditLog[]) {
  return list.map((row) => [
    formatDateTime(row.createdAt),
    row.user,
    row.outlet,
    row.action,
    row.target,
    row.data,
    row.ip,
  ])
}

export default function AuditLogsPage() {
  const { isSuperAdmin, homePath } = useAuth()
  const [outlets, setOutlets] = useState<StoreLogFilters['outlets']>([])
  const [filters, setFilters] = useState<Filters>(freshFilters)
  const [applied, setApplied] = useState<Filters>(filters)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(25)
  const [rows, setRows] = useState<AuditLog[]>([])
  const [count, setCount] = useState(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    getStoreLogFiltersApi()
      .then((data) => setOutlets(data.outlets))
      .catch(() => undefined)
  }, [])

  const load = useCallback(async () => {
    if (!isSuperAdmin) return
    setLoading(true)
    try {
      const data = await listAuditLogsApi({ ...applied, page, pageSize })
      setRows(data.rows)
      setCount(data.count)
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to load audit logs')
    } finally {
      setLoading(false)
    }
  }, [applied, page, pageSize, isSuperAdmin])

  useEffect(() => {
    void load()
  }, [load])

  if (!isSuperAdmin) return <Navigate to={homePath()} replace />

  const set = (patch: Partial<Filters>) => setFilters((prev) => ({ ...prev, ...patch }))

  function handleSearch() {
    setApplied(filters)
    setPage(1)
  }

  function handleReset() {
    const fresh = freshFilters()
    setFilters(fresh)
    setApplied(fresh)
    setPage(1)
    showToast('Filters reset')
  }

  function exportPage() {
    downloadCsv(`audit-logs-page-${isoToday()}.csv`, CSV_HEADERS, csvRows(rows))
    showToast(`Exported ${rows.length} rows`)
  }

  async function exportAll() {
    try {
      const all: AuditLog[] = []
      for (let next = 1; next <= 50; next += 1) {
        const data = await listAuditLogsApi({ ...applied, page: next, pageSize: 100 })
        all.push(...data.rows)
        if (all.length >= data.count) break
      }
      downloadCsv(`audit-logs-all-${isoToday()}.csv`, CSV_HEADERS, csvRows(all))
      showToast(`Exported ${all.length} rows`)
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to export')
    }
  }

  const onEnter = (event: { key: string }) => {
    if (event.key === 'Enter') handleSearch()
  }

  return (
    <ReportsPageShell
      title="Audit Logs"
      activeItem="mgmt-audit-logs"
      actions={<ExportExcelMenu onExportPage={exportPage} onExportAll={() => void exportAll()} />}
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2.5 rounded-lg border border-amber-200 bg-[#fffbeb] p-3.5 text-sm text-[#854d0e] shadow-xs">
          <Info size={18} className="shrink-0 text-amber-600" />
          <span className="font-medium">
            Every add, change, delete and sign-in, and who did it. Only actions made after this log was switched on
            appear here.
          </span>
        </div>

        <div className="rounded-xl border border-line bg-card p-4 sm:p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <label className="text-xs font-semibold text-muted">
              Outlet
              <select
                value={filters.outlet}
                onChange={(event) => set({ outlet: event.target.value })}
                className={fieldClass}
              >
                <option value={ALL_OUTLETS}>All outlets</option>
                {outlets.map((outlet) => (
                  <option key={outlet.id} value={outlet.id}>
                    {outlet.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-muted">
              From date
              <input
                type="date"
                value={filters.from}
                max={filters.to || undefined}
                onChange={(event) => set({ from: event.target.value })}
                className={fieldClass}
              />
            </label>
            <label className="text-xs font-semibold text-muted">
              To date
              <input
                type="date"
                value={filters.to}
                min={filters.from || undefined}
                onChange={(event) => set({ to: event.target.value })}
                className={fieldClass}
              />
            </label>
            <label className="text-xs font-semibold text-muted">
              User
              <input
                type="text"
                value={filters.user}
                onChange={(event) => set({ user: event.target.value })}
                onKeyDown={onEnter}
                placeholder="Name or username"
                className={fieldClass}
              />
            </label>
            <label className="text-xs font-semibold text-muted">
              Search
              <input
                type="text"
                value={filters.search}
                onChange={(event) => set({ search: event.target.value })}
                onKeyDown={onEnter}
                placeholder="Action, record or data"
                className={fieldClass}
              />
            </label>
            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-5">
              <PrimaryButton onClick={handleSearch}>
                <Search size={15} />
                Search
              </PrimaryButton>
              <OutlineButton variant="gray" onClick={handleReset}>
                <RotateCcw size={15} />
                Reset
              </OutlineButton>
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-line bg-card">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] text-left text-sm text-ink">
              <thead className="border-b border-line bg-page text-xs font-semibold uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Outlet</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Record</th>
                  <th className="px-4 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-16 text-center text-sm text-muted">
                      Loading…
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-16 text-center">
                      <span className="mx-auto mb-3 flex size-14 items-center justify-center rounded-full bg-page text-muted/60">
                        <Search size={28} strokeWidth={1.5} />
                      </span>
                      <p className="text-base font-bold text-ink">No Results Found.</p>
                      <p className="mt-1 text-xs text-muted">Nothing was logged for these filters.</p>
                    </td>
                  </tr>
                ) : (
                  rows.map((log) => (
                    <tr key={log.id} className="align-top transition-colors hover:bg-page/50">
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-ink">
                        {formatDateTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-ink">{log.user || '—'}</td>
                      <td className="px-4 py-3 text-muted">{log.outlet || '—'}</td>
                      <td className="px-4 py-3 text-ink">{log.action}</td>
                      <td className="px-4 py-3 text-muted">{log.target || '—'}</td>
                      <td className="px-4 py-3 text-muted">
                        <details>
                          <summary className="cursor-pointer text-primary">View</summary>
                          <p className="mt-1 text-xs">IP address: {log.ip || '—'}</p>
                          {log.data && (
                            <pre className="mt-1 max-h-60 max-w-md overflow-auto whitespace-pre-wrap break-all text-xs">
                              {log.data}
                            </pre>
                          )}
                        </details>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PaginationControls
            totalRecords={count}
            currentPage={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setPage(1)
            }}
          />
        </div>
      </div>
    </ReportsPageShell>
  )
}
