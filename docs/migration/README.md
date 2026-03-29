# Alien OS - Supabase Migration Plan

## Overview
This document outlines the migration path from IndexedDB (Dexie) to Supabase/Postgres for the Alien OS research application.

## Current State
- **Storage**: IndexedDB via Dexie client-side
- **Entities**: cases, claims, sources, evidence_items, people, notes, relationships
- **Export**: JSON export/import functionality available
- **Features**: Full CRUD, search, filtering, linking between entities

## Target State
- **Storage**: Supabase PostgreSQL database
- **API**: Supabase REST API and real-time subscriptions
- **Auth**: Supabase authentication (optional future enhancement)
- **Features**: Maintain all current functionality with cloud storage

## Migration Strategy
1. **Phase 1**: Schema design and migration preparation (current)
2. **Phase 2**: Supabase setup and table creation
3. **Phase 3**: Data migration from local JSON exports
4. **Phase 4**: API integration and testing
5. **Phase 5**: Full switchover and deprecation of local storage

## Key Considerations
- Preserve all existing entity relationships
- Maintain current app functionality during transition
- Ensure data integrity during migration
- Plan for offline capability (future consideration)
- Handle ID generation and conflicts
