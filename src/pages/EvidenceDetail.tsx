import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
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

export default function EvidenceDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [evidence, setEvidence] = useState<UiEvidence | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchEvidence = async () => {
      if (!id) {
        setLoading(false)
        return
      }

      try {
        const { data, error } = await supabase
          .from('evidence_items')
          .select(`
            *,
            cases ( title ),
            claims ( title )
          `)
          .eq('id', id)
          .single()

        if (error) {
          console.error('Error fetching evidence:', error)
          navigate('/evidence')
          return
        }

        const row = data as SupabaseEvidenceRow

        const mappedEvidence: UiEvidence = {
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
        }

        setEvidence(mappedEvidence)
      } catch (error) {
        console.error('Error fetching evidence:', error)
        navigate('/evidence')
      } finally {
        setLoading(false)
      }
    }

    fetchEvidence()
  }, [id, navigate])

  const handleDelete = async () => {
    if (!id) return

    const confirmed = window.confirm('Are you sure you want to delete this evidence record?')
    if (!confirmed) return

    try {
      const { error } = await supabase.from('evidence_items').delete().eq('id', id)

      if (error) {
        console.error('Error deleting evidence:', error)
        alert('Failed to delete evidence.')
        return
      }

      navigate('/evidence')
    } catch (error) {
      console.error('Error deleting evidence:', error)
      alert('Failed to delete evidence.')
    }
  }

  if (loading) {
    return <div className="text-gray-400">Loading evidence record...</div>
  }

  if (!evidence) {
    return (
      <div className="alien-panel p-6">
        <h1 className="mb-2 text-2xl">Evidence Not Found</h1>
        <p className="mb-4 text-gray-400">The requested evidence record could not be located.</p>
        <Link to="/evidence" className="alien-button-secondary rounded-md px-4 py-2">
          Back to Evidence
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-sm uppercase tracking-[0.2em] text-cyan-400">
            Evidence Archive Record
          </p>
          <h1 className="mb-2 text-3xl">{evidence.title}</h1>
          <p className="text-gray-400">Stored anomalous evidence item</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to={`/evidence/${evidence.id}/edit`}
            className="alien-button-primary rounded-md px-4 py-2"
          >
            Edit Evidence
          </Link>
          <button
            onClick={handleDelete}
            className="alien-button-danger rounded-md px-4 py-2"
          >
            Delete Evidence
          </button>
        </div>
      </div>

      <div className="alien-panel mb-6 p-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Evidence Type
            </p>
            <span className="alien-badge alien-badge-info capitalize">
              {evidence.type}
            </span>
          </div>

          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Linked Case
            </p>
            <p className="text-gray-200">{evidence.caseTitle ?? 'Unlinked'}</p>
          </div>

          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Linked Claim
            </p>
            <p className="text-gray-200">{evidence.claimTitle ?? 'Unlinked'}</p>
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
            Description
          </p>
          <p className="whitespace-pre-wrap text-gray-200">
            {evidence.description || 'No detailed description provided.'}
          </p>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
            Tags
          </p>
          {evidence.tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {evidence.tags.map((tag) => (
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
            <p className="text-gray-300">{evidence.createdAt.toLocaleString()}</p>
          </div>

          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Updated
            </p>
            <p className="text-gray-300">{evidence.updatedAt.toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  )
}