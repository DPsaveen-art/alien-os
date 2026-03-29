import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type CaseStatus = 'active' | 'closed' | 'archived'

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

export default function CaseEdit() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState({
    title: '',
    summary: '',
    description: '',
    status: 'active' as CaseStatus,
    dateOfIncident: '',
    tags: '',
  })

  useEffect(() => {
    const fetchCase = async () => {
      if (!id) {
        setLoading(false)
        return
      }

      try {
        const { data, error } = await supabase
          .from('cases')
          .select('*')
          .eq('id', id)
          .single()

        if (error) {
          console.error('Error fetching case:', error)
          navigate('/cases')
          return
        }

        const caseItem = data as SupabaseCaseRow

        setFormData({
          title: caseItem.title ?? '',
          summary: caseItem.summary ?? '',
          description: caseItem.description ?? '',
          status: (caseItem.status as CaseStatus) ?? 'active',
          dateOfIncident: caseItem.incident_date
            ? new Date(caseItem.incident_date).toISOString().split('T')[0]
            : '',
          tags: Array.isArray(caseItem.tags) ? caseItem.tags.join(', ') : '',
        })
      } catch (error) {
        console.error('Error fetching case:', error)
        navigate('/cases')
      } finally {
        setLoading(false)
      }
    }

    fetchCase()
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
        summary: formData.summary.trim() || null,
        description: formData.description.trim() || null,
        status: formData.status,
        incident_date: formData.dateOfIncident || null,
        tags: formData.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
      }

      const { error } = await supabase
        .from('cases')
        .update(payload)
        .eq('id', id)

      if (error) {
        console.error('Error updating case:', error)
        alert('Failed to update case.')
        return
      }

      navigate(`/cases/${id}`)
    } catch (error) {
      console.error('Error updating case:', error)
      alert('Failed to update case.')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (!id) {
      navigate('/cases')
      return
    }

    navigate(`/cases/${id}`)
  }

  if (loading) {
    return <div className="text-gray-400">Loading case file...</div>
  }

  return (
    <div className="max-w-3xl">
      <div className="alien-panel mb-6 p-6">
        <p className="mb-2 text-sm uppercase tracking-[0.2em] text-cyan-400">
          Case File Editor
        </p>
        <h1 className="mb-2 text-3xl">Edit Case</h1>
        <p className="text-gray-300">
          Update case designation, report details, classification status, and tags.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="alien-panel space-y-6 p-6">
        <div>
          <label htmlFor="title" className="alien-label">
            Case Designation *
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            required
            className="alien-input"
            placeholder="Enter case designation"
          />
        </div>

        <div>
          <label htmlFor="summary" className="alien-label">
            Executive Summary
          </label>
          <textarea
            id="summary"
            name="summary"
            value={formData.summary}
            onChange={handleChange}
            rows={3}
            className="alien-textarea"
            placeholder="Brief summary of the case"
          />
        </div>

        <div>
          <label htmlFor="description" className="alien-label">
            Detailed Report
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows={6}
            className="alien-textarea"
            placeholder="Comprehensive case description"
          />
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="status" className="alien-label">
              Classification Status
            </label>
            <select
              id="status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="alien-select"
            >
              <option value="active">Active</option>
              <option value="closed">Closed</option>
              <option value="archived">Archived</option>
            </select>
          </div>

          <div>
            <label htmlFor="dateOfIncident" className="alien-label">
              Incident Date
            </label>
            <input
              type="date"
              id="dateOfIncident"
              name="dateOfIncident"
              value={formData.dateOfIncident}
              onChange={handleChange}
              className="alien-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="tags" className="alien-label">
            Classification Tags
          </label>
          <input
            type="text"
            id="tags"
            name="tags"
            value={formData.tags}
            onChange={handleChange}
            className="alien-input"
            placeholder="anomaly, uap, classified"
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