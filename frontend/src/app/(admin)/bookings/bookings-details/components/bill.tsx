/* eslint-disable @next/next/no-img-element */
'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import React, { useRef } from 'react'
import { Button, Card, CardBody, Col, Row, Table } from 'react-bootstrap'
import { useGetBookingByIdQuery } from '@/store/bookingApi'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { useGetMeQuery } from '@/store/authApi'
import { useGetTermsQuery } from '@/store/termsApi'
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
  return `${numberToWords(num)} Rupees Only`
}

// ── Status → color tokens (used for badge, ribbon, left rail) ──────
const STATUS_STYLES: Record<string, { bg: string; fg: string; label: string }> = {
  Confirmed: { bg: '#DCFCE7', fg: '#15803D', label: 'Confirmed' },
  Pencil: { bg: '#F1F5F9', fg: '#475569', label: 'Pencil Hold' },
  Cancelled: { bg: '#FEE2E2', fg: '#B91C1C', label: 'Cancelled' },
  NB: { bg: '#DBEAFE', fg: '#1D4ED8', label: 'NB' },
}

const Bill = ({ bookingId }: Props) => {
  const billRef = useRef<HTMLDivElement>(null)
  const { data: booking, isLoading } = useGetBookingByIdQuery(bookingId!, { skip: !bookingId })
  const { data: termsData } = useGetTermsQuery()
  const { data: currentUser } = useGetMeQuery()
  const { data: gstSettings } = useGetGstQuery()

  // Hall billing uses the Hall GST scheme specifically. Defaults to 'Regular'
  // so nothing changes for bookings/settings created before this feature existed.
  const isHallComposition = gstSettings?.hallGstType === 'Composition'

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
    const element = billRef.current
    if (!element) return

    const canvas = await html2canvas(element, { scale: 2, useCORS: true })
    const imgWidth = 210
    const pdf = new jsPDF('p', 'mm', 'a4')

    const margin = 10
    const usableWidth = imgWidth - margin * 2
    const pageCanvasHeight = ((297 - margin * 2) * canvas.width) / usableWidth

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

    pdf.save(`bill-${bill.billNo}.pdf`)
  }

  const bill = {
    billNo: booking?.bookingNo || '--',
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
    hsnNo: currentUser?.companyHsn || booking?.hsnNo || '--',
    customer: {
      name: booking?.enquiry?.customerName || '--',
      mobile: booking?.enquiry?.mobileNo || '--',
      email: booking?.enquiry?.email || '--',
      address: booking?.address || '--',
    },
    company: {
      name: currentUser?.companyName || '--',
      phone: currentUser?.companyPhone || '--',
      email: currentUser?.companyEmail || '--',
      address: currentUser?.companyAddress || '--',
      gst: currentUser?.companyGst || '--',
      logo: currentUser?.logo || '',
    },
    items: [{ id: 1, item: 'Hall Rent', qty: 1, price: booking?.hallAmount || 0 }],
  }

  const hallAmount = booking?.hallAmount || 0
  const cgst = booking?.cgst || 0
  const sgst = booking?.sgst || 0
  const finalPayable = booking?.hallFinalAmount || hallAmount + cgst + sgst
  // Composition: no separate tax lines, so the hall amount shown already includes the GST
  const shownHallAmount = isHallComposition ? finalPayable : hallAmount
  const hallHalfRate = (gstSettings?.hallGst ?? 18) / 2
  const hallAmountMethod = booking?.hallAmountMethod || '--'

  const statusStyle = STATUS_STYLES[bill.status] || { bg: '#F1F5F9', fg: '#475569', label: bill.status }

  return (
    <>
      <style jsx global>{`
        :root {
          --ink: #0f172a;
          --navy: #101828;
          --navy-soft: #1e293b;
          --gold: #b8860b;
          --gold-soft: #f7ecd3;
          --slate: #64748b;
          --line: #e6e9ef;
          --panel: #f8fafc;
        }

        body {
          background: #eef1f6;
          font-family: 'Inter', 'Segoe UI', sans-serif;
          color: var(--ink);
        }

        .invoice-page {
          width: 210mm;
          background: #fff;
          margin: auto;
        }

        .invoice-card {
          border: 0;
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 10px 32px rgba(16, 24, 40, 0.08);
        }

        .invoice-card .card-body {
          padding: 0 !important;
        }

        /* ── Header band ─────────────────────────────── */
        .bill-header {
          background: var(--navy);
          color: #fff;
          padding: 24px 30px;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          position: relative;
        }
        .bill-header::after {
          content: '';
          position: absolute;
          left: 0;
          right: 0;
          bottom: 0;
          height: 3px;
          background: linear-gradient(90deg, var(--gold) 0%, #e2c265 50%, var(--gold) 100%);
        }
        .bill-header-left {
          display: flex;
          align-items: center;
          gap: 14px;
        }
        .bill-logo {
          width: 200px;
          height: 52px;
          border-radius: 10px;
          object-fit: cover;
          background: #fff;
          flex-shrink: 0;
          border: 1px solid rgba(255, 255, 255, 0.15);
        }
        .bill-logo-fallback {
          width: 200px;
          height: 52px;
          border-radius: 10px;
          background: var(--gold-soft);
          color: var(--navy);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          flex-shrink: 0;
        }
        .bill-company-name {
          font-size: 18px;
          font-weight: 700;
          margin: 0 0 4px;
          color: #fff;
        }
        .bill-company-meta {
          font-size: 11.5px;
          color: #cbd3e1;
          line-height: 1.7;
          margin: 0;
        }
        .composition-note {
          font-size: 10.5px;
          font-weight: 700;
          color: #fca5a5;
          margin-top: 6px;
          text-transform: uppercase;
          letter-spacing: 0.3px;
        }
        .bill-title {
          font-size: 26px;
          font-weight: 800;
          letter-spacing: 0.5px;
          color: #fff;
          margin: 0 0 8px;
          text-align: right;
        }
        .bill-no {
          font-size: 12.5px;
          color: #cbd3e1;
          text-align: right;
          line-height: 1.7;
        }
        .bill-no strong {
          color: #fff;
        }
        .status-chip {
          display: inline-block;
          padding: 3px 12px;
          border-radius: 20px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.3px;
          text-transform: uppercase;
        }

        /* ── Body ─────────────────────────────────────── */
        .bill-body {
          padding: 26px 30px 28px;
        }

        .info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 22px;
        }
        .info-panel {
          background: var(--panel);
          border: 1px solid var(--line);
          border-left: 3px solid var(--gold);
          border-radius: 8px;
          padding: 14px 16px;
        }
        .info-eyebrow {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.6px;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 8px;
        }
        .info-name {
          font-size: 14.5px;
          font-weight: 700;
          color: var(--ink);
          margin-bottom: 8px;
        }
        .info-line {
          font-size: 12px;
          color: var(--slate);
          margin: 0 0 5px;
          line-height: 1.6;
        }
        .info-line:last-child {
          margin-bottom: 0;
        }
        .info-line b {
          color: var(--ink);
          font-weight: 600;
        }

        /* ── Table ────────────────────────────────────── */
        .table-modern {
          margin-bottom: 8px;
        }
        .hsn-line {
          font-size: 12px;
          color: var(--slate);
          margin-bottom: 18px;
        }
        .hsn-line b {
          color: var(--ink);
          font-weight: 600;
        }
        .table-modern thead th {
          background: var(--navy) !important;
          color: #fff !important;
          padding: 10px 12px !important;
          font-size: 11px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.4px;
        }
        .table-modern tbody tr:nth-child(even) {
          background: var(--panel);
        }
        .table-modern th,
        .table-modern td {
          border: 1px solid #94a3b8 !important;
        }
        .table-modern td {
          padding: 11px 12px !important;
          vertical-align: middle;
          font-size: 13px;
        }

        /* ── Totals ───────────────────────────────────── */
        .totals-wrap {
          display: flex;
          justify-content: flex-end;
          margin-bottom: 22px;
        }
        .totals-box {
          width: 320px;
        }
        .totals-box table {
          width: 100%;
          border-collapse: collapse;
        }
        .totals-box td {
          padding: 7px 12px;
          border: 1px solid #94a3b8;
          font-size: 12.5px;
          color: var(--slate);
        }
        .totals-box td.val {
          text-align: right;
          font-weight: 600;
          color: var(--ink);
        }
        .totals-final {
          background: var(--navy);
          border-radius: 8px;
          padding: 14px 16px;
          margin-top: 10px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        .totals-final .label {
          color: #cbd3e1;
          font-size: 12.5px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.4px;
        }
        .totals-final .amount {
          color: var(--gold-soft);
          font-size: 21px;
          font-weight: 800;
        }
        .amount-words {
          font-size: 11px;
          color: var(--slate);
          font-style: italic;
          text-align: right;
          margin-top: 8px;
        }

        /* ── Footer ───────────────────────────────────── */
        .bill-footer {
          border-top: 1px dashed var(--line);
          padding-top: 16px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
        }
        .bill-footer .thanks {
          font-size: 12px;
          color: var(--slate);
          margin-bottom: 3px;
        }
        .bill-footer .co {
          font-size: 13px;
          font-weight: 700;
          color: var(--ink);
        }
        .sig-line {
          border-top: 1px solid var(--ink);
          width: 160px;
          margin-top: 30px;
          padding-top: 6px;
          font-size: 11px;
          color: var(--slate);
          text-align: center;
        }

        /* ── Terms & Conditions ───────────────────────── */
        .terms-section {
          margin-top: 20px;
          margin-bottom: 4px;
        }
        .terms-title {
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.4px;
          text-transform: uppercase;
          color: var(--gold);
          margin-bottom: 10px;
        }
        .terms-list {
          list-style: none;
          padding-left: 0;
          margin-bottom: 0;
        }
        .terms-list li {
          font-size: 11px;
          color: var(--slate);
          line-height: 1.6;
          margin-bottom: 8px;
        }
        .terms-list li:last-child {
          margin-bottom: 0;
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

          <div ref={billRef} className="invoice-page p-0">
            <Card className="invoice-card">
              <CardBody>
                {/* HEADER */}
                <div className="bill-header">
                  <div className="bill-header-left">
                    <div>
                      <img src={bill.company.logo} alt="Hall logo" className="bill-logo mb-2" />

                      {/* <div className="bill-company-name">{bill.company.name}</div> */}
                      <p className="bill-company-meta">
                        {bill.company.address?.match(/.{1,50}/g)?.map((part, index) => (
                          <React.Fragment key={index}>
                            {part}
                            <br />
                          </React.Fragment>
                        ))}
                        📞 {bill.company.phone} {bill.company.email ? `· ✉️ ${bill.company.email}` : ''}
                        <br />
                        🧾 GSTIN: {bill.company.gst}
                      </p>
                      {isHallComposition && (
                        <p className="composition-note">Bill of Supply — Composition taxable person not eligible to collect tax on supplies</p>
                      )}
                    </div>
                  </div>
                  <div>
                    <div className="bill-title"> Tax Invoice</div>
                    <div className="text-end mb-2">
                      <span className="status-chip" style={{ background: statusStyle.bg, color: statusStyle.fg }}>
                        {statusStyle.label}
                      </span>
                    </div>
                    <div className="bill-no">
                      Invoice # <strong>{bill.billNo}</strong>
                      <br />
                      📅 Issued: {bill.issueDate}
                    </div>
                  </div>
                </div>

                {/* BODY */}
                <div className="bill-body">
                  {/* CUSTOMER + EVENT */}
                  <div className="info-grid">
                    <div className="info-panel">
                      <div className="info-eyebrow">👤 Bill To</div>
                      <div className="info-name">{bill.customer.name}</div>
                      <p className="info-line">
                        <b>📞 Mobile:</b> {bill.customer.mobile}
                      </p>
                      <p className="info-line">
                        <b>✉️ Email:</b> {bill.customer.email}
                      </p>
                      <p className="info-line">
                        <b>🏠 Address:</b> {bill.customer.address}
                      </p>
                      <p className="info-line">
                        <b>🧾 GST No:</b> {bill.gstNo}
                      </p>
                    </div>

                    <div className="info-panel">
                      <div className="info-eyebrow">🎉 Event Details</div>
                      <div className="info-name">{bill.functionName}</div>
                      <p className="info-line">
                        <b>📅 Date:</b> {bill.functionDate}
                      </p>
                      <p className="info-line">
                        <b>⏰ Time:</b> {bill.functionStartTime} – {bill.functionEndTime}
                      </p>
                    </div>
                  </div>

                  {/* TABLE */}
                  <Table bordered className="table-modern">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Service</th>
                        <th>HSN/SAC</th>
                        <th className="text-center">Qty</th>
                        <th className="text-end">Price</th>
                        <th className="text-end">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bill.items.map((item) => (
                        <tr key={item.id}>
                          <td>{item.id}</td>
                          <td className="fw-semibold">{item.item}</td>
                          <td>{bill.hsnNo}</td>
                          <td className="text-center">{item.qty}</td>
                          <td className="text-end">₹{(isHallComposition ? finalPayable : item.price).toLocaleString()}</td>
                          <td className="text-end fw-bold">₹{(isHallComposition ? finalPayable : item.qty * item.price).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>

                  <div className="hsn-line">
                    <b>HSN/SAC No:</b> {bill.hsnNo}
                  </div>

                  {/* TOTALS */}
                  <div className="totals-wrap">
                    <div className="totals-box">
                      <table>
                        <tbody>
                          <tr>
                            <td>Hall Amount</td>
                            <td className="val">₹{shownHallAmount.toLocaleString()}</td>
                          </tr>

                          {!isHallComposition && (
                            <>
                              <tr>
                                <td>CGST ({hallHalfRate}%)</td>
                                <td className="val">₹{cgst.toLocaleString()}</td>
                              </tr>
                              <tr>
                                <td>SGST ({hallHalfRate}%)</td>
                                <td className="val">₹{sgst.toLocaleString()}</td>
                              </tr>
                            </>
                          )}
                        </tbody>
                      </table>
                      <div className="totals-final">
                        <span className="label">💰 Final Amount</span>
                        <span className="amount">₹{finalPayable.toLocaleString()}</span>
                      </div>
                      <div className="amount-words">Amount in Words: {amountInWords(finalPayable)}</div>
                      {isHallComposition && (
                        <div className="amount-words">Note: Composition taxable person not eligible to collect a tax on supplies.</div>
                      )}
                    </div>
                  </div>

                  {/* TERMS & CONDITIONS */}
                  {!!termsData?.length && (
                    <div className="terms-section">
                      <div className="terms-title">📋 Terms &amp; Conditions</div>
                      <ol className="terms-list">
                        {termsData.map((item, index) => (
                          <li key={item._id || index} dangerouslySetInnerHTML={{ __html: item.content }} />
                        ))}
                      </ol>
                    </div>
                  )}

                  {/* FOOTER */}
                  <div className="bill-footer">
                    <div>
                      <p className="thanks">🙏 Thank you for your business</p>
                    </div>
                    <div>
                      <div className="co">For {bill.company.name}</div>
                      <br></br>
                      <div className="sig-line">✍️ Authorized Signature</div>
                    </div>
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>
        </Col>
      </Row>
    </>
  )
}

export default Bill
