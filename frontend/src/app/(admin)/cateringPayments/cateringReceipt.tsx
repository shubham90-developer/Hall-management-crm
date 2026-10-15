'use client'
/* eslint-disable @next/next/no-img-element */
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import React, { useRef } from 'react'
import { Badge, Button, Card, CardBody, Col, Row } from 'react-bootstrap'
import { IBooking, ICateringPayment } from '@/store/bookingApi'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import logoDark from '@/assets/images/logo.png'
import { useGetMeQuery } from '@/store/authApi'

interface IServiceLine {
  description: string
  guests: number | string
  rate: number
  total: number
}

interface Props {
  booking: IBooking
  payment: ICateringPayment
  services?: IServiceLine[]
  guests?: number | string
  gstAmount?: number
  discountAmount?: number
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

const CateringReceipt = ({ booking, payment, services, guests, gstAmount = 0, discountAmount = 0 }: Props) => {
  const receiptRef = useRef<HTMLDivElement>(null)
  const { data: currentUser } = useGetMeQuery()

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
    const element = receiptRef.current
    if (!element) return

    const canvas = await html2canvas(element, { scale: 2, useCORS: true })
    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF('p', 'mm', 'a4')

    const pdfWidth = 210
    const pdfHeight = 297
    const imgWidth = pdfWidth
    const imgHeight = (canvas.height * imgWidth) / canvas.width

    const margin = 10
    const usableWidth = pdfWidth - margin * 2
    const usableHeight = pdfHeight - margin * 2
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

    pdf.save(`invoice-${booking?.bookingNo || payment.receiptNo}.pdf`)
  }

  const receipt = {
    billNo: booking?.bookingNo || '--',
    bookingDate: booking?.bookingDate
      ? new Date(booking.bookingDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : '--',
    issueDate: new Date(payment.paidOn).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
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
      phone: currentUser?.companyPhone || '--',
      email: currentUser?.companyEmail || '--',
      address: currentUser?.companyAddress || '--',
      gst: currentUser?.companyGst || '--',
    },
  }

  const logoSrc = currentUser?.logo || logoDark.src
  const grandTotal = Number(booking?.finalAmount || 0)
  const advancePaid = Number(booking?.advance || 0)
  const cateringPaid = Number(booking?.cateringAmountPaid || 0)
  const pending = Math.max(grandTotal - advancePaid - cateringPaid, 0)
  const subtotal = Math.max(grandTotal - gstAmount + discountAmount, 0)

  const netPayable = pending

  const guestCount = guests ?? '--'

