'use client'

import { useMemo, useState } from 'react'
import { Fraunces, Manrope } from 'next/font/google'
import FullCalendar from '@fullcalendar/react'
import dayGridPlugin from '@fullcalendar/daygrid'
import interactionPlugin, { type DateClickArg, type DropArg } from '@fullcalendar/interaction'
import timeGridPlugin from '@fullcalendar/timegrid'
import listPlugin from '@fullcalendar/list'
import bootstrapPlugin from '@fullcalendar/bootstrap'
import { useGetAllHallTypeQuery } from '@/store/hallTypeApi' // change to your file path
import { useGetAllEnquiryQuery } from '@/store/enquiryApi' // change to your file path

import type { CalendarProps } from '@/types/component-props'
import type { DatesSetArg, EventClickArg, EventDropArg, EventInput } from '@fullcalendar/core/index.js'

const fraunces = Fraunces({ subsets: ['latin'] })
const manrope = Manrope({ subsets: ['latin'] })

// Light [background, text] pairs for the top cards; hall cards cycle through HALL_TONES
const TOTAL_TONE = ['#eef2ff', '#3730a3']
const ENQUIRY_TONE = ['#fff7ed', '#9a3412']
const HALL_TONES = [
  ['#ecfdf5', '#065f46'],
  ['#fdf2f8', '#9d174d'],
  ['#f0f9ff', '#075985'],
  ['#faf5ff', '#6b21a8'],
  ['#fefce8', '#854d0e'],
]

const LEGEND = [
  { label: 'Old', color: '#9ca3af' },
  { label: 'This week', color: '#f59e0b' },
  { label: 'Next week', color: '#15803d' },
  { label: 'Later', color: '#4f46e5' },
]

