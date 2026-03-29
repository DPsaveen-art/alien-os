import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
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

export default function SourceDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [source, setSource] = useState<UiSource | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchSource = async () => {
      if (!id) {
        setLoading(false)
        return
      }

      try {
        const { data, error } = await supabase
          .from('sources')
          .select(`
            *,
            cases ( title ),
            claims ( title )
          `)
          .eq('id', id)
          .single()

        if (error) {
          console.error('Error fetching source:', error)
          navigate('/sources')
          return
        }

        const row = data as SupabaseSourceRow

        const mappedSource: UiSource = {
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
        }

        setSource(mappedSource)
      } catch (error) {
        console.error('Error fetching source:', error)
        navigate('/sources')
      } finally {
        setLoading(false)
      }
    }

    fetchSource()
  }, [id, navigate])

  const handleDelete = async () => {
    if (!id) return

    const confirmed = window.confirm('Are you sure you want to delete this source?')
    if (!confirmed) return

    try {
      const { error } = await supabase.from('sources').delete().eq('id', id)

      if (error) {
        console.error('Error deleting source:', error)
        alert('Failed to delete source.')
        return
      }

      navigate('/sources')
    } catch (error) {
      console.error('Error deleting source:', error)
      alert('Failed to delete source.')
    }
  }

  if (loading) {
    return <div className="text-gray-400">Loading source record...</div>
  }

  if (!source) {
    return (
      <div className="alien-panel p-6">
        <h1 className="mb-2 text-2xl">Source Not Found</h1>
        <p className="mb-4 text-gray-400">The requested source record could not be located.</p>
        <Link to="/sources" className="alien-button-secondary rounded-md px-4 py-2">
          Back to Sources
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-sm uppercase tracking-[0.2em] text-cyan-400">
            Source Archive Record
          </p>
          <h1 className="mb-2 text-3xl">{source.title}</h1>
          <p className="text-gray-400">Document, report, interview, or testimony source</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to={`/sources/${source.id}/edit`}
            className="alien-button-primary rounded-md px-4 py-2"
          >
            Edit Source
          </Link>
          <button
            onClick={handleDelete}
            className="alien-button-danger rounded-md px-4 py-2"
          >
            Delete Source
          </button>
        </div>
      </div>

      <div className="alien-panel mb-6 p-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Source Type
            </p>
            <span className="alien-badge alien-badge-info capitalize">
              {source.type}
            </span>
          </div>

          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Verification Status
            </p>
            <span className="alien-badge alien-badge-info capitalize">
              {source.verificationStatus.replace('_', ' ')}
            </span>
          </div>

          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Linked Case
            </p>
            <p className="text-gray-200">{source.caseTitle ?? 'Unlinked'}</p>
          </div>

          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Linked Claim
            </p>
            <p className="text-gray-200">{source.claimTitle ?? 'Unlinked'}</p>
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
            Publication Date
          </p>
          <p className="text-gray-200">{source.publicationDate ?? 'Unknown'}</p>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
            Description
          </p>
          <p className="whitespace-pre-wrap text-gray-200">
            {source.description || 'No detailed description provided.'}
          </p>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
            Tags
          </p>
          {source.tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {source.tags.map((tag) => (
                <span key={tag} className="alien-badge alien-badge-info">
                  {tag}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No tags assigned.</p>
          )}
        </div>
      </div>

      <div className="alien-panel p-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Created
            </p>
            <p className="text-gray-300">{source.createdAt.toLocaleString()}</p>
          </div>

          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Updated
            </p>
            <p className="text-gray-300">{source.updatedAt.toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  )
}