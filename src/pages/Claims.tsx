import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type UiClaim = {
  id: string
  title: string
  summary: string
  description: string
  claimType: string
  caseId?: string
  caseTitle?: string
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

type SupabaseClaimRow = {
  id: string
  title: string
  summary: string | null
  description: string | null
  claim_type: string | null
  case_id: string | null
  tags: string[] | null
  created_at: string | null
  updated_at: string | null
  cases?: {
    title: string
  } | null
}

export default function Claims() {
  const [claims, setClaims] = useState<UiClaim[]>([])
  const [filteredClaims, setFilteredClaims] = useState<UiClaim[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')
  const [tagFilter, setTagFilter] = useState('')

  useEffect(() => {
    const fetchClaims = async () => {
      setLoading(true)

      try {
        const { data, error } = await supabase
          .from('claims')
          .select(`
            *,
            cases (
              title
            )
          `)
          .order('created_at', { ascending: false })

        if (error) {
          console.error('Error fetching claims:', error)
          setClaims([])
          setFilteredClaims([])
          return
        }

        const mappedClaims: UiClaim[] = ((data as SupabaseClaimRow[]) || []).map((row) => ({
          id: row.id,
          title: row.title,
          summary: row.summary ?? '',
          description: row.description ?? '',
          claimType: row.claim_type ?? 'statement',
          caseId: row.case_id ?? undefined,
          caseTitle: row.cases?.title ?? undefined,
          tags: row.tags ?? [],
          createdAt: row.created_at ? new Date(row.created_at) : new Date(),
          updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(),
        }))

        setClaims(mappedClaims)
        setFilteredClaims(mappedClaims)
      } catch (error) {
        console.error('Error fetching claims:', error)
        setClaims([])
        setFilteredClaims([])
      } finally {
        setLoading(false)
      }
    }

    fetchClaims()
  }, [])

  useEffect(() => {
    let filtered = claims

    if (typeFilter) {
      filtered = filtered.filter((claim) => claim.claimType === typeFilter)
    }

    if (tagFilter) {
      const tagLower = tagFilter.toLowerCase()
      filtered = filtered.filter((claim) =>
        claim.tags.some((tag) => tag.toLowerCase().includes(tagLower))
      )
    }

    setFilteredClaims(filtered)
  }, [claims, typeFilter, tagFilter])

  if (loading) {
    return <div className="text-gray-400">Loading claims database...</div>
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="mb-2 text-3xl font-bold text-green-400">CLAIM RECORDS</h1>
        <p className="mb-4 text-gray-400">Witness, testimony, and statement archive</p>
        <Link to="/claims/create" className="alien-button-primary rounded-md px-4 py-2">
          New Claim
        </Link>
      </div>

      <div className="alien-panel mb-6 p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="typeFilter" className="alien-label text-sm">
              Claim Type Filter
            </label>
            <select
              id="typeFilter"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="alien-select"
            >
              <option value="">All Claim Types</option>
              <option value="allegation">Allegation</option>
              <option value="statement">Statement</option>
              <option value="accusation">Accusation</option>
              <option value="testimony">Testimony</option>
            </select>
          </div>

          <div>
            <label htmlFor="tagFilter" className="alien-label text-sm">
              Tag Filter
            </label>
            <input
              id="tagFilter"
              type="text"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              placeholder="Filter by tags..."
              className="alien-input"
            />
          </div>
        </div>

        <div className="mt-3 text-sm text-gray-400">
          {filteredClaims.length} of {claims.length} claims shown
        </div>
      </div>

      {filteredClaims.length === 0 ? (
        <div className="py-8 text-center">
          <p className="mb-4 text-gray-500">
            {claims.length === 0 ? 'No claims found in database' : 'No claims match current filters'}
          </p>

          {claims.length === 0 ? (
            <Link to="/claims/create" className="alien-button-primary rounded-md px-4 py-2">
              Initialize First Claim
            </Link>
          ) : (
            <button
              onClick={() => {
                setTypeFilter('')
                setTagFilter('')
              }}
              className="alien-button-secondary rounded-md px-4 py-2"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="alien-table overflow-hidden rounded-lg">
          <table className="w-full">
            <thead className="alien-table-header">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  CLAIM TITLE
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  TYPE
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  LINKED CASE
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  CREATED
                </th>
              </tr>
            </thead>

            <tbody className="divide-gray-800/50">
              {filteredClaims.map((claim) => (
                <tr key={claim.id} className="alien-table-row">
                  <td className="px-6 py-4">
                    <Link to={`/claims/${claim.id}`} className="alien-link font-medium">
                      {claim.title}
                    </Link>
                  </td>

                  <td className="px-6 py-4">
                    <span className="alien-badge alien-badge-info capitalize">
                      {claim.claimType}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-300">
                    {claim.caseTitle ?? 'UNLINKED'}
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-500">
                    {claim.createdAt.toLocaleDateString()}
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