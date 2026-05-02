import { useMemo, useState } from 'react'
import { McpServerCard } from './components/mcp-server-card'
import { McpServerDialog } from './components/mcp-server-dialog'
import { useMcpCapabilityMode } from './hooks/use-mcp-capability-mode'
import { useMcpServers } from './hooks/use-mcp-servers'
import { MCP_PRESETS } from './presets'
import type { McpClientInput, McpServer } from '@/types/mcp'

type Tab = 'installed' | 'catalog' | 'all'

export function McpScreen() {
  const [tab, setTab] = useState<Tab>('installed')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<McpServer | McpClientInput | null>(null)

  const { mode: capabilityMode } = useMcpCapabilityMode()
  const query = useMcpServers({ tab, category, search })
  const servers = query.data?.servers ?? []
  const categories = query.data?.categories ?? ['All']

  const filteredPresets = useMemo(() => {
    if (tab !== 'catalog') return MCP_PRESETS
    const q = search.trim().toLowerCase()
    if (!q) return MCP_PRESETS
    return MCP_PRESETS.filter(
      (preset) =>
        preset.name.toLowerCase().includes(q) ||
        preset.description.toLowerCase().includes(q),
    )
  }, [tab, search])

  const presetCards = useMemo(() => {
    if (tab !== 'catalog') return null
    if (filteredPresets.length === 0) {
      return (
        <div className="rounded-xl border border-dashed border-primary-200 bg-primary-100/40 px-4 py-8 text-center">
          <p className="text-sm font-medium text-primary-700">
            No presets match “{search.trim()}”
          </p>
          <p className="mt-1 text-xs text-primary-500">
            Try a different search term.
          </p>
        </div>
      )
    }
    return (
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filteredPresets.map((preset) => (
          <article
            key={preset.id}
            className="flex flex-col gap-2 rounded-2xl border border-primary-200 bg-primary-50/85 p-4 shadow-sm backdrop-blur-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h3 className="text-base font-medium text-ink text-balance">
                  {preset.name}
                </h3>
                <p className="text-xs text-primary-500 text-pretty">
                  {preset.description}
                </p>
              </div>
              <span className="shrink-0 rounded-md border border-primary-200 bg-primary-100/60 px-2 py-0.5 text-[11px] font-medium text-primary-500">
                {preset.category}
              </span>
            </div>
            <div className="mt-auto flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                className="rounded border border-primary-300 px-3 py-1 text-xs font-medium text-primary-700 hover:bg-primary-50"
                onClick={() => {
                  setEditing(preset.template)
                  setDialogOpen(true)
                }}
              >
                Install
              </button>
            </div>
          </article>
        ))}
      </div>
    )
  }, [tab, filteredPresets, search])

  return (
    <div className="flex h-full flex-col gap-4 p-6">
      {capabilityMode === 'fallback' ? (
        <div
          role="status"
          className="rounded-md border border-amber-400/70 bg-amber-50 px-3 py-2 text-xs text-amber-900"
        >
          ⚠ Local fallback mode — using config.yaml. Test, Discover, and Logs
          require the new hermes-agent /api/mcp endpoints.
        </div>
      ) : null}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-primary-900">MCP Servers</h1>
          <p className="text-sm text-primary-500">
            Manage Model Context Protocol servers exposed to Hermes Agent.
          </p>
        </div>
        <button
          type="button"
          className="rounded bg-primary-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-primary-700"
          onClick={() => {
            setEditing(null)
            setDialogOpen(true)
          }}
        >
          Add Server
        </button>
      </header>
      <nav className="flex gap-2 border-b border-primary-200 text-sm">
        {(['installed', 'catalog', 'all'] as Array<Tab>).map((t) => (
          <button
            key={t}
            type="button"
            className={`border-b-2 px-3 py-2 capitalize ${
              tab === t
                ? 'border-primary-600 font-medium text-primary-900'
                : 'border-transparent text-primary-500 hover:text-primary-700'
            }`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </nav>
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          placeholder={
            tab === 'catalog' ? 'Search presets…' : 'Search servers…'
          }
          className="flex-1 rounded border border-primary-300 px-3 py-1.5 text-sm"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {tab !== 'catalog' ? (
          <select
            className="rounded border border-primary-300 px-3 py-1.5 text-sm"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        ) : null}
      </div>
      <div className="flex-1 overflow-y-auto">
        {tab === 'catalog' ? (
          presetCards
        ) : query.isLoading ? (
          <p className="text-sm text-primary-500">Loading…</p>
        ) : query.isError ? (
          <p className="text-sm text-red-600">{(query.error).message}</p>
        ) : servers.length === 0 ? (
          <p className="text-sm text-primary-500">No MCP servers configured.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {servers.map((server) => (
              <McpServerCard
                key={server.id}
                server={server}
                onEdit={(s) => {
                  setEditing(s)
                  setDialogOpen(true)
                }}
              />
            ))}
          </div>
        )}
      </div>
      <McpServerDialog
        open={dialogOpen}
        initial={editing}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  )
}
