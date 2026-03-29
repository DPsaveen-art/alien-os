import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../db/database'

interface SearchResult {
  id: number
  title: string
  type: 'case' | 'claim' | 'source' | 'evidence'
  summary?: string
  description?: string
  tags: string[]
  status?: string
  claimType?: string
  sourceType?: string
  verificationStatus?: string
  createdAt: string
}

export default function Search() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      return
    }

    const performSearch = async () => {
      setLoading(true)
      try {
        const [cases, claims, sources, evidenceItems] = await Promise.all([
          db.cases.toArray(),
          db.claims.toArray(),
          db.sources.toArray(),
          db.evidenceItems.toArray()
        ])

        const searchLower = query.toLowerCase()
        const allResults: SearchResult[] = []

        // Search Cases
        cases.forEach(item => {
          const matches = 
            item.title.toLowerCase().includes(searchLower) ||
            (item.summary && item.summary.toLowerCase().includes(searchLower)) ||
            (item.description && item.description.toLowerCase().includes(searchLower)) ||
            item.tags.some(tag => tag.toLowerCase().includes(searchLower))

          if (matches) {
            allResults.push({
              id: item.id!,
              title: item.title,
              type: 'case',
              summary: item.summary,
              description: item.description,
              tags: item.tags,
              status: item.status,
              createdAt: item.createdAt.toISOString()
            })
          }
        })

        // Search Claims
        claims.forEach(item => {
          const matches = 
            item.title.toLowerCase().includes(searchLower) ||
            (item.summary && item.summary.toLowerCase().includes(searchLower)) ||
            (item.description && item.description.toLowerCase().includes(searchLower)) ||
            item.tags.some(tag => tag.toLowerCase().includes(searchLower))

          if (matches) {
            allResults.push({
              id: item.id!,
              title: item.title,
              type: 'claim',
              summary: item.summary,
              description: item.description,
              tags: item.tags,
              claimType: item.claimType,
              createdAt: item.createdAt.toISOString()
            })
          }
        })

        // Search Sources
        sources.forEach(item => {
          const matches = 
            item.title.toLowerCase().includes(searchLower) ||
            item.description.toLowerCase().includes(searchLower) ||
            item.tags.some(tag => tag.toLowerCase().includes(searchLower))

          if (matches) {
            allResults.push({
              id: item.id!,
              title: item.title,
              type: 'source',
              description: item.description,
              tags: item.tags,
              sourceType: item.type,
              verificationStatus: item.verificationStatus,
              createdAt: item.createdAt.toISOString()
            })
          }
        })

        // Search Evidence
        evidenceItems.forEach(item => {
          const matches = 
            item.title.toLowerCase().includes(searchLower) ||
            (item.description && item.description.toLowerCase().includes(searchLower)) ||
            item.tags.some(tag => tag.toLowerCase().includes(searchLower))

          if (matches) {
            allResults.push({
              id: item.id!,
              title: item.title,
              type: 'evidence',
              description: item.description,
              tags: item.tags,
              sourceType: item.type,
              createdAt: item.createdAt.toISOString()
            })
          }
        })

        // Sort by relevance (title matches first) then by date
        allResults.sort((a, b) => {
          const aTitleMatch = a.title.toLowerCase().includes(searchLower)
          const bTitleMatch = b.title.toLowerCase().includes(searchLower)
          
          if (aTitleMatch && !bTitleMatch) return -1
          if (!aTitleMatch && bTitleMatch) return 1
          
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        })

        setResults(allResults)
      } catch (error) {
        console.error('Search error:', error)
      } finally {
        setLoading(false)
      }
    }

    const debounceTimer = setTimeout(performSearch, 300)
    return () => clearTimeout(debounceTimer)
  }, [query])

  const groupedResults = results.reduce((acc, result) => {
    if (!acc[result.type]) {
      acc[result.type] = []
    }
    acc[result.type].push(result)
    return acc
  }, {} as Record<string, SearchResult[]>)

  const getEntityLabel = (type: string) => {
    switch (type) {
      case 'case': return 'CASES'
      case 'claim': return 'CLAIMS'
      case 'source': return 'SOURCES'
      case 'evidence': return 'EVIDENCE'
      default: return type.toUpperCase()
    }
  }

  const getDetailPath = (type: string, id: number) => {
    switch (type) {
      case 'case': return `/cases/${id}`
      case 'claim': return `/claims/${id}`
      case 'source': return `/sources/${id}`
      case 'evidence': return `/evidence/${id}`
      default: return '/'
    }
  }

  const getSecondaryField = (result: SearchResult) => {
    switch (result.type) {
      case 'case':
        return result.status ? `Status: ${result.status}` : ''
      case 'claim':
        return result.claimType ? `Type: ${result.claimType}` : ''
      case 'source':
        return result.verificationStatus ? `Status: ${result.verificationStatus}` : ''
      case 'evidence':
        return result.sourceType ? `Type: ${result.sourceType}` : ''
      default:
        return ''
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-green-400 mb-2">GLOBAL SEARCH</h1>
        <p className="text-gray-400">Search across cases, claims, sources, and evidence.</p>
      </div>

      <div className="alien-panel p-6 mb-6">
        <div className="relative">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles, summaries, descriptions, and tags..."
            className="alien-input w-full text-lg"
            autoFocus
          />
          {loading && (
            <div className="absolute right-3 top-3 text-gray-400">
              Searching...
            </div>
          )}
        </div>
      </div>

      {!query.trim() ? (
        <div className="alien-panel p-6 text-center">
          <p className="text-gray-400">Enter a search query to find research data.</p>
        </div>
      ) : results.length === 0 ? (
        <div className="alien-panel p-6 text-center">
          <p className="text-gray-400">No results found for "{query}"</p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedResults).map(([type, items]) => (
            <div key={type} className="alien-panel p-6">
              <h2 className="text-xl font-semibold text-green-400 mb-4">
                {getEntityLabel(type)} ({items.length})
              </h2>
              <div className="space-y-3">
                {items.map((result) => (
                  <div key={`${type}-${result.id}`} className="flex items-center justify-between p-3 bg-gray-800/30 rounded-lg">
                    <div className="flex-1">
                      <Link
                        to={getDetailPath(result.type, result.id)}
                        className="alien-link text-lg font-medium"
                      >
                        {result.title}
                      </Link>
                      <div className="mt-1 text-sm text-gray-400">
                        {getSecondaryField(result)}
                      </div>
                      {result.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {result.tags.slice(0, 3).map((tag, index) => (
                            <span
                              key={index}
                              className="alien-badge-info text-xs"
                            >
                              {tag}
                            </span>
                          ))}
                          {result.tags.length > 3 && (
                            <span className="text-xs text-gray-500">
                              +{result.tags.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 ml-4">
                      {new Date(result.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
