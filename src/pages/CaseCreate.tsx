import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type CaseStatus = 'active' | 'closed' | 'archived'

export default function CaseCreate() {
  const navigate = useNavigate()

  const [formData, setFormData] = useState({
    title: '',
    summary: '',
    description: '',
    status: 'active' as CaseStatus,
    dateOfIncident: '',
    tags: '',
  })

  const [saving, setSaving] = useState(false)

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
        status: formData.status,
        incident_date: formData.dateOfIncident || null,
        tags: formData.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
      }

      const { error } = await supabase.from('cases').insert([payload])

      if (error) {
        console.error('Error creating case:', error)
        alert('Failed to create case.')
        return
      }

      navigate('/cases')
    } catch (error) {
      console.error('Error creating case:', error)
      alert('Failed to create case.')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    navigate('/cases')
  }

  return (
    <div className="max-w-3xl">
      <div className="alien-panel mb-6 p-6">
        <p className="mb-2 text-sm uppercase tracking-[0.2em] text-cyan-400">
          Case File Initialization
        </p>
        <h1 className="mb-2 text-3xl">Create New Case</h1>
        <p className="text-gray-300">
          Register a new anomaly, incident, encounter, or investigative case file.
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
            {saving ? 'Initializing...' : 'Initialize Case'}
          </button>
          <button
            type="button"
            onClick={handleCancel}
            className="alien-button-secondary"
            disabled={saving}
          >
            Abort
          </button>
        </div>
      </form>
    </div>
  )
}