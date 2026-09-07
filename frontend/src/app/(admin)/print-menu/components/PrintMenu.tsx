/* eslint-disable @next/next/no-img-element */
'use client'

import React, { useRef } from 'react'
import { Button, Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import { useGetBookingByIdQuery } from '@/store/bookingApi'
import { useGetMeQuery } from '@/store/authApi'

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

// Curated accent palette — used to tag each menu section, not per-item confetti
const SECTION_ACCENTS = {
  menu: { accent: '#22212F', tint: '#EFEFEE' }, // ink
  sweets: { accent: '#B8842C', tint: '#F7EEDB' }, // marigold
  starters: { accent: '#4F7A52', tint: '#EBF2EA' }, // sage
  chat: { accent: '#8A2B3B', tint: '#F8E9EB' }, // sindoor
  additional: { accent: '#2F6E6A', tint: '#E9F3F2' }, // teal-ink
  other: { accent: '#B8842C', tint: '#F7EEDB' }, // marigold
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
  const sweetsAdditionalTotal =
    (sweets.reduce((sum, s) => sum + (Number(s.price) || 0), 0) + additional.reduce((sum, a) => sum + (Number(a.price) || 0), 0)) *
    Number(b.guests || 1)
  const statusMeta =
    b.status === 'Confirmed'
      ? { cls: 'confirmed', label: b.status }
      : b.status === 'Cancelled'
        ? { cls: 'cancelled', label: b.status }
        : b.status === 'NB'
          ? { cls: 'nb', label: b.status }
          : { cls: 'pencil', label: b.status || '--' }

  const Section = ({ icon, title, count, accent }: { icon: string; title: string; count?: number; accent: { accent: string; tint: string } }) => (
    <div className="menu-section-header">
      <span className="menu-section-title">
        <span className="menu-section-icon">{icon}</span>
        {title}
      </span>
      {count !== undefined && (
        <span className="menu-section-count" style={{ ['--tint' as any]: accent.tint, ['--accent' as any]: accent.accent }}>
          {count} पदार्थ
        </span>
      )}
    </div>
  )

  const ItemCard = ({
    index,
    name,
    sub,
    chip,
    accent,
  }: {
    index: number
    name: string
    sub?: string
    chip?: string
    accent: { accent: string; tint: string }
  }) => (
    <div className="item-card" style={{ ['--accent' as any]: accent.accent, ['--tint' as any]: accent.tint }}>
      <span className="item-card-index">{index}</span>
      <div className="item-card-body">
        <div className="item-card-name">{name}</div>
        {sub && <div className="item-card-sub">{sub}</div>}
      </div>
      {chip && <span className="item-card-chip">{chip}</span>}
    </div>
  )

  const renderCardSection = (icon: string, title: string, items: any[], accentKey: keyof typeof SECTION_ACCENTS) => {
    const accent = SECTION_ACCENTS[accentKey]
    return (
      items.length > 0 && (
        <div className="menu-section">
          <Section icon={icon} title={title} count={items.length} accent={accent} />
          <div className="item-card-grid">
            {items.map((item, i) => (
              <ItemCard
                key={item._id || i}
                index={i + 1}
                name={item.itemName || '--'}
                chip={item.price ? `₹${item.price}` : undefined}
                accent={accent}
              />
            ))}
          </div>
        </div>
      )
    )
  }

  return (
    <>
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700;800&family=Noto+Sans+Devanagari:wght@400;600;700&display=swap');

        :root {
          --ink: #22212f;
          --ink-soft: #5a5866;
          --paper: #ffffff;
          --paper-tint: #faf9f6;
          --rule: #e4e1d8;
          --gold: #b8842c;
          --gold-tint: #f7eedb;
          --maroon: #8a2b3b;
          --maroon-tint: #f8e9eb;
          --sage: #4f7a52;
          --teal: #2f6e6a;
        }

        body {
          background: #f1efea;
          font-family: 'Inter', 'Noto Sans Devanagari', sans-serif;
        }

        .menu-page {
          width: 210mm;
          min-height: 297mm;
          background: var(--paper);
          margin: auto;
          color: var(--ink);
          display: flex;
          flex-direction: column;
          font-family: 'Inter', 'Noto Sans Devanagari', sans-serif;
        }

        /* ── Unified border system: everything structural is 1px var(--rule) ── */
        .menu-card {
          border: 1px solid var(--rule);
          border-radius: 14px;
          overflow: hidden;
          box-shadow: 0 10px 30px rgba(34, 33, 47, 0.06);
          flex: 1;
          display: flex;
          flex-direction: column;
        }

        .menu-card-body {
          padding: 12px 20px 16px !important;
          display: flex;
          flex-direction: column;
          flex: 1;
        }

        /* ── Header ─────────────────────────────────────────────── */
        .msinfo-header {
          display: flex;
          align-items: flex-start;
          gap: 14px;
          padding: 16px 20px 14px;
        }

        .msinfo-logo {
          flex-shrink: 0;
          width: 120px;
        }

        .msinfo-logo img {
          display: block;
          width: 100%;
          height: 44px;
          object-fit: contain;
          object-position: left center;
        }

        .msinfo-center {
          flex: 1;
          text-align: center;
        }

        .msinfo-company-name {
          font-family: 'Fraunces', Georgia, serif;
          color: var(--ink);
          font-weight: 700;
          font-size: 20px;
          letter-spacing: 0.2px;
          margin: 0 0 3px;
        }

        .msinfo-line {
          font-size: 10.5px;
          color: var(--ink-soft);
          margin: 0;
          line-height: 1.5;
        }

        .msinfo-gst {
          font-size: 9.5px;
          color: var(--ink-soft);
          margin-top: 2px;
          letter-spacing: 0.3px;
        }

        .msinfo-subtitle {
          display: inline-block;
          font-weight: 700;
          font-size: 11.5px;
          margin-top: 7px;
          padding: 3px 12px;
          border-radius: 999px;
          background: var(--gold-tint);
          color: var(--gold);
        }

        .msinfo-side {
          width: 120px;
          flex-shrink: 0;
          text-align: right;
        }

        .msinfo-booking-no {
          font-size: 10px;
          color: var(--ink-soft);
          font-weight: 700;
          letter-spacing: 0.3px;
        }

        .msinfo-status {
          display: inline-block;
          margin-top: 6px;
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.4px;
          text-transform: uppercase;
          padding: 3px 10px;
          border-radius: 999px;
        }

        .msinfo-status.confirmed {
          color: var(--sage);
          background: #ebf2ea;
        }
        .msinfo-status.pencil {
          color: var(--ink-soft);
          background: var(--paper-tint);
        }
        .msinfo-status.cancelled {
          color: var(--maroon);
          background: var(--maroon-tint);
        }
        .msinfo-status.nb {
          color: var(--teal);
          background: #e9f3f2;
        }

        /* ── Ticket tear-line — the one signature flourish ───────── */
        .ticket-divider {
          position: relative;
          height: 1px;
          margin: 0 20px;
          border-top: 1.5px dashed var(--gold);
        }

        .ticket-divider::before,
        .ticket-divider::after {
          content: '';
          position: absolute;
          top: -6px;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--paper-tint);
          border: 1px solid var(--rule);
        }

        .ticket-divider::before {
          left: -6px;
        }
        .ticket-divider::after {
          right: -6px;
        }

        /* ── Details grid ──────────────────────────────────────── */
        .msinfo-details {
          width: 100%;
          border-collapse: collapse;
          background: var(--paper-tint);
          border-top: 1px solid var(--rule);
          border-bottom: 1px solid var(--rule);
        }

        .msinfo-details td {
          padding: 6px 20px;
          font-size: 11.5px;
          vertical-align: top;
        }

        .msinfo-details tr + tr td {
          border-top: 1px solid var(--rule);
        }

        .msinfo-label {
          color: var(--gold);
          font-weight: 700;
          font-size: 9.5px;
          letter-spacing: 0.4px;
          text-transform: uppercase;
          width: 15%;
          padding-top: 8px;
        }

        .msinfo-value {
          color: var(--ink);
          font-weight: 700;
          width: 35%;
        }

        /* ── Sections & tables ─────────────────────────────────── */
        .menu-section {
          border: 1px solid var(--rule);
          border-radius: 10px;
          overflow: hidden;
          margin-bottom: 8px;
        }

        .menu-section-header {
          background: var(--paper-tint);
          padding: 6px 12px;
          font-weight: 700;
          font-size: 11.5px;
          color: var(--ink);
          border-bottom: 1px solid var(--rule);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .menu-section-title {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .menu-section-icon {
          font-size: 12px;
        }

        .menu-section-count {
          font-size: 9.5px;
          font-weight: 700;
          color: var(--accent);
          background: var(--tint);
          padding: 1.5px 9px;
          border-radius: 999px;
        }

        .table-modern {
          width: 100%;
          border-collapse: collapse;
        }

        .table-modern thead th {
          background: var(--ink) !important;
          color: #fff !important;
          border: none !important;
          padding: 5px 10px !important;
          font-size: 9.5px;
          font-weight: 600;
          text-align: left;
        }

        .table-modern td {
          padding: 4px 10px !important;
          border-bottom: 1px solid var(--rule) !important;
          vertical-align: middle;
          font-size: 11px;
        }

        .table-modern tbody tr:nth-child(odd) {
          background: var(--paper-tint);
        }

        /* ── Item cards ─────────────────────────────────────────── */
        .item-card-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 6px;
          padding: 10px;
        }

        .item-card {
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--paper);
          border: 1px solid var(--rule);
          border-radius: 8px;
          padding: 6px 9px;
        }

        .item-card-index {
          flex-shrink: 0;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          color: #fff;
          background: var(--accent, var(--ink));
          font-size: 9px;
          font-weight: 700;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .item-card-body {
          flex: 1;
          min-width: 0;
        }

        .item-card-name {
          font-size: 11px;
          font-weight: 600;
          color: var(--ink);
          line-height: 1.2;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .item-card-sub {
          font-size: 8.5px;
          line-height: 1.3;
          margin-top: 1px;
          color: var(--accent, var(--ink-soft));
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .item-card-chip {
          flex-shrink: 0;
          font-size: 9px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 999px;
          color: var(--accent, var(--ink));
          background: var(--tint, var(--paper-tint));
        }

        .item-card-actions {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 3px;
        }

        .menu-empty {
          padding: 12px;
          text-align: center;
          font-size: 11px;
          color: var(--ink-soft);
        }

        .menu-note-box {
          background: var(--gold-tint);
          border: 1px solid var(--rule);
          border-radius: 8px;
          padding: 6px 12px;
          margin-bottom: 8px;
          font-size: 10.5px;
          color: #6b4d1a;
        }

        .menu-note-box .note-label {
          font-size: 9px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.3px;
          margin-bottom: 1px;
          display: block;
          color: var(--gold);
        }

        /* ── Payment + signature footer ───────────────────────────── */
        .footer-row {
          display: flex;
          gap: 12px;
          margin-top: auto;
          padding-top: 10px;
        }

        .payment-box {
          flex: 1.2;
          background: var(--paper-tint);
          border: 1px solid var(--rule);
          border-radius: 10px;
          padding: 10px 14px;
        }

        .payment-box h6 {
          font-family: 'Fraunces', Georgia, serif;
          font-size: 12.5px;
          font-weight: 700;
          color: var(--ink);
          margin-bottom: 6px;
        }

        .payment-box table {
          width: 100%;
        }

        .payment-box td {
          padding: 2px 0;
          font-size: 11px;
          color: var(--ink-soft);
        }

        .payment-box .pending-row td {
          border-top: 1px solid var(--rule);
          padding-top: 5px;
          font-weight: 800;
          font-size: 12.5px;
          color: var(--maroon);
        }

        .sig-box {
          flex: 0.9;
          border: 1px solid var(--rule);
          border-radius: 10px;
          padding: 10px 14px;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
        }

        .sig-line {
          border-top: 1px solid var(--ink-soft);
          margin-bottom: 4px;
        }

        .sig-box .sig-label {
          font-size: 10px;
          color: var(--ink-soft);
          text-align: center;
          letter-spacing: 0.3px;
        }

        .download-btn {
          background: var(--ink) !important;
          border: none !important;
          font-weight: 600;
          letter-spacing: 0.2px;
        }

        .download-btn:hover {
          background: #3a3850 !important;
        }
      `}</style>

      <Row className="justify-content-center py-3">
        <Col xl={12}>
          <div className="text-end mb-3">
            <Button className="download-btn rounded-pill px-4" onClick={downloadPDF}>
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
              {/* HEADER */}
              <div className="msinfo-header">
                <div className="msinfo-logo">
                  <img src={company.logo} alt="Company Logo" crossOrigin="anonymous" />
                </div>

                <div className="msinfo-center">
                  <p className="msinfo-company-name">{company.name}</p>
                  {company.address && <p className="msinfo-line">{company.address}</p>}
                  {(company.phone || company.email) && (
                    <p className="msinfo-line">
                      {company.phone} {company.phone && company.email ? '|' : ''} {company.email}
                    </p>
                  )}
                  {company.cateringGst && <div className="msinfo-gst">GSTIN : {company.cateringGst}</div>}
                  <p className="msinfo-subtitle">
                    {b.functionType?.functionName || '--'} — {functionDateStr}
                  </p>
                </div>

                <div className="msinfo-side">
                  <div className="msinfo-booking-no">#{b.bookingNo || b._id}</div>
                  <div className={`msinfo-status ${statusMeta.cls}`}>{statusMeta.label}</div>
                </div>
              </div>

              <div className="ticket-divider" />

              {/* DETAILS GRID */}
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
                      {b.hall?.hallName || '--'} | {b.hallType || '--'}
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
                  <Section icon="🍽️" title="मुख्य मेनू / Menu" count={menuItems.length} accent={SECTION_ACCENTS.menu} />
                  {menuItems.length === 0 ? (
                    <div className="menu-empty">No menu items added yet</div>
                  ) : (
                    <div className="item-card-grid">
                      {menuItems.map((m, i) => (
                        <ItemCard
                          key={m._id || i}
                          index={i + 1}
                          name={m.menuId?.itemName || '--'}
                          sub={m.note}
                          chip={m.qty && m.qty > 1 ? `×${m.qty}` : undefined}
                          accent={SECTION_ACCENTS.menu}
                        />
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

                {renderCardSection('🍰', 'मिठाई / Sweets', sweets, 'sweets')}
                {renderCardSection('🥗', 'स्टार्टर / Starters', starters, 'starters')}
                {renderCardSection('🍜', 'चाट मेनू / Chat Menu', chatMenu, 'chat')}
                {renderCardSection('➕', 'अतिरिक्त / Additional Items', additional, 'additional')}

                {/* OTHER SERVICES */}
                {otherItems.length > 0 && (
                  <div className="menu-section">
                    <Section icon="🧾" title="सेवा / Other Services" count={otherItems.length} accent={SECTION_ACCENTS.other} />
                    <div className="item-card-grid">
                      {otherItems.map((o, i) => {
                        const timeRange = o.startTime || o.endTime ? `${o.startTime || '--'} - ${o.endTime || '--'}` : ''
                        return (
                          <div
                            className="item-card"
                            style={{ ['--accent' as any]: SECTION_ACCENTS.other.accent, ['--tint' as any]: SECTION_ACCENTS.other.tint }}
                            key={o.id?._id || i}>
                            <span className="item-card-index">{i + 1}</span>
                            <div className="item-card-body">
                              <div className="item-card-name">{o.id?.itemName || '--'}</div>
                              {timeRange && <div className="item-card-sub">⏰ {timeRange}</div>}
                            </div>
                            <div className="item-card-actions">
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
                    <h6>Payment Summary</h6>
                    <table>
                      <tbody>
                        <tr>
                          <td>ऍडव्हान्स</td>
                          <td className="text-end">
                            ₹{b.advance?.toLocaleString() || 0} ({b.paymentMethod || '--'})
                          </td>
                        </tr>
                        {sweetsAdditionalTotal > 0 && (
                          <tr>
                            <td>मिठाई + अतिरिक्त</td>
                            <td className="text-end">₹{sweetsAdditionalTotal.toLocaleString()}</td>
                          </tr>
                        )}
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
