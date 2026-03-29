import { useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Case, Claim, Source, EvidenceItem } from '../types'

interface ImportData {
  cases: Case[]
  claims: (Claim & { case_ref?: string })[]
  sources: (Source & { case_ref?: string; claim_ref?: string })[]
  evidence_items: (EvidenceItem & { case_ref?: string; claim_ref?: string })[]
}

interface UnresolvedReference {
  entityType: string
  recordTitle: string
  missingField: 'case_ref' | 'claim_ref'
  originalRef: string
  normalizedRef: string
  candidatesConsidered: string[]
  stageAttempted: 'A' | 'B' | 'C'
}

interface RepairReport {
  entityType: string
  title: string
  missingField: 'case_id' | 'claim_id'
  originalRef: string
  matchedTitle?: string
  matchedId?: string
  stage: 'A' | 'B' | 'C'
  status: 'repaired' | 'unresolved'
  reason?: string
}

interface ImportResult {
  cases: { imported: number; skipped: number }
  claims: { imported: number; skipped: number }
  sources: { imported: number; skipped: number }
  evidence_items: { imported: number; skipped: number }
  linkResolution?: {
    caseLinksResolved: number
    claimLinksResolved: number
    unresolvedCaseRefs: number
    unresolvedClaimRefs: number
  }
  unresolvedReferences?: UnresolvedReference[]
  repairReport?: RepairReport[]
}

export default function Import() {
  const [file, setFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [repairing, setRepairing] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0]
    if (selectedFile && selectedFile.type === 'application/json') {
      setFile(selectedFile)
      setError(null)
      setResult(null)
    } else {
      setError('Please select a valid JSON file')
    }
  }

  const normalizeTitle = (title: string): string => {
  return title
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ') // collapse repeated spaces
    .replace(/[.,;:!?]/g, '') // remove safe punctuation
    .replace(/[-—–]/g, ' ') // normalize dashes/hyphens to spaces
    .replace(/['"`']/g, '') // remove apostrophes and quotes
    .replace(/\s+/g, ' ') // collapse spaces again after replacements
    .trim()
}

const calculateKeywordOverlap = (title1: string, title2: string): number => {
  const words1 = new Set(title1.split(' ').filter(w => w.length > 2))
  const words2 = new Set(title2.split(' ').filter(w => w.length > 2))
  
  if (words1.size === 0 || words2.size === 0) return 0
  
  const intersection = new Set([...words1].filter(x => words2.has(x)))
  const union = new Set([...words1, ...words2])
  
  return intersection.size / union.size
}

