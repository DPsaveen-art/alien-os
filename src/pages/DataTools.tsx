import { useState } from 'react'
import { db } from '../db/database'
import type { Case, Claim, Source, EvidenceItem, Person, Note, Relationship } from '../types'

interface ExportData {
  appVersion: string
  exportedAt: string
  data: {
    cases: Case[]
    claims: Claim[]
    sources: Source[]
    evidenceItems: EvidenceItem[]
    people: Person[]
    notes: Note[]
    relationships: Relationship[]
  }
}

export default function DataTools() {
  const [importStatus, setImportStatus] = useState<string>('')
  const [exportStatus, setExportStatus] = useState<string>('')

  const exportAllData = async () => {
    try {
      setExportStatus('Exporting data...')
      
      const [cases, claims, sources, evidenceItems, people, notes, relationships] = await Promise.all([
        db.cases.toArray(),
        db.claims.toArray(),
        db.sources.toArray(),
        db.evidenceItems.toArray(),
        db.people.toArray(),
        db.notes.toArray(),
        db.relationships.toArray()
      ])

      const exportData: ExportData = {
        appVersion: '1.0',
        exportedAt: new Date().toISOString(),
        data: {
          cases,
          claims,
          sources,
          evidenceItems,
          people,
          notes,
          relationships
        }
      }

      const dataStr = JSON.stringify(exportData, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const url = URL.createObjectURL(dataBlob)
      
      const link = document.createElement('a')
      link.href = url
      link.download = `alien-os-export-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      setExportStatus('Export completed successfully!')
      setTimeout(() => setExportStatus(''), 3000)
    } catch (error) {
      console.error('Export error:', error)
      setExportStatus('Export failed. Check console for details.')
      setTimeout(() => setExportStatus(''), 5000)
    }
  }

  const importAllData = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      setImportStatus('Importing data...')
      
      const text = await file.text()
      const importData: ExportData = JSON.parse(text)

      // Basic validation
      if (!importData.data || typeof importData.data !== 'object') {
        throw new Error('Invalid file structure')
      }

      // Clear all existing data
      await Promise.all([
        db.cases.clear(),
        db.claims.clear(),
        db.sources.clear(),
        db.evidenceItems.clear(),
        db.people.clear(),
        db.notes.clear(),
        db.relationships.clear()
      ])

      // Import all data preserving original IDs
      await Promise.all([
        db.cases.bulkAdd(importData.data.cases || []),
        db.claims.bulkAdd(importData.data.claims || []),
        db.sources.bulkAdd(importData.data.sources || []),
        db.evidenceItems.bulkAdd(importData.data.evidenceItems || []),
        db.people.bulkAdd(importData.data.people || []),
        db.notes.bulkAdd(importData.data.notes || []),
        db.relationships.bulkAdd(importData.data.relationships || [])
      ])

      setImportStatus('Import completed successfully!')
      setTimeout(() => setImportStatus(''), 3000)
    } catch (error) {
      console.error('Import error:', error)
      setImportStatus('Import failed. Check console for details.')
      setTimeout(() => setImportStatus(''), 5000)
    }

    // Reset file input
    event.target.value = ''
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-green-400 mb-2">DATA TOOLS</h1>
        <p className="text-gray-400">Import and export research data for backup and migration.</p>
      </div>

      <div className="space-y-6">
        {/* Export Section */}
        <div className="alien-panel p-6">
          <h2 className="text-xl font-semibold text-green-400 mb-4">EXPORT DATA</h2>
          <p className="text-gray-300 mb-4">
            Download all research data as a single JSON file for backup or migration.
          </p>
          <div className="mb-4">
            <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-2">Included Entities:</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-gray-200">
              <div>• Cases</div>
              <div>• Claims</div>
              <div>• Sources</div>
              <div>• Evidence Items</div>
              <div>• People</div>
              <div>• Notes</div>
              <div>• Relationships</div>
            </div>
          </div>
          <button
            onClick={exportAllData}
            className="alien-button-primary"
          >
            Export All Data
          </button>
          {exportStatus && (
            <div className={`mt-3 text-sm ${
              exportStatus.includes('success') ? 'text-green-400' : 'text-red-400'
            }`}>
              {exportStatus}
            </div>
          )}
        </div>

        {/* Import Section */}
        <div className="alien-panel p-6">
          <h2 className="text-xl font-semibold text-green-400 mb-4">IMPORT DATA</h2>
          <div className="mb-4">
            <div className="bg-red-900/20 border border-red-800/50 rounded-lg p-4 mb-4">
              <h3 className="text-sm font-medium text-red-400 uppercase tracking-wider mb-2">⚠️ WARNING</h3>
              <p className="text-red-300 text-sm">
                Import will <strong>replace all existing local data</strong> with the imported data. 
                This action cannot be undone. Consider exporting your current data first.
              </p>
            </div>
            <p className="text-gray-300 mb-4">
              Select a JSON file previously exported from Alien OS to restore all research data.
            </p>
            <label className="alien-button-secondary inline-block cursor-pointer">
              Select JSON File
              <input
                type="file"
                accept=".json"
                onChange={importAllData}
                className="hidden"
              />
            </label>
          </div>
          {importStatus && (
            <div className={`text-sm ${
              importStatus.includes('success') ? 'text-green-400' : 'text-red-400'
            }`}>
              {importStatus}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
