export interface Case {
  id?: number
  title: string
  summary: string
  description: string
  status: 'active' | 'closed' | 'archived'
  dateOfIncident?: Date
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

export interface Claim {
  id?: number
  title: string
  summary: string
  description: string
  claimType: 'allegation' | 'statement' | 'accusation' | 'testimony'
  caseId?: number
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

export interface Source {
  id?: number
  title: string
  type: 'document' | 'website' | 'video' | 'audio' | 'interview' | 'report'
  description: string
  publicationDate?: Date
  verificationStatus: 'verified' | 'unverified' | 'disputed' | 'pending'
  caseId?: number
  claimId?: number
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

export interface EvidenceItem {
  id?: number
  title: string
  type: 'document' | 'photo' | 'video' | 'audio' | 'testimony' | 'physical' | 'radar' | 'other'
  description: string
  caseId?: number
  claimId?: number
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

export interface Person {
  id?: number
  name: string
  role: string
  biography: string
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

export interface Note {
  id?: number
  title: string
  content: string
  type: 'general' | 'interview' | 'analysis' | 'summary' | 'observation'
  tags: string[]
  createdAt: Date
  updatedAt: Date
}

export interface Relationship {
  id?: number
  fromEntityId: number
  fromEntityType: 'case' | 'claim' | 'source' | 'evidence' | 'person' | 'note'
  toEntityId: number
  toEntityType: 'case' | 'claim' | 'source' | 'evidence' | 'person' | 'note'
  relationshipType: 'related_to' | 'supports' | 'contradicts' | 'mentions' | 'references'
  createdAt: Date
  updatedAt: Date
}
