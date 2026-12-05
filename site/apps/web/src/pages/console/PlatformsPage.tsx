import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Spinner } from '@listeningkit/ui'
import { useErrorToast } from '@/lib/useErrorToast'
import { ConsoleLayout, SectionHeading } from './ConsoleLayout'
import { EventLogo } from './EventLogo'
import { targetKey } from './consoleClient'
import { loadConsolePlatforms, needsText, type PlatformDetail, type PlatformRow } from './platformsData'
import { useConsoleTarget } from './useConsoleTarget'

function Chip({ children, tone = 'slate' }: { children: string; tone?: 'slate' | 'blue' | 'amber' }) {
  const tones = { slate: 'border-slate-200 bg-slate-50 text-slate-700', blue: 'border-blue-200 bg-blue-50 text-blue-700', amber: 'border-amber-200 bg-amber-50 text-amber-700' }
  return <span className={`inline-flex items-center rounded border px-1.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>
}

function AccountsCell({ row }: { row: PlatformRow }) {
  if (!row.accounts) return <Link to="/console/connections" className="font-semibold text-[#1B6FD6]">Add an account →</Link>
  if (row.signedIn < row.accounts) return <span className="inline-flex flex-wrap items-center gap-2">{row.signedIn} of {row.accounts} signed in<Link to="/console/connections" className="font-semibold text-[#1B6FD6]">Sign in →</Link></span>
  return <span>{row.signedIn} of {row.accounts} signed in</span>
}

function Detail({ detail }: { detail: PlatformDetail }) {
  const needed = needsText(detail.session)
  return <div className="mt-6 grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2" data-platform-detail={detail.platform}>
    <section className="min-w-0 rounded-xl border border-slate-200 bg-white">
      <header className="border-b border-slate-200 px-4 py-3"><h2 className="text-base font-semibold text-slate-900">{detail.label}: account actions ({detail.actions.length})</h2><p className="mt-1 text-sm text-slate-600">Each acts as a connected account and needs its {needed.length ? needed.join(', ') : 'session'}.</p></header>
      <ul className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto">{detail.actions.map((action) => <li key={action.tool} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-sm"><code className="font-semibold text-slate-900">{action.tool}</code><Chip tone={action.effect === 'read' ? 'slate' : 'amber'}>{action.effect}</Chip>{action.fills ? <span className="text-slate-500">does {action.fills}</span> : null}</li>)}</ul>
    </section>
    <section className="min-w-0 rounded-xl border border-slate-200 bg-white">
      <header className="border-b border-slate-200 px-4 py-3"><h2 className="text-base font-semibold text-slate-900">{detail.label}: public reads ({detail.reads.length})</h2><p className="mt-1 text-sm text-slate-600">No account needed. Each is paid from the treg balance.</p></header>
      {detail.reads.length ? <ul className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto">{detail.reads.map((read) => <li key={read.capability} className="px-4 py-2.5 text-sm">
        <div className="flex flex-wrap items-center gap-2"><code className="font-semibold text-slate-900">{read.capability}</code>{read.thing ? <Chip tone="blue">{read.thing}</Chip> : null}</div>
        {read.identity.length ? <p className="mt-1 text-slate-600">Asked by {read.identity.map((way) => way.join(' + ')).join(' or ')}</p> : null}
        {read.fields.length ? <p className="mt-1 break-words text-slate-600">Gives back {read.fields.map((field) => `${field.name}${field.required ? '' : '?'}`).join(', ')}</p> : <p className="mt-1 text-slate-500">No fixed shape yet.</p>}
      </li>)}</ul> : <p className="p-8 text-center text-sm text-slate-600">treg has nothing for this platform, so log's own tools are the only source.</p>}
    </section>
  </div>
}

export function PlatformsPage() {
  const { target } = useConsoleTarget()
  const [picked, setPicked] = useState<string | null>(null)
  const query = useQuery({ queryKey: ['consolePlatforms', targetKey(target), picked], queryFn: ({ signal }) => loadConsolePlatforms(target!, picked, signal), enabled: Boolean(target), retry: false, refetchOnWindowFocus: false, placeholderData: (previous) => previous })
  useErrorToast(query.isError, query.error, 'Could not load what log can do on each platform.')
  const rows = query.data?.platforms ?? []
  return <ConsoleLayout title="Platforms" subtitle="What log can do and read on each platform, and what each needs.">
    <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
      <span className="inline-flex items-center gap-2"><Chip tone="amber">account action</Chip>needs that account's cookies</span>
      <span className="inline-flex items-center gap-2"><Chip tone="blue">public read</Chip>no account, paid from the treg balance</span>
    </div>
    {query.isError ? <div className="mb-4 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600"><button type="button" onClick={() => query.refetch()} className="font-semibold underline">Try again</button></div> : null}
    <SectionHeading title="Platforms" count={rows.length} />
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white" aria-busy={query.isLoading}>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] text-left text-sm">
          <caption className="sr-only">Platforms, with their account actions and public reads</caption>
          <thead className="border-y border-slate-200 bg-slate-50 text-slate-500"><tr>{['Platform', 'Accounts', 'Account actions', 'Cookies needed', 'Public reads', 'Things you can read'].map((label, index) => <th key={label} scope="col" className={(index === 0 ? 'px-5' : 'px-4') + ' py-3 font-medium'}>{label}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">{rows.map((row) => <tr key={row.platform} className={`transition-colors hover:bg-slate-50/60 ${picked === row.platform ? 'bg-blue-50/60' : ''}`}>
            <th scope="row" className="px-5 py-4 font-normal"><button type="button" aria-pressed={picked === row.platform} onClick={() => setPicked(picked === row.platform ? null : row.platform)} className="inline-flex items-center gap-3 rounded font-semibold text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-blue-400"><span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white"><EventLogo platform={row.platform} /></span>{row.label}</button></th>
            <td className="px-4 py-4 text-slate-700"><AccountsCell row={row} /></td>
            <td className="whitespace-nowrap px-4 py-4 tabular-nums text-slate-700">{row.actions} <span className="text-slate-500">({row.writes} change something)</span></td>
            <td className="px-4 py-4"><span className="flex flex-wrap gap-1">{needsText(row.session).map((item) => <Chip key={item}>{item}</Chip>)}</span></td>
            <td className="px-4 py-4 tabular-nums text-slate-700">{row.reads || '—'}</td>
            <td className="px-4 py-4 text-slate-600">{row.things.join(', ') || '—'}</td>
          </tr>)}</tbody>
        </table>
        {!rows.length ? query.isLoading ? <Spinner className="min-h-0 py-10" label="Reading the platforms" /> : <p role="status" className="p-10 text-center text-sm text-slate-600">{!target ? 'Platforms show while your workspace is connected.' : 'No platforms to show.'}</p> : null}
      </div>
      {query.data ? <div className="border-t border-slate-200 px-4 py-3 text-sm text-slate-600">Pick a platform to see every action and read. Public reads come from {query.data.treg.repo} at {query.data.treg.commit.slice(0, 7)}.</div> : null}
    </div>
    {picked && query.data?.detail?.platform === picked ? <Detail detail={query.data.detail} /> : picked && query.isFetching ? <Spinner className="min-h-0 py-10" label="Reading the platform" /> : null}
  </ConsoleLayout>
}
