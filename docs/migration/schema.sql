-- Alien OS Research Database Schema
-- PostgreSQL schema for Supabase migration

-- Enable UUID extension for primary keys
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Cases table - UFO incident reports and investigations
CREATE TABLE cases (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('active', 'closed', 'pending')),
    summary TEXT,
    description TEXT,
    date_of_incident DATE,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Claims table - Specific assertions and testimonies
CREATE TABLE claims (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    claim_type TEXT NOT NULL CHECK (claim_type IN ('sighting', 'abduction', 'encounter', 'evidence', 'testimony')),
    summary TEXT,
    description TEXT,
    case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sources table - Documents, interviews, reports, websites
CREATE TABLE sources (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('document', 'website', 'video', 'audio', 'interview', 'report')),
    description TEXT,
    publication_date DATE,
    verification_status TEXT NOT NULL CHECK (verification_status IN ('verified', 'unverified', 'pending', 'disputed')),
    case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
    claim_id UUID REFERENCES claims(id) ON DELETE SET NULL,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Evidence Items table - Photos, videos, physical evidence, radar data
CREATE TABLE evidence_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('photo', 'video', 'document', 'radar', 'testimony', 'physical', 'other')),
    description TEXT,
    case_id UUID REFERENCES cases(id) ON DELETE SET NULL,
    claim_id UUID REFERENCES claims(id) ON DELETE SET NULL,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- People table - Witnesses, investigators, officials
CREATE TABLE people (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    role TEXT,
    description TEXT,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Notes table - Research notes and observations
CREATE TABLE notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('observation', 'analysis', 'meeting', 'reference')),
    content TEXT,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Relationships table - Entity-to-entity connections
CREATE TABLE relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    from_entity_id UUID NOT NULL,
    from_entity_type TEXT NOT NULL CHECK (from_entity_type IN ('case', 'claim', 'source', 'evidence_item', 'person', 'note')),
    to_entity_id UUID NOT NULL,
    to_entity_type TEXT NOT NULL CHECK (to_entity_type IN ('case', 'claim', 'source', 'evidence_item', 'person', 'note')),
    relationship_type TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Prevent duplicate relationships and self-relationships
    UNIQUE(from_entity_id, from_entity_type, to_entity_id, to_entity_type, relationship_type),
    CHECK (from_entity_id != to_entity_id OR from_entity_type != to_entity_type)
);

-- Indexes for performance
CREATE INDEX idx_cases_status ON cases(status);
CREATE INDEX idx_cases_created_at ON cases(created_at DESC);
CREATE INDEX idx_claims_case_id ON claims(case_id);
CREATE INDEX idx_claims_claim_type ON claims(claim_type);
CREATE INDEX idx_sources_case_id ON sources(case_id);
CREATE INDEX idx_sources_claim_id ON sources(claim_id);
CREATE INDEX idx_sources_verification_status ON sources(verification_status);
CREATE INDEX idx_evidence_items_case_id ON evidence_items(case_id);
CREATE INDEX idx_evidence_items_claim_id ON evidence_items(claim_id);
CREATE INDEX idx_relationships_from_entity ON relationships(from_entity_id, from_entity_type);
CREATE INDEX idx_relationships_to_entity ON relationships(to_entity_id, to_entity_type);

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_cases_updated_at BEFORE UPDATE ON cases
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_claims_updated_at BEFORE UPDATE ON claims
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_sources_updated_at BEFORE UPDATE ON sources
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_evidence_items_updated_at BEFORE UPDATE ON evidence_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_people_updated_at BEFORE UPDATE ON people
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notes_updated_at BEFORE UPDATE ON notes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_relationships_updated_at BEFORE UPDATE ON relationships
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
