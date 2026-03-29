/**
 * Database Interface - Centralized abstraction layer
 * 
 * This file provides a centralized interface for database operations.
 * Currently implemented with IndexedDB/Dexie, but designed to be
 * easily swappable with Supabase implementation in the future.
 */

import { db } from './database'
import type { Case, Claim, Source, EvidenceItem, Person, Note, Relationship } from '../types'

// Entity type definitions for the interface
export interface DatabaseEntity {
  id?: number | string
  createdAt: Date
  updatedAt: Date
}

// Abstract database operations interface
export interface IDatabaseOperations {
  // Cases
  getAllCases(): Promise<Case[]>
  getCase(id: number): Promise<Case | undefined>
  createCase(caseData: Omit<Case, 'id'>): Promise<number>
  updateCase(id: number, caseData: Partial<Case>): Promise<void>
  deleteCase(id: number): Promise<void>
  
  // Claims
  getAllClaims(): Promise<Claim[]>
  getClaim(id: number): Promise<Claim | undefined>
  createClaim(claimData: Omit<Claim, 'id'>): Promise<number>
  updateClaim(id: number, claimData: Partial<Claim>): Promise<void>
  deleteClaim(id: number): Promise<void>
  
  // Sources
  getAllSources(): Promise<Source[]>
  getSource(id: number): Promise<Source | undefined>
  createSource(sourceData: Omit<Source, 'id'>): Promise<number>
  updateSource(id: number, sourceData: Partial<Source>): Promise<void>
  deleteSource(id: number): Promise<void>
  
  // Evidence Items
  getAllEvidence(): Promise<EvidenceItem[]>
  getEvidence(id: number): Promise<EvidenceItem | undefined>
  createEvidence(evidenceData: Omit<EvidenceItem, 'id'>): Promise<number>
  updateEvidence(id: number, evidenceData: Partial<EvidenceItem>): Promise<void>
  deleteEvidence(id: number): Promise<void>
  
  // People
  getAllPeople(): Promise<Person[]>
  getPerson(id: number): Promise<Person | undefined>
  createPerson(personData: Omit<Person, 'id'>): Promise<number>
  updatePerson(id: number, personData: Partial<Person>): Promise<void>
  deletePerson(id: number): Promise<void>
  
  // Notes
  getAllNotes(): Promise<Note[]>
  getNote(id: number): Promise<Note | undefined>
  createNote(noteData: Omit<Note, 'id'>): Promise<number>
  updateNote(id: number, noteData: Partial<Note>): Promise<void>
  deleteNote(id: number): Promise<void>
  
  // Relationships
  getAllRelationships(): Promise<Relationship[]>
  getRelationship(id: number): Promise<Relationship | undefined>
  createRelationship(relationshipData: Omit<Relationship, 'id'>): Promise<number>
  updateRelationship(id: number, relationshipData: Partial<Relationship>): Promise<void>
  deleteRelationship(id: number): Promise<void>
  
  // Bulk operations for export/import
  exportAllData(): Promise<{
    cases: Case[]
    claims: Claim[]
    sources: Source[]
    evidenceItems: EvidenceItem[]
    people: Person[]
    notes: Note[]
    relationships: Relationship[]
  }>
  
  importAllData(data: {
    cases: Case[]
    claims: Claim[]
    sources: Source[]
    evidenceItems: EvidenceItem[]
    people: Person[]
    notes: Note[]
    relationships: Relationship[]
  }): Promise<void>
}

// Current IndexedDB implementation
export class IndexedDBOperations implements IDatabaseOperations {
  // Cases
  async getAllCases(): Promise<Case[]> {
    return db.cases.orderBy('createdAt').reverse().toArray()
  }
  
  async getCase(id: number): Promise<Case | undefined> {
    return db.cases.get(id)
  }
  
  async createCase(caseData: Omit<Case, 'id'>): Promise<number> {
    return db.cases.add(caseData)
  }
  
  async updateCase(id: number, caseData: Partial<Case>): Promise<void> {
    await db.cases.update(id, caseData)
  }
  
  async deleteCase(id: number): Promise<void> {
    await db.cases.delete(id)
  }
  
  // Claims
  async getAllClaims(): Promise<Claim[]> {
    return db.claims.orderBy('createdAt').reverse().toArray()
  }
  
  async getClaim(id: number): Promise<Claim | undefined> {
    return db.claims.get(id)
  }
  
  async createClaim(claimData: Omit<Claim, 'id'>): Promise<number> {
    return db.claims.add(claimData)
  }
  
  async updateClaim(id: number, claimData: Partial<Claim>): Promise<void> {
    await db.claims.update(id, claimData)
  }
  
  async deleteClaim(id: number): Promise<void> {
    await db.claims.delete(id)
  }
  
  // Sources
  async getAllSources(): Promise<Source[]> {
    return db.sources.orderBy('createdAt').reverse().toArray()
  }
  
  async getSource(id: number): Promise<Source | undefined> {
    return db.sources.get(id)
  }
  
  async createSource(sourceData: Omit<Source, 'id'>): Promise<number> {
    return db.sources.add(sourceData)
  }
  
