import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type EvidenceType = 'photo' | 'video' | 'document' | 'radar' | 'testimony' | 'physical' | 'other'

type CaseOption = {
  id: string
  title: string
}

type ClaimOption = {
  id: string
  title: string
}

export default function EvidenceCreate() {
  const navigate = useNavigate()

  const [cases, setCases] = useState<CaseOption[]>([])
  const [claims, setClaims] = useState<ClaimOption[]>([])
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    type: 'document' as EvidenceType,
    description: '',
    caseId: '',
    claimId: '',
    tags: '',
  })

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        const [{ data: caseData }, { data: claimData }] = await Promise.all([
          supabase.from('cases').select('id, title').order('title', { ascending: true }),
          supabase.from('claims').select('id, title').order('title', { ascending: true }),
        ])

        setCases((caseData as CaseOption[]) || [])
        setClaims((claimData as ClaimOption[]) || [])
      } catch (error) {
        console.error('Error fetching evidence form options:', error)
        setCases([])
        setClaims([])
      }
    }

    fetchOptions()
  }, [])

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
    setSaving(true)

    try {
      const payload = {
        title: formData.title.trim(),
        type: formData.type,
        description: formData.description.trim() || null,
        case_id: formData.caseId || null,
        claim_id: formData.claimId || null,
        tags: formData.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
      }

      const { error } = await supabase.from('evidence_items').insert([payload])

      if (error) {
        console.error('Error creating evidence:', error)
        alert('Failed to create evidence.')
        return
      }

      navigate('/evidence')
    } catch (error) {
      console.error('Error creating evidence:', error)
      alert('Failed to create evidence.')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    navigate('/evidence')
  }

  return (
    <div className="max-w-3xl">
      <div className="alien-panel mb-6 p-6">
        <p className="mb-2 text-sm uppercase tracking-[0.2em] text-cyan-400">
          Evidence Record Initialization
        </p>
        <h1 className="mb-2 text-3xl">Create New Evidence</h1>
        <p className="text-gray-300">
          Register a new piece of evidence and link it to a case or claim.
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
            placeholder="Enter evidence title"
          />
        </div>

        <div>
          <label htmlFor="type" className="alien-label">
            Evidence Type
          </label>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleChange}
            className="alien-select"
          >
            <option value="photo">Photo</option>
            <option value="video">Video</option>
            <option value="document">Document</option>
            <option value="radar">Radar</option>
            <option value="testimony">Testimony</option>
            <option value="physical">Physical</option>
            <option value="other">Other</option>
          </select>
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
            placeholder="Detailed description of the evidence"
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
            placeholder="photo, archive, radar"
          />
        </div>

        <div className="flex flex-wrap gap-4 pt-2">
          <button type="submit" className="alien-button-primary" disabled={saving}>
            {saving ? 'Creating...' : 'Create Evidence'}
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