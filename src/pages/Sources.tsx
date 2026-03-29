import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type UiSource = {
  id: string
  title: string
  type: string
  description: string
  publicationDate?: string
  verificationStatus: string
  caseId?: string
  claimId?: string
  caseTitle?: string
  claimTitle?: string
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

type SupabaseSourceRow = {
  id: string
  title: string
  type: string | null
  description: string | null
  publication_date: string | null
  verification_status: string | null
  case_id: string | null
  claim_id: string | null
  tags: string[] | null
  created_at: string | null
  updated_at: string | null
  cases?: { title: string } | null
  claims?: { title: string } | null
}

export default function Sources() {
  const [sources, setSources] = useState<UiSource[]>([])
  const [filteredSources, setFilteredSources] = useState<UiSource[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  useEffect(() => {
    const fetchSources = async () => {
      setLoading(true)

      try {
        const { data, error } = await supabase
          .from('sources')
          .select(`
            *,
            cases ( title ),
            claims ( title )
          `)
          .order('created_at', { ascending: false })

        if (error) {
          console.error('Error fetching sources:', error)
          setSources([])
          setFilteredSources([])
          return
        }

        const mapped: UiSource[] = ((data as SupabaseSourceRow[]) || []).map((row) => ({
          id: row.id,
          title: row.title,
          type: row.type ?? 'other',
          description: row.description ?? '',
          publicationDate: row.publication_date ?? undefined,
          verificationStatus: row.verification_status ?? 'unverified',
          caseId: row.case_id ?? undefined,
          claimId: row.claim_id ?? undefined,
          caseTitle: row.cases?.title ?? undefined,
          claimTitle: row.claims?.title ?? undefined,
          tags: row.tags ?? [],
          createdAt: row.created_at ? new Date(row.created_at) : new Date(),
          updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(),
        }))

        setSources(mapped)
        setFilteredSources(mapped)
      } catch (error) {
        console.error('Error fetching sources:', error)
        setSources([])
        setFilteredSources([])
      } finally {
        setLoading(false)
      }
    }

    fetchSources()
  }, [])

  useEffect(() => {
    let filtered = sources

    if (typeFilter) {
      filtered = filtered.filter((source) => source.type === typeFilter)
    }

    if (statusFilter) {
      filtered = filtered.filter((source) => source.verificationStatus === statusFilter)
    }

    setFilteredSources(filtered)
  }, [sources, typeFilter, statusFilter])

  if (loading) {
    return <div className="text-gray-400">Loading source archive...</div>
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="mb-2 text-3xl font-bold text-green-400">SOURCE ARCHIVE</h1>
        <p className="mb-4 text-gray-400">Documents, reports, interviews, and testimony sources</p>
        <Link to="/sources/create" className="alien-button-primary rounded-md px-4 py-2">
          New Source
        </Link>
      </div>

      <div className="alien-panel mb-6 p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="typeFilter" className="alien-label text-sm">
              Source Type
            </label>
            <select
              id="typeFilter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="alien-select"
            >
              <option value="">All Types</option>
              <option value="document">Document</option>
              <option value="interview">Interview</option>
              <option value="article">Article</option>
              <option value="report">Report</option>
              <option value="testimony">Testimony</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="statusFilter" className="alien-label text-sm">
              Verification Status
            </label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="alien-select"
            >
              <option value="">All Statuses</option>
              <option value="unverified">Unverified</option>
              <option value="under_review">Under Review</option>
              <option value="verified">Verified</option>
              <option value="disputed">Disputed</option>
            </select>
          </div>
        </div>

        <div className="mt-3 text-sm text-gray-400">
          {filteredSources.length} of {sources.length} sources shown
        </div>
      </div>

      {filteredSources.length === 0 ? (
        <div className="py-8 text-center text-gray-500">No sources found.</div>
      ) : (
        <div className="alien-table overflow-hidden rounded-lg">
          <table className="w-full">
            <thead className="alien-table-header">
              <tr>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">TITLE</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">TYPE</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">CASE</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">CLAIM</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">STATUS</th>
              </tr>
            </thead>
            <tbody className="divide-gray-800/50">
              {filteredSources.map((source) => (
                <tr key={source.id} className="alien-table-row">
                  <td className="px-6 py-4">
                    <Link to={`/sources/${source.id}`} className="alien-link font-medium">
                      {source.title}
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-300 capitalize">{source.type}</td>
                  <td className="px-6 py-4 text-sm text-gray-300">{source.caseTitle ?? '—'}</td>
                  <td className="px-6 py-4 text-sm text-gray-300">{source.claimTitle ?? '—'}</td>
                  <td className="px-6 py-4">
                    <span className="alien-badge alien-badge-info capitalize">
                      {source.verificationStatus.replace('_', ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}