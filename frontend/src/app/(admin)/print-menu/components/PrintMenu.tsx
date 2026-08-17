/* eslint-disable @next/next/no-img-element */
'use client'

import React, { useRef } from 'react'
import { Button, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { useGetBookingByIdQuery } from '@/store/bookingApi'
import { useGetMeQuery } from '@/store/authApi'
import logoDark from '@/assets/images/logo.png'

interface Props {
  bookingId?: string
}

const minutesToTime = (minutes?: number | string): string => {
  if (minutes === undefined || minutes === null || minutes === '') return '--'
  const m = Number(minutes)
  if (Number.isNaN(m)) return '--'
  const h = Math.floor(m / 60)
  const min = m % 60
  const period = h >= 12 ? 'PM' : 'AM'
  const hour = h % 12 || 12
  return `${hour}:${min.toString().padStart(2, '0')} ${period}`
}

const MenuPrint = ({ bookingId }: Props) => {
  const { data: booking, isLoading } = useGetBookingByIdQuery(bookingId!, { skip: !bookingId })
  const { data: currentUser } = useGetMeQuery()
  const printRef = useRef<HTMLDivElement>(null)
  const [isKitchenCopy, setIsKitchenCopy] = React.useState(false)

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    )
  }

  if (!booking) {
    return (
      <div className="text-center py-5">
        <h5 className="text-muted">No booking data found</h5>
      </div>
    )
  }

  const findSafeSliceY = (canvas: HTMLCanvasElement, maxY: number) => {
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
    const element = printRef.current
    if (!element) return

    const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' })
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

    pdf.save(`menu-slip-${booking.bookingNo || booking._id}${isKitchenCopy ? '-kitchen' : ''}.pdf`)
  }

  const downloadKitchenPDF = async () => {
    setIsKitchenCopy(true)
    await new Promise((resolve) => setTimeout(resolve, 100))
    await downloadPDF()
    setIsKitchenCopy(false)
  }

  // ---- everything below reads straight off the booking, nothing guessed/hardcoded ----
  const b: any = booking

  const company = {
    name: currentUser?.companyName || 'Shree Ganesh Caterers',
    phone: currentUser?.companyPhone || '',
    email: currentUser?.companyEmail || '',
    address: currentUser?.companyAddress || '',
    logo: currentUser?.secondaryLogo || '',
    cateringGst: currentUser?.cateringGst || '',
  }

  const guests = b.guests?.toString() || '--'
  const rate = b.guests && b.subtotalamount ? Math.round(b.subtotalamount / b.guests).toString() : '--'
  const mealTime = b.mealTime || minutesToTime(b.startTime)
  const functionDay = b.functionDate
    ? new Date(b.functionDate).toLocaleDateString('en-IN', { weekday: 'long' })
    : b.bookingDate
      ? new Date(b.bookingDate).toLocaleDateString('en-IN', { weekday: 'long' })
      : '--'
  const bookingDateStr = b.bookingDate
    ? new Date(b.bookingDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : '--'

  const functionDateStr = b.functionDate
    ? new Date(b.functionDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
    : bookingDateStr
  const menuItems: any[] = b.menu || []
  const sweets: any[] = b.sweets || []
  const additional: any[] = b.additional || []
  const starters: any[] = b.starters || []
  const chatMenu: any[] = b.chatMenu || []
  const otherItems: any[] = b.other || []

  const Section = ({ icon, title, count }: { icon: string; title: string; count?: number }) => (
    <div className="menu-section-header">
      <span>
        {icon} {title}
      </span>
      {count !== undefined && <span className="menu-section-count">{count} पदार्थ</span>}
    </div>
  )

  const renderCardSection = (icon: string, title: string, items: any[], color: string) =>
    items.length > 0 && (
      <div className="menu-section">
        <Section icon={icon} title={title} count={items.length} />
        <div className="item-card-grid">
          {items.map((item, i) => (
            <div className={`item-card ${color}`} key={item._id || i}>
              <span className="item-card-index">{i + 1}</span>
              <div className="item-card-body">
                <div className="item-card-name">{item.itemName || '--'}</div>
              </div>
              {item.price ? <span className="item-card-chip">₹{item.price}</span> : null}
            </div>
          ))}
        </div>
      </div>
    )

  return (
    <>
      <style jsx global>{`
        body {
          background: #eef1f8;
          font-family: 'Inter', sans-serif;
        }

        .menu-page {
          width: 210mm;
          min-height: 297mm;
          background: #fff;
          margin: auto;
          color: #1e1b4b;
          display: flex;
          flex-direction: column;
        }

        .menu-card {
          border: 1.5px solid #1a1a1a;
          border-radius: 16px;
          overflow: hidden;
          box-shadow: 0 8px 28px rgba(76, 29, 149, 0.1);
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .menu-card-body {
          padding: 10px 18px 14px !important;
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        /* ── Payslip-style header (company info + logo) ───────────── */
        .msinfo-header {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          border-bottom: 1.5px solid #1a1a1a;
          padding: 10px 18px;
        }

        .msinfo-logo {
          flex-shrink: 0;
          width: 90px;
        }

        .msinfo-center {
          flex: 1;
          text-align: center;
        }

        .msinfo-company-name {
          color: #1f4e96;
          font-weight: 800;
          font-size: 16px;
          margin: 0 0 2px;
        }

        .msinfo-line {
          font-size: 10.5px;
          color: #1a1a1a;
          margin: 0;
          line-height: 1.4;
        }

        .msinfo-subtitle {
          font-weight: 700;
          font-size: 12px;
          margin-top: 5px;
          color: #1a1a1a;
        }

        .msinfo-side {
          width: 90px;
          flex-shrink: 0;
          text-align: right;
        }

        .msinfo-booking-no {
          font-size: 10px;
          color: #1a1a1a;
          font-weight: 700;
        }

        .msinfo-status {
          display: inline-block;
          margin-top: 4px;
          font-size: 10px;
          font-weight: 800;
        }

        .msinfo-status.confirmed {
          color: #0f9d58;
        }
        .msinfo-status.pencil {
          color: #6b7280;
        }
        .msinfo-status.cancelled {
          color: #d93025;
        }
        .msinfo-status.nb {
          color: #1d4ed8;
        }

        /* ── Details grid (label / value pairs, like payslip) ────── */
        .msinfo-details {
          width: 100%;
          border-collapse: collapse;
          border-bottom: 1.5px solid #1a1a1a;
        }

        .msinfo-details td {
          padding: 4px 18px;
          font-size: 11px;
          vertical-align: top;
          border-top: 1px solid #e5e7eb;
        }

        .msinfo-details tr:first-child td {
          border-top: none;
        }

        .msinfo-label {
          color: #b45309;
          font-weight: 700;
          width: 15%;
        }

        .msinfo-value {
          color: #1a1a1a;
          font-weight: 700;
          width: 35%;
        }

        /* ── Sections & tables (shared spacing for every block) ───── */
        .menu-section {
          border: 1px solid #ede9fe;
          border-radius: 10px;
          overflow: hidden;
          margin-bottom: 8px;
        }

        .menu-section-header {
          background: #f5f3ff;
          padding: 5px 10px;
          font-weight: 700;
          font-size: 11.5px;
          color: #4c1d95;
          border-bottom: 1px solid #ede9fe;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .menu-section-count {
          font-size: 9.5px;
          font-weight: 700;
          color: #7c3aed;
          background: #ede9fe;
          padding: 1px 8px;
          border-radius: 999px;
        }

        .table-modern {
          width: 100%;
          border-collapse: collapse;
        }

        .table-modern thead th {
          background: #1e1b4b !important;
          color: #fff !important;
          border: none !important;
          padding: 4px 9px !important;
          font-size: 9.5px;
          font-weight: 600;
          text-align: left;
        }

        .table-modern td {
          padding: 3.5px 9px !important;
          border-bottom: 1px solid #f1eefb !important;
          vertical-align: middle;
          font-size: 11px;
        }

        .table-modern tbody tr:nth-child(odd) {
          background: #faf9fe;
        }

        /* ── Item card grid — shared by Menu / Sweets / Services ───── */
        .item-card-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 5px;
          padding: 8px 10px;
        }

        .item-card {
          display: flex;
          align-items: center;
          gap: 6px;
          border-radius: 8px;
          padding: 5px 8px;
        }

        .item-card.purple {
          background: #faf9fe;
          border: 1px solid #ede9fe;
        }

        .item-card.amber {
          background: #fffaf0;
          border: 1px solid #fde8c8;
        }

        .item-card.blue {
          background: #f5f9ff;
          border: 1px solid #dbeafe;
        }

        .item-card.green {
          background: #f5fdf7;
          border: 1px solid #bbf7d0;
        }

        .item-card.rose {
          background: #fff5f6;
          border: 1px solid #fecdd3;
        }

        .item-card.teal {
          background: #f0fdfa;
          border: 1px solid #99f6e4;
        }

        .item-card-index {
          flex-shrink: 0;
          width: 16px;
          height: 16px;
          border-radius: 50%;
          color: #fff;
          font-size: 8.5px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .item-card.purple .item-card-index {
          background: #7c3aed;
        }
        .item-card.amber .item-card-index {
          background: #d97706;
        }
        .item-card.blue .item-card-index {
          background: #2563eb;
        }
        .item-card.green .item-card-index {
          background: #16a34a;
        }
        .item-card.rose .item-card-index {
          background: #e11d48;
        }
        .item-card.teal .item-card-index {
          background: #0d9488;
        }

        .item-card-body {
          flex: 1;
          min-width: 0;
        }

        .item-card-name {
          font-size: 11px;
          font-weight: 600;
          color: #1e1b4b;
          line-height: 1.2;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .item-card-sub {
          font-size: 8.5px;
          line-height: 1.3;
          margin-top: 1px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .item-card.purple .item-card-sub {
          color: #7c3aed;
        }
        .item-card.blue .item-card-sub {
          color: #2563eb;
        }
        .item-card.green .item-card-sub {
          color: #16a34a;
        }
        .item-card.rose .item-card-sub {
          color: #e11d48;
        }
        .item-card.teal .item-card-sub {
          color: #0d9488;
        }

        .item-card-chip {
          flex-shrink: 0;
          font-size: 9px;
          font-weight: 700;
          padding: 1px 6px;
          border-radius: 999px;
        }

        .item-card.purple .item-card-chip {
          color: #7c3aed;
          background: #ede9fe;
        }
        .item-card.amber .item-card-chip {
          color: #d97706;
          background: #fef3c7;
        }
        .item-card.blue .item-card-chip {
          color: #2563eb;
          background: #dbeafe;
        }
        .item-card.green .item-card-chip {
          color: #16a34a;
          background: #dcfce7;
        }
        .item-card.rose .item-card-chip {
          color: #e11d48;
          background: #ffe4e6;
        }
        .item-card.teal .item-card-chip {
          color: #0d9488;
          background: #ccfbf1;
        }

        .menu-empty {
          padding: 10px;
          text-align: center;
          font-size: 11px;
          color: #94a3b8;
        }

        .menu-note-box {
          background: #fffbeb;
          border: 1px dashed #f59e0b;
          border-radius: 8px;
          padding: 5px 10px;
          margin-bottom: 8px;
          font-size: 10.5px;
          color: #92400e;
        }

        .menu-note-box .note-label {
          font-size: 9px;
          font-weight: 700;
          text-transform: uppercase;
          margin-bottom: 1px;
          display: block;
        }

        /* ── Payment + signature footer ───────────────────────────── */
        .footer-row {
          display: flex;
          gap: 10px;
          margin-top: auto;
          padding-top: 8px;
        }

        .payment-box {
          flex: 1.2;
          background: linear-gradient(135deg, #f5f3ff, #ede9fe);
          border-radius: 10px;
          padding: 8px 12px;
        }

        .payment-box h6 {
          font-size: 11.5px;
          font-weight: 800;
          color: #4c1d95;
          margin-bottom: 5px;
        }

        .payment-box table {
          width: 100%;
        }

        .payment-box td {
          padding: 1.5px 0;
          font-size: 11px;
          color: #4c1d95;
        }

        .payment-box .pending-row td {
          border-top: 1px solid #ddd6fe;
          padding-top: 4px;
          font-weight: 800;
          font-size: 12px;
          color: #b91c1c;
        }

        .sig-box {
          flex: 0.9;
          border: 1px solid #ede9fe;
          border-radius: 10px;
          padding: 8px 12px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
        }

        .sig-line {
          border-top: 1px solid #c4b5fd;
          margin-bottom: 3px;
        }

        .sig-box .sig-label {
          font-size: 10px;
          color: #94a3b8;
          text-align: center;
        }
      `}</style>

      <Row className="justify-content-center py-3">
        <Col xl={12}>
          <div className="text-end mb-3">
            <Button className="rounded-pill px-4 border-0" style={{ background: 'linear-gradient(120deg,#4c1d95,#7c3aed)' }} onClick={downloadPDF}>
              <IconifyIcon icon="solar:download-bold" className="me-2" />
              Download PDF
            </Button>
            <Button variant="outline-dark" className="rounded-pill px-4" onClick={downloadKitchenPDF}>
              <IconifyIcon icon="solar:chef-hat-bold" className="me-2" />
              Download for Kitchen
            </Button>
          </div>

          <div ref={printRef} className="menu-page p-0">
            <div className="menu-card">
              {/* HEADER — company info + logo restored */}
              <div className="msinfo-header">
                <div className="msinfo-logo">
                  <img
                    src={company.logo}
                    alt="Company Logo"
                    width={90}
                    height={32}
                    crossOrigin="anonymous"
                    style={{ display: 'block', objectFit: 'contain', maxWidth: '90px', height: '32px' }}
                  />
                </div>

                <div className="msinfo-center">
                  <p className="msinfo-company-name">{company.name}</p>
                  {company.address && <p className="msinfo-line">{company.address}</p>}
                  {(company.phone || company.email) && (
                    <p className="msinfo-line">
                      {company.phone} {company.phone && company.email ? '|' : ''} {company.email}
                    </p>
                  )}
                  <div className="small text-muted">GSTIN : {company.cateringGst}</div>
                  <p className="msinfo-subtitle">
                    {b.functionType?.functionName || '--'} — {functionDateStr}
                  </p>
                </div>

                <div className="msinfo-side">
                  <div className="msinfo-booking-no">#{b.bookingNo || b._id}</div>
                  <div
                    className={`msinfo-status ${
                      b.status === 'Confirmed' ? 'confirmed' : b.status === 'Cancelled' ? 'cancelled' : b.status === 'NB' ? 'nb' : 'pencil'
                    }`}>
                    {b.status || '--'}
                  </div>
                </div>
              </div>

              {/* DETAILS GRID — label / value pairs */}
              <table className="msinfo-details">
                <tbody>
                  <tr>
                    <td className="msinfo-label">नाव</td>
                    <td className="msinfo-value">{b.enquiry?.customerName || '--'}</td>
                    <td className="msinfo-label">तारीख</td>
                    <td className="msinfo-value">{functionDateStr}</td>
                  </tr>
                  <tr>
                    <td className="msinfo-label">वार</td>
                    <td className="msinfo-value">{functionDay}</td>
                    <td className="msinfo-label">हॉल</td>
                    <td className="msinfo-value">
                      {b.hall?.hallName || '--'} | {b.hallType || '--'}{' '}
                    </td>
                  </tr>
                  <tr>
                    <td className="msinfo-label">कार्यक्रम</td>
                    <td className="msinfo-value">{b.functionType?.functionName || '--'}</td>
                    <td className="msinfo-label">वेळ</td>
                    <td className="msinfo-value">{b.enquiry?.timeSlot || '--'}</td>
                  </tr>
                  <tr>
                    <td className="msinfo-label">मुहूर्त</td>
                    <td className="msinfo-value">{b.Muhurat || '--'}</td>
                    <td className="msinfo-label">{!isKitchenCopy ? 'भोजन : मंडळी' : ''}</td>
                    <td className="msinfo-value">{!isKitchenCopy ? guests : ''}</td>
                  </tr>
                  <tr>
                    <td className="msinfo-label">{!isKitchenCopy ? 'दर' : ''}</td>
                    <td className="msinfo-value">{!isKitchenCopy ? `₹${rate}` : ''}</td>
                    <td className="msinfo-label">भोजनाची वेळ</td>
                    <td className="msinfo-value">{mealTime}</td>
                  </tr>
                  <tr>
                    <td className="msinfo-label">व्यवस्था</td>
                    <td className="msinfo-value" colSpan={3}>
                      {b.menuType || '--'} {b.seatingArrangement ? `(${b.seatingArrangement})` : ''}
                    </td>
                  </tr>
                </tbody>
              </table>

              <div className="menu-card-body">
                {/* MENU ITEMS */}
                <div className="menu-section">
                  <Section icon="🍽️" title="मुख्य मेनू / Menu" count={menuItems.length} />
                  {menuItems.length === 0 ? (
                    <div className="menu-empty">No menu items added yet</div>
                  ) : (
                    <div className="item-card-grid">
                      {menuItems.map((m, i) => (
                        <div className="item-card purple" key={m._id || i}>
                          <span className="item-card-index">{i + 1}</span>
                          <div className="item-card-body">
                            <div className="item-card-name">{m.menuId?.itemName || '--'}</div>
                            {m.note && <div className="item-card-sub">{m.note}</div>}
                          </div>
                          {m.qty && m.qty > 1 && <span className="item-card-chip">×{m.qty}</span>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {b.menu_note && (
                  <div className="menu-note-box">
                    <span className="note-label">📝 मेनू टीप / Menu Note</span>
                    {b.menu_note}
                  </div>
                )}

                {/* SWEETS */}
                {renderCardSection('🍰', 'मिठाई / Sweets', sweets, 'amber')}

                {/* STARTERS / CHAT MENU / ADDITIONAL — same card UI as Sweets */}
                {renderCardSection('🥗', 'स्टार्टर / Starters', starters, 'green')}
                {renderCardSection('🍜', 'चाट मेनू / Chat Menu', chatMenu, 'rose')}
                {renderCardSection('➕', 'अतिरिक्त / Additional Items', additional, 'teal')}

                {/* OTHER SERVICES — redesigned as card grid to match Menu / Sweets */}
                {otherItems.length > 0 && (
                  <div className="menu-section">
                    <Section icon="🧾" title="सेवा / Other Services" count={otherItems.length} />
                    <div className="item-card-grid">
                      {otherItems.map((o, i) => {
                        const timeRange = o.startTime || o.endTime ? `${o.startTime || '--'} - ${o.endTime || '--'}` : ''
                        return (
                          <div className="item-card blue" key={o.id?._id || i}>
                            <span className="item-card-index">{i + 1}</span>
                            <div className="item-card-body">
                              <div className="item-card-name">{o.id?.itemName || '--'}</div>
                              {timeRange && <div className="item-card-sub">⏰ {timeRange}</div>}
                            </div>
                            <div className="d-flex flex-column align-items-end gap-1">
                              {o.qty > 1 && <span className="item-card-chip">×{o.qty}</span>}
                              {o.id?.price ? <span className="item-card-chip">₹{o.id.price}</span> : null}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* PAYMENT + SIGNATURE */}
                <div className="footer-row">
                  <div className="payment-box">
                    <h6>💰 Payment Summary</h6>
                    <table>
                      <tbody>
                        <tr>
                          <td>ऍडव्हान्स</td>
                          <td className="text-end">
                            ₹{b.advance?.toLocaleString() || 0} ({b.paymentMethod || '--'})
                          </td>
                        </tr>
                        <tr>
                          <td>एकूण रक्कम</td>
                          <td className="text-end">₹{b.finalAmount?.toLocaleString() || 0}</td>
                        </tr>
                        <tr className="pending-row">
                          <td>उर्वरित रक्कम</td>
                          <td className="text-end">₹{b.pendingAmount?.toLocaleString() || 0}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="sig-box">
                    <div className="sig-line" />
                    <div className="sig-label">सही / Signature</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Col>
      </Row>
    </>
  )
}

export default MenuPrint
