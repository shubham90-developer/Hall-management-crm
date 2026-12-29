'use client'

import { useEffect, useMemo, useState } from 'react'
import { useSelector } from 'react-redux'
import Cookies from 'js-cookie'

import { PageType, StatType } from './types'

import type { RootState } from '@/store'
import { IBooking, useGetAllBookingsQuery } from '@/store/bookingApi'
import { useGetAllHallTypeQuery } from '@/store/hallTypeApi'
import { useGetAllInvoicesQuery } from '@/store/invoiceApi'

// Change this if your enquiry API route is different
const ENQUIRY_URL = '/enquiry'

interface IDashboardEnquiry {
  createdAt?: string
}

type Payment = { amount: number; paymentMethod: string; paidOn: string; kind: 'Hall' | 'Catering' }

// YYYY-MM-DD in local time
const toKey = (value?: string | Date | null) => {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const sum = <T>(list: T[], pick: (item: T) => number | undefined) => list.reduce((total, item) => total + Number(pick(item) || 0), 0)

const formatCurrency = (amount: number) => `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`

const hallBilled = (b: IBooking) => Number(b.hallFinalAmount || b.hallAmount || 0)
const cateringBilled = (b: IBooking) => Number(b.finalAmount || b.grandTotal || 0)
const dueOf = (b: IBooking) =>
  Math.max(0, hallBilled(b) - Number(b.hallAmountPaid ?? sum(b.hallPayments || [], (p) => p.amount))) +
  Math.max(0, cateringBilled(b) - Number(b.cateringAmountPaid ?? sum(b.cateringPayments || [], (p) => p.amount)))

// % change of this month compared with last month
const percentChange = (current: number, previous: number) => (previous ? (((current - previous) / previous) * 100).toFixed(1) : '0')

const useEnquiries = () => {
  const reduxToken = useSelector((state: RootState) => state.auth?.token)
  const [enquiries, setEnquiries] = useState<IDashboardEnquiry[] | null>(null)

  useEffect(() => {
    const token = reduxToken || Cookies.get('token')
    fetch(`${process.env.NEXT_PUBLIC_API_URL}${ENQUIRY_URL}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      cache: 'no-store',
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((json) => setEnquiries(Array.isArray(json.data) ? json.data : null))
      .catch(() => setEnquiries(null))
  }, [reduxToken])

  return enquiries
}

export const useStateData = () => {
  const { data: bookings = [] } = useGetAllBookingsQuery()
  const { data: halls = [] } = useGetAllHallTypeQuery()
  const { data: invoices = [] } = useGetAllInvoicesQuery()
  const enquiries = useEnquiries()

  const stateData: StatType[] = useMemo(() => {
    const now = new Date()
    const today = toKey(now)
    const thisMonth = today.slice(0, 7)
    const lastMonth = toKey(new Date(now.getFullYear(), now.getMonth() - 1, 1)).slice(0, 7)

    const all = Array.isArray(bookings) ? bookings : []
    const onlyBookings = all.filter((b) => (b.bookingType || 'Booking') === 'Booking')
    const parcels = all.filter((b) => b.bookingType === 'Parcel')
    const live = all.filter((b) => b.status !== 'Cancelled')
    const byStatus = (status: IBooking['status']) => onlyBookings.filter((b) => b.status === status)

    const payments: Payment[] = all.flatMap((b) => [
      ...(b.hallPayments || []).map((p) => ({ ...p, kind: 'Hall' as const })),
      ...(b.cateringPayments || []).map((p) => ({ ...p, kind: 'Catering' as const })),
    ])
    const paid = (list: Payment[]) => sum(list, (p) => p.amount)
    const cash = payments.filter((p) => /cash/i.test(p.paymentMethod || ''))
    const cheque = payments.filter((p) => /che(que|ck)/i.test(p.paymentMethod || ''))
    const online = payments.filter((p) => !cash.includes(p) && !cheque.includes(p))

    const countChange = <T>(list: T[], dateOf: (item: T) => string | undefined) => {
      const count = (month: string) => list.filter((item) => toKey(dateOf(item)).startsWith(month)).length
      return percentChange(count(thisMonth), count(lastMonth))
    }
    const moneyChange = (list: Payment[]) => {
      const total = (month: string) => paid(list.filter((p) => toKey(p.paidOn).startsWith(month)))
      return percentChange(total(thisMonth), total(lastMonth))
    }

    const card = (name: string, amount: string | number, icon: string, variant: string, url: string, change = '0') =>
      ({ name, amount: String(amount), icon, variant, url, change }) as StatType

    const bookingCard = (name: string, list: IBooking[], icon: string, variant: string) =>
      card(
        name,
        list.length,
        icon,
        variant,
        '/bookings',
        countChange(list, (b) => b.createdAt),
      )

    const moneyCard = (name: string, list: Payment[], icon: string, variant: string) =>
      card(name, formatCurrency(paid(list)), icon, variant, '/reports', moneyChange(list))

    const activeInvoices = invoices.filter((i) => i.status !== 'Cancelled')

    return [
      // Activity
      card(
        'Total Enquiries',
        enquiries ? enquiries.length : '--',
        'bx:message-dots',
        'primary',
        '/enquiries',
        countChange(enquiries || [], (e) => e.createdAt),
      ),
      bookingCard('Total Bookings', onlyBookings, 'solar:bookmark-square-bold-duotone', 'primary'),
      bookingCard('Total Parcels', parcels, 'bx:package', 'info'),
      bookingCard('Confirmed Bookings', byStatus('Confirmed'), 'bx:check-circle', 'success'),
      bookingCard('Pencil Bookings', byStatus('Pencil'), 'bx:pencil', 'secondary'),
      bookingCard('NB Bookings', byStatus('NB'), 'bx:receipt', 'info'),
      bookingCard('Cancelled Bookings', byStatus('Cancelled'), 'bx:x-circle', 'danger'),

      // Functions
      card('Today’s Functions', live.filter((b) => toKey(b.functionDate) === today).length, 'bxs:backpack', 'success', '/functions'),
      card('Upcoming Functions', live.filter((b) => toKey(b.functionDate) > today).length, 'bx:calendar-event', 'warning', '/functions'),
      card('This Month Functions', live.filter((b) => toKey(b.functionDate).startsWith(thisMonth)).length, 'bx:calendar', 'primary', '/functions'),
      card('Total Halls', halls.filter((h) => !h.isDeleted).length, 'bx:building-house', 'secondary', '/hall-type'),
      card(
        'Total Invoices',
        activeInvoices.length,
        'bx:file',
        'info',
        '/invoices',
        countChange(activeInvoices, (i) => i.createdAt),
      ),

      // Money
      card('Total Billed', formatCurrency(sum(live, (b) => hallBilled(b) + cateringBilled(b))), 'bx:wallet', 'primary', '/reports'),
      moneyCard('Received Collection', payments, 'bx:dollar-circle', 'success'),
      card('Pending Collection', formatCurrency(sum(live, dueOf)), 'bx:time-five', 'warning', '/reports'),
      moneyCard(
        'Today’s Collection',
        payments.filter((p) => toKey(p.paidOn) === today),
        'bx:money',
        'success',
      ),
      card(
        'This Month Collection',
        formatCurrency(paid(payments.filter((p) => toKey(p.paidOn).startsWith(thisMonth)))),
        'bx:trending-up',
        'success',
        '/reports',
        moneyChange(payments),
      ),
      moneyCard(
        'Hall Payment',
        payments.filter((p) => p.kind === 'Hall'),
        'bx:building',
        'warning',
      ),
      moneyCard(
        'Catering Payment',
        payments.filter((p) => p.kind === 'Catering'),
        'bx:restaurant',
        'info',
      ),
      moneyCard('Cash Collection', cash, 'bx:money-withdraw', 'success'),
      moneyCard('Online Collection', online, 'bx:mobile-alt', 'primary'),
      moneyCard('Cheque Collection', cheque, 'bx:notepad', 'secondary'),
    ]
  }, [bookings, halls, invoices, enquiries])

  return stateData
}

export const pagesList: PageType[] = [
  {
    path: 'larkon/ecommerce.html',
    views: 465,
    rate: '4.4',
    variant: 'success',
  },
  {
    path: 'larkon/dashboard.html',
    views: 426,
    rate: '20.4',
    variant: 'danger',
  },
]
