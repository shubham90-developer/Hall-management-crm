import React from 'react'
import PageTItle from '@/components/PageTItle'
import { Metadata } from 'next'
import Roles from './components/Roles'

export const metadata: Metadata = { title: 'Roles' }

const RolesPage = () => {
  return (
    <>
      <PageTItle title="Roles" />
      <Roles />
    </>
  )
}

export default RolesPage
