/* eslint-disable @next/next/no-img-element */
'use client'

import IconifyIcon from '@/components/wrappers/IconifyIcon'
import React, { useRef } from 'react'
import { Badge, Button, Card, CardBody, Col, Row } from 'react-bootstrap'
import { useGetInvoiceByIdQuery } from '@/store/invoiceApi'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

import logoDark from '@/assets/images/logo.png'
import { useGetTermsQuery } from '@/store/termsApi'
import { useGetMeQuery } from '@/store/authApi'

interface Props {
  invoiceId?: string
}

const priced = (arr: any[] = []) => (arr || []).filter((i) => typeof i === 'object' && i !== null)

const ViewInvoice = ({ invoiceId }: Props) => {
  const invoiceRef = useRef<HTMLDivElement>(null)
  const { data: invoice, isLoading, isError } = useGetInvoiceByIdQuery(invoiceId!, { skip: !invoiceId })
  const { data: termsData } = useGetTermsQuery()
  const { data: currentUser } = useGetMeQuery()

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  if (isError || !invoice) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <p className="text-muted mb-0">Invoice not found.</p>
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

    const canvas = await html2canvas(element, { scale: 2, useCORS: true })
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

  // =========================
  // DATA
  // =========================

  const booking = invoice.booking

  const sweetTotal = priced(booking?.sweets as any[]).reduce((sum, s: any) => sum + Number(s.price || 0), 0)
  const additionalMenuTotal = priced(booking?.additional as any[]).reduce((sum, a: any) => sum + Number(a.price || 0), 0)
  const otherTotal = (booking?.other || [])
    .map((o: any) => o.id)
    .filter((i: any) => typeof i === 'object' && i !== null)
    .reduce((sum, i: any) => sum + Number(i.price || 0), 0)

  const items = [
    { id: 1, item: 'Buffet & Sweets Charges', qty: invoice.guests || 0, price: invoice.guests ? sweetTotal : 0, total: invoice.totalAmount || 0 },
    {
      id: 2,
      item: 'Additional / Other Charges',
      qty: invoice.guests || 0,
      price: invoice.guests ? additionalMenuTotal + otherTotal : 0,
      total: invoice.additionalAmount || 0,
    },
  ]

  const issueDate = new Date(invoice.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
  const functionDate = booking?.bookingDate
    ? new Date(booking.bookingDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '--'

  const company = {
    name: currentUser?.companyName || '--',
    phone: currentUser?.companyPhone || '--',
    email: currentUser?.companyEmail || '--',
    address: currentUser?.companyAddress || '--',
    gst: currentUser?.companyGst || '--',
    logo: currentUser?.logo || '--',
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'Active':
        return 'success'
      case 'Cancelled':
        return 'danger'
      default:
        return 'secondary'
    }
  }

  // Simple number -> words for the "In words" line
  const numberToWords = (num: number) => {
    if (!num || num <= 0) return 'Zero'
    const a = [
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
    const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']

    const inWords = (n: number): string => {
      if (n < 20) return a[n]
      if (n < 100) return b[Math.floor(n / 10)] + (n % 10 ? ' ' + a[n % 10] : '')
      if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + inWords(n % 100) : '')
      if (n < 100000) return inWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + inWords(n % 1000) : '')
      if (n < 10000000) return inWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + inWords(n % 100000) : '')
      return inWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + inWords(n % 10000000) : '')
    }

    return inWords(Math.round(num))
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
          background: #fff;
          margin: auto;
        }

        .payslip-box {
          border: 1.5px solid #1c2b39;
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

        .signature-box {
          border: 1px solid #c9d3dd;
          min-height: 90px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 8px 10px;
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
            <Card className="border-0">
              <CardBody className="p-4">
                <div className="payslip-box">
                  {/* HEADER */}
                  <table style={{ borderBottom: 'none' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: '30%', textAlign: 'center', border: '1px solid #c9d3dd' }}>
                          <img
                            src={company.logo}
                            alt="Company Logo"
                            crossOrigin="anonymous"
                            style={{ maxWidth: '150px', maxHeight: '55px', objectFit: 'contain' }}
                          />
                        </td>
                        <td style={{ textAlign: 'center', border: '1px solid #c9d3dd' }}>
                          <div className="fw-bold" style={{ color: '#1a4fa0', fontSize: '18px' }}>
                            {company.name}
                          </div>
                          <div className="small text-muted">{company.address}</div>
                          <div className="small text-muted">
                            {company.phone} {company.email !== '--' ? `| ${company.email}` : ''}
                          </div>
                          <div className="small text-muted">GSTIN : {company.gst}</div>
                        </td>
                      </tr>
                      <tr>
                        <td colSpan={2} style={{ textAlign: 'center', border: '1px solid #c9d3dd' }}>
                          <span className="fw-bold" style={{ color: '#1a4fa0', fontSize: '14px' }}>
                            Invoice #{invoice.invoiceNo} — {functionDate}
                          </span>{' '}
                          <Badge bg={getStatusBadge(invoice.status)} className="ms-2">
                            {invoice.status}
                          </Badge>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* BILL TO / EVENT DETAILS — payslip style two-column info grid */}
                  <table>
                    <tbody>
                      <tr>
                        <td className="label-cell">Customer Name</td>
                        <td className="value-cell">{booking?.enquiry?.customerName || '--'}</td>
                        <td className="label-cell">Booking No</td>
                        <td className="value-cell">{booking?.bookingNo || '--'}</td>
                      </tr>
                      <tr>
                        <td className="label-cell">Mobile No</td>
                        <td className="value-cell">{booking?.enquiry?.mobileNo || '--'}</td>
                        <td className="label-cell">Function Type</td>
                        <td className="value-cell">{booking?.functionType?.functionName || '--'}</td>
                      </tr>
                      <tr>
                        <td className="label-cell">Email</td>
                        <td className="value-cell">{booking?.enquiry?.email || '--'}</td>
                        <td className="label-cell">Function Date</td>
                        <td className="value-cell">{functionDate}</td>
                      </tr>
                      <tr>
                        <td className="label-cell">Invoice Date</td>
                        <td className="value-cell">{issueDate}</td>
                        <td className="label-cell">Guests</td>
                        <td className="value-cell">{invoice.guests}</td>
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
                      {items.map((item) => (
                        <tr key={item.id}>
                          <td>{item.id}</td>
                          <td className="fw-semibold">{item.item}</td>
                          <td className="text-center">{item.qty}</td>
                          <td className="amount-cell">₹{item.price.toLocaleString()}</td>
                          <td className="amount-cell fw-bold">₹{item.total.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* EARNINGS / DEDUCTIONS style summary — two boxes side by side */}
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
                                <td className="amount-cell">₹{(invoice.subtotalamount || 0).toLocaleString()}</td>
                              </tr>
                              <tr>
                                <td className="label-cell">GST</td>
                                <td className="amount-cell">₹{(invoice.gst || 0).toLocaleString()}</td>
                              </tr>
                              <tr>
                                <td className="label-cell">Discount</td>
                                <td className="amount-cell text-danger">- ₹{(invoice.discount || 0).toLocaleString()}</td>
                              </tr>
                              <tr className="total-row">
                                <td>Grand Total</td>
                                <td className="amount-cell">₹{(invoice.grandTotal || 0).toLocaleString()}</td>
                              </tr>
                            </tbody>
                          </table>
                        </td>

                        <td style={{ width: '50%', padding: 0, border: 'none' }}>
                          <div className="section-title">Payment Status</div>
                          <table>
                            <tbody>
                              <tr>
                                <td className="label-cell" style={{ width: '60%' }}>
                                  Advance Paid
                                </td>
                                <td className="amount-cell">₹{(invoice.advance || 0).toLocaleString()}</td>
                              </tr>
                              <tr>
                                <td className="label-cell">Status</td>
                                <td className="amount-cell">
                                  <Badge bg={getStatusBadge(invoice.status)}>{invoice.status}</Badge>
                                </td>
                              </tr>
                              <tr>
                                <td className="label-cell">&nbsp;</td>
                                <td className="amount-cell">&nbsp;</td>
                              </tr>
                              <tr className="total-row">
                                <td className="text-danger">Pending Amount</td>
                                <td className="amount-cell text-danger">₹{(invoice.pendingAmount || 0).toLocaleString()}</td>
                              </tr>
                            </tbody>
                          </table>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* IN WORDS */}
                  <table className="mt-0">
                    <tbody>
                      <tr>
                        <td className="fw-semibold" style={{ width: '65%' }}>
                          In words (₹) : {numberToWords(invoice.grandTotal || 0)} Only
                        </td>
                        <td className="amount-cell fw-bold">Net Payable : ₹{(invoice.grandTotal || 0).toLocaleString()}</td>
                      </tr>
                    </tbody>
                  </table>

                  {/* TERMS & CONDITIONS */}
                  <div className="section-title mt-3">📋 Terms & Conditions</div>
                  <div style={{ border: '1px solid #c9d3dd', padding: '12px 14px' }}>
                    {termsData && termsData.length > 0 ? (
                      <ol className="ps-3 mb-0" style={{ listStyle: 'none' }}>
                        {termsData.map((item: any, index: number) => (
                          <li key={item._id || index} className="small text-muted mb-2">
                            <div dangerouslySetInnerHTML={{ __html: item.content }} />
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="small text-muted mb-0">No terms added.</p>
                    )}
                  </div>

                  {/* SIGNATURES */}
                  <table className="mt-0" style={{ tableLayout: 'fixed' }}>
                    <tbody>
                      <tr>
                        <td style={{ width: '33.33%', padding: 0, border: '1px solid #c9d3dd' }}>
                          <div className="signature-box">
                            <div className="fw-semibold small">Customer Signature</div>
                          </div>
                        </td>
                        <td style={{ width: '33.33%', padding: 0, border: '1px solid #c9d3dd' }}>
                          <div className="signature-box">
                            <div className="fw-semibold small">Authorized Signature</div>
                            <div className="text-muted" style={{ fontSize: '11px' }}>
                              {company.name}
                            </div>
                          </div>
                        </td>
                        <td style={{ width: '33.33%', padding: 0, border: '1px solid #c9d3dd' }}>
                          <div className="signature-box">
                            <div className="fw-semibold small">Company Seal</div>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <p className="text-center text-muted small mt-3 mb-0">Thank you for your business — {company.name}</p>
              </CardBody>
            </Card>
          </div>
        </Col>
      </Row>
    </>
  )
}

export default ViewInvoice
