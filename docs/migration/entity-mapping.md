# Entity Mapping: IndexedDB to PostgreSQL

## Overview
This document maps the current IndexedDB (Dexie) entities to the new PostgreSQL schema.

## Field Mapping Details

### Cases
| IndexedDB Field | PostgreSQL Field | Notes |
|----------------|------------------|-------|
| id (number) | id (UUID) | Auto-generated UUID replaces numeric ID |
| title | title | Same |
| status | status | Same, with CHECK constraint |
| summary | summary | Same |
| description | description | Same |
| dateOfIncident | date_of_incident | Snake case conversion |
| tags | tags | Array instead of comma-separated string |
| createdAt | created_at | Auto-generated timestamp |
| updatedAt | updated_at | Auto-updated timestamp |

### Claims
| IndexedDB Field | PostgreSQL Field | Notes |
|----------------|------------------|-------|
| id (number) | id (UUID) | Auto-generated UUID |
| title | title | Same |
| claimType | claim_type | Snake case, CHECK constraint |
| summary | summary | Same |
| description | description | Same |
| caseId | case_id | Foreign key to cases.id |
| tags | tags | Array instead of comma-separated string |
| createdAt | created_at | Auto-generated |
| updatedAt | updated_at | Auto-updated |

### Sources
| IndexedDB Field | PostgreSQL Field | Notes |
|----------------|------------------|-------|
| id (number) | id (UUID) | Auto-generated UUID |
| title | title | Same |
| type | type | Same, CHECK constraint |
| description | description | Same |
| publicationDate | publication_date | Snake case, DATE type |
| verificationStatus | verification_status | Snake case, CHECK constraint |
| caseId | case_id | Foreign key to cases.id |
| claimId | claim_id | Foreign key to claims.id |
| tags | tags | Array instead of comma-separated string |
| createdAt | created_at | Auto-generated |
| updatedAt | updated_at | Auto-updated |

### Evidence Items
| IndexedDB Field | PostgreSQL Field | Notes |
|----------------|------------------|-------|
| id (number) | id (UUID) | Auto-generated UUID |
| title | title | Same |
| type | type | Same, CHECK constraint |
| description | description | Same |
| caseId | case_id | Foreign key to cases.id |
| claimId | claim_id | Foreign key to claims.id |
| tags | tags | Array instead of comma-separated string |
| createdAt | created_at | Auto-generated |
| updatedAt | updated_at | Auto-updated |

### People
| IndexedDB Field | PostgreSQL Field | Notes |
|----------------|------------------|-------|
| id (number) | id (UUID) | Auto-generated UUID |
| name | name | Same |
| role | role | Same |
| description | description | Same |
| tags | tags | Array instead of comma-separated string |
| createdAt | created_at | Auto-generated |
| updatedAt | updated_at | Auto-updated |

### Notes
| IndexedDB Field | PostgreSQL Field | Notes |
|----------------|------------------|-------|
| id (number) | id (UUID) | Auto-generated UUID |
| title | title | Same |
| type | type | Same, CHECK constraint |
| content | content | New field (was description) |
| tags | tags | Array instead of comma-separated string |
| createdAt | created_at | Auto-generated |
| updatedAt | updated_at | Auto-updated |

### Relationships
| IndexedDB Field | PostgreSQL Field | Notes |
|----------------|------------------|-------|
| id (number) | id (UUID) | Auto-generated UUID |
| fromEntityId | from_entity_id | Snake case |
| fromEntityType | from_entity_type | Snake case, CHECK constraint |
| toEntityId | to_entity_id | Snake case |
| toEntityType | to_entity_type | Snake case, CHECK constraint |
| relationshipType | relationship_type | Snake case |
| description | description | Same |
| createdAt | created_at | Auto-generated |
| updatedAt | updated_at | Auto-updated |

## Data Type Transformations

### Tags Field
**From**: `string[]` in TypeScript (stored as array in IndexedDB)
**To**: `TEXT[]` PostgreSQL array
**Migration**: Direct array conversion, no transformation needed

### Date Fields
**From**: `Date` objects in TypeScript, stored as ISO strings
**To**: `DATE` or `TIMESTAMP WITH TIME ZONE` in PostgreSQL
**Migration**: Parse ISO string and format as PostgreSQL date

### IDs
**From**: Auto-incrementing numbers
**To**: UUIDs
**Migration**: Generate new UUIDs, maintain relationship mapping

### Enums/Check Constraints
**From**: String values in TypeScript
**To**: CHECK constraints in PostgreSQL
**Migration**: Validate existing data against constraints before migration

## Relationship Mapping

### Foreign Key Relationships
- `claims.case_id` → `cases.id`
- `sources.case_id` → `cases.id`
- `sources.claim_id` → `claims.id`
- `evidence_items.case_id` → `cases.id`
- `evidence_items.claim_id` → `claims.id`

### Generic Relationships
The `relationships` table maintains all entity-to-entity connections:
- Maps from any entity type to any other entity type
- Preserves existing relationship types
- Prevents duplicates and self-relationships

## Migration Considerations

### ID Preservation
- Current numeric IDs will be replaced with UUIDs
- Create mapping table: old_id → new_uuid
- Update all foreign key references during migration

### Data Validation
- Verify all enum values match CHECK constraints
- Ensure all foreign key references are valid
- Handle any data that violates constraints

### Performance
- PostgreSQL indexes on foreign keys and frequently queried fields
- Consider partitioning for large tables (future enhancement)
- Optimize queries for Supabase API patterns