const startOfDay = (date: Date) => {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

// Week runs Sunday to Saturday, same as the calendar columns
const getPeriodClass = (start: Date | null, end: Date | null) => {
  if (!start) return 'hm-later'
  const today = startOfDay(new Date())
  const lastMoment = end ? new Date(end.getTime() - 1) : start
  if (lastMoment < today) return 'hm-old'

  const nextWeek = new Date(today)
  nextWeek.setDate(today.getDate() - today.getDay() + 7)
  const weekAfter = new Date(nextWeek)
  weekAfter.setDate(nextWeek.getDate() + 7)

  if (start < nextWeek) return 'hm-this-week'
  if (start < weekAfter) return 'hm-next-week'
  return 'hm-later'
}

// Accepts a hall id, 'Hall 1', { _id }, { hallName }, or an array of these
const readNames = (value: unknown, byId: Map<string, string>): string[] => {
  if (!value) return []
  if (Array.isArray(value)) return value.flatMap((item) => readNames(item, byId))
  if (typeof value === 'string') {
    const name = byId.get(value) ?? (/^[a-f\d]{24}$/i.test(value) ? '' : value.trim())
    return name ? [name] : []
  }
  if (typeof value === 'object') {
    const hall = value as Record<string, unknown>
    return readNames(hall.hallName ?? hall.name ?? hall.hallType ?? hall._id, byId)
  }
  return []
}

const getHallNames = (title = '', props: Record<string, any> = {}, byId: Map<string, string>): string[] => {
  const data = props.booking ?? props
  for (const value of [data.hallName, data.hallNames, data.hall, data.halls, data.hallType, data.hallTypeId]) {
    const names = readNames(value, byId)
    if (names.length) return Array.from(new Set(names))
  }
  // Fallback: "12:00 PM - 2:00 PM | 🏢 Hall 1"
  if (!title.includes('|')) return []
  const name = title
    .split('|')
    .pop()
    ?.replace(/[^\p{L}\p{M}\p{N}\s&()-]/gu, '')
    .trim()
  return name ? [name] : []
}

const isEnquiry = (title = '', props: Record<string, any> = {}) =>
  /enquiry|inquiry/i.test([title, props.type, props.status, props.booking?.status].join(' '))

const Calendar = ({ events, onDateClick, onDrop, onEventClick, onEventDrop }: CalendarProps) => {
  const [range, setRange] = useState<{ start: number; end: number } | null>(null)

  const { data: hallTypes } = useGetAllHallTypeQuery()

  const { data: enquiries } = useGetAllEnquiryQuery()

  // Enquiries asking for any date in the period on screen (createdAt if no date was given)
  const enquiryCount = useMemo(
    () =>
      (enquiries ?? []).filter((item) => {
        if (!item || item.isDeleted || item.isParcel) return false
        if (!range) return true
        const dates = [item.date1, item.date2, item.date3].filter(Boolean)
        return (dates.length ? dates : [item.createdAt]).some((date) => {
          const time = new Date(date as string).getTime()
          return time >= range.start && time < range.end
        })
      }).length,
    [enquiries, range],
  )

  // Counts for the period currently on screen
  const stats = useMemo(() => {
    let total = 0
    // One entry per hall from the API, so halls with 0 bookings also show
    const activeHalls = (hallTypes ?? []).filter((hall) => !hall.isDeleted)
    const byId = new Map(activeHalls.map((hall) => [hall._id, hall.hallName]))
    const halls = new Map(activeHalls.map((hall) => [hall.hallName.trim().toLowerCase(), { label: hall.hallName, value: 0 }]))

    ;((Array.isArray(events) ? events : []) as EventInput[]).forEach((event) => {
      if (range && event.start) {
        const time = new Date(event.start as string | number | Date).getTime()
        if (time < range.start || time >= range.end) return
      }
      if (isEnquiry(event.title, event.extendedProps)) return // not a booking
      total += 1
      getHallNames(event.title, event.extendedProps, byId).forEach((name) => {
        const hall = halls.get(name.toLowerCase())
        if (hall) hall.value += 1
      })
    })

    return { total, halls: Array.from(halls.values()) }
  }, [events, range, hallTypes])

  const cards = [
    { label: 'Total bookings', value: stats.total, tone: TOTAL_TONE },
    { label: 'Enquiries', value: enquiryCount, tone: ENQUIRY_TONE },
    ...stats.halls.map(({ label, value }, i) => ({ label, value, tone: HALL_TONES[i % HALL_TONES.length] })),
  ]

  const handleDatesSet = (arg: DatesSetArg) => {
    const start = arg.view.currentStart.getTime()
    const end = arg.view.currentEnd.getTime()
    setRange((prev) => (prev?.start === start && prev?.end === end ? prev : { start, end }))
  }
  const handleDateClick = (arg: DateClickArg) => {
    if (startOfDay(arg.date) < startOfDay(new Date())) return
    onDateClick(arg)
  }
  const handleEventClick = (arg: EventClickArg) => {
    const popoverCloseBtn = document.querySelector('.fc-popover-close') as HTMLElement | null
    popoverCloseBtn?.click()

    onEventClick(arg)
  }
  const handleDrop = (arg: DropArg) => {
    onDrop(arg)
  }
  const handleEventDrop = (arg: EventDropArg) => {
    onEventDrop(arg)
  }

  return (
    <div className={`hm-cal mt-4 mt-lg-0 ${manrope.className}`}>
      <style>{`
        .hm-cal, .hm-cal * { font-family: ${manrope.style.fontFamily} !important; }
        .hm-cal .fc .fc-toolbar-title { font-family: ${fraunces.style.fontFamily} !important; }
      `}</style>
      <style>{styles}</style>

      <div className="hm-stats">
        {cards.map(({ label, value, tone: [background, color] }) => (
          <div key={label} className="hm-stat" style={{ background, color }}>
            <span className="hm-stat-label">{label}</span>
            <span className="hm-stat-value">{value}</span>
          </div>
        ))}
      </div>

      <div className="hm-legend">
        {LEGEND.map(({ label, color }) => (
          <span key={label}>
            <i style={{ background: color }} />
            {label}
          </span>
        ))}
      </div>

      <div id="calendar">
        <FullCalendar
          initialView="dayGridMonth"
          plugins={[dayGridPlugin, interactionPlugin, timeGridPlugin, listPlugin, bootstrapPlugin]}
          themeSystem="bootstrap"
          bootstrapFontAwesome={false}
          handleWindowResize={true}
          slotDuration="00:15:00"
          slotMinTime="08:00:00"
          slotMaxTime="19:00:00"
          buttonText={{ today: 'Today', month: 'Month', week: 'Week', day: 'Day', list: 'List', prev: 'Prev', next: 'Next' }}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: '',
            // right: 'dayGridMonth,timeGridWeek,timeGridDay,listMonth',
          }}
          // height={height - 200}
          dayMaxEventRows={1}
          editable={true}
          selectable={true}
          droppable={true}
          events={events}
          datesSet={handleDatesSet}
          dateClick={handleDateClick}
          dayCellClassNames={(arg) => {
            const period = getPeriodClass(arg.date, null)
            return period === 'hm-old' ? ['fc-day-past-disabled'] : [`${period}-day`]
          }}
          eventClassNames={(arg) => ['hm-event', getPeriodClass(arg.event.start, arg.event.end)]}
          eventClick={handleEventClick}
          drop={handleDrop}
          eventDrop={handleEventDrop}
        />
      </div>
    </div>
  )
}

