import React from 'react'
import PageTItle from '@/components/PageTItle'
import { Metadata } from 'next'
import DairyByDatePrint from './dairy-print'

export const metadata: Metadata = { title: 'Dairy Print' }

const DairyByDatePrintPage = () => {
  return (
    <>
      <PageTItle title="Dairy Requirement Sheet" />
      <DairyByDatePrint />
    </>
  )
}

export default DairyByDatePrintPage
