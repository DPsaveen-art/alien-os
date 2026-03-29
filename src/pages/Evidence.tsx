import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type UiEvidence = {
  id: string
  title: string
  type: string
  description: string
  caseId?: string
  claimId?: string
  caseTitle?: string
  claimTitle?: string
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

type SupabaseEvidenceRow = {
  id: string
  title: string
  type: string | null
  description: string | null
  case_id: string | null
  claim_id: string | null
  tags: string[] | null
  created_at: string | null
  updated_at: string | null
  cases?: { title: string } | null
  claims?: { title: string } | null
}

export default function Evidence() {
  const [evidenceItems, setEvidenceItems] = useState<UiEvidence[]>([])
  const [filteredEvidenceItems, setFilteredEvidenceItems] = useState<UiEvidence[]>([])
  const [loading, setLoading] = useState(true)
  const [typeFilter, setTypeFilter] = useState('')

  useEffect(() => {
    const fetchEvidence = async () => {
      setLoading(true)

      try {
        const { data, error } = await supabase
          .from('evidence_items')
          .select(`
            *,
            cases ( title ),
            claims ( title )
          `)
          .order('created_at', { ascending: false })

        if (error) {
          console.error('Error fetching evidence:', error)
          setEvidenceItems([])
          setFilteredEvidenceItems([])
          return
        }

        const mapped: UiEvidence[] = ((data as SupabaseEvidenceRow[]) || []).map((row) => ({
          id: row.id,
          title: row.title,
          type: row.type ?? 'other',
          description: row.description ?? '',
          caseId: row.case_id ?? undefined,
          claimId: row.claim_id ?? undefined,
          caseTitle: row.cases?.title ?? undefined,
          claimTitle: row.claims?.title ?? undefined,
          tags: row.tags ?? [],
          createdAt: row.created_at ? new Date(row.created_at) : new Date(),
          updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(),
        }))

        setEvidenceItems(mapped)
        setFilteredEvidenceItems(mapped)
      } catch (error) {
        console.error('Error fetching evidence:', error)
        setEvidenceItems([])
        setFilteredEvidenceItems([])
      } finally {
        setLoading(false)
      }
    }

    fetchEvidence()
  }, [])

  useEffect(() => {
    let filtered = evidenceItems

    if (typeFilter) {
      filtered = filtered.filter((item) => item.type === typeFilter)
    }

    setFilteredEvidenceItems(filtered)
  }, [evidenceItems, typeFilter])

  if (loading) {
    return <div className="text-gray-400">Loading evidence archive...</div>
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="mb-2 text-3xl font-bold text-green-400">EVIDENCE ARCHIVE</h1>
        <p className="mb-4 text-gray-400">Photos, radar, documents, testimony, and physical evidence</p>
        <Link to="/evidence/create" className="alien-button-primary rounded-md px-4 py-2">
          New Evidence
        </Link>
      </div>

      <div className="alien-panel mb-6 p-4">
        <div>
          <label htmlFor="typeFilter" className="alien-label text-sm">
            Evidence Type
          </label>
          <select
            id="typeFilter"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="alien-select max-w-md"
          >
            <option value="">All Types</option>
            <option value="photo">Photo</option>
            <option value="video">Video</option>
            <option value="document">Document</option>
            <option value="radar">Radar</option>
            <option value="testimony">Testimony</option>
            <option value="physical">Physical</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div className="mt-3 text-sm text-gray-400">
          {filteredEvidenceItems.length} of {evidenceItems.length} evidence records shown
        </div>
      </div>

      {filteredEvidenceItems.length === 0 ? (
        <div className="py-8 text-center text-gray-500">No evidence found.</div>
      ) : (
        <div className="alien-table overflow-hidden rounded-lg">
          <table className="w-full">
            <thead className="alien-table-header">
              <tr>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">TITLE</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">TYPE</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">CASE</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">CLAIM</th>
                <th className="px-6 py-3 text-left text-xs uppercase tracking-wider">CREATED</th>
              </tr>
            </thead>
            <tbody className="divide-gray-800/50">
              {filteredEvidenceItems.map((item) => (
                <tr key={item.id} className="alien-table-row">
                  <td className="px-6 py-4">
                    <Link to={`/evidence/${item.id}`} className="alien-link font-medium">
                      {item.title}
                    </Link>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-300 capitalize">{item.type}</td>
                  <td className="px-6 py-4 text-sm text-gray-300">{item.caseTitle ?? '—'}</td>
                  <td className="px-6 py-4 text-sm text-gray-300">{item.claimTitle ?? '—'}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">
                    {item.createdAt.toLocaleDateString()}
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