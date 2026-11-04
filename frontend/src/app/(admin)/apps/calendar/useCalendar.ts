'use client'
import { DateClickArg, Draggable } from '@fullcalendar/interaction'
import { EventClickArg, EventDropArg, EventInput } from '@fullcalendar/core'
import { useEffect, useMemo, useState } from 'react'
import { useGetAllBookingsQuery } from '@/store/bookingApi'

const formatTime = (minutes: number | string) => {
  const totalMinutes = Number(minutes)
  const h24 = Math.floor(totalMinutes / 60)
  const m = totalMinutes % 60
  const h = h24 % 12 || 12
  const ampm = h24 < 12 ? 'AM' : 'PM'
  return `${h}:${m.toString().padStart(2, '0')} ${ampm}`
}
const useCalendar = () => {
  const [show, setShow] = useState(false)
  const [isEditable, setIsEditable] = useState(false)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null)

  // ── Fetch all bookings ────────────────────────────────────────────
  const { data: bookings = [] } = useGetAllBookingsQuery()

  // ── Map bookings to calendar events ──────────────────────────────
  const events: EventInput[] = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const in3Days = new Date(today)
    in3Days.setDate(today.getDate() + 3)

    return bookings
      .filter((booking) => booking.status !== 'Cancelled') // cancelled bookings are not shown on the calendar
      .map((booking) => {
        const functionDate = new Date(booking.functionDate)
        functionDate.setHours(0, 0, 0, 0)

        // multi-day function: still "ongoing" (not past) until its last day
        const lastDate = booking.functionEndDate ? new Date(booking.functionEndDate) : new Date(booking.functionDate)
        lastDate.setHours(0, 0, 0, 0)

        const isPast = lastDate < today
        // includes a multi-day function that already started and is still running
        const isNext3Days = lastDate >= today && functionDate <= in3Days
        const isUpcoming = functionDate > in3Days
        const isParcel = booking.bookingType === 'Parcel'

        let className = ''
        if (isParcel) {
          className = 'bg-info text-white' // blue — parcel, overrides status/date coloring
        } else if (booking.status === 'Pencil') {
          className = 'bg-warning text-dark' // yellow — pencil, overrides date coloring
        } else if (isPast) {
          className = 'bg-secondary text-white' // grey — past
        } else if (isNext3Days) {
          className = 'bg-warning text-dark' // yellow — next 3 days
        } else if (isUpcoming) {
          className = 'bg-success text-white' // green — upcoming
        }

        const title = isParcel
          ? `📦 Parcel | ${booking.enquiry?.customerName ?? 'N/A'}`
          : `${formatTime(booking.startTime ?? 0)} - ${formatTime(booking.endTime ?? 0)} | ${booking.hall?.hallName ?? ''}`

        const startStr = booking.functionDate.split('T')[0]

        // FullCalendar's all-day end date is exclusive, so add 1 day to show the last day
        let endStr: string | undefined
        if (booking.functionEndDate) {
          const endDay = new Date(booking.functionEndDate.split('T')[0] + 'T00:00:00Z')
          endDay.setUTCDate(endDay.getUTCDate() + 1)
          endStr = endDay.toISOString().split('T')[0]
        }

        return {
          id: booking._id,
          title,
          start: startStr,
          ...(endStr && endStr > startStr ? { end: endStr } : {}),
          allDay: true,
          className,
          extendedProps: {
            status: booking.status,
            bookingType: booking.bookingType,
            hall: booking.hall?.hallName,
            startTime: booking.startTime,
            endTime: booking.endTime,
            customerName: booking.enquiry?.customerName ?? 'N/A',
            mobileNo: booking.enquiry?.mobileNo ?? '-',
          },
        }
      })
  }, [bookings])

  const onOpenModal = () => setShow(true)

  const onCloseModal = () => {
    setShow(false)
    setSelectedDate('')
    setSelectedBookingId(null)
    setIsEditable(false)
  }

  useEffect(() => {
    const draggableEl = document.getElementById('external-events')
    if (draggableEl) {
      new Draggable(draggableEl, { itemSelector: '.external-event' })
    }
  }, [])

  // ── Date click → new booking ──────────────────────────────────────
  const onDateClick = (arg: DateClickArg) => {
    setSelectedDate(arg.dateStr)
    setIsEditable(false)
    setSelectedBookingId(null)
    onOpenModal()
  }

  // ── Event click → edit booking ────────────────────────────────────
  const onEventClick = (arg: EventClickArg) => {
    setSelectedBookingId(String(arg.event.id))
    setSelectedDate('')
    setIsEditable(true)
    onOpenModal()
  }

  const onDrop = () => {}
  const onEventDrop = () => {}

  const createNewEvent = () => {
    setIsEditable(false)
    setSelectedBookingId(null)
    onOpenModal()
  }

  return {
    show,
    isEditable,
    selectedDate,
    selectedBookingId,
    events,
    onDateClick,
    onEventClick,
    onDrop,
    onEventDrop,
    onCloseModal,
    createNewEvent,
  }
}

export default useCalendar
