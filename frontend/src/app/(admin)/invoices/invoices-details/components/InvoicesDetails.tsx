/* eslint-disable @next/next/no-img-element */
'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import Image from 'next/image'
import React, { useRef } from 'react'
import { Button, Col, Row } from 'react-bootstrap'
import { useGetBookingByIdQuery } from '@/store/bookingApi'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

import logoDark from '@/assets/images/logo.png'
import { useGetTermsQuery } from '@/store/termsApi'
import { useGetMeQuery } from '@/store/authApi'
import { useGetGstQuery } from '@/store/gstApi'

interface Props {
  bookingId?: string
}

const minutesToTime = (minutes: number | string): string => {
  const total = Number(minutes)
  if (!total && total !== 0) return '--'
  const h24 = Math.floor(total / 60)
  const m = total % 60
  const h = h24 % 12 || 12
  const ampm = h24 < 12 ? 'AM' : 'PM'
  return `${h}:${m.toString().padStart(2, '0')} ${ampm}`
}

// ── Number → Words (Indian numbering system, Rupees only) ──────────
const ones = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
]
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

const twoDigitsToWords = (num: number): string => {
  if (num < 20) return ones[num]
  const t = Math.floor(num / 10)
  const o = num % 10
  return `${tens[t]}${o ? ' ' + ones[o] : ''}`
}

const threeDigitsToWords = (num: number): string => {
  const h = Math.floor(num / 100)
  const rest = num % 100
  let str = ''
  if (h) str += `${ones[h]} Hundred`
  if (rest) str += `${str ? ' ' : ''}${twoDigitsToWords(rest)}`
  return str
}

const numberToWords = (num: number): string => {
  const n = Math.floor(Math.abs(num))
  if (n === 0) return 'Zero'

  const crore = Math.floor(n / 10000000)
  const lakh = Math.floor((n % 10000000) / 100000)
  const thousand = Math.floor((n % 100000) / 1000)
  const rest = n % 1000

  let parts: string[] = []
  if (crore) parts.push(`${threeDigitsToWords(crore)} Crore`)
  if (lakh) parts.push(`${threeDigitsToWords(lakh)} Lakh`)
  if (thousand) parts.push(`${threeDigitsToWords(thousand)} Thousand`)
  if (rest) parts.push(threeDigitsToWords(rest))

  return parts.join(' ')
}

const amountInWords = (num: number): string => {
  if (!num && num !== 0) return '--'
  return `${numberToWords(num)} Only`
}

