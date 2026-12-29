'use client'

import React, { useMemo, useState } from 'react'
import CustomFlatpickr from '@/components/CustomFlatpickr'
// @ts-ignore
import 'flatpickr/dist/flatpickr.min.css'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import Link from 'next/link'
import { Card, CardFooter, CardTitle, Col, Row } from 'react-bootstrap'
import { useGetAllBookingsQuery, useDeleteBookingMutation } from '@/store/bookingApi'
import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import Swal from 'sweetalert2'
import { useGetMeQuery } from '@/store/authApi'

const minutesToTime = (minutes: number): string => {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return `${hour}:${m.toString().padStart(2, '0')} ${period}`
}

const formatTime = (value?: string | number | null) => (value === undefined || value === null || value === '' ? '--' : minutesToTime(Number(value)))

const formatDate = (value?: string | Date | null) => (value ? new Date(value).toLocaleDateString('en-IN') : '--')

/* ---------- Date helpers ---------- */

// YYYY-MM-DD in local time
const toKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const fromKey = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const prettyDate = (key: string) => fromKey(key).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })

/* ---------- Bookings list ---------- */

interface Props {
  bookingType?: 'Booking' | 'Parcel'
}

const AllBookings = ({ bookingType = 'Booking' }: Props) => {
  const isParcel = bookingType === 'Parcel'
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [isBulkDeleting, setIsBulkDeleting] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10
  const { data: currentUser } = useGetMeQuery()
  const isManager = currentUser?.role === 'manager'
  const { data: bookings = [], isLoading } = useGetAllBookingsQuery()
  const [deleteBooking] = useDeleteBookingMutation()

  // Each calendar blocks dates that would make the range invalid
  const fromOptions = useMemo(() => ({ dateFormat: 'd M Y', disableMobile: true, maxDate: toDate ? fromKey(toDate) : undefined }), [toDate])
  const toOptions = useMemo(() => ({ dateFormat: 'd M Y', disableMobile: true, minDate: fromDate ? fromKey(fromDate) : undefined }), [fromDate])
  const fromValue = useMemo(() => (fromDate ? fromKey(fromDate) : ''), [fromDate])
  const toValue = useMemo(() => (toDate ? fromKey(toDate) : ''), [toDate])

  // Any filter change goes back to page 1 and clears the selection,
  // so hidden rows can never be bulk deleted
  const resetView = () => {
    setCurrentPage(1)
    setSelectedIds([])
  }

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `You want to delete this ${isParcel ? 'parcel' : 'booking'}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel',
    })
    if (!result.isConfirmed) return
    try {
      await deleteBooking(id).unwrap()
      setSelectedIds((prev) => prev.filter((item) => item !== id))
    } catch (error) {
      console.error('Delete failed:', error)
      Swal.fire('Delete failed', 'The record could not be deleted', 'error')
    }
  }

  const handleBulkDelete = async () => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: `You want to delete ${selectedIds.length} selected ${isParcel ? 'parcel(s)' : 'booking(s)'}?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete them!',
      cancelButtonText: 'Cancel',
    })
    if (!result.isConfirmed) return

    setIsBulkDeleting(true)
    const results = await Promise.allSettled(selectedIds.map((id) => deleteBooking(id).unwrap()))
    const failed = selectedIds.filter((_, i) => results[i].status === 'rejected')
    setSelectedIds(failed) // failed rows stay selected for retry
    setIsBulkDeleting(false)

    if (failed.length) {
      Swal.fire('Some deletes failed', `${failed.length} record(s) could not be deleted`, 'error')
    } else {
      Swal.fire('Deleted!', `${results.length} record(s) deleted`, 'success')
    }
  }

  const filtered = bookings.filter((b) => {
    const matchesType = (b.bookingType || 'Booking') === bookingType
    const matchesStatus = statusFilter === 'all' || b.status?.toLowerCase() === statusFilter
    const matchesSearch = !search || b.enquiry?.customerName?.toLowerCase().includes(search.toLowerCase()) || b.enquiry?.mobileNo?.includes(search)
    const functionDay = b.functionDate ? toKey(new Date(b.functionDate)) : ''
    const matchesFrom = !fromDate || (functionDay !== '' && functionDay >= fromDate)
    const matchesTo = !toDate || (functionDay !== '' && functionDay <= toDate)
    return matchesType && matchesStatus && matchesSearch && matchesFrom && matchesTo
  })

  const totalPages = Math.ceil(filtered.length / itemsPerPage)
  const activePage = Math.min(currentPage, Math.max(totalPages, 1))
  const paginated = filtered.slice((activePage - 1) * itemsPerPage, activePage * itemsPerPage)

  const pageIds = paginated.map((item) => item._id)
  const isPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id))

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }
  const toggleSelectPage = () => {
    setSelectedIds((prev) => (isPageSelected ? prev.filter((id) => !pageIds.includes(id)) : Array.from(new Set([...prev, ...pageIds]))))
  }

  const statusBadge = (status: string) => {
    if (status === 'Confirmed') return <span className="badge bg-success-subtle text-success">✅ {status}</span>
    if (status === 'Pencil') return <span className="badge bg-warning-subtle text-warning">✏️ {status}</span>
    if (status === 'Cancelled') return <span className="badge bg-danger-subtle text-danger">❌ {status}</span>
    if (status === 'NB') return <span className="badge bg-info-subtle text-info">🧾 {status}</span>
    return <span className="badge bg-secondary-subtle text-secondary">{status}</span>
  }

  /* ---------- Export ---------- */

  // Selected rows if any are ticked, otherwise every filtered row (all pages)
  const exportRows = selectedIds.length ? filtered.filter((item) => selectedIds.includes(item._id)) : filtered
  const fileName = () => `${isParcel ? 'parcels' : 'bookings'}-${toKey(new Date())}`
  const rangeText = fromDate || toDate ? `${fromDate ? prettyDate(fromDate) : 'Start'} to ${toDate ? prettyDate(toDate) : 'End'}` : 'All dates'

  // One column list shared by Excel and PDF, so both always match
  const buildExportData = (): Record<string, string | number>[] =>
    exportRows.map((item) => ({
      [isParcel ? 'Parcel No' : 'Booking No']: item.bookingNo || '--',
      'Customer Name': item.enquiry?.customerName || '--',
      Mobile: item.enquiry?.mobileNo || '--',
      'Alternate Mobile': item.enquiry?.alternateMobileNo || '--',
      Email: item.enquiry?.email || '--',
      Address: item.address || '--',
      'GST No': item.gstNo || '--',
      'Booking Date': formatDate(item.bookingDate),
      'Function Date': formatDate(item.functionDate),
      Function: item.functionType?.functionName || '--',
      ...(isParcel
        ? {}
        : {
            Hall: item.hall?.hallName || '--',
            'Hall Type': item.hallType || '--',
            'Start Time': formatTime(item.startTime),
            'End Time': formatTime(item.endTime),
          }),
      Status: item.status || '--',
      'Hall Amount': Number(item.hallAmount ?? 0),
      'Tax Type': item.taxType || '--',
      CGST: Number(item.cgst ?? 0),
      SGST: Number(item.sgst ?? 0),
      'Booking Type': item.bookingType || 'Booking',
    }))

  const handleExportExcel = () => {
    const data = buildExportData()
    const worksheet = XLSX.utils.json_to_sheet(data)
    const headers = Object.keys(data[0])

    // Fit each column to its longest value
    worksheet['!cols'] = headers.map((header) => ({
      wch: Math.min(40, data.reduce((max, row) => Math.max(max, String(row[header] ?? '').length), header.length) + 2),
    }))
    if (worksheet['!ref']) worksheet['!autofilter'] = { ref: worksheet['!ref'] }

    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, isParcel ? 'Parcels' : 'Bookings')
    const buffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' })
    saveAs(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${fileName()}.xlsx`)
  }

  const handleExportPDF = () => {
    const data = buildExportData()
    const headers = Object.keys(data[0])
    const doc = new jsPDF({ orientation: 'landscape', format: 'a3' })

    doc.setFontSize(16)
    doc.text(isParcel ? 'All Parcels' : 'All Bookings', 10, 14)
    doc.setFontSize(10)
    doc.text(`Function date: ${rangeText}   |   Records: ${data.length}   |   Generated: ${formatDate(new Date())}`, 10, 21)

    autoTable(doc, {
      startY: 26,
      margin: { left: 10, right: 10, bottom: 14 },
      head: [['#', ...headers]],
      body: data.map((row, i) => [i + 1, ...headers.map((header) => String(row[header]))]),
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.5, overflow: 'linebreak' },
      headStyles: { fillColor: [41, 128, 185], textColor: 255 },
      alternateRowStyles: { fillColor: [245, 248, 252] },
      didDrawPage: ({ pageNumber }) => {
        doc.setFontSize(8)
        doc.text(`Page ${pageNumber}`, doc.internal.pageSize.getWidth() - 10, doc.internal.pageSize.getHeight() - 7, { align: 'right' })
      },
    })

    doc.save(`${fileName()}.pdf`)
  }

  const runExport = (type: 'excel' | 'pdf') => {
    if (!exportRows.length) {
      Swal.fire('Nothing to export', 'No records match the current filters', 'info')
      return
    }
    try {
      if (type === 'excel') handleExportExcel()
      else handleExportPDF()
    } catch (error) {
      console.error('Export failed:', error)
      Swal.fire('Export failed', 'Could not create the file', 'error')
    }
  }

  const searchBox = (
    <>
      <input
        type="search"
        className="form-control form-control-sm ps-4"
        placeholder="Search..."
        autoComplete="off"
        value={search}
        onChange={(e) => {
          setSearch(e.target.value)
          resetView()
        }}
      />
      <IconifyIcon icon="solar:magnifer-linear" className="position-absolute top-50 start-0 translate-middle-y ms-2 text-muted" />
    </>
  )

  return (
    <>
      <Row>
        <Col xl={12}>
          <Card>
            <div className="d-flex card-header justify-content-between align-items-center flex-wrap gap-2">
              <CardTitle as={'h4'}>{isParcel ? 'All Parcels List' : 'All Booking List'}</CardTitle>

              <div className="d-flex align-items-center gap-2 flex-wrap">
                {!isManager && selectedIds.length > 0 && (
                  <button type="button" className="btn btn-danger btn-sm" onClick={handleBulkDelete} disabled={isBulkDeleting}>
                    <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle me-1" />
                    {isBulkDeleting ? 'Deleting...' : `Delete Selected (${selectedIds.length})`}
                  </button>
                )}

                {/* Search */}
                <div className="position-relative d-none d-md-block">{searchBox}</div>

                {/* Function date range */}
                {/* From / To function date */}
                <div className="d-flex align-items-center gap-1 flex-wrap">
                  <span className="small">From</span>
                  <div style={{ width: 130 }}>
                    <CustomFlatpickr
                      className="form-control form-control-sm"
                      placeholder="From date"
                      value={fromValue}
                      options={fromOptions}
                      onChange={(dates) => {
                        setFromDate(dates[0] ? toKey(dates[0]) : '')
                        resetView()
                      }}
                    />
                  </div>
                  <span className="small">To</span>
                  <div style={{ width: 130 }}>
                    <CustomFlatpickr
                      className="form-control form-control-sm"
                      placeholder="To date"
                      value={toValue}
                      options={toOptions}
                      onChange={(dates) => {
                        setToDate(dates[0] ? toKey(dates[0]) : '')
                        resetView()
                      }}
                    />
                  </div>
                  {(fromDate || toDate) && (
                    <button
                      type="button"
                      className="btn btn-light btn-sm"
                      aria-label="Clear dates"
                      onClick={() => {
                        setFromDate('')
                        setToDate('')
                        resetView()
                      }}>
                      ✕
                    </button>
                  )}
                </div>

                {/* Filter */}
                <select
                  className="form-select form-select-sm w-auto"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value)
                    resetView()
                  }}>
                  <option value="all">📊 All</option>
                  <option value="new">🆕 New</option>
                  <option value="confirmed">✅ Confirmed</option>
                  <option value="pencil">✏️ Pencil</option>
                  <option value="nb">🧾 NB</option>
                  <option value="cancelled">❌ Cancelled</option>
                </select>

                {/* Export */}
                <select
                  className="form-select form-select-sm w-auto"
                  aria-label="Export"
                  value=""
                  disabled={isLoading}
                  onChange={(e) => {
                    if (e.target.value === 'excel') runExport('excel')
                    if (e.target.value === 'pdf') runExport('pdf')
                  }}>
                  <option value="">📤 Export</option>
                  <option value="excel">📊 Excel</option>
                  <option value="pdf">📄 PDF</option>
                </select>
              </div>
            </div>

            <div>
              {/* Mobile Search */}
              <div className="position-relative ms-2 me-2 mb-4 mt-2 d-block d-md-none">{searchBox}</div>

              <div className="table-responsive">
                <table className="table align-middle mb-0 table-hover table-centered table-bordered">
                  <thead className="bg-light-subtle">
                    <tr>
                      <th style={{ width: 20 }}>
                        <div className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            aria-label="Select all on this page"
                            checked={isPageSelected}
                            onChange={toggleSelectPage}
                          />
                        </div>
                      </th>
                      <th className="text-nowrap">{isParcel ? 'Parcel.No.' : 'Booking.No.'}</th>
                      <th className="text-nowrap">Customer Name</th>
                      <th className="text-nowrap">Mobile Number</th>
                      <th className="text-nowrap">Alternate Number</th>
                      <th className="text-nowrap">Email Address</th>
                      <th className="text-nowrap">Address</th>
                      <th className="text-nowrap">GST Number</th>
                      <th className="text-nowrap">Booking Date</th>
                      <th className="text-nowrap">Function Date</th>
                      <th className="text-nowrap">Function Name</th>
                      {!isParcel && (
                        <>
                          <th className="text-nowrap">Selected Hall</th>
                          <th className="text-nowrap">Hall Type</th>
                          <th className="text-nowrap">Function Time From</th>
                          <th className="text-nowrap">Function Time To</th>
                        </>
                      )}
                      <th className="text-nowrap">Status</th>
                      <th className="text-nowrap">Hall Amount</th>
                      <th className="text-nowrap">Tax Type</th>
                      <th className="text-nowrap">CGST</th>
                      <th className="text-nowrap">SGST</th>
                      <th className="text-nowrap">Booking Type</th>
                      <th className="text-nowrap">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isLoading ? (
                      <tr>
                        <td colSpan={22} className="text-center py-4">
                          Loading...
                        </td>
                      </tr>
                    ) : paginated.length === 0 ? (
                      <tr>
                        <td colSpan={22} className="text-center py-4">
                          {isParcel ? 'No parcels found' : 'No bookings found'}
                        </td>
                      </tr>
                    ) : (
                      paginated.map((item) => (
                        <tr key={item._id} className={selectedIds.includes(item._id) ? 'table-active' : ''}>
                          <td>
                            <div className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                aria-label={`Select ${item.bookingNo || 'record'}`}
                                checked={selectedIds.includes(item._id)}
                                onChange={() => toggleSelect(item._id)}
                              />
                            </div>
                          </td>
                          <td className="text-nowrap">🔖 {item.bookingNo || '--'}</td>
                          <td className="text-nowrap">👤 {item.enquiry?.customerName || '--'}</td>
                          <td className="text-nowrap">
                            {item.enquiry?.mobileNo ? (
                              <Link href={`tel:${item.enquiry.mobileNo}`} className="text-primary">
                                📞 {item.enquiry.mobileNo}
                              </Link>
                            ) : (
                              '--'
                            )}
                          </td>
                          <td className="text-nowrap">
                            {item.enquiry?.alternateMobileNo ? (
                              <Link href={`tel:${item.enquiry.alternateMobileNo}`} className="text-primary">
                                📞 {item.enquiry.alternateMobileNo}
                              </Link>
                            ) : (
                              '--'
                            )}
                          </td>
                          <td className="text-nowrap">📧 {item.enquiry?.email || '--'}</td>
                          <td className="text-nowrap">🏡 {item.address || '--'}</td>
                          <td className="text-nowrap">🆔 {item.gstNo || '--'}</td>
                          <td className="text-nowrap">📅 {formatDate(item.bookingDate)}</td>
                          <td className="text-nowrap">🗓️ {formatDate(item.functionDate)}</td>
                          <td className="text-nowrap bg-info-subtle text-dark fw-bold">🎉 {item.functionType?.functionName || '--'}</td>
                          {!isParcel && (
                            <>
                              <td className="text-nowrap bg-warning-subtle text-dark fw-bold">🏢 {item.hall?.hallName || '--'}</td>
                              <td className="text-nowrap">🏛️ {item.hallType || '--'}</td>
                              <td className="text-nowrap">🕖 {formatTime(item.startTime)}</td>
                              <td className="text-nowrap">🕖 {formatTime(item.endTime)}</td>
                            </>
                          )}
                          <td className="text-nowrap">{statusBadge(item.status)}</td>
                          <td className="text-nowrap">💰 ₹{item.hallAmount ?? 0}</td>
                          <td className="text-nowrap">
                            <span
                              className={`badge ${item.taxType === 'Inclusive' ? 'bg-info-subtle text-info' : 'bg-secondary-subtle text-secondary'}`}>
                              {item.taxType || '--'}
                            </span>
                          </td>
                          <td className="text-nowrap">₹{item.cgst ?? 0}</td>
                          <td className="text-nowrap">₹{item.sgst ?? 0}</td>
                          <td className="text-nowrap">{item.bookingType || 'Booking'}</td>
                          <td>
                            <div className="d-flex gap-2">
                              <Link href={`/bookings/bookings-details/${item._id}`} className="btn btn-soft-primary btn-sm">
                                <IconifyIcon icon="solar:eye-broken" className="align-middle fs-18" />
                              </Link>
                              {!isManager && (
                                <button type="button" className="btn btn-soft-danger btn-sm" onClick={() => handleDelete(item._id)}>
                                  <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="align-middle fs-18" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <CardFooter className="border-top">
              <nav>
                <ul className="pagination justify-content-end flex-wrap mb-0">
                  <li className={`page-item ${activePage === 1 ? 'disabled' : ''}`}>
                    <button type="button" className="page-link" onClick={() => setCurrentPage(Math.max(1, activePage - 1))}>
                      Previous
                    </button>
                  </li>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <li key={page} className={`page-item ${activePage === page ? 'active' : ''}`}>
                      <button type="button" className="page-link" onClick={() => setCurrentPage(page)}>
                        {page}
                      </button>
                    </li>
                  ))}
                  <li className={`page-item ${activePage >= totalPages ? 'disabled' : ''}`}>
                    <button type="button" className="page-link" onClick={() => setCurrentPage(Math.min(Math.max(totalPages, 1), activePage + 1))}>
                      Next
                    </button>
                  </li>
                </ul>
              </nav>
            </CardFooter>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default AllBookings
