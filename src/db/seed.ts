import { db } from './database'
import type { Case, Person, Note } from '../types'

export async function seedDatabase() {
  try {
    // Clear existing data
    await db.transaction('rw', db.tables, async () => {
      await Promise.all(db.tables.map(table => table.clear()))
    })

    // Seed sample data
    const caseData: Case = {
      title: 'Sample Research Case',
      summary: 'A sample case for testing',
      description: 'This is a detailed description of the sample research case.',
      status: 'active',
      dateOfIncident: new Date('2024-01-15'),
      tags: ['sample', 'test'],
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const personData: Person = {
      name: 'John Doe',
      role: 'Researcher',
      biography: 'A professional researcher with expertise in the field.',
      tags: ['researcher', 'expert'],
      createdAt: new Date(),
      updatedAt: new Date()
    }

    const noteData: Note = {
      title: 'Initial Research Notes',
      content: 'These are the initial notes for the research project.',
      type: 'general',
      tags: ['notes', 'initial'],
      createdAt: new Date(),
      updatedAt: new Date()
    }

    // Add data to database
    const caseId = await db.cases.add(caseData)
    const personId = await db.people.add(personData)
    const noteId = await db.notes.add(noteData)

    console.log('Database seeded successfully')
    console.log('Case ID:', caseId)
    console.log('Person ID:', personId)
    console.log('Note ID:', noteId)

  } catch (error) {
    console.error('Error seeding database:', error)
  }
}
