import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type SourceType = 'document' | 'interview' | 'article' | 'report' | 'testimony' | 'other'
type VerificationStatus = 'unverified' | 'under_review' | 'verified' | 'disputed'

type CaseOption = {
  id: string
  title: string
}

type ClaimOption = {
  id: string
  title: string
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
}

export default function SourceEdit() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const [cases, setCases] = useState<CaseOption[]>([])
  const [claims, setClaims] = useState<ClaimOption[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    type: 'document' as SourceType,
    description: '',
    publicationDate: '',
    verificationStatus: 'unverified' as VerificationStatus,
    caseId: '',
    claimId: '',
    tags: '',
  })

  useEffect(() => {
    const fetchData = async () => {
      if (!id) {
        setLoading(false)
        return
      }

      try {
        const [
          { data: sourceData, error: sourceError },
          { data: caseData, error: caseError },
          { data: claimData, error: claimError },
        ] = await Promise.all([
          supabase.from('sources').select('*').eq('id', id).single(),
          supabase.from('cases').select('id, title').order('title', { ascending: true }),
          supabase.from('claims').select('id, title').order('title', { ascending: true }),
        ])

        if (sourceError) {
          console.error('Error fetching source:', sourceError)
          navigate('/sources')
          return
        }

        if (caseError) {
          console.error('Error fetching cases:', caseError)
        }

        if (claimError) {
          console.error('Error fetching claims:', claimError)
        }

        const source = sourceData as SupabaseSourceRow

        setCases((caseData as CaseOption[]) || [])
        setClaims((claimData as ClaimOption[]) || [])

        setFormData({
          title: source.title ?? '',
          type: (source.type as SourceType) ?? 'document',
          description: source.description ?? '',
          publicationDate: source.publication_date ?? '',
          verificationStatus: (source.verification_status as VerificationStatus) ?? 'unverified',
          caseId: source.case_id ?? '',
          claimId: source.claim_id ?? '',
          tags: Array.isArray(source.tags) ? source.tags.join(', ') : '',
        })
      } catch (error) {
        console.error('Error fetching source data:', error)
        navigate('/sources')
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [id, navigate])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!id) return
    setSaving(true)

    try {
      const payload = {
        title: formData.title.trim(),
        type: formData.type,
        description: formData.description.trim() || null,
        publication_date: formData.publicationDate || null,
        verification_status: formData.verificationStatus,
        case_id: formData.caseId || null,
        claim_id: formData.claimId || null,
        tags: formData.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
      }

      const { error } = await supabase
        .from('sources')
        .update(payload)
        .eq('id', id)

      if (error) {
        console.error('Error updating source:', error)
        alert('Failed to update source.')
        return
      }

      navigate(`/sources/${id}`)
    } catch (error) {
      console.error('Error updating source:', error)
      alert('Failed to update source.')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (!id) {
      navigate('/sources')
      return
    }

    navigate(`/sources/${id}`)
  }

  if (loading) {
    return <div className="text-gray-400">Loading source record...</div>
  }

  return (
    <div className="max-w-3xl">
      <div className="alien-panel mb-6 p-6">
        <p className="mb-2 text-sm uppercase tracking-[0.2em] text-cyan-400">
          Source Record Editor
        </p>
        <h1 className="mb-2 text-3xl">Edit Source</h1>
        <p className="text-gray-300">
          Update source metadata, linked case/claim, and verification status.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="alien-panel space-y-6 p-6">
        <div>
          <label htmlFor="title" className="alien-label">
            Title *
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            className="alien-input"
            placeholder="Enter source title"
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="type" className="alien-label">
              Source Type
            </label>
            <select
              id="type"
              name="type"
              value={formData.type}
              onChange={handleChange}
              className="alien-select"
            >
              <option value="document">Document</option>
              <option value="interview">Interview</option>
              <option value="article">Article</option>
              <option value="report">Report</option>
              <option value="testimony">Testimony</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label htmlFor="verificationStatus" className="alien-label">
              Verification Status
            </label>
            <select
              id="verificationStatus"
              name="verificationStatus"
              value={formData.verificationStatus}
              onChange={handleChange}
              className="alien-select"
            >
              <option value="unverified">Unverified</option>
              <option value="under_review">Under Review</option>
              <option value="verified">Verified</option>
              <option value="disputed">Disputed</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="description" className="alien-label">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={6}
            className="alien-textarea"
            placeholder="Detailed description of the source"
          />
        </div>

        <div>
          <label htmlFor="publicationDate" className="alien-label">
            Publication Date
          </label>
          <input
            type="date"
            id="publicationDate"
            name="publicationDate"
            value={formData.publicationDate}
            onChange={handleChange}
            className="alien-input"
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="caseId" className="alien-label">
              Linked Case
            </label>
            <select
              id="caseId"
              name="caseId"
              value={formData.caseId}
              onChange={handleChange}
              className="alien-select"
            >
              <option value="">Select a case (optional)</option>
              {cases.map((caseItem) => (
                <option key={caseItem.id} value={caseItem.id}>
                  {caseItem.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="claimId" className="alien-label">
              Linked Claim
            </label>
            <select
              id="claimId"
              name="claimId"
              value={formData.claimId}
              onChange={handleChange}
              className="alien-select"
            >
              <option value="">Select a claim (optional)</option>
              {claims.map((claimItem) => (
                <option key={claimItem.id} value={claimItem.id}>
                  {claimItem.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="tags" className="alien-label">
            Tags (comma-separated)
          </label>
          <input
            type="text"
            id="tags"
            name="tags"
            value={formData.tags}
            onChange={handleChange}
            className="alien-input"
            placeholder="document, archive, testimony"
          />
        </div>

        <div className="flex flex-wrap gap-4 pt-2">
          <button type="submit" className="alien-button-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="alien-button-secondary"
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  )
}