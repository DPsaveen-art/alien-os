import Dexie from 'dexie'
import type { Table } from 'dexie'
import type { Case, Claim, Source, EvidenceItem, Person, Note, Relationship } from '../types'

export class ResearchDatabase extends Dexie {
  cases!: Table<Case>
  claims!: Table<Claim>
  sources!: Table<Source>
  evidenceItems!: Table<EvidenceItem>
  people!: Table<Person>
  notes!: Table<Note>
  relationships!: Table<Relationship>

  constructor() {
    super('ResearchDatabase')
    
    this.version(1).stores({
      cases: '++id, title, status, dateOfIncident, tags, createdAt, updatedAt',
      claims: '++id, title, claimType, caseId, tags, createdAt, updatedAt',
      sources: '++id, title, type, verificationStatus, tags, createdAt, updatedAt',
      evidenceItems: '++id, title, type, caseId, tags, createdAt, updatedAt',
      people: '++id, name, role, tags, createdAt, updatedAt',
      notes: '++id, title, type, tags, createdAt, updatedAt',
      relationships: '++id, fromEntityId, fromEntityType, toEntityId, toEntityType, relationshipType, createdAt, updatedAt'
    })

    this.version(2).stores({
      cases: '++id, title, status, dateOfIncident, tags, createdAt, updatedAt',
      claims: '++id, title, claimType, caseId, tags, createdAt, updatedAt',
      sources: '++id, title, type, verificationStatus, tags, createdAt, updatedAt',
      evidenceItems: '++id, title, type, caseId, claimId, tags, createdAt, updatedAt',
      people: '++id, name, role, tags, createdAt, updatedAt',
      notes: '++id, title, type, tags, createdAt, updatedAt',
      relationships: '++id, fromEntityId, fromEntityType, toEntityId, toEntityType, relationshipType, createdAt, updatedAt'
    })

    this.version(3).stores({
      cases: '++id, title, status, dateOfIncident, tags, createdAt, updatedAt',
      claims: '++id, title, claimType, caseId, tags, createdAt, updatedAt',
      sources: '++id, title, type, verificationStatus, caseId, claimId, tags, createdAt, updatedAt',
      evidenceItems: '++id, title, type, caseId, claimId, tags, createdAt, updatedAt',
      people: '++id, name, role, tags, createdAt, updatedAt',
      notes: '++id, title, type, tags, createdAt, updatedAt',
      relationships: '++id, fromEntityId, fromEntityType, toEntityId, toEntityType, relationshipType, createdAt, updatedAt'
    })
  }
}

export const db = new ResearchDatabase()
