'use client'

import React from 'react'
import Link from 'next/link'
import { Col, Row } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useStateData } from '../data'

const styles = `
.st-card { position: relative; overflow: hidden; display: flex; align-items: center; gap: 12px; height: 100%; padding: 14px; border-radius: 16px; text-decoration: none; color: #000; background: linear-gradient(135deg, #fff 0%, hsl(var(--h) 90% 93%) 100%); border: 1px solid hsl(var(--h) 70% 85%); box-shadow: 0 2px 8px hsl(var(--h) 45% 45% / .10); transition: transform .18s, box-shadow .18s; }
.st-card::after { content: ''; position: absolute; right: -22px; top: -22px; width: 68px; height: 68px; border-radius: 50%; background: hsl(var(--h) 80% 70% / .18); }
.st-card:hover { color: #000; transform: translateY(-3px); box-shadow: 0 12px 24px hsl(var(--h) 50% 45% / .24); }
.st-card:focus-visible { outline: 2px solid hsl(var(--h) 65% 40%); outline-offset: 2px; }
.st-icon { display: flex; flex-shrink: 0; padding: 10px; border-radius: 12px; font-size: 20px; color: #fff; background: linear-gradient(135deg, hsl(var(--h) 70% 55%), hsl(var(--h) 70% 40%)); box-shadow: 0 4px 10px hsl(var(--h) 70% 45% / .35); }
.st-name { font-size: 13px; font-weight: 500; line-height: 1.3; color: #000; }
.st-value { font-size: 15px; font-weight: 700; line-height: 1.5; color: #000; overflow-wrap: anywhere; }
@media (prefers-reduced-motion: reduce) { .st-card { transition: none; } .st-card:hover { transform: none; } }
`

const Stats = () => {
  const stateData = useStateData()

  return (
    <>
      <style>{styles}</style>
      <Row className="row-cols-2 row-cols-md-3 row-cols-lg-4 row-cols-xl-5 g-3 mb-3">
        {stateData.map((item, index) => {
          const change = Number(item.change)

          return (
            <Col key={item.name}>
              {/* Golden angle step gives every card its own hue */}
              <Link href={item.url || '#'} className="st-card" style={{ '--h': Math.round((index * 137.5 + 215) % 360) } as React.CSSProperties}>
                <span className="st-icon">
                  <IconifyIcon icon={item.icon} />
                </span>
                <span className="flex-grow-1">
                  <span className="d-block st-name">{item.name}</span>
                  <span className="d-block st-value">{item.amount}</span>
                </span>
              </Link>
            </Col>
          )
        })}
      </Row>
    </>
  )
}

export default Stats
