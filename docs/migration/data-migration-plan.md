# Data Migration Plan: IndexedDB JSON to Supabase PostgreSQL

## Overview
This document outlines the process for migrating existing local data to Supabase PostgreSQL using the JSON export functionality.

## Migration Process

### Step 1: Export Local Data
1. Use the existing Data Tools → Export All Data functionality
2. Generate JSON file with all entities
3. Verify export contains all 7 entity types

### Step 2: Data Transformation Script
Create a Node.js/Python script to:
1. Parse the exported JSON file
2. Transform data according to entity mapping
3. Generate UUIDs for all entities
4. Handle relationship mapping
5. Create SQL INSERT statements

### Step 3: Data Validation
Before import:
1. Validate all enum values against constraints
2. Check for required fields
3. Verify foreign key relationships
4. Handle any data inconsistencies

### Step 4: Import to Supabase
1. Execute SQL statements in correct order (parent tables first)
2. Handle UUID generation and mapping
3. Import relationships after all entities are created
4. Verify data integrity

## ID Handling Strategy

### Current State
- IndexedDB: Auto-incrementing numbers (1, 2, 3...)
- JSON Export: Preserves numeric IDs
- Relationships: Foreign keys use numeric IDs

### Target State
- PostgreSQL: UUID primary keys
- Relationships: Foreign keys use UUIDs
- No ID conflicts across environments

### Migration Approach
1. **Generate UUID Mapping Table**
   ```sql
   CREATE TEMP TABLE id_mapping (
       old_entity_type TEXT,
       old_id INTEGER,
       new_uuid UUID
   );
   ```

2. **Process Entities in Dependency Order**
   - Cases (no dependencies)
   - People (no dependencies)
   - Notes (no dependencies)
   - Claims (depends on Cases)
   - Sources (depends on Cases, Claims)
   - Evidence Items (depends on Cases, Claims)
   - Relationships (depends on all entities)

3. **Transform Foreign Key References**
   ```javascript
   // Example: Transform claim.case_id
   if (claim.caseId) {
     const mapping = idMapping.find(m => 
       m.old_entity_type === 'case' && m.old_id === claim.caseId
     );
     claim.case_id = mapping.new_uuid;
   }
   ```

## Field Transformations

### Tags Field
**From**: Comma-separated string or array in JSON
**To**: PostgreSQL TEXT[] array
**Transformation**:
```javascript
// Handle both string and array formats
if (typeof tags === 'string') {
  tagsArray = tags.split(',').map(t => t.trim()).filter(t => t.length > 0);
} else {
  tagsArray = tags;
}
```

### Date Fields
**From**: ISO string in JSON
**To**: PostgreSQL DATE/TIMESTAMP
**Transformation**:
```javascript
// Parse ISO string to Date, then format
const date = new Date(isoString);
const postgresDate = date.toISOString().split('T')[0]; // For DATE type
```

### Enum Fields
**From**: String values
**To**: CHECK constraint values
**Validation**:
```javascript
const validStatuses = ['active', 'closed', 'pending'];
if (!validStatuses.includes(status.toLowerCase())) {
  // Handle invalid data or log warning
}
```

## Relationship Migration

### Current Relationship Storage
- `relationships` table with numeric IDs
- Generic entity-to-entity connections
- Relationship types as strings

### Migration Challenges
1. **ID Resolution**: All entity IDs change from numbers to UUIDs
2. **Type Mapping**: Entity type names need validation
3. **Circular References**: Handle complex relationship graphs

### Solution
```javascript
// Build entity lookup table first
const entityLookup = {};
['cases', 'claims', 'sources', 'evidence_items', 'people', 'notes'].forEach(type => {
  entities[type].forEach(entity => {
    entityLookup[`${type}_${entity.id}`] = entity.new_uuid;
  });
});

// Transform relationships
relationships.forEach(rel => {
  const fromKey = `${rel.fromEntityType}_${rel.fromEntityId}`;
  const toKey = `${rel.toEntityType}_${rel.toEntityId}`;
  
  rel.from_entity_id = entityLookup[fromKey];
  rel.to_entity_id = entityLookup[toKey];
  rel.from_entity_type = rel.fromEntityType.toLowerCase();
  rel.to_entity_type = rel.toEntityType.toLowerCase();
});
```

## Risk Assessment

### Data Loss Risks
1. **Invalid Enum Values**: Existing data may not match CHECK constraints
2. **Broken Relationships**: Foreign key references may be invalid
3. **Data Type Mismatches**: Date parsing issues, tag format problems

### Mitigation Strategies
1. **Pre-Migration Validation**: Script to validate all data before migration
2. **Rollback Plan**: Keep original JSON export as backup
3. **Incremental Migration**: Migrate in phases with validation at each step
4. **Dry Run**: Test migration script on sample data first

### Performance Risks
1. **Large Dataset**: JSON export may be substantial
2. **Complex Relationships**: Relationship mapping could be memory-intensive
3. **Network Issues**: Supabase import may timeout

### Mitigation Strategies
1. **Batch Processing**: Process entities in batches
2. **Streaming**: Use streaming JSON parser for large files
3. **Transaction Management**: Use database transactions for consistency

## Migration Script Outline

```javascript
// Pseudo-code for migration script
async function migrateData(jsonFilePath) {
  // 1. Load and parse JSON export
  const exportData = await loadJsonExport(jsonFilePath);
  
  // 2. Validate data structure
  validateExportData(exportData);
  
  // 3. Generate UUIDs and create mapping
  const idMapping = generateIdMapping(exportData);
  
  // 4. Transform entities
  const transformedEntities = transformEntities(exportData, idMapping);
  
  // 5. Generate SQL statements
  const sqlStatements = generateSQL(transformedEntities);
  
  // 6. Execute in Supabase
  await executeSQL(sqlStatements);
  
  // 7. Verify migration
  await verifyMigration(exportData, transformedEntities);
}
```

## Post-Migration Verification

### Data Integrity Checks
1. **Record Counts**: Verify all entities migrated
2. **Relationship Integrity**: Check all foreign keys are valid
3. **Data Consistency**: Spot-check random records
4. **Functionality Tests**: Verify app works with new data

### Rollback Plan
1. **Backup Strategy**: Keep original JSON export
2. **Database Backup**: Supabase point-in-time recovery
3. **Partial Rollback**: Ability to rollback specific entities
4. **Validation**: Automated tests to detect issues

## Timeline Estimate

- **Phase 1**: Schema design (1-2 days) ✓
- **Phase 2**: Migration script development (2-3 days)
- **Phase 3**: Testing and validation (1-2 days)
- **Phase 4**: Production migration (1 day)
- **Phase 5**: Verification and cleanup (1 day)

**Total Estimated Time**: 6-9 days
