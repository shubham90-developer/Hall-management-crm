'use client'

import React, { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useSelector } from 'react-redux'
import { Card, Col, Row } from 'react-bootstrap'
import Cookies from 'js-cookie'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
// @ts-ignore
import 'flatpickr/dist/flatpickr.min.css'
import CustomFlatpickr from '@/components/CustomFlatpickr'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import type { RootState } from '@/store'
import { IBooking, useGetAllBookingsQuery } from '@/store/bookingApi'
import { useGetAllInvoicesQuery } from '@/store/invoiceApi'
import { useGetAllHallTypeQuery } from '@/store/hallTypeApi'

// Change this if your enquiry API route is different
const ENQUIRY_URL = '/enquiry'

interface IReportEnquiry {
  _id: string
  createdAt?: string
  functionName?: { functionName?: string } | string
  customerName?: string
  mobileNo?: string
  email?: string
  guestCount?: number
  date1?: string
}

type Row_ = Record<string, string | number>

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const pad = (n: number) => String(n).padStart(2, '0')

// YYYY-MM-DD in local time
const toKey = (value?: string | Date | null) => {
  if (!value) return ''
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const fromKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const money = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`

// Shows every payment method found in the data, e.g. Cash, UPI, Cheque, Bank Transfer
const methodLabel = (method?: string) => {
  const key = (method || '').trim().toLowerCase().replace(/[_-]+/g, ' ')
  if (!key) return 'Not specified'
  if (key === 'upi') return 'UPI'
  return key.replace(/\b\w/g, (c) => c.toUpperCase())
}

const methodStyle = (name: string): [string, string] => {
  if (/cash/i.test(name)) return ['#059669', 'solar:banknote-bold-duotone']
  if (/upi|online|gpay|phone/i.test(name)) return ['#7c3aed', 'solar:smartphone-bold-duotone']
  if (/che(que|ck)/i.test(name)) return ['#d97706', 'solar:document-text-bold-duotone']
  if (/card/i.test(name)) return ['#db2777', 'solar:card-bold-duotone']
  if (/bank|neft|rtgs|imps/i.test(name)) return ['#0284c7', 'solar:buildings-bold-duotone']
  return ['#475569', 'solar:wallet-money-bold-duotone']
}

const COUNT_COLUMNS = ['Enquiries', 'Bookings', 'Parcels', 'Guests']
const PAGE_SIZE = 10

const headersOf = (rows: Row_[]) => (rows[0] ? Object.keys(rows[0]).filter((h) => h !== '_id') : [])
const formatCell = (header: string, value: string | number) => (typeof value === 'number' && !COUNT_COLUMNS.includes(header) ? money(value) : value)
const dateText = (value?: string) => (value ? new Date(value).toLocaleDateString('en-IN') : '--')

const sum = <T,>(list: T[], pick: (item: T) => number | undefined) => list.reduce((total, item) => total + Number(pick(item) || 0), 0)

const hallBilled = (b: IBooking) => Number(b.hallFinalAmount || b.hallAmount || 0)
const cateringBilled = (b: IBooking) => Number(b.finalAmount || b.grandTotal || 0)
const hallDue = (b: IBooking) => Math.max(0, hallBilled(b) - Number(b.hallAmountPaid ?? sum(b.hallPayments || [], (p) => p.amount)))
const cateringDue = (b: IBooking) => Math.max(0, cateringBilled(b) - Number(b.cateringAmountPaid ?? sum(b.cateringPayments || [], (p) => p.amount)))

const hallName = (b: IBooking) => b.hall?.hallName || 'No hall'
const categoryName = (b: IBooking) => b.functionType?.functionName || 'Other'

const Reports = () => {
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(String(now.getMonth()))
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [type, setType] = useState('all')
  const [hall, setHall] = useState('all')
  const [category, setCategory] = useState('all')
  const [status, setStatus] = useState('active')
  const [method, setMethod] = useState('all')

  const { data: bookings = [], isLoading, isError } = useGetAllBookingsQuery()
  const { data: invoices = [] } = useGetAllInvoicesQuery()
  const { data: halls = [] } = useGetAllHallTypeQuery()

  const [active, setActive] = useState('collection')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const tableRef = useRef<HTMLDivElement>(null)

  const openView = (key: string) => {
    setActive(key)
    setSearch('')
    setPage(1)
    tableRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
  }

  /* ---------- Enquiries ---------- */
  const reduxToken = useSelector((state: RootState) => state.auth?.token)
  const [enquiries, setEnquiries] = useState<IReportEnquiry[] | null>(null)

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

  /* ---------- Filters ---------- */
  const isRange = Boolean(fromDate || toDate)
  const inPeriod = (key: string) => {
    if (!key) return false
    if (isRange) return (!fromDate || key >= fromDate) && (!toDate || key <= toDate)
    return key.startsWith(month === 'all' ? `${year}-` : `${year}-${pad(Number(month) + 1)}`)
  }

  const matchesBooking = (b: IBooking) =>
    (type === 'all' || (b.bookingType || 'Booking') === type) &&
    (hall === 'all' || hallName(b) === hall) &&
    (category === 'all' || categoryName(b) === category) &&
    (status === 'all' || (status === 'active' ? b.status !== 'Cancelled' : b.status === status))

  // Payments are money actually received, so they stay even if the booking was cancelled later
  const payments = bookings
    .filter((b) => (status === 'active' ? true : status === 'all' || b.status === status))
    .filter((b) => (type === 'all' || (b.bookingType || 'Booking') === type) && (hall === 'all' || hallName(b) === hall))
    .filter((b) => category === 'all' || categoryName(b) === category)
    .flatMap((b) =>
      [...(b.hallPayments || []).map((p) => ({ ...p, kind: 'Hall' })), ...(b.cateringPayments || []).map((p) => ({ ...p, kind: 'Catering' }))].map(
        (p) => ({ ...p, booking: b, day: toKey(p.paidOn), group: methodLabel(p.paymentMethod) }),
      ),
    )
    .filter((p) => method === 'all' || p.group === method)

  const enquiryList = enquiries ?? Array.from(new Map(bookings.filter((b) => b.enquiry?._id).map((b) => [b.enquiry._id, b.enquiry])).values())

  // Single calculation used by the cards and every table
  const summarize = (within: (key: string) => boolean) => {
    const list = bookings.filter((b) => matchesBooking(b) && within(toKey(b.functionDate)))
    const paid = payments.filter((p) => within(p.day))
    const enquiryMatches = enquiryList.filter((e) => {
      const item = e as IReportEnquiry & { date1?: string }
      const name = typeof item.functionName === 'object' ? item.functionName?.functionName : ''
      return within(toKey(item.createdAt || item.date1)) && (category === 'all' || name === category)
    }) as IReportEnquiry[]

    return {
      list,
      paid,
      enquiries: enquiryMatches.length,
      enquiryMatches,
      bookings: list.filter((b) => (b.bookingType || 'Booking') === 'Booking').length,
      parcels: list.filter((b) => b.bookingType === 'Parcel').length,
      hallCollection: sum(
        paid.filter((p) => p.kind === 'Hall'),
        (p) => p.amount,
      ),
      cateringCollection: sum(
        paid.filter((p) => p.kind === 'Catering'),
        (p) => p.amount,
      ),
      collection: sum(paid, (p) => p.amount),
      // Cancelled bookings are never counted as billed or due
      billed: sum(
        list.filter((b) => b.status !== 'Cancelled'),
        (b) => hallBilled(b) + cateringBilled(b),
      ),
      hallDue: sum(
        list.filter((b) => b.status !== 'Cancelled'),
        hallDue,
      ),
      cateringDue: sum(
        list.filter((b) => b.status !== 'Cancelled'),
        cateringDue,
      ),
    }
  }

  const totals = summarize(inPeriod)

  const periodInvoices = invoices.filter((inv) => {
    const booking = bookings.find((b) => b._id === (inv.booking?._id ?? (inv.booking as unknown as string)))
    return inv.status !== 'Cancelled' && (booking ? matchesBooking(booking) : true) && inPeriod(toKey(booking?.functionDate || inv.createdAt))
  })

  /* ---------- Month / hall / category tables ---------- */
  const monthKeys: string[] = []
  if (isRange) {
    const start = fromKey(fromDate || toDate)
    const end = fromKey(toDate || fromDate)
    for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      monthKeys.push(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`)
    }
  } else {
    MONTHS.forEach((_, i) => monthKeys.push(`${year}-${pad(i + 1)}`))
  }

  const methods = Array.from(new Set(['Cash', 'UPI', 'Cheque', ...totals.paid.map((p) => p.group)]))
  const byMethod = (list: typeof payments, name: string) =>
    sum(
      list.filter((p) => p.group === name),
      (p) => p.amount,
    )

  const monthRows: Row_[] = monthKeys.map((key) => {
    const s = summarize((day) => day.startsWith(key) && (!isRange || inPeriod(day)))
    return {
      Month: `${MONTHS[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`,
      Enquiries: s.enquiries,
      Bookings: s.bookings,
      Parcels: s.parcels,
      'Hall Collection': s.hallCollection,
      'Catering Collection': s.cateringCollection,
      ...Object.fromEntries(methods.map((name) => [name, byMethod(s.paid, name)])),
      'Total Collection': s.collection,
      Due: s.hallDue + s.cateringDue,
    }
  })

  const groupRows = (label: string, nameOf: (b: IBooking) => string, extra: string[] = []): Row_[] => {
    const names = Array.from(new Set([...extra, ...totals.list.map(nameOf), ...totals.paid.map((p) => nameOf(p.booking))])).sort()
    return names.map((name) => {
      const list = totals.list.filter((b) => nameOf(b) === name && b.status !== 'Cancelled')
      const paid = totals.paid.filter((p) => nameOf(p.booking) === name)
      return {
        [label]: name,
        Bookings: totals.list.filter((b) => nameOf(b) === name).length,
        Billed: sum(list, (b) => hallBilled(b) + cateringBilled(b)),
        'Hall Collection': sum(
          paid.filter((p) => p.kind === 'Hall'),
          (p) => p.amount,
        ),
        'Catering Collection': sum(
          paid.filter((p) => p.kind === 'Catering'),
          (p) => p.amount,
        ),
        Due: sum(list, (b) => hallDue(b) + cateringDue(b)),
      }
    })
  }

  const activeHalls = halls.filter((h) => !h.isDeleted).map((h) => h.hallName)
  const hallRows = groupRows('Hall', hallName, hall === 'all' ? activeHalls : [hall])
  const categoryRows = groupRows('Category', categoryName)

  /* ---------- Rows for the table below the cards ---------- */
  const bookingRow = (b: IBooking): Row_ => ({
    _id: b._id,
    'Booking No': b.bookingNo || '--',
    Type: b.bookingType || 'Booking',
    Customer: b.enquiry?.customerName || '--',
    Mobile: b.enquiry?.mobileNo || '--',
    'Function Date': dateText(b.functionDate),
    Category: categoryName(b),
    Hall: hallName(b),
    Status: b.status,
    'Hall Amount': hallBilled(b),
    'Catering Amount': cateringBilled(b),
    Due: b.status === 'Cancelled' ? 0 : hallDue(b) + cateringDue(b),
  })

  const paymentRow = (p: (typeof payments)[number]): Row_ => ({
    _id: p.booking._id,
    'Receipt No': p.receiptNo || '--',
    'Paid On': dateText(p.paidOn),
    'Booking No': p.booking.bookingNo || '--',
    Customer: p.booking.enquiry?.customerName || '--',
    Hall: hallName(p.booking),
    For: p.kind,
    Method: p.group,
    Reference: p.paymentDetails?.upiId || p.paymentDetails?.chequeNo || '--',
    Bank: p.paymentDetails?.chequeBankName || '--',
    Amount: Number(p.amount || 0),
  })

  const liveList = totals.list.filter((b) => b.status !== 'Cancelled')

  const getRows = (key: string): Row_[] => {
    if (key.startsWith('method:')) return totals.paid.filter((p) => p.group === key.slice(7)).map(paymentRow)
    switch (key) {
      case 'enquiries':
        return totals.enquiryMatches.map((e) => ({
          Customer: e.customerName || '--',
          Mobile: e.mobileNo || '--',
          Email: e.email || '--',
          Category: (typeof e.functionName === 'object' && e.functionName?.functionName) || '--',
          Date: dateText(e.createdAt || e.date1),
          Guests: Number(e.guestCount || 0),
        }))
      case 'bookings':
        return totals.list.filter((b) => (b.bookingType || 'Booking') === 'Booking').map(bookingRow)
      case 'parcels':
        return totals.list.filter((b) => b.bookingType === 'Parcel').map(bookingRow)
      case 'invoices':
        return periodInvoices.map((i) => ({
          'Invoice No': i.invoiceNo || '--',
          Customer: bookings.find((b) => b._id === i.booking?._id)?.enquiry?.customerName || i.booking?.enquiry?.customerName || '--',
          Date: dateText(i.createdAt),
          Amount: Number(i.finalAmount || 0),
          Pending: Number(i.pendingAmount || 0),
        }))
      case 'billed':
        return liveList.map(bookingRow)
      case 'due':
        return liveList.filter((b) => hallDue(b) + cateringDue(b) > 0).map(bookingRow)
      case 'collection':
        return totals.paid.map(paymentRow)
      case 'hall':
        return totals.paid.filter((p) => p.kind === 'Hall').map(paymentRow)
      case 'catering':
        return totals.paid.filter((p) => p.kind === 'Catering').map(paymentRow)
      case 'month':
        return monthRows
      case 'hallwise':
        return hallRows
      default:
        return categoryRows
    }
  }

  /* ---------- Cards ---------- */
  type CardItem = { key: string; title: string; value: string | number; note?: string; icon: string; color: string }

  const groups: { title: string; cards: CardItem[] }[] = [
    {
      title: 'Activity',
      cards: [
        {
          key: 'enquiries',
          title: enquiries ? 'Total Enquiries' : 'Enquiries (booked only)',
          value: totals.enquiries,
          icon: 'solar:chat-round-line-bold-duotone',
          color: '#4f46e5',
        },
        { key: 'bookings', title: 'Total Bookings', value: totals.bookings, icon: 'solar:calendar-mark-bold-duotone', color: '#059669' },
        { key: 'parcels', title: 'Total Parcels', value: totals.parcels, icon: 'solar:box-bold-duotone', color: '#0891b2' },
        {
          key: 'invoices',
          title: 'Invoices',
          value: periodInvoices.length,
          note: money(sum(periodInvoices, (i) => i.finalAmount)),
          icon: 'solar:bill-list-bold-duotone',
          color: '#475569',
        },
      ],
    },
    {
      title: 'Money',
      cards: [
        { key: 'billed', title: 'Total Billed', value: money(totals.billed), icon: 'solar:wallet-money-bold-duotone', color: '#2563eb' },
        { key: 'collection', title: 'Total Collection', value: money(totals.collection), icon: 'solar:money-bag-bold-duotone', color: '#16a34a' },
        { key: 'hall', title: 'Hall Payment', value: money(totals.hallCollection), icon: 'solar:buildings-bold-duotone', color: '#d97706' },
        {
          key: 'catering',
          title: 'Catering Payment',
          value: money(totals.cateringCollection),
          icon: 'solar:chef-hat-bold-duotone',
          color: '#ea580c',
        },
        {
          key: 'due',
          title: 'Due Payment',
          value: money(totals.hallDue + totals.cateringDue),
          icon: 'solar:danger-circle-bold-duotone',
          color: '#dc2626',
        },
      ],
    },
    {
      title: 'Payment methods',
      cards: methods.map((name) => {
        const list = totals.paid.filter((p) => p.group === name)
        const [color, icon] = methodStyle(name)
        const share = totals.collection ? Math.round((byMethod(totals.paid, name) / totals.collection) * 100) : 0
        return {
          key: `method:${name}`,
          title: name,
          value: money(byMethod(totals.paid, name)),
          note: `${list.length} payments, ${share}%`,
          icon,
          color,
        }
      }),
    },
  ]

  const tabs = [
    { key: 'month', title: 'Month wise' },
    { key: 'hallwise', title: 'Hall wise' },
    { key: 'categorywise', title: 'Category wise' },
  ]

  const allCards = groups.flatMap((g) => g.cards)
  const activeTitle = tabs.find((t) => t.key === active)?.title || allCards.find((c) => c.key === active)?.title || active.replace('method:', '')

  const needle = search.trim().toLowerCase()
  const rows = getRows(active).filter((r) => !needle || headersOf([r]).some((h) => String(r[h]).toLowerCase().includes(needle)))
  const headers = headersOf(rows)
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const visible = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const moneyColumns = headers.filter((h) => !COUNT_COLUMNS.includes(h) && typeof rows[0]?.[h] === 'number')

  /* ---------- Export ---------- */
  const periodText = isRange ? `${fromDate || 'Start'} to ${toDate || 'End'}` : month === 'all' ? `Year ${year}` : `${MONTHS[Number(month)]} ${year}`

  const handleExport = (value: string) => {
    const [format, scope] = value.split('-')
    const summary: Row_[] = allCards.map((c) => ({ Item: c.title, Value: String(c.value).replace(/₹/g, 'Rs ') }))
    const sheets = (
      scope === 'table'
        ? [{ title: activeTitle, rows }]
        : [
            { title: 'Summary', rows: summary },
            ...tabs.map((t) => ({ title: t.title, rows: getRows(t.key) })),
            { title: 'Payments', rows: getRows('collection') },
            { title: 'Due', rows: getRows('due') },
          ]
    ).filter((t) => t.rows.length)
    if (!sheets.length) return
    const fileName = `report-${periodText.replace(/\s+/g, '-')}`

    if (format === 'excel') {
      const workbook = XLSX.utils.book_new()
      sheets.forEach((t) => {
        const header = headersOf(t.rows)
        const sheet = XLSX.utils.aoa_to_sheet([header, ...t.rows.map((r) => header.map((h) => r[h]))])
        sheet['!cols'] = header.map(() => ({ wch: 20 }))
        // Sheet names cannot contain these characters or exceed 31 letters
        XLSX.utils.book_append_sheet(workbook, sheet, t.title.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31))
      })
      XLSX.writeFile(workbook, `${fileName}.xlsx`)
      return
    }

    const doc = new jsPDF({ orientation: 'landscape' })
    sheets.forEach((t, i) => {
      if (i) doc.addPage()
      doc.setFontSize(14)
      doc.text(`${t.title} (${periodText})`, 14, 14)
      const header = headersOf(t.rows)
      autoTable(doc, { startY: 20, head: [header], body: t.rows.map((r) => header.map((h) => String(r[h]))), styles: { fontSize: 7 } })
    })
    doc.save(`${fileName}.pdf`)
  }

  // Payment method colours mapped to Bootstrap theme colours
  const themeColor: Record<string, string> = {
    '#4f46e5': 'primary',
    '#059669': 'success',
    '#0891b2': 'info',
    '#475569': 'secondary',
    '#2563eb': 'primary',
    '#16a34a': 'success',
    '#d97706': 'warning',
    '#ea580c': 'warning',
    '#dc2626': 'danger',
    '#7c3aed': 'primary',
    '#db2777': 'danger',
    '#0284c7': 'info',
  }

  const renderCard = (c: CardItem) => (
    <Col xs={6} md={4} xl={3} key={c.key}>
      <Card
        className={`h-100 mb-0 ${active === c.key ? 'border border-primary' : ''}`}
        role="button"
        tabIndex={0}
        aria-pressed={active === c.key}
        onClick={() => openView(c.key)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            openView(c.key)
          }
        }}>
        <Card.Body className="d-flex align-items-center gap-3">
          <span className={`d-none d-sm-flex p-2 rounded bg-${themeColor[c.color]}-subtle text-${themeColor[c.color]}`}>
            <IconifyIcon icon={c.icon.replace('bold-duotone', 'broken')} className="fs-24" />
          </span>
          <div>
            <div className="text-muted small">{c.title}</div>
            <div className="fw-bold fs-18">{c.key === 'invoices' ? `${c.value} (${c.note})` : c.value}</div>
          </div>
        </Card.Body>
      </Card>
    </Col>
  )

  const reset = () => {
    setYear(now.getFullYear())
    setMonth(String(now.getMonth()))
    setFromDate('')
    setToDate('')
    setType('all')
    setHall('all')
    setCategory('all')
    setStatus('active')
    setMethod('all')
  }

  const years = Array.from(new Set([now.getFullYear(), ...bookings.map((b) => Number(toKey(b.functionDate).slice(0, 4))).filter(Boolean)])).sort(
    (a, b) => b - a,
  )

  const select = (label: string, value: string | number, onChange: (v: string) => void, options: [string | number, string][], disabled = false) => (
    <Col xs={6} md={3} xl={2} key={label}>
      <label className="form-label small mb-1">{label}</label>
      <select className="form-select form-select-sm" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </Col>
  )

  const namesOf = (nameOf: (b: IBooking) => string, extra: string[] = []): [string, string][] => [
    ['all', 'All'],
    ...Array.from(new Set([...extra, ...bookings.map(nameOf)]))
      .sort()
      .map((n): [string, string] => [n, n]),
  ]

  const dateField = (label: string, value: string, onChange: (v: string) => void) => (
    <Col xs={6} md={3} xl={2}>
      <label className="form-label small mb-1">{label}</label>
      <CustomFlatpickr
        className="form-control form-control-sm"
        placeholder={`${label} date`}
        value={value ? fromKey(value) : ''}
        options={{ dateFormat: 'd M Y', disableMobile: true }}
        onChange={(dates) => onChange(dates[0] ? toKey(dates[0]) : '')}
      />
    </Col>
  )

  if (isLoading) return <div className="text-center py-5">Loading reports...</div>
  if (isError) return <div className="alert alert-danger">Could not load bookings. Please refresh the page.</div>

  return (
    <>
      <Card>
        <Card.Body>
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <h4 className="card-title mb-0">Reports: {periodText}</h4>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-light btn-sm" onClick={reset}>
                Reset
              </button>
              <select className="form-select form-select-sm w-auto" aria-label="Export" value="" onChange={(e) => handleExport(e.target.value)}>
                <option value="" disabled>
                  📤 Export
                </option>
                <option value="excel-all">📊 Excel (full report)</option>
                <option value="pdf-all">📄 PDF (full report)</option>
              </select>
            </div>
          </div>

          <Row className="g-2">
            {select('Month', month, setMonth, [['all', 'All months'], ...MONTHS.map((m, i): [number, string] => [i, m])], isRange)}
            {select(
              'Year',
              year,
              (v) => setYear(Number(v)),
              years.map((y): [number, string] => [y, String(y)]),
              isRange,
            )}
            {dateField('From', fromDate, setFromDate)}
            {dateField('To', toDate, setToDate)}
            {select('Type', type, setType, [
              ['all', 'All'],
              ['Booking', 'Booking'],
              ['Parcel', 'Parcel'],
            ])}
            {select(
              'Hall',
              hall,
              setHall,
              namesOf(
                hallName,
                halls.filter((h) => !h.isDeleted).map((h) => h.hallName),
              ),
            )}
            {select('Category', category, setCategory, namesOf(categoryName))}
            {select('Status', status, setStatus, [
              ['active', 'All except cancelled'],
              ['all', 'All'],
              ['Confirmed', 'Confirmed'],
              ['Pencil', 'Pencil'],
              ['NB', 'NB'],
              ['Cancelled', 'Cancelled'],
            ])}
            {select('Payment method', method, setMethod, [
              ['all', 'All'],
              ...Array.from(
                new Set(bookings.flatMap((b) => [...(b.hallPayments || []), ...(b.cateringPayments || [])]).map((p) => methodLabel(p.paymentMethod))),
              ).map((m): [string, string] => [m, m]),
            ])}
          </Row>
        </Card.Body>
      </Card>

      <Row className="g-3 mb-3">{allCards.map(renderCard)}</Row>

      <div ref={tableRef}>
        <Card>
          <Card.Header className="d-flex justify-content-between align-items-center flex-wrap gap-2">
            <h5 className="card-title mb-0">
              {activeTitle} <span className="badge bg-primary-subtle text-primary">{rows.length}</span>
            </h5>
            <div className="d-flex gap-2 flex-wrap">
              <div className="btn-group btn-group-sm">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    className={`btn ${active === t.key ? 'btn-primary' : 'btn-outline-primary'}`}
                    onClick={() => openView(t.key)}>
                    {t.title}
                  </button>
                ))}
              </div>
              <input
                type="search"
                className="form-control form-control-sm w-auto"
                placeholder="Search in table..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
              />
              <select
                className="form-select form-select-sm w-auto"
                aria-label="Export table"
                value=""
                disabled={!rows.length}
                onChange={(e) => handleExport(e.target.value)}>
                <option value="" disabled>
                  📤 Export table
                </option>
                <option value="excel-table">📊 Excel</option>
                <option value="pdf-table">📄 PDF</option>
              </select>
            </div>
          </Card.Header>

          <div className="table-responsive">
            <table className="table table-bordered table-hover align-middle mb-0">
              {rows.length > 0 && (
                <thead className="bg-light-subtle">
                  <tr>
                    {headers.map((h) => (
                      <th key={h} className="text-nowrap">
                        {h}
                      </th>
                    ))}
                    {rows[0]._id && <th>View</th>}
                  </tr>
                </thead>
              )}
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td className="text-center py-5 text-muted">No records found. Try another month or press Reset.</td>
                  </tr>
                ) : (
                  visible.map((r, i) => (
                    <tr key={i}>
                      {headers.map((h) => (
                        <td key={h} className="text-nowrap">
                          {formatCell(h, r[h])}
                        </td>
                      ))}
                      {r._id && (
                        <td>
                          <Link href={`/bookings/bookings-details/${r._id}`} className="btn btn-soft-primary btn-sm" aria-label="View booking">
                            <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                          </Link>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
              {rows.length > 0 && moneyColumns.length > 0 && (
                <tfoot>
                  <tr className="fw-bold">
                    {headers.map((h, i) => (
                      <td key={h} className="text-nowrap">
                        {moneyColumns.includes(h) ? money(sum(rows, (r) => Number(r[h]))) : i === 0 ? 'Total' : ''}
                      </td>
                    ))}
                    {rows[0]._id && <td />}
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {totalPages > 1 && (
            <Card.Footer className="d-flex justify-content-end align-items-center gap-2">
              <button type="button" className="btn btn-light btn-sm" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>
                Previous
              </button>
              <span className="small">
                Page {currentPage} of {totalPages}
              </span>
              <button type="button" className="btn btn-light btn-sm" disabled={currentPage === totalPages} onClick={() => setPage(currentPage + 1)}>
                Next
              </button>
            </Card.Footer>
          )}
        </Card>
      </div>
    </>
  )
}

export default Reports
