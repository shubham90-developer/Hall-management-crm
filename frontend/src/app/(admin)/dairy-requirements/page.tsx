import React from 'react'
import PageTItle from '@/components/PageTItle'
import { Metadata } from 'next'
import DairyRequirements from './dairy-requirements'

export const metadata: Metadata = { title: 'Dairy Requirements' }

const DairyRequirementsPage = () => {
  return (
    <>
      <PageTItle title="Dairy Requirements" />
      <DairyRequirements />
    </>
  )
}

export default DairyRequirementsPage