const findFuzzyMatch = (searchTitle: string, candidates: Map<string, string>): { id: string; title: string; confidence: number } | null => {
  const normalizedSearch = normalizeTitle(searchTitle)
  const matches: Array<{ id: string; title: string; confidence: number }> = []
  
  for (const [candidateTitle, candidateId] of candidates.entries()) {
    const normalizedCandidate = normalizeTitle(candidateTitle)
    
    // Contains match
    if (normalizedSearch.includes(normalizedCandidate) || normalizedCandidate.includes(normalizedSearch)) {
      matches.push({
        id: candidateId,
        title: candidateTitle,
        confidence: 0.8
      })
      continue
    }
    
    // Keyword overlap
    const overlap = calculateKeywordOverlap(normalizedSearch, normalizedCandidate)
    if (overlap > 0.6) { // 60% keyword overlap threshold
      matches.push({
        id: candidateId,
        title: candidateTitle,
        confidence: overlap
      })
    }
  }
  
  // Only return if there's a single clear candidate
  if (matches.length === 1) {
    return matches[0]
  }
  
  // If multiple matches, only return if one is significantly better
  if (matches.length > 1) {
    matches.sort((a, b) => b.confidence - a.confidence)
    const best = matches[0]
    const second = matches[1]
    
    if (best.confidence - second.confidence > 0.2) { // 20% confidence gap
      return best
    }
  }
  
  return null
}

  const resolveReference = async (
  ref: string,
  entityType: 'case' | 'claim',
  currentImportMap: Map<string, string>,
  unresolvedRefs: UnresolvedReference[],
  recordTitle: string,
  recordType: string
): Promise<{ id: string; stage: 'A' | 'B' | 'C' } | null> => {
  if (!ref) return null
  
  const normalizedRef = normalizeTitle(ref)
  
  // Stage A: Exact match in current import map
  const stageAMatch = currentImportMap.get(normalizedRef)
  if (stageAMatch) {
    console.log(`🔗 Stage A match: "${ref}" -> ${stageAMatch}`)
    return { id: stageAMatch, stage: 'A' }
  }
  
  // Stage B: Exact match against existing Supabase rows
  try {
    const { data, error } = await supabase
      .from(entityType === 'case' ? 'cases' : 'claims')
      .select('id, title')
      .eq('title', ref)
      .single()
    
    if (data && !error) {
      console.log(`🔗 Stage B match: "${ref}" -> ${data.id}`)
      return { id: data.id, stage: 'B' }
    }
  } catch (err) {
    // Expected if no exact match found
  }
  
  // Stage C: Fuzzy fallback
  try {
    const { data: allData } = await supabase
      .from(entityType === 'case' ? 'cases' : 'claims')
      .select('id, title')
    
    if (allData) {
      const candidateMap = new Map<string, string>()
      allData.forEach((item: any) => {
        candidateMap.set(item.title, item.id)
      })
      
      const fuzzyMatch = findFuzzyMatch(ref, candidateMap)
      if (fuzzyMatch) {
        console.log(`🔗 Stage C fuzzy match: "${ref}" -> "${fuzzyMatch.title}" (${fuzzyMatch.confidence.toFixed(2)})`)
        return { id: fuzzyMatch.id, stage: 'C' }
      }
    }
  } catch (err) {
    console.error('Error in fuzzy matching:', err)
  }
  
  // Record unresolved reference
  const unresolved: UnresolvedReference = {
    entityType: recordType,
    recordTitle,
    missingField: entityType === 'case' ? 'case_ref' : 'claim_ref',
    originalRef: ref,
    normalizedRef,
    candidatesConsidered: [],
    stageAttempted: 'C'
  }
  
  unresolvedRefs.push(unresolved)
  console.log(`❌ Unresolved ${entityType} ref: "${ref}" for "${recordTitle}"`)
  
  return null
}

  const checkDuplicate = async (entityType: string, title: string): Promise<boolean> => {
    let { data, error } = await supabase
      .from(entityType)
      .select('id')
      .eq('title', title)
      .single()
    
    if (error && error.code !== 'PGRST116') { // PGRST116 = not found
      console.error(`Error checking ${entityType} duplicate:`, error)
    }
    
    return !!data
  }

  const importData = async () => {
    if (!file) {
      setError('Please select a file to import')
      return
    }

    setImporting(true)
    setError(null)
    setResult(null)

    try {
      const text = await file.text()
      const importData: ImportData = JSON.parse(text)

      // Validate structure
      if (!importData.cases || !importData.claims || !importData.sources || !importData.evidence_items) {
        throw new Error('Invalid JSON structure. Required: cases, claims, sources, evidence_items')
      }

      const result: ImportResult = {
        cases: { imported: 0, skipped: 0 },
        claims: { imported: 0, skipped: 0 },
        sources: { imported: 0, skipped: 0 },
        evidence_items: { imported: 0, skipped: 0 },
        unresolvedReferences: []
      }

      // Build in-memory maps for title-based resolution
      const caseTitleMap = new Map<string, string>()
      const claimTitleMap = new Map<string, string>()
      
      let caseLinksResolved = 0
      let claimLinksResolved = 0
      let unresolvedCaseRefs = 0
      let unresolvedClaimRefs = 0

      // Step 1: Import cases first
      console.log('Importing cases...')
      for (const caseItem of importData.cases) {
        const isDuplicate = await checkDuplicate('cases', caseItem.title)
        if (!isDuplicate) {
          const { data, error } = await supabase
            .from('cases')
            .insert({
              title: caseItem.title,
              status: caseItem.status,
              summary: caseItem.summary,
              description: caseItem.description,
              date_of_incident: caseItem.dateOfIncident,
              tags: caseItem.tags
            })
            .select()
            .single()
          
          if (error) {
            console.error('Error inserting case:', error)
            setError(`Failed to insert case "${caseItem.title}": ${error.message}`)
            continue
          }
          
          // Store mapping for later reference resolution
          const normalizedName = normalizeTitle(caseItem.title)
          caseTitleMap.set(normalizedName, data.id)
          
          result.cases.imported++
          console.log(`✅ Imported case: ${caseItem.title} (ID: ${data.id})`)
        } else {
          result.cases.skipped++
          console.log(`⏭️ Skipped duplicate case: ${caseItem.title}`)
        }
      }

      console.log(`📋 Case title map built with ${caseTitleMap.size} entries`)

      // Step 2: Import claims
      console.log('Importing claims...')
      for (const claim of importData.claims) {
        const isDuplicate = await checkDuplicate('claims', claim.title)
        if (!isDuplicate) {
          // Resolve case_ref using multi-stage resolution
          let case_id: string | undefined = claim.caseId?.toString()
          let caseStage: 'A' | 'B' | 'C' | null = null
          
          if (claim.case_ref && !case_id) {
            const resolution = await resolveReference(
              claim.case_ref,
              'case',
              caseTitleMap,
              result.unresolvedReferences!,
              claim.title,
              'claim'
            )
            if (resolution) {
              case_id = resolution.id
              caseStage = resolution.stage
              caseLinksResolved++
            } else {
              unresolvedCaseRefs++
            }
          }

          const { data, error } = await supabase
            .from('claims')
            .insert({
              title: claim.title,
              claim_type: claim.claimType,
              summary: claim.summary,
              description: claim.description,
              case_id: case_id,
              tags: claim.tags
            })
            .select()
            .single()
          
          if (error) {
            console.error('Error inserting claim:', error)
            setError(`Failed to insert claim "${claim.title}": ${error.message}`)
            continue
          }
          
          // Store mapping for later reference resolution
          const normalizedName = normalizeTitle(claim.title)
          claimTitleMap.set(normalizedName, data.id)
          
          result.claims.imported++
          console.log(`✅ Imported claim: ${claim.title} (ID: ${data.id})${caseStage ? ` [Stage ${caseStage}]` : ''}`)
        } else {
          result.claims.skipped++
          console.log(`⏭️ Skipped duplicate claim: ${claim.title}`)
        }
      }

      console.log(`📋 Claim title map built with ${claimTitleMap.size} entries`)

      // Step 3: Import sources
      console.log('Importing sources...')
      for (const source of importData.sources) {
        const isDuplicate = await checkDuplicate('sources', source.title)
        if (!isDuplicate) {
          // Resolve case_ref and claim_ref using multi-stage resolution
          let case_id: string | undefined = source.caseId?.toString()
          let claim_id: string | undefined = source.claimId?.toString()
          let caseStage: 'A' | 'B' | 'C' | null = null
          let claimStage: 'A' | 'B' | 'C' | null = null

          if (source.case_ref && !case_id) {
            const resolution = await resolveReference(
              source.case_ref,
              'case',
              caseTitleMap,
              result.unresolvedReferences!,
              source.title,
              'source'
            )
            if (resolution) {
              case_id = resolution.id
              caseStage = resolution.stage
              caseLinksResolved++
            } else {
              unresolvedCaseRefs++
            }
          }

          if (source.claim_ref && !claim_id) {
            const resolution = await resolveReference(
              source.claim_ref,
              'claim',
              claimTitleMap,
              result.unresolvedReferences!,
              source.title,
              'source'
            )
            if (resolution) {
              claim_id = resolution.id
              claimStage = resolution.stage
              claimLinksResolved++
            } else {
              unresolvedClaimRefs++
            }
          }

          console.log(`📦 Inserting source: ${source.title} with case_id: ${case_id} (${caseStage || 'direct'}), claim_id: ${claim_id} (${claimStage || 'direct'})`)

          const { data, error } = await supabase
            .from('sources')
            .insert({
              title: source.title,
              type: source.type,
              description: source.description,
              publication_date: source.publicationDate,
              verification_status: source.verificationStatus,
              case_id: case_id,
              claim_id: claim_id,
              tags: source.tags
            })
            .select()
            .single()
          
          if (error) {
            console.error('Error inserting source:', error)
            setError(`Failed to insert source "${source.title}": ${error.message}`)
            continue
          }
          
          result.sources.imported++
          console.log(`✅ Imported source: ${source.title} (ID: ${data.id})`)
        } else {
          result.sources.skipped++
          console.log(`⏭️ Skipped duplicate source: ${source.title}`)
        }
      }

      // Step 4: Import evidence items
      console.log('Importing evidence items...')
      for (const evidence of importData.evidence_items) {
        const isDuplicate = await checkDuplicate('evidence_items', evidence.title)
        if (!isDuplicate) {
          // Resolve case_ref and claim_ref using multi-stage resolution
          let case_id: string | undefined = evidence.caseId?.toString()
          let claim_id: string | undefined = evidence.claimId?.toString()
          let caseStage: 'A' | 'B' | 'C' | null = null
          let claimStage: 'A' | 'B' | 'C' | null = null

          if (evidence.case_ref && !case_id) {
            const resolution = await resolveReference(
              evidence.case_ref,
              'case',
              caseTitleMap,
              result.unresolvedReferences!,
              evidence.title,
              'evidence_item'
            )
            if (resolution) {
              case_id = resolution.id
              caseStage = resolution.stage
              caseLinksResolved++
            } else {
              unresolvedCaseRefs++
            }
          }

          if (evidence.claim_ref && !claim_id) {
            const resolution = await resolveReference(
              evidence.claim_ref,
              'claim',
              claimTitleMap,
              result.unresolvedReferences!,
              evidence.title,
              'evidence_item'
            )
            if (resolution) {
              claim_id = resolution.id
              claimStage = resolution.stage
              claimLinksResolved++
            } else {
              unresolvedClaimRefs++
            }
          }

          console.log(`📦 Inserting evidence: ${evidence.title} with case_id: ${case_id} (${caseStage || 'direct'}), claim_id: ${claim_id} (${claimStage || 'direct'})`)

          const { data, error } = await supabase
            .from('evidence_items')
            .insert({
              title: evidence.title,
              type: evidence.type,
              description: evidence.description,
              case_id: case_id,
              claim_id: claim_id,
              tags: evidence.tags
            })
            .select()
            .single()
          
          if (error) {
            console.error('Error inserting evidence item:', error)
            setError(`Failed to insert evidence "${evidence.title}": ${error.message}`)
            continue
          }
          
          result.evidence_items.imported++
          console.log(`✅ Imported evidence item: ${evidence.title} (ID: ${data.id})`)
        } else {
          result.evidence_items.skipped++
          console.log(`⏭️ Skipped duplicate evidence item: ${evidence.title}`)
        }
      }

      // Enhanced result summary with link resolution stats
      const enhancedResult = {
        ...result,
        linkResolution: {
          caseLinksResolved,
          claimLinksResolved,
          unresolvedCaseRefs,
          unresolvedClaimRefs
        }
      }

      setResult(enhancedResult)
      console.log('🎉 Import completed:', enhancedResult)
      console.log(`📊 Link Resolution Summary:`)
      console.log(`   Case links resolved: ${caseLinksResolved}`)
      console.log(`   Claim links resolved: ${claimLinksResolved}`)
      console.log(`   Unresolved case refs: ${unresolvedCaseRefs}`)
      console.log(`   Unresolved claim refs: ${unresolvedClaimRefs}`)

    } catch (err) {
      console.error('❌ Import error:', err)
      setError(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setImporting(false)
    }
  }

  const repairUnlinkedClaims = async () => {
    setRepairing(true)
    setError(null)
    setResult(null)

    try {
      console.log('🔧 Starting repair of unlinked claims...')
      
      // Step 1: Get all cases for title mapping
      const { data: cases, error: casesError } = await supabase
        .from('cases')
        .select('id, title')
      
      if (casesError) {
        throw new Error(`Failed to fetch cases: ${casesError.message}`)
      }

      // Build case title map
      const caseTitleMap = new Map<string, string>()
      cases.forEach((case_: any) => {
        const normalizedName = normalizeTitle(case_.title)
        caseTitleMap.set(normalizedName, case_.id)
        console.log(`📋 Case mapped: "${case_.title}" -> ${case_.id}`)
      })

      console.log(`📋 Case title map built with ${caseTitleMap.size} entries`)

      // Step 2: Get all unlinked claims
      const { data: unlinkedClaims, error: claimsError } = await supabase
        .from('claims')
        .select('id, title')
        .is('case_id', null)
      
      if (claimsError) {
        throw new Error(`Failed to fetch unlinked claims: ${claimsError.message}`)
      }

      console.log(`🔍 Found ${unlinkedClaims.length} unlinked claims`)

      let fixedCount = 0
      let unresolvedCount = 0
      const unresolvedReferences: UnresolvedReference[] = []

      // Step 3: Match each unlinked claim to a case using multi-stage resolution
      for (const claim of unlinkedClaims) {
        // Try to match claim title to case titles using multi-stage resolution
        const resolution = await resolveReference(
          claim.title,
          'case',
          caseTitleMap,
          unresolvedReferences,
          claim.title,
          'claim'
        )

        if (resolution) {
          // Update the claim with the resolved case_id
          const { error: updateError } = await supabase
            .from('claims')
            .update({ case_id: resolution.id })
            .eq('id', claim.id)
          
          if (updateError) {
            console.error(`❌ Failed to update claim "${claim.title}":`, updateError)
            unresolvedCount++
          } else {
            fixedCount++
            console.log(`✅ Repaired claim: "${claim.title}" -> case_id: ${resolution.id} [Stage ${resolution.stage}]`)
          }
        } else {
          unresolvedCount++
          console.log(`❌ No match found for claim: "${claim.title}"`)
        }
      }

      // Step 4: Show results
      const repairResult = {
        totalScanned: unlinkedClaims.length,
        fixed: fixedCount,
        unresolved: unresolvedCount
      }

      console.log('🎉 Repair completed:', repairResult)
      console.log(`📊 Repair Summary:`)
      console.log(`   Total unlinked claims scanned: ${repairResult.totalScanned}`)
      console.log(`   Successfully fixed: ${repairResult.fixed}`)
      console.log(`   Still unresolved: ${repairResult.unresolved}`)

      // Display results to user
      setError(null)
      setResult({
        cases: { imported: 0, skipped: 0 },
        claims: { imported: 0, skipped: 0 },
        sources: { imported: 0, skipped: 0 },
        evidence_items: { imported: 0, skipped: 0 },
        linkResolution: {
          caseLinksResolved: fixedCount,
          claimLinksResolved: 0,
          unresolvedCaseRefs: unresolvedCount,
          unresolvedClaimRefs: 0
        },
        unresolvedReferences
      })

    } catch (err) {
      console.error('❌ Repair error:', err)
      setError(err instanceof Error ? err.message : 'Repair failed')
    } finally {
      setRepairing(false)
    }
  }

  const repairSourcesAndEvidence = async () => {
    setRepairing(true)
    setError(null)
    setResult(null)

    try {
      console.log('🔧 Starting repair of Sources and Evidence links...')
      
      // Get all cases and claims for mapping
      const { data: cases } = await supabase.from('cases').select('id, title')
      const { data: claims } = await supabase.from('claims').select('id, title')
      
      const caseTitleMap = new Map<string, string>()
      const claimTitleMap = new Map<string, string>()
      
      cases?.forEach((case_: any) => {
        caseTitleMap.set(normalizeTitle(case_.title), case_.id)
      })
      claims?.forEach((claim: any) => {
        claimTitleMap.set(normalizeTitle(claim.title), claim.id)
      })

      console.log(`📋 Built maps: ${caseTitleMap.size} cases, ${claimTitleMap.size} claims`)

      let repairedSourceCaseLinks = 0
      let repairedSourceClaimLinks = 0
      let repairedEvidenceCaseLinks = 0
      let repairedEvidenceClaimLinks = 0
      let totalUnresolved = 0
      
      const repairReport: RepairReport[] = []

      // Repair unlinked sources
      const { data: unlinkedSources } = await supabase
        .from('sources')
        .select('id, title, case_ref, claim_ref, case_id, claim_id')
        .or('case_id.is.null,claim_id.is.null')

      console.log(`🔍 Found ${unlinkedSources?.length || 0} sources with missing links`)

      for (const source of unlinkedSources || []) {
        let case_id: string | undefined = source.case_id
        let claim_id: string | undefined = source.claim_id

        // Try to resolve case_ref
        if (source.case_ref && !source.case_id) {
          const resolution = await resolveReference(
            source.case_ref,
            'case',
            caseTitleMap,
            [], // No unresolved tracking needed for repair
            source.title,
            'source'
          )
          
          if (resolution) {
            case_id = resolution.id
            repairedSourceCaseLinks++
            
            // Find matched title for report
            const matchedCase = cases?.find((c: any) => c.id === resolution.id)
            
            repairReport.push({
              entityType: 'source',
              title: source.title,
              missingField: 'case_id',
              originalRef: source.case_ref,
              matchedTitle: matchedCase?.title,
              matchedId: resolution.id,
              stage: resolution.stage,
              status: 'repaired'
            })
            
            console.log(`✅ Repaired source case link: "${source.title}" -> "${matchedCase?.title}" [Stage ${resolution.stage}]`)
          } else {
            totalUnresolved++
            repairReport.push({
              entityType: 'source',
              title: source.title,
              missingField: 'case_id',
              originalRef: source.case_ref,
              stage: 'C',
              status: 'unresolved',
              reason: 'No suitable match found'
            })
            console.log(`❌ Unresolved source case link: "${source.title}" -> "${source.case_ref}"`)
          }
        }

        // Try to resolve claim_ref
        if (source.claim_ref && !source.claim_id) {
          const resolution = await resolveReference(
            source.claim_ref,
            'claim',
            claimTitleMap,
            [],
            source.title,
            'source'
          )
          
          if (resolution) {
            claim_id = resolution.id
            repairedSourceClaimLinks++
            
            // Find matched title for report
            const matchedClaim = claims?.find((c: any) => c.id === resolution.id)
            
            repairReport.push({
              entityType: 'source',
              title: source.title,
              missingField: 'claim_id',
              originalRef: source.claim_ref,
              matchedTitle: matchedClaim?.title,
              matchedId: resolution.id,
              stage: resolution.stage,
              status: 'repaired'
            })
            
            console.log(`✅ Repaired source claim link: "${source.title}" -> "${matchedClaim?.title}" [Stage ${resolution.stage}]`)
          } else {
            totalUnresolved++
            repairReport.push({
              entityType: 'source',
              title: source.title,
              missingField: 'claim_id',
              originalRef: source.claim_ref,
              stage: 'C',
              status: 'unresolved',
              reason: 'No suitable match found'
            })
            console.log(`❌ Unresolved source claim link: "${source.title}" -> "${source.claim_ref}"`)
          }
        }

        // Update the source if any links were resolved
        if ((case_id && case_id !== source.case_id) || (claim_id && claim_id !== source.claim_id)) {
          await supabase.from('sources').update({ case_id, claim_id }).eq('id', source.id)
        }
      }

      // Repair unlinked evidence
      const { data: unlinkedEvidence } = await supabase
        .from('evidence_items')
        .select('id, title, case_ref, claim_ref, case_id, claim_id')
        .or('case_id.is.null,claim_id.is.null')

      console.log(`🔍 Found ${unlinkedEvidence?.length || 0} evidence items with missing links`)

      for (const evidence of unlinkedEvidence || []) {
        let case_id: string | undefined = evidence.case_id
        let claim_id: string | undefined = evidence.claim_id

        // Try to resolve case_ref
        if (evidence.case_ref && !evidence.case_id) {
          const resolution = await resolveReference(
            evidence.case_ref,
            'case',
            caseTitleMap,
            [],
            evidence.title,
            'evidence_item'
          )
          
          if (resolution) {
            case_id = resolution.id
            repairedEvidenceCaseLinks++
            
            // Find matched title for report
            const matchedCase = cases?.find((c: any) => c.id === resolution.id)
            
            repairReport.push({
              entityType: 'evidence_item',
              title: evidence.title,
              missingField: 'case_id',
              originalRef: evidence.case_ref,
              matchedTitle: matchedCase?.title,
              matchedId: resolution.id,
              stage: resolution.stage,
              status: 'repaired'
            })
            
            console.log(`✅ Repaired evidence case link: "${evidence.title}" -> "${matchedCase?.title}" [Stage ${resolution.stage}]`)
          } else {
            totalUnresolved++
            repairReport.push({
              entityType: 'evidence_item',
              title: evidence.title,
              missingField: 'case_id',
              originalRef: evidence.case_ref,
              stage: 'C',
              status: 'unresolved',
              reason: 'No suitable match found'
            })
            console.log(`❌ Unresolved evidence case link: "${evidence.title}" -> "${evidence.case_ref}"`)
          }
        }

        // Try to resolve claim_ref
        if (evidence.claim_ref && !evidence.claim_id) {
          const resolution = await resolveReference(
            evidence.claim_ref,
            'claim',
            claimTitleMap,
            [],
            evidence.title,
            'evidence_item'
          )
          
          if (resolution) {
            claim_id = resolution.id
            repairedEvidenceClaimLinks++
            
            // Find matched title for report
            const matchedClaim = claims?.find((c: any) => c.id === resolution.id)
            
            repairReport.push({
              entityType: 'evidence_item',
              title: evidence.title,
              missingField: 'claim_id',
              originalRef: evidence.claim_ref,
              matchedTitle: matchedClaim?.title,
              matchedId: resolution.id,
              stage: resolution.stage,
              status: 'repaired'
            })
            
            console.log(`✅ Repaired evidence claim link: "${evidence.title}" -> "${matchedClaim?.title}" [Stage ${resolution.stage}]`)
          } else {
            totalUnresolved++
            repairReport.push({
              entityType: 'evidence_item',
              title: evidence.title,
              missingField: 'claim_id',
              originalRef: evidence.claim_ref,
              stage: 'C',
              status: 'unresolved',
              reason: 'No suitable match found'
            })
            console.log(`❌ Unresolved evidence claim link: "${evidence.title}" -> "${evidence.claim_ref}"`)
          }
        }

        // Update the evidence if any links were resolved
        if ((case_id && case_id !== evidence.case_id) || (claim_id && claim_id !== evidence.claim_id)) {
          await supabase.from('evidence_items').update({ case_id, claim_id }).eq('id', evidence.id)
        }
      }

      // Summary
      console.log('🎉 Sources & Evidence repair completed:')
      console.log(`   Repaired source case links: ${repairedSourceCaseLinks}`)
      console.log(`   Repaired source claim links: ${repairedSourceClaimLinks}`)
      console.log(`   Repaired evidence case links: ${repairedEvidenceCaseLinks}`)
      console.log(`   Repaired evidence claim links: ${repairedEvidenceClaimLinks}`)
      console.log(`   Still unresolved: ${totalUnresolved}`)

      setResult({
        cases: { imported: 0, skipped: 0 },
        claims: { imported: 0, skipped: 0 },
        sources: { imported: 0, skipped: 0 },
        evidence_items: { imported: 0, skipped: 0 },
        linkResolution: {
          caseLinksResolved: repairedSourceCaseLinks + repairedEvidenceCaseLinks,
          claimLinksResolved: repairedSourceClaimLinks + repairedEvidenceClaimLinks,
          unresolvedCaseRefs: 0,
          unresolvedClaimRefs: 0
        },
        repairReport
      })

    } catch (err) {
      console.error('❌ Sources & Evidence repair error:', err)
      setError(err instanceof Error ? err.message : 'Repair failed')
    } finally {
      setRepairing(false)
    }
  }

  const repairAllUnlinked = async () => {
    setRepairing(true)
    setError(null)
    setResult(null)

    try {
      console.log('🔧 Starting comprehensive repair of all unlinked records...')
      
      // Get all cases and claims for mapping
      const { data: cases } = await supabase.from('cases').select('id, title')
      const { data: claims } = await supabase.from('claims').select('id, title')
      
      const caseTitleMap = new Map<string, string>()
      const claimTitleMap = new Map<string, string>()
      
      cases?.forEach((case_: any) => {
        caseTitleMap.set(normalizeTitle(case_.title), case_.id)
      })
      claims?.forEach((claim: any) => {
        claimTitleMap.set(normalizeTitle(claim.title), claim.id)
      })

      let totalFixed = 0
      let totalUnresolved = 0
      const unresolvedReferences: UnresolvedReference[] = []

      // Repair unlinked claims
      const { data: unlinkedClaims } = await supabase
        .from('claims')
        .select('id, title')
        .is('case_id', null)

      for (const claim of unlinkedClaims || []) {
        const resolution = await resolveReference(
          claim.title,
          'case',
          caseTitleMap,
          unresolvedReferences,
          claim.title,
          'claim'
        )

        if (resolution) {
          await supabase.from('claims').update({ case_id: resolution.id }).eq('id', claim.id)
          totalFixed++
          console.log(`✅ Repaired claim: ${claim.title} [Stage ${resolution.stage}]`)
        } else {
          totalUnresolved++
        }
      }

      // Repair unlinked sources
      const { data: unlinkedSources } = await supabase
        .from('sources')
        .select('id, title, case_ref, claim_ref, case_id, claim_id')
        .or('case_id.is.null,claim_id.is.null')

      for (const source of unlinkedSources || []) {
        let case_id: string | undefined = source.case_id
        let claim_id: string | undefined = source.claim_id

        if (source.case_ref && !source.case_id) {
          const resolution = await resolveReference(
            source.case_ref,
            'case',
            caseTitleMap,
            unresolvedReferences,
            source.title,
            'source'
          )
          case_id = resolution?.id
        }

        if (source.claim_ref && !source.claim_id) {
          const resolution = await resolveReference(
            source.claim_ref,
            'claim',
            claimTitleMap,
            unresolvedReferences,
            source.title,
            'source'
          )
          claim_id = resolution?.id
        }

        if (case_id || claim_id) {
          await supabase.from('sources').update({ case_id, claim_id }).eq('id', source.id)
          totalFixed++
          console.log(`✅ Repaired source: ${source.title}`)
        } else {
          totalUnresolved++
        }
      }

      // Repair unlinked evidence
      const { data: unlinkedEvidence } = await supabase
        .from('evidence_items')
        .select('id, title, case_ref, claim_ref, case_id, claim_id')
        .or('case_id.is.null,claim_id.is.null')

      for (const evidence of unlinkedEvidence || []) {
        let case_id: string | undefined = evidence.case_id
        let claim_id: string | undefined = evidence.claim_id

        if (evidence.case_ref && !evidence.case_id) {
          const resolution = await resolveReference(
            evidence.case_ref,
            'case',
            caseTitleMap,
            unresolvedReferences,
            evidence.title,
            'evidence_item'
          )
          case_id = resolution?.id
        }

        if (evidence.claim_ref && !evidence.claim_id) {
          const resolution = await resolveReference(
            evidence.claim_ref,
            'claim',
            claimTitleMap,
            unresolvedReferences,
            evidence.title,
            'evidence_item'
          )
          claim_id = resolution?.id
        }

        if (case_id || claim_id) {
          await supabase.from('evidence_items').update({ case_id, claim_id }).eq('id', evidence.id)
          totalFixed++
          console.log(`✅ Repaired evidence: ${evidence.title}`)
        } else {
          totalUnresolved++
        }
      }

      console.log(`🎉 Comprehensive repair completed: ${totalFixed} fixed, ${totalUnresolved} unresolved`)

      setResult({
        cases: { imported: 0, skipped: 0 },
        claims: { imported: 0, skipped: 0 },
        sources: { imported: 0, skipped: 0 },
        evidence_items: { imported: 0, skipped: 0 },
        linkResolution: {
          caseLinksResolved: totalFixed,
          claimLinksResolved: 0,
          unresolvedCaseRefs: totalUnresolved,
          unresolvedClaimRefs: 0
        },
        unresolvedReferences
      })

    } catch (err) {
      console.error('❌ Comprehensive repair error:', err)
      setError(err instanceof Error ? err.message : 'Repair failed')
    } finally {
      setRepairing(false)
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-green-400 mb-2">BULK DATA IMPORT</h1>
        <p className="text-gray-400">Import Cases, Claims, Sources, and Evidence from JSON file directly to Supabase.</p>
      </div>

      <div className="alien-panel p-6 mb-6">
        <div className="mb-6">
          <label htmlFor="fileInput" className="alien-label text-sm">
            Select JSON File
          </label>
          <input
            id="fileInput"
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="alien-input w-full"
          />
        </div>

        {file && (
          <div className="mb-6 p-4 bg-gray-800/30 rounded-lg">
            <h3 className="text-sm font-medium text-gray-300 mb-2">Selected File:</h3>
            <p className="text-gray-400">{file.name}</p>
            <p className="text-gray-500 text-sm">{(file.size / 1024).toFixed(2)} KB</p>
          </div>
        )}

        <div className="mb-6">
          <div className="bg-yellow-900/20 border border-yellow-800/50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-yellow-400 uppercase tracking-wider mb-2">⚠️ Import Notice</h3>
            <ul className="text-yellow-300 text-sm space-y-1">
              <li>• This is an <strong>append-only</strong> import</li>
              <li>• Existing records with same title will be <strong>skipped</strong></li>
              <li>• Import order: Cases → Claims → Sources → Evidence</li>
              <li>• Multi-stage reference resolution with fuzzy matching</li>
              <li>• Data is inserted directly into Supabase database</li>
              <li>• Check browser console for detailed import log</li>
            </ul>
          </div>
          <div className="bg-blue-900/20 border border-blue-800/50 rounded-lg p-4 mt-4">
            <h3 className="text-sm font-medium text-blue-400 uppercase tracking-wider mb-2">🔧 Repair Utilities</h3>
            <ul className="text-blue-300 text-sm space-y-1">
              <li>• <strong>Repair Claims</strong> fixes existing claims with null case_id</li>
              <li>• <strong>Repair Sources & Evidence</strong> fixes sources/evidence with null links</li>
              <li>• <strong>Repair All</strong> comprehensive repair for all entity types</li>
              <li>• Uses multi-stage resolution: exact → database → fuzzy matching</li>
              <li>• Shows detailed repair diagnostics and unresolved reports</li>
              <li>• Use after import if some records remain unlinked</li>
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={importData}
            disabled={!file || importing || repairing}
            className="alien-button-primary"
          >
            {importing ? 'Importing...' : 'Import Data'}
          </button>
          
          <button
            onClick={repairUnlinkedClaims}
            disabled={importing || repairing}
            className="alien-button-primary bg-yellow-600 hover:bg-yellow-500 border-yellow-500/30 shadow-yellow-500/20 hover:shadow-yellow-500/30"
          >
            {repairing ? 'Repairing...' : 'Repair Claims'}
          </button>
          
          <button
            onClick={repairSourcesAndEvidence}
            disabled={importing || repairing}
            className="alien-button-primary bg-purple-600 hover:bg-purple-500 border-purple-500/30 shadow-purple-500/20 hover:shadow-purple-500/30"
          >
            {repairing ? 'Repairing...' : 'Repair Sources & Evidence'}
          </button>
          
          <button
            onClick={repairAllUnlinked}
            disabled={importing || repairing}
            className="alien-button-primary bg-orange-600 hover:bg-orange-500 border-orange-500/30 shadow-orange-500/20 hover:shadow-orange-500/30"
          >
            {repairing ? 'Repairing...' : 'Repair All'}
          </button>
        </div>

        {error && (
          <div className="mt-4 p-4 bg-red-900/20 border border-red-800/50 rounded-lg">
            <h3 className="text-sm font-medium text-red-400 mb-2">Import Error</h3>
            <p className="text-red-300">{error}</p>
          </div>
        )}

        {result && (
          <div className="mt-4 p-4 bg-green-900/20 border border-green-800/50 rounded-lg">
            <h3 className="text-sm font-medium text-green-400 mb-2">
              {result.cases.imported > 0 || result.claims.imported > 0 ? 'Import Completed' : 'Repair Completed'}
            </h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <h4 className="text-gray-300 font-medium mb-2">Results Summary:</h4>
                <ul className="space-y-1 text-gray-400">
                  <li>Cases: {result.cases.imported} imported, {result.cases.skipped} skipped</li>
                  <li>Claims: {result.claims.imported} imported, {result.claims.skipped} skipped</li>
                  <li>Sources: {result.sources.imported} imported, {result.sources.skipped} skipped</li>
                  <li>Evidence: {result.evidence_items.imported} imported, {result.evidence_items.skipped} skipped</li>
                </ul>
              </div>
              <div>
                <h4 className="text-gray-300 font-medium mb-2">Total:</h4>
                <p className="text-green-400 text-lg">
                  {result.cases.imported + result.claims.imported + result.sources.imported + result.evidence_items.imported} records imported
                </p>
              </div>
            </div>
            {result.linkResolution && (
              <div className="mt-4 pt-4 border-t border-green-700/50">
                <h4 className="text-gray-300 font-medium mb-2">
                  {result.cases.imported > 0 || result.claims.imported > 0 ? 'Link Resolution Summary:' : 'Repair Summary:'}
                </h4>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <ul className="space-y-1 text-gray-400">
                      <li className="text-green-400">✅ Case links resolved: {result.linkResolution.caseLinksResolved}</li>
                      <li className="text-green-400">✅ Claim links resolved: {result.linkResolution.claimLinksResolved}</li>
                    </ul>
                  </div>
                  <div>
                    <ul className="space-y-1 text-gray-400">
                      <li className="text-yellow-400">⚠️ Unresolved case refs: {result.linkResolution.unresolvedCaseRefs}</li>
                      <li className="text-yellow-400">⚠️ Unresolved claim refs: {result.linkResolution.unresolvedClaimRefs}</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        
        {result && result.unresolvedReferences && result.unresolvedReferences.length > 0 && (
          <div className="mt-4 p-4 bg-red-900/20 border border-red-800/50 rounded-lg">
            <h3 className="text-sm font-medium text-red-400 mb-2">🔍 Unresolved References Report</h3>
            <div className="max-h-64 overflow-y-auto">
              <pre className="text-xs text-red-300 whitespace-pre-wrap">
                {JSON.stringify(result.unresolvedReferences, null, 2)}
              </pre>
            </div>
            <div className="mt-2 text-xs text-red-400">
              <p>Copy this JSON to manually fix reference issues in your import file.</p>
            </div>
          </div>
        )}
        
        {result && result.repairReport && result.repairReport.length > 0 && (
          <div className="mt-4 p-4 bg-blue-900/20 border border-blue-800/50 rounded-lg">
            <h3 className="text-sm font-medium text-blue-400 mb-2">🔧 Repair Diagnostics Report</h3>
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="text-blue-300 border-b border-blue-700/50">
                  <tr>
                    <th className="text-left pb-2">Entity</th>
                    <th className="text-left pb-2">Title</th>
                    <th className="text-left pb-2">Missing</th>
                    <th className="text-left pb-2">Original Ref</th>
                    <th className="text-left pb-2">Matched To</th>
                    <th className="text-left pb-2">Stage</th>
                    <th className="text-left pb-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {result.repairReport.map((report, index) => (
                    <tr key={index} className="border-b border-blue-700/30">
                      <td className="py-1 text-blue-200">{report.entityType}</td>
                      <td className="py-1 text-blue-200 max-w-xs truncate" title={report.title}>{report.title}</td>
                      <td className="py-1 text-blue-200">{report.missingField}</td>
                      <td className="py-1 text-blue-200 max-w-xs truncate" title={report.originalRef}>{report.originalRef}</td>
                      <td className="py-1 text-green-300 max-w-xs truncate" title={report.matchedTitle}>{report.matchedTitle || '-'}</td>
                      <td className="py-1 text-blue-200">{report.stage}</td>
                      <td className="py-1">
                        <span className={`px-1 py-0.5 rounded text-xs ${
                          report.status === 'repaired' 
                            ? 'bg-green-800/50 text-green-300' 
                            : 'bg-red-800/50 text-red-300'
                        }`}>
                          {report.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-2 text-xs text-blue-400">
              <p>Detailed repair diagnostics for Sources and Evidence linking.</p>
            </div>
          </div>
        )}
      </div>

      <div className="alien-panel p-6">
        <h2 className="text-xl font-semibold text-green-400 mb-4">Supported JSON Format (Supabase Direct)</h2>
        <pre className="bg-gray-900 p-4 rounded-lg overflow-x-auto text-sm text-gray-300">
{`{
  "cases": [
    {
      "title": "Roswell UFO Crash Site Investigation",
      "status": "active",
      "summary": "Military investigation of alleged UFO crash",
      "description": "Comprehensive analysis of debris and witness testimony",
      "dateOfIncident": "1947-07-08",
      "tags": ["ufo", "crash", "military"],
      "createdAt": "2024-01-15T10:00:00.000Z",
      "updatedAt": "2024-01-15T10:00:00.000Z"
    }
  ],
  "claims": [
    {
      "title": "Witness Testimony - Major Jesse Marcel",
      "claimType": "testimony",
      "summary": "First responder describes metallic debris",
      "description": "Detailed account of material properties and recovery",
      "caseId": 1,
      "case_ref": "Roswell UFO Crash Site Investigation", // Alternative: resolve by title
      "tags": ["witness", "military"],
      "createdAt": "2024-01-15T10:00:00.000Z",
      "updatedAt": "2024-01-15T10:00:00.000Z"
    }
  ],
  "sources": [
    {
      "title": "Official Military Report - Project Mogul",
      "type": "document",
      "description": "Classified military analysis report",
      "publicationDate": "1969-12-23",
      "verificationStatus": "verified",
      "caseId": 1,
      "case_ref": "Roswell UFO Crash Site Investigation", // Alternative: resolve by title
      "claimId": 1,
      "claim_ref": "Witness Testimony - Major Jesse Marcel", // Alternative: resolve by title
      "tags": ["official", "classified"],
      "createdAt": "2024-01-15T10:00:00.000Z",
      "updatedAt": "2024-01-15T10:00:00.000Z"
    }
  ],
  "evidence_items": [
    {
      "title": "Debris Fragment Analysis",
      "type": "photo",
      "description": "High-resolution photography of recovered materials",
      "caseId": 1,
      "case_ref": "Roswell UFO Crash Site Investigation", // Alternative: resolve by title
      "claimId": 1,
      "claim_ref": "Witness Testimony - Major Jesse Marcel", // Alternative: resolve by title
      "tags": ["photo", "analysis", "debris"],
      "createdAt": "2024-01-15T10:00:00.000Z",
      "updatedAt": "2024-01-15T10:00:00.000Z"
    }
  ]
}`}
        </pre>
      </div>
    </div>
  )
}
