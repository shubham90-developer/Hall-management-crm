import React from 'react'
import PageTItle from '@/components/PageTItle'
import { Metadata } from 'next'
import CateringCompany from './cateringCompanyNames'
export const metadata: Metadata = { title: 'Catering Company' }

const CateringCompanyPage = () => {
  return (
    <>
      <PageTItle title="Catering Company" />
      <CateringCompany />
    </>
  )
}

export default CateringCompanyPage
