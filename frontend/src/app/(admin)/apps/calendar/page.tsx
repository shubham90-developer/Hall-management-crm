import { lazy, Suspense } from 'react'
import { Card, CardBody, Col, Row } from 'react-bootstrap'
import type { Metadata } from 'next'
import { Manrope } from 'next/font/google'
import PageTItle from '@/components/PageTItle'
import Link from 'next/link'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

const CalendarPage = lazy(() => import('./components/CalendarPage'))

const manrope = Manrope({ subsets: ['latin'] })

export const metadata: Metadata = { title: 'Schedule' }

const NAV_LINKS = [
  { href: '/dashboard', label: 'Dashboard', icon: 'solar:widget-5-broken', background: '#e0e7ff', color: '#3730a3' },
  { href: '/parcels', label: 'View All Parcels', icon: 'solar:box-broken', background: '#ffedd5', color: '#9a3412' },
  { href: '/bookings', label: 'View All Bookings', icon: 'bx:list-ul', background: '#ccfbf1', color: '#115e59' },
  { href: '/reports', label: 'View All Reports', icon: 'solar:chart-2-broken', background: '#fce7f3', color: '#9d174d' },
]

const Schedule = () => {
  return (
    <div className="schedule-page">
      <style>{`
        .schedule-page, .schedule-page * { font-family: ${manrope.style.fontFamily} !important; }
        .schedule-nav { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 10px; margin-bottom: 14px; }
        .schedule-link { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 10px; font-size: 13px; font-weight: 700; border: 1px solid rgba(100, 116, 139, 0.18); transition: filter 0.2s; }
        .schedule-link:hover { filter: brightness(0.96); }
        .schedule-link:focus-visible { outline: 3px solid #f59e0b; outline-offset: 2px; }
        @media (max-width: 576px) {
          .schedule-link { flex: 1 1 calc(50% - 10px); justify-content: center; }
        }
      `}</style>

      <PageTItle title="CALENDAR" />
      <Row>
        <Col xs={12}>
          <nav className="schedule-nav">
            {NAV_LINKS.map(({ href, label, icon, background, color }) => (
              <Link key={href} href={href} className="schedule-link" style={{ background, color }}>
                <IconifyIcon icon={icon} className="fs-18" />
                {label}
              </Link>
            ))}
          </nav>
          <Card>
            <CardBody>
              <Row>
                <Suspense>
                  <CalendarPage />
                </Suspense>
              </Row>
            </CardBody>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

export default Schedule
