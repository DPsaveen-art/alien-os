import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type ClaimType = 'allegation' | 'statement' | 'accusation' | 'testimony'

type CaseOption = {
  id: string
  title: string
}

export default function ClaimCreate() {
  const navigate = useNavigate()
  const [cases, setCases] = useState<CaseOption[]>([])
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    summary: '',
    description: '',
    claimType: 'allegation' as ClaimType,
    caseId: '',
    tags: '',
  })

  useEffect(() => {
    const fetchCases = async () => {
      try {
        const { data, error } = await supabase
          .from('cases')
          .select('id, title')
          .order('title', { ascending: true })

        if (error) {
          console.error('Error fetching cases:', error)
          setCases([])
          return
        }

        setCases((data as CaseOption[]) || [])
      } catch (error) {
        console.error('Error fetching cases:', error)
        setCases([])
      }
    }

    fetchCases()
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
        summary: formData.summary.trim() || null,
        description: formData.description.trim() || null,
        claim_type: formData.claimType,
        case_id: formData.caseId || null,
        tags: formData.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
      }

      const { error } = await supabase.from('claims').insert([payload])

      if (error) {
        console.error('Error creating claim:', error)
        alert('Failed to create claim.')
        return
      }

      navigate('/claims')
    } catch (error) {
      console.error('Error creating claim:', error)
      alert('Failed to create claim.')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    navigate('/claims')
  }

  return (
    <div className="max-w-3xl">
      <div className="alien-panel mb-6 p-6">
        <p className="mb-2 text-sm uppercase tracking-[0.2em] text-cyan-400">
          Claim Record Initialization
        </p>
        <h1 className="mb-2 text-3xl">Create New Claim</h1>
        <p className="text-gray-300">
          Register a new anomalous statement, testimony, allegation, or report.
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
            placeholder="Enter claim title"
          />
        </div>

        <div>
          <label htmlFor="summary" className="alien-label">
            Summary
          </label>
          <textarea
            id="summary"
            name="summary"
            value={formData.summary}
            onChange={handleChange}
            rows={3}
            className="alien-textarea"
            placeholder="Brief summary of the claim"
          />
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
            placeholder="Detailed description of the claim"
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="claimType" className="alien-label">
              Claim Type
            </label>
            <select
              id="claimType"
              name="claimType"
              value={formData.claimType}
              onChange={handleChange}
              className="alien-select"
            >
              <option value="allegation">Allegation</option>
              <option value="statement">Statement</option>
              <option value="accusation">Accusation</option>
              <option value="testimony">Testimony</option>
            </select>
          </div>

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
            placeholder="witness, radar, testimony"
          />
        </div>

        <div className="flex flex-wrap gap-4 pt-2">
          <button type="submit" className="alien-button-primary" disabled={saving}>
            {saving ? 'Creating...' : 'Create Claim'}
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