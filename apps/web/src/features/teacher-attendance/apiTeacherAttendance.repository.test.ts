import { afterEach, describe, expect, it, vi } from 'vitest'

import { ApiTeacherAttendanceRepository } from './apiTeacherAttendance.repository'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('ApiTeacherAttendanceRepository', () => {
  it('preserves topicScoreMode across listGroups, get, and save', async () => {
    const session = {
      groupId: '11111111-1111-4111-8111-111111111111',
      groupName: 'New CEFR afternoon',
      topicScoreMode: 'READING' as const,
      date: '2026-09-16',
      homeworkText: 'Mavzu: Reading 1',
      rows: [
        {
          studentId: '22222222-2222-4222-8222-222222222222',
          studentCode: 'ST101',
          studentName: 'Sardor Abdullayev',
          status: 'came' as const,
          rating: 90,
          homeworkDone: true,
          homeworkScore: 90,
          topicScore: 90,
          dictionaryScore: 90,
          comment: '',
          lockedByAdmin: false,
        },
      ],
    }

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          success: true,
          data: [
            {
              id: session.groupId,
              name: session.groupName,
              topicScoreMode: 'READING',
              telegramChatId: null,
              telegramChatTitle: null,
            },
          ],
        }),
      )
      .mockResolvedValueOnce(jsonResponse({ success: true, data: session }))
      .mockResolvedValueOnce(jsonResponse({ success: true, data: session }))

    vi.stubGlobal('fetch', fetchMock)

    const repo = new ApiTeacherAttendanceRepository()
    const groups = await repo.listGroups()
    expect(groups[0]?.topicScoreMode).toBe('READING')

    const fetched = await repo.get(session.groupId, session.date)
    expect(fetched.topicScoreMode).toBe('READING')

    const saved = await repo.save(fetched)
    expect(saved.topicScoreMode).toBe('READING')
  })
})