  async updateSource(id: number, sourceData: Partial<Source>): Promise<void> {
    await db.sources.update(id, sourceData)
  }
  
  async deleteSource(id: number): Promise<void> {
    await db.sources.delete(id)
  }
  
  // Evidence Items
  async getAllEvidence(): Promise<EvidenceItem[]> {
    return db.evidenceItems.orderBy('createdAt').reverse().toArray()
  }
  
  async getEvidence(id: number): Promise<EvidenceItem | undefined> {
    return db.evidenceItems.get(id)
  }
  
  async createEvidence(evidenceData: Omit<EvidenceItem, 'id'>): Promise<number> {
    return db.evidenceItems.add(evidenceData)
  }
  
  async updateEvidence(id: number, evidenceData: Partial<EvidenceItem>): Promise<void> {
    await db.evidenceItems.update(id, evidenceData)
  }
  
  async deleteEvidence(id: number): Promise<void> {
    await db.evidenceItems.delete(id)
  }
  
  // People
  async getAllPeople(): Promise<Person[]> {
    return db.people.orderBy('createdAt').reverse().toArray()
  }
  
  async getPerson(id: number): Promise<Person | undefined> {
    return db.people.get(id)
  }
  
  async createPerson(personData: Omit<Person, 'id'>): Promise<number> {
    return db.people.add(personData)
  }
  
  async updatePerson(id: number, personData: Partial<Person>): Promise<void> {
    await db.people.update(id, personData)
  }
  
  async deletePerson(id: number): Promise<void> {
    await db.people.delete(id)
  }
  
  // Notes
  async getAllNotes(): Promise<Note[]> {
    return db.notes.orderBy('createdAt').reverse().toArray()
  }
  
  async getNote(id: number): Promise<Note | undefined> {
    return db.notes.get(id)
  }
  
  async createNote(noteData: Omit<Note, 'id'>): Promise<number> {
    return db.notes.add(noteData)
  }
  
  async updateNote(id: number, noteData: Partial<Note>): Promise<void> {
    await db.notes.update(id, noteData)
  }
  
  async deleteNote(id: number): Promise<void> {
    await db.notes.delete(id)
  }
  
  // Relationships
  async getAllRelationships(): Promise<Relationship[]> {
    return db.relationships.orderBy('createdAt').reverse().toArray()
  }
  
  async getRelationship(id: number): Promise<Relationship | undefined> {
    return db.relationships.get(id)
  }
  
  async createRelationship(relationshipData: Omit<Relationship, 'id'>): Promise<number> {
    return db.relationships.add(relationshipData)
  }
  
  async updateRelationship(id: number, relationshipData: Partial<Relationship>): Promise<void> {
    await db.relationships.update(id, relationshipData)
  }
  
  async deleteRelationship(id: number): Promise<void> {
    await db.relationships.delete(id)
  }
  
  // Bulk operations
  async exportAllData() {
    const [cases, claims, sources, evidenceItems, people, notes, relationships] = await Promise.all([
      db.cases.toArray(),
      db.claims.toArray(),
      db.sources.toArray(),
      db.evidenceItems.toArray(),
      db.people.toArray(),
      db.notes.toArray(),
      db.relationships.toArray()
    ])
    
    return {
      cases,
      claims,
      sources,
      evidenceItems,
      people,
      notes,
      relationships
    }
  }
  
  async importAllData(data: {
    cases: Case[]
    claims: Claim[]
    sources: Source[]
    evidenceItems: EvidenceItem[]
    people: Person[]
    notes: Note[]
    relationships: Relationship[]
  }) {
    // Clear existing data
    await Promise.all([
      db.cases.clear(),
      db.claims.clear(),
      db.sources.clear(),
      db.evidenceItems.clear(),
      db.people.clear(),
      db.notes.clear(),
      db.relationships.clear()
    ])
    
    // Import new data
    await Promise.all([
      db.cases.bulkAdd(data.cases || []),
      db.claims.bulkAdd(data.claims || []),
      db.sources.bulkAdd(data.sources || []),
      db.evidenceItems.bulkAdd(data.evidenceItems || []),
      db.people.bulkAdd(data.people || []),
      db.notes.bulkAdd(data.notes || []),
      db.relationships.bulkAdd(data.relationships || [])
    ])
  }
}

// Database provider - switch implementation here for migration
export class DatabaseProvider {
  private static instance: IDatabaseOperations
  
  static getInstance(): IDatabaseOperations {
    if (!this.instance) {
      // TODO: Switch to SupabaseOperations when ready
      this.instance = new IndexedDBOperations()
    }
    return this.instance
  }
  
  // For future migration testing
  static setImplementation(implementation: IDatabaseOperations) {
    this.instance = implementation
  }
}

// Export the database operations for use throughout the app
export const dbOperations = DatabaseProvider.getInstance()

// Migration notes for future Supabase implementation:
/*
1. Create SupabaseOperations class implementing IDatabaseOperations
2. Replace UUID generation and ID handling
3. Update date handling for PostgreSQL
4. Handle array fields (tags) properly
5. Implement error handling for network operations
6. Add authentication/authorization if needed
7. Consider real-time subscriptions for live updates
*/
