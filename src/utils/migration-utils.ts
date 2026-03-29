/**
 * Migration Utilities
 * 
 * Helper functions for preparing and executing migration from IndexedDB to Supabase
 */

// Field name mapping for migration
export const FIELD_MAPPINGS = {
  // Cases
  cases: {
    dateOfIncident: 'date_of_incident',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  },
  // Claims
  claims: {
    claimType: 'claim_type',
    caseId: 'case_id',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  },
  // Sources
  sources: {
    publicationDate: 'publication_date',
    verificationStatus: 'verification_status',
    caseId: 'case_id',
    claimId: 'claim_id',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  },
  // Evidence Items
  evidence_items: {
    caseId: 'case_id',
    claimId: 'claim_id',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  },
  // People
  people: {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  },
  // Notes
  notes: {
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  },
  // Relationships
  relationships: {
    fromEntityId: 'from_entity_id',
    fromEntityType: 'from_entity_type',
    toEntityId: 'to_entity_id',
    toEntityType: 'to_entity_type',
    relationshipType: 'relationship_type',
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
}

// Entity type mappings
export const ENTITY_TYPE_MAPPINGS = {
  case: 'cases',
  claim: 'claims',
  source: 'sources',
  evidence: 'evidence_items',
  evidenceItem: 'evidence_items',
  person: 'people',
  note: 'notes',
  relationship: 'relationships'
}

// Valid enum values for validation
export const VALID_ENUM_VALUES = {
  cases: {
    status: ['active', 'closed', 'pending']
  },
  claims: {
    claim_type: ['sighting', 'abduction', 'encounter', 'evidence', 'testimony']
  },
  sources: {
    type: ['document', 'website', 'video', 'audio', 'interview', 'report'],
    verification_status: ['verified', 'unverified', 'pending', 'disputed']
  },
  evidence_items: {
    type: ['photo', 'video', 'document', 'radar', 'testimony', 'physical', 'other']
  },
  notes: {
    type: ['observation', 'analysis', 'meeting', 'reference']
  },
  relationships: {
    from_entity_type: ['case', 'claim', 'source', 'evidence_item', 'person', 'note'],
    to_entity_type: ['case', 'claim', 'source', 'evidence_item', 'person', 'note']
  }
}

// Date transformation utilities
export const DateUtils = {
  /**
   * Convert Date object or ISO string to PostgreSQL date format
   */
  toPostgresDate(dateInput: Date | string | undefined): string | null {
    if (!dateInput) return null
    
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
    if (isNaN(date.getTime())) return null
    
    return date.toISOString().split('T')[0] // YYYY-MM-DD format
  },
  
  /**
   * Convert Date object or ISO string to PostgreSQL timestamp format
   */
  toPostgresTimestamp(dateInput: Date | string | undefined): string | null {
    if (!dateInput) return null
    
    const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput
    if (isNaN(date.getTime())) return null
    
    return date.toISOString() // ISO 8601 format
  },
  
  /**
   * Parse date from various formats
   */
  parseDate(dateInput: any): Date | null {
    if (!dateInput) return null
    
    if (dateInput instanceof Date) return dateInput
    if (typeof dateInput === 'string') {
      const parsed = new Date(dateInput)
      return isNaN(parsed.getTime()) ? null : parsed
    }
    
    return null
  }
}

// Tag transformation utilities
export const TagUtils = {
  /**
   * Normalize tags to array format
   */
  normalizeTags(tags: string[] | string | undefined): string[] {
    if (!tags) return []
    
    if (Array.isArray(tags)) {
      return tags.filter(tag => typeof tag === 'string' && tag.trim().length > 0)
    }
    
    if (typeof tags === 'string') {
      return tags.split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0)
    }
    
    return []
  },
  
  /**
   * Convert tags array to PostgreSQL array format
   */
  toPostgresArray(tags: string[]): string {
    const cleanTags = tags.filter(tag => tag && tag.trim().length > 0)
    return `{${cleanTags.map(tag => `"${tag.replace(/"/g, '\\"')}"`).join(',')}}`
  }
}