const InvoicesDetails = ({ bookingId }: Props) => {
  const invoiceRef = useRef<HTMLDivElement>(null)
  const { data: booking, isLoading } = useGetBookingByIdQuery(bookingId!, { skip: !bookingId })
  const { data: termsData } = useGetTermsQuery()
  const { data: currentUser } = useGetMeQuery() // NEW
  const { data: gstSettings } = useGetGstQuery()

  // Catering uses the Catering GST scheme. Defaults to Regular so nothing changes if unset.
  const isCateringComposition = gstSettings?.gstType === 'Composition'

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  const findSafeSliceY = (canvas: any, maxY: any) => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return maxY
    const scanRange = Math.min(150, maxY)
    for (let y = maxY; y > maxY - scanRange; y--) {
      const row = ctx.getImageData(0, y, canvas.width, 1).data
      let isBlank = true
      for (let i = 0; i < row.length; i += 4) {
        if (row[i] < 250 || row[i + 1] < 250 || row[i + 2] < 250) {
          isBlank = false
          break
        }
      }
      if (isBlank) return y
    }
    return maxY
  }

  const downloadPDF = async () => {
    const element = invoiceRef.current
    if (!element) return

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
    })

    const pdf = new jsPDF('p', 'mm', 'a4')

    const pdfWidth = 210
    const margin = 10
    const usableWidth = pdfWidth - margin * 2
    const usableHeight = 297 - margin * 2

    const pageCanvasHeight = (usableHeight * canvas.width) / usableWidth

    let renderedHeight = 0
    while (renderedHeight < canvas.height) {
      let sliceHeight = Math.min(pageCanvasHeight, canvas.height - renderedHeight)
      if (renderedHeight + sliceHeight < canvas.height) {
        const safeY = findSafeSliceY(canvas, renderedHeight + sliceHeight)
        sliceHeight = safeY - renderedHeight
      }

      const pageCanvas = document.createElement('canvas')
      pageCanvas.width = canvas.width
      pageCanvas.height = sliceHeight
      const ctx = pageCanvas.getContext('2d')
      if (!ctx) continue
      ctx.drawImage(canvas, 0, renderedHeight, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight)

      const sliceImgData = pageCanvas.toDataURL('image/png')
      const sliceImgHeight = (sliceHeight * usableWidth) / canvas.width

      if (renderedHeight > 0) pdf.addPage()
      pdf.addImage(sliceImgData, 'PNG', margin, margin, usableWidth, sliceImgHeight)

      renderedHeight += sliceHeight
    }

    pdf.save(`invoice-${invoice.invoiceNo}.pdf`)
  }

  const invoice = {
    invoiceNo: booking?.bookingNo || '--',
    bookingDate: booking?.bookingDate
      ? new Date(booking.bookingDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : '--',
    issueDate: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    functionName: booking?.functionType?.functionName || '--',
    functionDate: booking?.functionDate
      ? new Date(booking.functionDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : '--',
    functionStartTime: booking?.startTime !== undefined ? minutesToTime(booking.startTime) : '--',
    functionEndTime: booking?.endTime !== undefined ? minutesToTime(booking.endTime) : '--',
    status: booking?.status || '--',
    gstNo: booking?.gstNo || '--',
    hsnNo: booking?.hsnNo || '--',
    customer: {
      name: booking?.enquiry?.customerName || '--',
      mobile: booking?.enquiry?.mobileNo || '--',
      email: booking?.enquiry?.email || '--',
    },
    company: {
      name: currentUser?.companyName || '--',
      logo: currentUser?.logo || '--',
      phone: currentUser?.companyPhone || '--',
      email: currentUser?.companyEmail || '--',
      address: currentUser?.companyAddress || '--',
      gst: currentUser?.companyGst || '--',
    },
    items: [
      ...((booking?.totalAmount || 0) > 0 ? [{ id: 1, item: 'Buffet Charges', amount: booking?.totalAmount || 0 }] : []),
      ...((booking?.additionalAmount || 0) > 0 ? [{ id: 2, item: 'Additional Charges', amount: booking?.additionalAmount || 0 }] : []),
      ...((booking?.starters?.length || 0) > 0 || (booking?.chatMenu?.length || 0) > 0
        ? [{ id: 3, item: 'Starters + Chat Menu Charges', amount: booking?.specialMenuAmount || 0 }]
        : []),
    ],
  }

  const subTotal = booking?.subtotalamount || 0
  const gst = booking?.gst || 0
  const discount = booking?.discount || 0
  const grandTotal = booking?.grandTotal || 0

  // Regular  -> show CGST and SGST separately (half of the GST each)
  // Composition -> no tax lines; the GST amount is folded into the charges (and so into the total)
  const gstRate = gstSettings?.gst ?? 0
  const halfGst = Math.round((gst / 2) * 100) / 100
  const halfRate = gstRate / 2

  const deductions = [
    ...(isCateringComposition
      ? []
      : [
          { label: `CGST (${halfRate}%)`, amount: halfGst },
          { label: `SGST (${halfRate}%)`, amount: Math.round((gst - halfGst) * 100) / 100 },
        ]),
    { label: 'Discount', amount: discount },
  ]

  const chargeItems =
    isCateringComposition && gst > 0 && invoice.items.length > 0
      ? invoice.items.map((it, i) => (i === 0 ? { ...it, amount: it.amount + gst } : it))
      : invoice.items

  const totalCharges = chargeItems.reduce((sum, i) => sum + i.amount, 0)
  const totalDeductions = deductions.reduce((sum, d) => sum + d.amount, 0)

  // ── Menu selection (buffet items grouped by category, then extras) ──
  const buffetByCategory: Record<string, string[]> = {}
  ;((booking?.menu as any[]) || []).forEach((m: any) => {
    const name = m?.menuId?.itemName
    if (!name) return
    const cat = m?.menuId?.categoryName?.categoryName || 'Other'
    if (!buffetByCategory[cat]) buffetByCategory[cat] = []
    buffetByCategory[cat].push(name)
  })

  const namesOf = (arr?: any[]) => (arr || []).map((i: any) => i?.itemName).filter(Boolean) as string[]

  const menuSections: { label: string; items: string[] }[] = [
    ...Object.entries(buffetByCategory).map(([label, items]) => ({ label, items })),
    { label: 'Sweets', items: namesOf(booking?.sweets as any[]) },
    { label: 'Additional', items: namesOf(booking?.additional as any[]) },
    { label: 'Starters', items: namesOf(booking?.starters as any[]) },
    { label: 'Chat Menu', items: namesOf(booking?.chatMenu as any[]) },
  ].filter((sec) => sec.items.length > 0)

  return (
    <>
      <style jsx global>{`
        body {
          background: #eef2f7;
          font-family: Arial, Helvetica, sans-serif;
        }

        .invoice-page {
          width: 210mm;
          background: #fff;
          margin: auto;
        }

        .payslip-box {
          border: 1.5px solid #1a1a1a;
          padding: 14px 18px 18px;
        }

        /* ── Header ─────────────────────────────────────────────── */
        .ps-header {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          border-bottom: 1.5px solid #1a1a1a;
          padding-bottom: 10px;
          margin-bottom: 10px;
        }

        .ps-logo {
          flex-shrink: 0;
        }

        .ps-header-center {
          flex: 1;
          text-align: center;
        }

        .ps-company-name {
          color: #1f4e96;
          font-weight: 800;
          font-size: 17px;
          margin: 0 0 3px;
          letter-spacing: 0.2px;
        }

        .ps-company-line {
          font-size: 11.5px;
          color: #1a1a1a;
          margin: 0;
          line-height: 1.45;
        }

        .ps-subtitle {
          font-weight: 700;
          font-size: 12.5px;
          margin-top: 6px;
          color: #1a1a1a;
        }

        /* ── Details grid (2 columns, label/value pairs) ─────────── */
        .ps-details {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 10px;
        }

        .ps-details td {
          padding: 3px 6px;
          font-size: 12px;
          vertical-align: top;
        }

        .ps-label {
          color: #b45309;
          font-weight: 700;
          width: 22%;
        }

        .ps-value {
          color: #1a1a1a;
          font-weight: 600;
          width: 28%;
        }

        /* ── Earnings / Deductions style section ─────────────────── */
        .ps-cols {
          display: flex;
          gap: 0;
          border-top: 1.5px solid #1a1a1a;
        }

        .ps-col {
          flex: 1;
          padding: 8px 10px 0;
        }

        .ps-col + .ps-col {
          border-left: 1.5px solid #1a1a1a;
        }

        /* ── Menu selection ──────────────────────────────────────── */
        .ps-menu {
          border-top: 1.5px solid #1a1a1a;
          padding: 8px 10px 6px;
        }

        .ps-menu table {
          width: 100%;
          border-collapse: collapse;
        }

        .ps-menu td {
          padding: 3px 0;
          font-size: 12px;
          vertical-align: top;
        }

        .ps-menu .ps-menu-cat {
          width: 18%;
          font-weight: 700;
          color: #b45309;
          padding-right: 8px;
        }

        .ps-col-title {
          color: #1f4e96;
          font-weight: 800;
          font-size: 13px;
          margin-bottom: 6px;
        }

        .ps-col table {
          width: 100%;
          border-collapse: collapse;
        }

        .ps-col-head td {
          font-weight: 700;
          font-size: 11.5px;
          padding-bottom: 4px;
          border-bottom: 1px solid #1a1a1a;
        }

        .ps-col td {
          padding: 3px 0;
          font-size: 12px;
        }

        .ps-col .amt {
          text-align: right;
        }

        .ps-total-row td {
          border-top: 1.5px solid #1a1a1a;
          font-weight: 800;
          font-size: 12.5px;
          padding-top: 5px;
        }

        /* ── Footer summary row ───────────────────────────────────── */
        .ps-summary {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-top: 1.5px solid #1a1a1a;
          margin-top: 0;
          padding: 8px 10px;
          font-size: 12px;
          font-weight: 700;
        }

        .ps-summary .words {
          color: #1a1a1a;
        }

        .ps-summary .net {
          color: #1a1a1a;
          white-space: nowrap;
        }

        .ps-status {
          font-weight: 800;
        }

        .ps-status.confirmed {
          color: #0f9d58;
        }
        .ps-status.pencil {
          color: #6b7280;
        }
        .ps-status.cancelled {
          color: #d93025;
        }

        /* ── Signatures ───────────────────────────────────────────── */
        .ps-sign-row {
          display: flex;
          justify-content: space-between;
          border-top: 1.5px solid #1a1a1a;
          margin-top: 0;
          padding: 26px 10px 4px;
        }

        .ps-sign-block {
          text-align: center;
          width: 220px;
        }

        .ps-sign-line {
          border-top: 1px solid #1a1a1a;
          margin-bottom: 4px;
        }

        .ps-sign-label {
          font-size: 11.5px;
          font-weight: 700;
          color: #1a1a1a;
        }
      `}</style>

      <Row className="justify-content-center py-3">
        <Col xl={12}>
          <div className="text-end mb-3">
            <Button variant="dark" className="rounded-pill px-4" onClick={downloadPDF}>
              <IconifyIcon icon="solar:download-bold" className="me-2" />
              Download PDF
            </Button>
          </div>

          <div ref={invoiceRef} className="invoice-page p-0">
            <div className="payslip-box">
              {/* HEADER */}
              <div className="ps-header">
                <div className="ps-logo">
                  <img
                    src={invoice.company.logo}
                    alt="Company Logo"
                    width={110}
                    height={40}
                    crossOrigin="anonymous"
                    style={{ display: 'block', objectFit: 'contain', maxWidth: '110px', height: '40px' }}
                  />
                </div>

                <div className="ps-header-center">
                  <p className="ps-company-name">Catering Bill</p>
                  <p className="ps-company-line">{invoice.company.address}</p>
                  {isCateringComposition && (
                    <p className="ps-company-line" style={{ fontWeight: 700, color: '#b91c1c' }}>
                      Bill of Supply — Composition taxable person not eligible to collect tax on supplies
                    </p>
                  )}
                  <p className="ps-company-line">
                    📞 {invoice.company.phone}
                    {invoice.company.email ? `  |  ✉️ ${invoice.company.email}` : ''}
                  </p>
                  <p className="ps-subtitle">
                    {invoice.functionName} — {invoice.functionDate}
                  </p>
                </div>

                {/* spacer to balance logo width */}
                <div style={{ width: 110, flexShrink: 0 }} />
              </div>

              {/* DETAILS GRID */}
              <table className="ps-details">
                <tbody>
                  <tr>
                    <td className="ps-label">Invoice No</td>
                    <td className="ps-value">{invoice.invoiceNo}</td>
                    <td className="ps-label">Customer Name</td>
                    <td className="ps-value">{invoice.customer.name}</td>
                  </tr>
                  <tr>
                    <td className="ps-label">Booking Date</td>
                    <td className="ps-value">{invoice.bookingDate}</td>
                    <td className="ps-label">Mobile Number</td>
                    <td className="ps-value">{invoice.customer.mobile}</td>
                  </tr>
                  <tr>
                    <td className="ps-label">Issued Date</td>
                    <td className="ps-value">{invoice.issueDate}</td>
                    <td className="ps-label">Email</td>
                    <td className="ps-value">{invoice.customer.email}</td>
                  </tr>
                  <tr>
                    <td className="ps-label">Function Time</td>
                    <td className="ps-value">
                      {invoice.functionStartTime} - {invoice.functionEndTime}
                    </td>
                    <td className="ps-label">Customer GST No</td>
                    <td className="ps-value">{invoice.gstNo}</td>
                  </tr>
                  <tr>
                    <td className="ps-label">HSN No</td>
                    <td className="ps-value">{invoice.hsnNo}</td>
                    <td className="ps-label">Status</td>
                    <td className="ps-value">
                      <span
                        className={`ps-status ${
                          invoice.status === 'Confirmed' ? 'confirmed' : invoice.status === 'Cancelled' ? 'cancelled' : 'pencil'
                        }`}>
                        {invoice.status}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* MENU SELECTION */}
              {menuSections.length > 0 && (
                <div className="ps-menu">
                  <div className="ps-col-title">Menu Selection</div>
                  <table>
                    <tbody>
                      {menuSections.map((sec) => (
                        <tr key={sec.label}>
                          <td className="ps-menu-cat">{sec.label}</td>
                          <td>{sec.items.join(', ')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* CHARGES / TAX & DISCOUNT COLUMNS */}
              <div className="ps-cols">
                <div className="ps-col">
                  <div className="ps-col-title">Charges</div>
                  <table>
                    <tbody>
                      <tr className="ps-col-head">
                        <td>Particulars</td>
                        <td className="amt">Amount</td>
                      </tr>
                      {chargeItems.map((item) => (
                        <tr key={item.id}>
                          <td>{item.item}</td>
                          <td className="amt">{item.amount.toLocaleString()}</td>
                        </tr>
                      ))}
                      <tr className="ps-total-row">
                        <td>Total Charges</td>
                        <td className="amt">{totalCharges.toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="ps-col">
                  <div className="ps-col-title">Tax &amp; Discount</div>
                  <table>
                    <tbody>
                      <tr className="ps-col-head">
                        <td>Particulars</td>
                        <td className="amt">Amount</td>
                      </tr>
                      {deductions.map((d) => (
                        <tr key={d.label}>
                          <td>{d.label}</td>
                          <td className="amt">{d.amount.toLocaleString()}</td>
                        </tr>
                      ))}
                      <tr className="ps-total-row">
                        <td>Total Deductions</td>
                        <td className="amt">{totalDeductions.toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {/* WORDS + NET TOTAL */}
              <div className="ps-summary">
                <div className="words">In words (₹) : {amountInWords(grandTotal)}</div>
                <div className="net">Net Total : ₹{grandTotal.toLocaleString()}</div>
              </div>

              {/* SIGNATURES */}
              <div className="ps-sign-row">
                <div className="ps-sign-block">
                  <div className="ps-sign-line" />
                  <div className="ps-sign-label">Authorized Signature</div>
                </div>
                <div className="ps-sign-block">
                  <div className="ps-sign-line" />
                  <div className="ps-sign-label">Customer Signature</div>
                </div>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </>
  )
}

export default InvoicesDetails
