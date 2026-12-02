import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AttendancePage } from './pages/AttendancePage'
import { GroupsPage } from './pages/GroupsPage'
import { TeacherAttendancePage } from './pages/TeacherAttendancePage'

const mockSaveGroup = vi.fn(async (group) => group)

const mockGroups = [
  {
    id: 'g-grammar',
    name: 'Morning Grammar',
    course: 'Grammar',
    teacher: 'Azizbek Karimov',
    room: '101-xona',
    weekdays: ['Du', 'Chor', 'Ju'],
    time: '09:00',
    startDate: '2026-09-01',
    endDate: '2027-03-01',
    activeStudents: 1,
    graduateStudents: 0,
    active: true,
    topicScoreMode: 'TOPIC' as const,
  },
  {
    id: 'g-cefr',
    name: 'New CEFR afternoon',
    course: 'Cefr',
    teacher: 'Azizbek Karimov',
    room: '102-xona',
    weekdays: ['Se', 'Pay', 'Sha'],
    time: '14:00',
    startDate: '2026-09-01',
    endDate: '2027-03-01',
    activeStudents: 1,
    graduateStudents: 0,
    active: true,
    topicScoreMode: 'READING' as const,
  },
  {
    id: 'g-pre-ielts',
    name: 'PRE-IELTS juft kuni',
    course: 'Grammar',
    teacher: 'Azizbek Karimov',
    room: '103-xona',
    weekdays: ['Se', 'Pay', 'Sha'],
    time: '16:00',
    startDate: '2026-09-01',
    endDate: '2027-03-01',
    activeStudents: 1,
    graduateStudents: 0,
    active: true,
    topicScoreMode: 'READING' as const,
  },
]

vi.mock('./features/groups/group.dependencies', () => ({
  groupRepository: {
    list: vi.fn(async () => mockGroups),
    save: (group: unknown) => mockSaveGroup(group),
    setActive: vi.fn(async () => {}),
    unlinkTelegram: vi.fn(async () => {}),
    listStudents: vi.fn(async () => []),
    addStudent: vi.fn(async () => {}),
    removeStudent: vi.fn(async () => {}),
  },
}))

vi.mock('./features/courses/course.dependencies', () => ({
  courseRepository: {
    list: vi.fn(async () => [
      { id: 'c1', title: 'Grammar', description: '', durationMonths: 6, pricePerMonth: 500000, groupsCount: 1, studentsCount: 1, active: true },
      { id: 'c2', title: 'Cefr', description: '', durationMonths: 6, pricePerMonth: 600000, groupsCount: 1, studentsCount: 1, active: true },
      { id: 'c3', title: 'Pre Cefr', description: '', durationMonths: 6, pricePerMonth: 550000, groupsCount: 0, studentsCount: 0, active: true },
    ]),
  },
}))

vi.mock('./features/teachers/teacher.dependencies', () => ({
  teacherRepository: {
    list: vi.fn(async () => [
      { id: 't1', firstName: 'Azizbek', lastName: 'Karimov', phone: '+998901234567', salaryType: 'percent', rate: 50, active: true, groups: [] },
    ]),
  },
}))

vi.mock('./features/rooms/room.dependencies', () => ({
  roomRepository: {
    list: vi.fn(async () => [{ id: 'r1', name: '101-xona', active: true }]),
  },
}))

vi.mock('./features/students/student.dependencies', () => ({
  studentRepository: {
    list: vi.fn(async () => []),
  },
}))

function buildSession(groupId: string) {
  const grp = mockGroups.find((g) => g.id === groupId) ?? mockGroups[0]
  return {
    groupId: grp.id,
    groupName: grp.name,
    topicScoreMode: grp.topicScoreMode,
    date: '2026-09-16',
    homeworkText: 'Mavzu: Unit 1\nVazifa: Ex 1-3',
    rows: [
      {
        studentId: 's1',
        studentCode: 'ST101',
        studentName: 'Sardor Abdullayev',
        status: 'came' as const,
        rating: 85,
        homeworkScore: 80,
        topicScore: 90,
        dictionaryScore: 85,
        homeworkDone: true,
        comment: '',
        lockedByAdmin: false,
      },
    ],
  }
}

vi.mock('./features/attendance/attendance.dependencies', () => ({
  attendanceRepository: {
    get: vi.fn(async (groupId: string) => buildSession(groupId)),
    getMonthly: vi.fn(async (groupId: string, month: string) => ({
      groupId,
      groupName: 'Group',
      month,
      daysInMonth: 30,
      lessonDates: [],
      days: [],
      students: [],
      stats: { totalStudents: 0, totalLessons: 0, averageAttendancePercentage: 0 },
    })),
    save: vi.fn(async (s) => s),
    broadcast: vi.fn(async () => ({ success: true, count: 1 })),
  },
}))