// Validation utilities
export const ValidationUtils = {
  /**
   * Validate enum values against constraints
   */
  validateEnum(entityType: string, fieldName: string, value: string): boolean {
    const validValues = VALID_ENUM_VALUES[entityType as keyof typeof VALID_ENUM_VALUES]
    if (!validValues) return true
    
    const fieldValues = validValues[fieldName as keyof typeof validValues]
    if (!fieldValues || !Array.isArray(fieldValues)) return true
    
    return (fieldValues as string[]).includes(value)
  },
  
  /**
   * Validate required fields
   */
  validateRequired(entityType: string, data: any): string[] {
    const errors: string[] = []
    
    // Define required fields per entity type
    const requiredFields: Record<string, string[]> = {
      cases: ['title', 'status'],
      claims: ['title', 'claim_type'],
      sources: ['title', 'type', 'verification_status'],
      evidence_items: ['title', 'type'],
      people: ['name'],
      notes: ['title', 'type'],
      relationships: ['from_entity_id', 'from_entity_type', 'to_entity_id', 'to_entity_type', 'relationship_type']
    }
    
    const fields = requiredFields[entityType] || []
    
    for (const field of fields) {
      if (!data[field] || (typeof data[field] === 'string' && data[field].trim().length === 0)) {
        errors.push(`${field} is required`)
      }
    }
    
    return errors
  },
  
  /**
   * Validate foreign key references
   */
  validateForeignKeys(_entityType: string, data: any, existingEntities: any): string[] {
    const errors: string[] = []
    
    // Check case_id references
    if (data.case_id && existingEntities.cases) {
      const caseExists = existingEntities.cases.some((c: any) => c.id === data.case_id)
      if (!caseExists) errors.push('Invalid case_id reference')
    }
    
    // Check claim_id references
    if (data.claim_id && existingEntities.claims) {
      const claimExists = existingEntities.claims.some((c: any) => c.id === data.claim_id)
      if (!claimExists) errors.push('Invalid claim_id reference')
    }
    
    return errors
  }
}

// ID transformation utilities
export const IDUtils = {
  /**
   * Generate UUID for migration
   */
  generateUUID(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0
      const v = c === 'x' ? r : (r & 0x3 | 0x8)
      return v.toString(16)
    })
  },
  
  /**
   * Create ID mapping table for migration
   */
  createIdMapping(entities: any[]): Record<string, string> {
    const mapping: Record<string, string> = {}
    
    entities.forEach(entity => {
      if (entity.id) {
        mapping[entity.id.toString()] = this.generateUUID()
      }
    })
    
    return mapping
  }
}

// Field name transformation utilities
export const FieldUtils = {
  /**
   * Convert camelCase to snake_case
   */
  camelToSnake(str: string): string {
    return str.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)
  },
  
  /**
   * Transform field names according to mapping
   */
  transformFields(data: any, entityType: string): any {
    const mapping = FIELD_MAPPINGS[entityType as keyof typeof FIELD_MAPPINGS] || {}
    const transformed: any = {}
    
    // Copy all fields with potential transformations
    for (const [key, value] of Object.entries(data)) {
      const newKey = mapping[key as keyof typeof mapping] || key
      transformed[newKey] = value
    }
    
    return transformed
  }
}

// Entity transformation utilities
export const EntityUtils = {
  /**
   * Transform entity for PostgreSQL migration
   */
  transformEntity(entity: any, entityType: string, idMapping: Record<string, string>): any {
    // Transform field names
    let transformed = FieldUtils.transformFields(entity, entityType)
    
    // Transform dates
    if (transformed.date_of_incident) {
      transformed.date_of_incident = DateUtils.toPostgresDate(transformed.date_of_incident)
    }
    
    if (transformed.publication_date) {
      transformed.publication_date = DateUtils.toPostgresDate(transformed.publication_date)
    }
    
    if (transformed.created_at) {
      transformed.created_at = DateUtils.toPostgresTimestamp(transformed.created_at)
    }
    
    if (transformed.updated_at) {
      transformed.updated_at = DateUtils.toPostgresTimestamp(transformed.updated_at)
    }
    
    // Transform tags
    if (transformed.tags) {
      transformed.tags = TagUtils.normalizeTags(transformed.tags)
    }
    
    // Transform IDs
    if (idMapping[entity.id]) {
      transformed.id = idMapping[entity.id]
    }
    
    // Transform foreign keys
    if (transformed.case_id && idMapping[transformed.case_id]) {
      transformed.case_id = idMapping[transformed.case_id]
    }
    
    if (transformed.claim_id && idMapping[transformed.claim_id]) {
      transformed.claim_id = idMapping[transformed.claim_id]
    }
    
    return transformed
  },
  
  /**
   * Get entity dependencies for proper import order
   */
  getDependencyOrder(): string[] {
    return [
      'cases',      // No dependencies
      'people',     // No dependencies
      'notes',      // No dependencies
      'claims',     // Depends on cases
      'sources',    // Depends on cases, claims
      'evidence_items', // Depends on cases, claims
      'relationships' // Depends on all entities
    ]
  }
}

// Migration progress tracking
export interface MigrationProgress {
  step: string
  completed: boolean
  timestamp: Date
  details?: any
}

export class MigrationTracker {
  private progress: MigrationProgress[] = []
  
  addStep(step: string, details?: any) {
    this.progress.push({
      step,
      completed: false,
      timestamp: new Date(),
      details
    })
  }
  
  completeStep(step: string, details?: any) {
    const existing = this.progress.find(p => p.step === step)
    if (existing) {
      existing.completed = true
      existing.details = details
    }
  }
  
  getProgress(): MigrationProgress[] {
    return [...this.progress]
  }
  
  isCompleted(step: string): boolean {
    const progress = this.progress.find(p => p.step === step)
    return progress?.completed || false
  }
}

export const migrationTracker = new MigrationTracker()
