import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type UiCase = {
  id: string
  title: string
  summary: string
  description: string
  status: string
  dateOfIncident?: Date
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

type SupabaseCaseRow = {
  id: string
  title: string
  summary: string | null
  description: string | null
  status: string | null
  incident_date: string | null
  tags: string[] | null
  created_at: string | null
  updated_at: string | null
}

export default function Cases() {
  const [cases, setCases] = useState<UiCase[]>([])
  const [filteredCases, setFilteredCases] = useState<UiCase[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [tagFilter, setTagFilter] = useState('')

  useEffect(() => {
    const fetchCases = async () => {
      setLoading(true)

      try {
        const { data, error } = await supabase
          .from('cases')
          .select('*')
          .order('created_at', { ascending: false })

        if (error) {
          console.error('Error fetching cases:', error)
          setCases([])
          setFilteredCases([])
          return
        }

        const mappedCases: UiCase[] = ((data as SupabaseCaseRow[]) || []).map((row) => ({
          id: row.id,
          title: row.title,
          summary: row.summary ?? '',
          description: row.description ?? '',
          status: row.status ?? 'active',
          dateOfIncident: row.incident_date ? new Date(row.incident_date) : undefined,
          tags: row.tags ?? [],
          createdAt: row.created_at ? new Date(row.created_at) : new Date(),
          updatedAt: row.updated_at ? new Date(row.updated_at) : new Date(),
        }))

        setCases(mappedCases)
        setFilteredCases(mappedCases)
      } catch (error) {
        console.error('Error fetching cases:', error)
        setCases([])
        setFilteredCases([])
      } finally {
        setLoading(false)
      }
    }

    fetchCases()
  }, [])

  useEffect(() => {
    let filtered = cases

    if (statusFilter) {
      filtered = filtered.filter((caseItem) => caseItem.status === statusFilter)
    }

    if (tagFilter) {
      const tagLower = tagFilter.toLowerCase()
      filtered = filtered.filter((caseItem) =>
        caseItem.tags.some((tag) => tag.toLowerCase().includes(tagLower))
      )
    }

    setFilteredCases(filtered)
  }, [cases, statusFilter, tagFilter])

  if (loading) {
    return <div className="text-gray-400">Loading case database...</div>
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="mb-2 text-3xl font-bold text-green-400">INVESTIGATION CASES</h1>
        <p className="mb-4 text-gray-400">Classified Case Management System</p>
        <Link to="/cases/create" className="alien-button-primary rounded-md px-4 py-2">
          New Case
        </Link>
      </div>

      <div className="alien-panel mb-6 p-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="statusFilter" className="alien-label text-sm">
              Status Filter
            </label>
            <select
              id="statusFilter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="alien-select"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="closed">Closed</option>
              <option value="pending">Pending</option>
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
          {filteredCases.length} of {cases.length} cases shown
        </div>
      </div>

      {filteredCases.length === 0 ? (
        <div className="py-8 text-center">
          <p className="mb-4 text-gray-500">
            {cases.length === 0 ? 'No cases found in database' : 'No cases match current filters'}
          </p>

          {cases.length === 0 ? (
            <Link to="/cases/create" className="alien-button-primary rounded-md px-4 py-2">
              Initialize First Case
            </Link>
          ) : (
            <button
              onClick={() => {
                setStatusFilter('')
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
                  CASE DESIGNATION
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  STATUS
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  INCIDENT DATE
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider">
                  CREATED
                </th>
              </tr>
            </thead>

            <tbody className="divide-gray-800/50">
              {filteredCases.map((caseItem) => (
                <tr key={caseItem.id} className="alien-table-row">
                  <td className="px-6 py-4">
                    <Link to={`/cases/${caseItem.id}`} className="alien-link font-medium">
                      {caseItem.title}
                    </Link>
                  </td>

                  <td className="px-6 py-4">
                    <span
                      className={`alien-badge ${
                        caseItem.status === 'active'
                          ? 'alien-badge-success'
                          : caseItem.status === 'closed'
                            ? 'alien-badge-warning'
                            : 'alien-badge-info'
                      } capitalize`}
                    >
                      {caseItem.status}
                    </span>
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-300">
                    {caseItem.dateOfIncident
                      ? caseItem.dateOfIncident.toLocaleDateString()
                      : 'UNKNOWN'}
                  </td>

                  <td className="px-6 py-4 text-sm text-gray-500">
                    {caseItem.createdAt.toLocaleDateString()}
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