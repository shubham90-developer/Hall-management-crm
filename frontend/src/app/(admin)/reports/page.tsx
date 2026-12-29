import React from 'react'
import PageTItle from '@/components/PageTItle'
import { Metadata } from 'next'
import Reports from './components/Reports'

export const metadata: Metadata = { title: 'All Reports' }

const ReportsPage = () => {
  return (
    <>
      <PageTItle title="All Reports " />
      <Reports />
    </>
  )
}

export default ReportsPage
