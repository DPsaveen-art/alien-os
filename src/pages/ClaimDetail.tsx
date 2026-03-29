import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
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

export default function ClaimDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [claim, setClaim] = useState<UiClaim | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchClaim = async () => {
      if (!id) {
        setLoading(false)
        return
      }

      try {
        const { data, error } = await supabase
          .from('claims')
          .select(`
            *,
            cases (
              title
            )
          `)
          .eq('id', id)
          .single()

        if (error) {
          console.error('Error fetching claim:', error)
          navigate('/claims')
          return
        }

        const row = data as SupabaseClaimRow

        const mappedClaim: UiClaim = {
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
        }

        setClaim(mappedClaim)
      } catch (error) {
        console.error('Error fetching claim:', error)
        navigate('/claims')
      } finally {
        setLoading(false)
      }
    }

    fetchClaim()
  }, [id, navigate])

  const handleDelete = async () => {
    if (!id) return

    const confirmed = window.confirm('Are you sure you want to delete this claim?')
    if (!confirmed) return

    try {
      const { error } = await supabase.from('claims').delete().eq('id', id)

      if (error) {
        console.error('Error deleting claim:', error)
        alert('Failed to delete claim.')
        return
      }

      navigate('/claims')
    } catch (error) {
      console.error('Error deleting claim:', error)
      alert('Failed to delete claim.')
    }
  }

  if (loading) {
    return <div className="text-gray-400">Loading claim record...</div>
  }

  if (!claim) {
    return (
      <div className="alien-panel p-6">
        <h1 className="mb-2 text-2xl">Claim Not Found</h1>
        <p className="mb-4 text-gray-400">The requested claim record could not be located.</p>
        <Link to="/claims" className="alien-button-secondary rounded-md px-4 py-2">
          Back to Claims
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-5xl">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="mb-2 text-sm uppercase tracking-[0.2em] text-cyan-400">
            Claim Record Archive
          </p>
          <h1 className="mb-2 text-3xl">{claim.title}</h1>
          <p className="text-gray-400">Witness, statement, and testimony record</p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to={`/claims/${claim.id}/edit`}
            className="alien-button-primary rounded-md px-4 py-2"
          >
            Edit Claim
          </Link>
          <button
            onClick={handleDelete}
            className="alien-button-danger rounded-md px-4 py-2"
          >
            Delete Claim
          </button>
        </div>
      </div>

      <div className="alien-panel mb-6 p-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Claim Type
            </p>
            <span className="alien-badge alien-badge-info capitalize">
              {claim.claimType}
            </span>
          </div>

          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Linked Case
            </p>
            <p className="text-gray-200">{claim.caseTitle ?? 'Unlinked'}</p>
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
            Summary
          </p>
          <p className="text-gray-200">
            {claim.summary || 'No summary provided.'}
          </p>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
            Description
          </p>
          <p className="whitespace-pre-wrap text-gray-200">
            {claim.description || 'No detailed description provided.'}
          </p>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
            Tags
          </p>
          {claim.tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {claim.tags.map((tag) => (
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
            <p className="text-gray-300">{claim.createdAt.toLocaleString()}</p>
          </div>

          <div>
            <p className="mb-2 text-sm uppercase tracking-wide text-gray-400">
              Updated
            </p>
            <p className="text-gray-300">{claim.updatedAt.toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  )
}