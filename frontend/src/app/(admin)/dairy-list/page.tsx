import React from 'react'
import PageTItle from '@/components/PageTItle'
import { Metadata } from 'next'
import DairyList from './dairy-list'
export const metadata: Metadata = { title: 'Dairy List' }

const DairyListPage = () => {
  return (
    <>
      <PageTItle title="Dairy List" />
      <DairyList />
    </>
  )
}

export default DairyListPage