const styles = `
.hm-cal {
  --hm-surface: #ffffff;
  --hm-soft: #f8fafc;
  --hm-line: #e5e7eb;
  --hm-text: #1e293b;
  --hm-muted: #64748b;
  color: var(--hm-text);
}
[data-bs-theme='dark'] .hm-cal {
  --hm-surface: #1e212b;
  --hm-soft: #272b37;
  --hm-line: #373c4a;
  --hm-text: #f1f5f9;
  --hm-muted: #a3adbf;
}

.hm-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin-bottom: 16px; }
.hm-stat { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 16px 18px; border-radius: 16px; border: 1px solid rgba(100, 116, 139, 0.14); }
.hm-stat-label { font-size: 14px; font-weight: 600; }
.hm-stat-value { font-size: 28px; font-weight: 800; line-height: 1; }

.hm-legend { display: flex; flex-wrap: wrap; gap: 16px; margin-bottom: 16px; font-size: 13px; font-weight: 600; color: var(--hm-muted); }
.hm-legend span { display: flex; align-items: center; gap: 6px; }
.hm-legend i { width: 12px; height: 12px; border-radius: 4px; }

.hm-cal .fc .fc-toolbar-title { font-size: 22px; font-weight: 800; color: var(--hm-text); }
.hm-cal .fc .fc-toolbar .btn { background: var(--hm-surface); border: 1px solid var(--hm-line); border-radius: 10px; color: var(--hm-text); font-weight: 700; padding: 8px 16px; }
.hm-cal .fc .fc-toolbar .btn:hover { background: var(--hm-soft); }
.hm-cal .fc .fc-toolbar .btn:focus-visible { outline: 3px solid #4f46e5; outline-offset: 2px; }
.hm-cal .fc .fc-toolbar .btn:disabled { opacity: 0.5; }
.hm-cal .fc .fc-toolbar .btn-group { gap: 6px; }

.hm-cal .fc .fc-scrollgrid { border: 1px solid var(--hm-line) !important; border-radius: 16px; overflow: hidden; background: var(--hm-surface); }
.hm-cal .fc th, .hm-cal .fc td { border-color: var(--hm-line) !important; }
.hm-cal .fc .fc-col-header-cell { background: var(--hm-soft); padding: 10px 0; }
.hm-cal .fc .fc-col-header-cell-cushion { color: var(--hm-muted); font-weight: 700; text-decoration: none; }
.hm-cal .fc .fc-daygrid-day { cursor: pointer; }
.hm-cal .fc .fc-daygrid-day:hover { background: var(--hm-soft); }
.hm-cal .fc .fc-daygrid-day-number { display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; margin: 4px; border-radius: 50%; font-size: 15px; font-weight: 700; color: var(--hm-text); text-decoration: none; }
.hm-cal .fc .fc-day-past-disabled { background: var(--hm-soft) !important; cursor: not-allowed; }
.hm-cal .fc .fc-day-past-disabled .fc-daygrid-day-number { color: var(--hm-muted); }
.hm-cal .fc .fc-day-today { background: rgba(79, 70, 229, 0.08) !important; }
.hm-cal .fc .fc-day-today .fc-daygrid-day-number { background: #4f46e5; color: #fff; }

.hm-cal .fc .hm-event { --hm-bg: #4f46e5; --hm-fg: #fff; background: var(--hm-bg) !important; border: 0; border-radius: 8px; padding: 4px 8px; margin: 2px 4px; font-size: 13px; font-weight: 700; cursor: pointer; }
.hm-cal .fc .hm-event.hm-old { --hm-bg: #d1d5db; --hm-fg: #374151; }
.hm-cal .fc .hm-event.hm-this-week { --hm-bg: #fbbf24; --hm-fg: #422006; }
.hm-cal .fc .hm-event.hm-next-week { --hm-bg: #15803d; }
.hm-cal .fc .hm-event, .hm-cal .fc .hm-event * { color: var(--hm-fg) !important; }
.hm-cal .fc .hm-event .fc-daygrid-event-dot { border-color: var(--hm-fg); }

.hm-cal .fc .fc-daygrid-more-link { margin-left: 6px; font-size: 13px; font-weight: 800; color: #4f46e5; }
[data-bs-theme='dark'] .hm-cal .fc .fc-daygrid-more-link { color: #a5b4fc; }
.hm-cal .fc .fc-popover { z-index: 1040 !important; background: var(--hm-surface); border-radius: 12px; overflow: hidden; }
.hm-cal .fc .fc-popover-header { background: var(--hm-soft); }

/* Light pastel theme */
.hm-cal .fc .fc-col-header-cell.fc-day-sun { background: #ffe4e6; }
.hm-cal .fc .fc-col-header-cell.fc-day-sun .fc-col-header-cell-cushion { color: #be123c; }
.hm-cal .fc .fc-daygrid-day.fc-day-sun:not(.fc-day-past-disabled):hover { box-shadow: inset 0 0 0 2px #ffe4e6; }
.hm-cal .fc .fc-col-header-cell.fc-day-mon { background: #e0e7ff; }
.hm-cal .fc .fc-col-header-cell.fc-day-mon .fc-col-header-cell-cushion { color: #4338ca; }
.hm-cal .fc .fc-daygrid-day.fc-day-mon:not(.fc-day-past-disabled):hover { box-shadow: inset 0 0 0 2px #e0e7ff; }
.hm-cal .fc .fc-col-header-cell.fc-day-tue { background: #e0f2fe; }
.hm-cal .fc .fc-col-header-cell.fc-day-tue .fc-col-header-cell-cushion { color: #0369a1; }
.hm-cal .fc .fc-daygrid-day.fc-day-tue:not(.fc-day-past-disabled):hover { box-shadow: inset 0 0 0 2px #e0f2fe; }
.hm-cal .fc .fc-col-header-cell.fc-day-wed { background: #ccfbf1; }
.hm-cal .fc .fc-col-header-cell.fc-day-wed .fc-col-header-cell-cushion { color: #0f766e; }
.hm-cal .fc .fc-daygrid-day.fc-day-wed:not(.fc-day-past-disabled):hover { box-shadow: inset 0 0 0 2px #ccfbf1; }
.hm-cal .fc .fc-col-header-cell.fc-day-thu { background: #ede9fe; }
.hm-cal .fc .fc-col-header-cell.fc-day-thu .fc-col-header-cell-cushion { color: #6d28d9; }
.hm-cal .fc .fc-daygrid-day.fc-day-thu:not(.fc-day-past-disabled):hover { box-shadow: inset 0 0 0 2px #ede9fe; }
.hm-cal .fc .fc-col-header-cell.fc-day-fri { background: #fce7f3; }
.hm-cal .fc .fc-col-header-cell.fc-day-fri .fc-col-header-cell-cushion { color: #be185d; }
.hm-cal .fc .fc-daygrid-day.fc-day-fri:not(.fc-day-past-disabled):hover { box-shadow: inset 0 0 0 2px #fce7f3; }
.hm-cal .fc .fc-col-header-cell.fc-day-sat { background: #ffedd5; }
.hm-cal .fc .fc-col-header-cell.fc-day-sat .fc-col-header-cell-cushion { color: #c2410c; }
.hm-cal .fc .fc-daygrid-day.fc-day-sat:not(.fc-day-past-disabled):hover { box-shadow: inset 0 0 0 2px #ffedd5; }
.hm-cal .fc .fc-toolbar { padding: 14px; border-radius: 16px; background: linear-gradient(90deg, #eef2ff, #f5f3ff, #fdf2f8); }
.hm-cal .fc .fc-toolbar-title { color: #3730a3; }
.hm-cal .fc .fc-toolbar .btn { background: #fff; border-color: #e0e7ff; color: #4338ca; }
.hm-cal .fc .fc-toolbar .btn:hover { background: #e0e7ff; }
.hm-cal .fc .fc-day-today { background: #ede9fe !important; box-shadow: inset 0 0 0 2px #a78bfa; }
.hm-cal .fc .fc-day-today .fc-daygrid-day-number { background: #7c3aed; color: #fff; }

/* Light booking chips */
.hm-cal .fc .hm-event { --hm-bg: #e0e7ff; --hm-fg: #3730a3; border-left: 4px solid var(--hm-fg); }
.hm-cal .fc .hm-event.hm-old { --hm-bg: #e5e7eb; --hm-fg: #4b5563; }
.hm-cal .fc .hm-event.hm-this-week { --hm-bg: #fef3c7; --hm-fg: #92400e; }
.hm-cal .fc .hm-event.hm-next-week { --hm-bg: #dcfce7; --hm-fg: #166534; }

/* Old dates: plain grey, disabled */
.hm-cal .fc .fc-daygrid-day.fc-day-past-disabled { background: #e5e7eb !important; cursor: not-allowed; }
.hm-cal .fc .fc-day-past-disabled .fc-daygrid-day-number { color: #9ca3af; }

/* Upcoming dates */
.hm-cal .fc .fc-daygrid-day.hm-this-week-day:not(.fc-day-today) { background: #fef3c7 !important; }
.hm-cal .fc .fc-daygrid-day.hm-next-week-day { background: #dcfce7 !important; }
.hm-cal .fc .fc-daygrid-day.hm-later-day { background: #ffffff !important; }
.hm-cal .fc .hm-this-week-day .fc-daygrid-day-number { color: #92400e; }
.hm-cal .fc .hm-next-week-day .fc-daygrid-day-number { color: #166534; }
.hm-cal .fc .fc-day-today .fc-daygrid-day-number { color: #fff; }

/* Upcoming bookings: solid, high-visibility chips */
.hm-cal .fc .hm-event.hm-old { --hm-bg: #9ca3af; --hm-fg: #111827; box-shadow: none; }
.hm-cal .fc .hm-event.hm-this-week { --hm-bg: #f59e0b; --hm-fg: #1f1300; }
.hm-cal .fc .hm-event.hm-next-week { --hm-bg: #15803d; --hm-fg: #ffffff; }
.hm-cal .fc .hm-event.hm-later { --hm-bg: #4f46e5; --hm-fg: #ffffff; }

[data-bs-theme='dark'] .hm-cal .fc .fc-daygrid-day.fc-day-past-disabled { background: #272b35 !important; }
[data-bs-theme='dark'] .hm-cal .fc .fc-daygrid-day.hm-this-week-day:not(.fc-day-today) { background: #3f3216 !important; }
[data-bs-theme='dark'] .hm-cal .fc .fc-daygrid-day.hm-next-week-day { background: #163524 !important; }
[data-bs-theme='dark'] .hm-cal .fc .fc-daygrid-day.hm-later-day { background: #1e212b !important; }
[data-bs-theme='dark'] .hm-cal .fc .hm-this-week-day .fc-daygrid-day-number { color: #fde68a; }
[data-bs-theme='dark'] .hm-cal .fc .hm-next-week-day .fc-daygrid-day-number { color: #bbf7d0; }

/* Every date box fully outlined and filled */
.hm-cal .fc .fc-scrollgrid { border: 1px solid #94a3b8 !important; border-radius: 0; overflow: visible; }
.hm-cal .fc .fc-scrollgrid th, .hm-cal .fc .fc-scrollgrid td { border: 1px solid #94a3b8 !important; }
.hm-cal .fc .fc-daygrid-day-frame { min-height: 110px; }
.hm-cal .fc .fc-daygrid-day.fc-day-past-disabled { background: #eceef2 !important; }
.hm-cal .fc .fc-daygrid-day:not(.fc-day-today) .fc-daygrid-day-number { color: #111827; opacity: 1; }
.hm-cal .fc .fc-day-other .fc-daygrid-day-top { opacity: 1; }

[data-bs-theme='dark'] .hm-cal .fc .fc-scrollgrid, [data-bs-theme='dark'] .hm-cal .fc .fc-scrollgrid th, [data-bs-theme='dark'] .hm-cal .fc .fc-scrollgrid td { border-color: #6b7280 !important; }
[data-bs-theme='dark'] .hm-cal .fc .fc-daygrid-day.fc-day-past-disabled { background: #272b35 !important; }
[data-bs-theme='dark'] .hm-cal .fc .fc-daygrid-day:not(.fc-day-today) .fc-daygrid-day-number { color: #fff; }

/* Type scale */
.hm-cal .hm-stat-label { font-size: 13px; font-weight: 700; }
.hm-cal .hm-stat-value { font-size: 24px; font-weight: 800; font-variant-numeric: tabular-nums; }
.hm-cal .hm-legend { font-size: 12px; }
.hm-cal .fc .fc-toolbar-title { font-size: 20px; font-weight: 600; }
.hm-cal .fc .fc-toolbar .btn { font-size: 13px; }
.hm-cal .fc .fc-col-header-cell-cushion { font-size: 13px; }
.hm-cal .fc .fc-daygrid-day-number { font-size: 13px; }
.hm-cal .fc .hm-event, .hm-cal .fc .fc-daygrid-more-link { font-size: 12px !important; line-height: 1.4; }

@media (max-width: 576px) {
  .hm-cal .fc .fc-toolbar { flex-direction: column; gap: 10px; }
  .hm-cal .fc .fc-daygrid-day-number { width: 28px; height: 28px; font-size: 13px; }
}
`

export default Calendar