vi.mock('./features/teacher-attendance/teacherAttendance.dependencies', () => ({
  teacherAttendanceRepository: {
    listGroups: vi.fn(async () =>
      mockGroups.map((g) => ({
        id: g.id,
        name: g.name,
        topicScoreMode: g.topicScoreMode,
        telegramChatId: null,
        telegramChatTitle: null,
      })),
    ),
    get: vi.fn(async (groupId: string) => buildSession(groupId)),
    save: vi.fn(async (s) => s),
    broadcast: vi.fn(async () => ({ success: true, count: 1 })),
  },
}))

function renderRoute(initialRoute: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/groups" element={<GroupsPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/teacher/attendance" element={<TeacherAttendancePage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Group topicScoreMode (Dars % vs Reading %)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    localStorage.clear()
  })

  it('auto-selects READING for CEFR/Pre-CEFR courses in GroupForm and saves topicScoreMode', async () => {
    const user = userEvent.setup()
    renderRoute('/groups')

    await screen.findByText('New CEFR afternoon', {}, { timeout: 5000 })
    await user.click(screen.getByRole('button', { name: 'Guruh qo‘shish' }))

    const dialog = await screen.findByRole('dialog', {}, { timeout: 5000 })
    const modeSelect = within(dialog).getByLabelText('Davomatdagi 2-baho ustuni')
    expect(modeSelect).toHaveValue('TOPIC')

    await user.type(within(dialog).getByLabelText('Nomi'), 'Pre Cefr Evening')
    await user.selectOptions(within(dialog).getByLabelText('Kurs'), 'Pre Cefr')
    expect(modeSelect).toHaveValue('READING')

    await user.selectOptions(within(dialog).getByLabelText('O‘qituvchi'), 'Azizbek Karimov')
    await user.type(within(dialog).getByLabelText('Auditoriya'), '101')
    await user.click(within(dialog).getByRole('button', { name: 'Saqlash' }))

    expect(mockSaveGroup).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Pre Cefr Evening',
        course: 'Pre Cefr',
        topicScoreMode: 'READING',
      }),
    )
  })

  it('allows manual override of topicScoreMode and preserves saved mode when editing existing group', async () => {
    const user = userEvent.setup()
    renderRoute('/groups')

    await screen.findByText('PRE-IELTS juft kuni', {}, { timeout: 5000 })
    await user.click(screen.getByRole('button', { name: 'PRE-IELTS juft kuni guruhini tahrirlash' }))

    const editDialog = await screen.findByRole('dialog', {}, { timeout: 5000 })
    const editSelect = within(editDialog).getByLabelText('Davomatdagi 2-baho ustuni')
    expect(editSelect).toHaveValue('READING')

    await user.selectOptions(editSelect, 'TOPIC')
    expect(editSelect).toHaveValue('TOPIC')

    await user.click(within(editDialog).getByRole('button', { name: 'Saqlash' }))
    expect(mockSaveGroup).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'g-pre-ielts',
        course: 'Grammar',
        topicScoreMode: 'TOPIC',
      }),
    )
  })

  it('renders Reading / Listening % on AttendancePage for READING groups', async () => {
    renderRoute('/attendance?group=g-cefr&date=2026-09-16&view=daily')

    expect(await screen.findByRole('columnheader', { name: 'Reading / Listening %' }, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Dars %' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Sardor Abdullayev reading va listening bahosi')).toHaveValue(90)
  })

  it('renders Dars % on AttendancePage for TOPIC groups', async () => {
    renderRoute('/attendance?group=g-grammar&date=2026-09-16&view=daily')

    expect(await screen.findByRole('columnheader', { name: 'Dars %' }, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Reading / Listening %' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Sardor Abdullayev dars bahosi')).toHaveValue(90)
  })

  it('renders Reading / Listening % on TeacherAttendancePage for READING groups', async () => {
    renderRoute('/teacher/attendance?group=g-cefr&date=2026-09-16')

    expect(await screen.findByRole('columnheader', { name: 'Reading / Listening %' }, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Dars %' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Sardor Abdullayev reading va listening bahosi')).toHaveValue(90)
  })

  it('renders Dars % on TeacherAttendancePage for TOPIC groups', async () => {
    renderRoute('/teacher/attendance?group=g-grammar&date=2026-09-16')

    expect(await screen.findByRole('columnheader', { name: 'Dars %' }, { timeout: 5000 })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Reading / Listening %' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Sardor Abdullayev dars bahosi')).toHaveValue(90)
  })
})