  const serviceLines: IServiceLine[] =
    services && services.length > 0
      ? services
      : [
          {
            description: receipt.functionName !== '--' ? `${receipt.functionName} — Catering Charges` : 'Catering Charges',
            guests: guestCount,
            rate: typeof guestCount === 'number' && guestCount > 0 ? Math.round(grandTotal / guestCount) : grandTotal,
            total: grandTotal,
          },
        ]

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Confirmed':
        return 'success'
      case 'Pencil':
        return 'secondary'
      case 'Cancelled':
        return 'danger'
      case 'NB':
        return 'info'
      default:
        return 'secondary'
    }
  }

  return (
    <>
      <style jsx global>{`
        body {
          background: #eef2f7;
          font-family: Inter, sans-serif;
        }

        .invoice-page {
          width: 210mm;
          min-height: 297mm;
          margin: auto;
        }

        .payslip-box {
          border: 1.5px solid #1c2b39;
          background: #fff;
        }

        .payslip-box table {
          width: 100%;
          border-collapse: collapse;
        }

        .payslip-box td,
        .payslip-box th {
          border: 1px solid #c9d3dd;
          padding: 6px 10px;
          font-size: 13px;
          vertical-align: middle;
        }

        .section-title {
          background: #eaf1fb;
          color: #1a4fa0;
          font-weight: 700;
          font-size: 13.5px;
          padding: 6px 10px;
          border: 1px solid #c9d3dd;
          border-bottom: none;
        }

        .label-cell {
          color: #1a4fa0;
          font-weight: 600;
          width: 33%;
          background: #fbfcfe;
        }

        .value-cell {
          color: #222;
        }

        .amount-cell {
          text-align: right;
          font-variant-numeric: tabular-nums;
        }

        .total-row td {
          font-weight: 700;
          background: #f4f7fb;
        }

        .inv-words-bar {
          border: 1px solid #c9d3dd;
          border-top: 1.5px solid #1c2b39;
          background: #fff;
          padding: 8px 12px;
          font-size: 12.5px;
          color: #334155;
        }

        .inv-sign-grid {
          display: grid;
          grid-template-columns: 1fr 1fr 1fr;
          border: 1px solid #c9d3dd;
          border-top: none;
        }

        .inv-sign-cell {
          min-height: 90px;
          padding: 10px 14px 8px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .inv-sign-cell + .inv-sign-cell {
          border-left: 1px solid #c9d3dd;
        }

        .inv-sign-label {
          font-size: 11.5px;
          font-weight: 700;
          color: #334155;
        }

        .inv-footer-note {
          text-align: center;
          font-size: 11.5px;
          color: #94a3b8;
          font-style: italic;
          margin-top: 10px;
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

          <div ref={receiptRef} className="invoice-page p-0">
            <Card className="invoice-card">
              <CardBody>
                <div className="payslip-box">
                  {/* HEADER */}
                  <table>
                    <tbody>
                      <tr>
                        <td style={{ width: '30%', textAlign: 'center' }}>
                          <img
                            src={logoSrc}
                            alt="Company Logo"
                            crossOrigin="anonymous"
                            style={{ maxWidth: '150px', maxHeight: '55px', objectFit: 'contain' }}
                          />
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <div className="fw-bold" style={{ color: '#1a4fa0', fontSize: '18px' }}>
                            {receipt.company.name}
                          </div>
                          <div className="small text-muted">{receipt.company.address}</div>
                          <div className="small text-muted">
                            {receipt.company.phone} {receipt.company.email !== '--' ? `| ${receipt.company.email}` : ''}
                          </div>
                          <div className="small text-muted">GSTIN : {receipt.company.gst}</div>
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={2} style={{ textAlign: 'center' }}>
                          <span className="fw-bold" style={{ color: '#1a4fa0', fontSize: '14px' }}>
                            Invoice #{receipt.billNo} — {receipt.functionDate}
                          </span>{' '}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* INFO GRID */}
                  <table>
                    <tbody>
                      <tr>
                        <td className="label-cell">Customer Name</td>
                        <td className="value-cell">{receipt.customer.name}</td>
                        <td className="label-cell">Booking No</td>
                        <td className="value-cell">{booking?.bookingNo || '--'}</td>
                      </tr>
                      <tr>
                        <td className="label-cell">Mobile No</td>
                        <td className="value-cell">{receipt.customer.mobile}</td>
                        <td className="label-cell">Function Type</td>
                        <td className="value-cell">{receipt.functionName}</td>
                      </tr>
                      <tr>
                        <td className="label-cell">Email</td>
                        <td className="value-cell">{receipt.customer.email}</td>
                        <td className="label-cell">Function Date</td>
                        <td className="value-cell">{receipt.functionDate}</td>
                      </tr>
                      <tr>
                        <td className="label-cell">Invoice Date</td>
                        <td className="value-cell">{receipt.issueDate}</td>
                        <td className="label-cell">Guests</td>
                        <td className="value-cell">{guestCount}</td>
                      </tr>
                    </tbody>
                  </table>

                  {/* SERVICES */}
                  <div className="section-title mt-3">Services</div>
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: '6%' }}>#</th>
                        <th>Service</th>
                        <th className="text-center" style={{ width: '12%' }}>
                          Guests
                        </th>
                        <th className="text-end" style={{ width: '18%' }}>
                          Rate / Guest
                        </th>
                        <th className="text-end" style={{ width: '18%' }}>
                          Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {serviceLines.map((item, idx) => (
                        <tr key={idx}>
                          <td>{idx + 1}</td>
                          <td className="fw-semibold">{item.description}</td>
                          <td className="text-center">{item.guests}</td>
                          <td className="amount-cell">₹{Number(item.rate).toLocaleString()}</td>
                          <td className="amount-cell fw-bold">₹{Number(item.total).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* AMOUNT SUMMARY + PAYMENT STATUS */}
                  <table className="mt-3" style={{ tableLayout: 'fixed' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: '50%', padding: 0, border: 'none' }}>
                          <div className="section-title">Amount Summary</div>
                          <table>
                            <tbody>
                              <tr>
                                <td className="label-cell" style={{ width: '60%' }}>
                                  Subtotal
                                </td>
                                <td className="amount-cell">₹{subtotal.toLocaleString()}</td>
                              </tr>
                              <tr>
                                <td className="label-cell">GST</td>
                                <td className="amount-cell">₹{gstAmount.toLocaleString()}</td>
                              </tr>
                              <tr>
                                <td className="label-cell">Discount</td>
                                <td className="amount-cell text-danger">- ₹{discountAmount.toLocaleString()}</td>
                              </tr>
                              <tr>
                                <td className="label-cell">Advance Deducted</td>
                                <td className="amount-cell text-success">- ₹{advancePaid.toLocaleString()}</td>
                              </tr>
                              <tr>
                                <td className="label-cell">Catering Amount Paid</td>
                                <td className="amount-cell text-success">₹{cateringPaid.toLocaleString()}</td>
                              </tr>
                              <tr className="total-row">
                                <td>Grand Total</td>
                                <td className="amount-cell">₹{grandTotal.toLocaleString()}</td>
                              </tr>
                              <tr className="total-row">
                                <td>Balance Due</td>
                                <td className="amount-cell text-danger">₹{pending.toLocaleString()}</td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <div className="inv-words-bar">In words (₹): {amountInWords(grandTotal)}</div>

                  {/* SIGNATURES */}
                  <div className="inv-sign-grid">
                    <div className="inv-sign-cell">
                      <div />
                      <div className="inv-sign-label">Customer Signature</div>
                    </div>
                    <div className="inv-sign-cell text-center">
                      <div className="small fw-semibold">{receipt.company.name}</div>
                      <div className="inv-sign-label">Authorized Signature</div>
                    </div>
                    <div className="inv-sign-cell">
                      <div />
                      <div className="inv-sign-label">Company Seal</div>
                    </div>
                  </div>
                </div>

                <div className="inv-footer-note">Thank you for your business — {receipt.company.name}</div>
              </CardBody>
            </Card>
          </div>
        </Col>
      </Row>
    </>
  )
}

export default CateringReceipt
