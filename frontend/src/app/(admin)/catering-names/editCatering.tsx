'use client'

import React, { useEffect, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useGetCateringCompanyByIdQuery, useUpdateCateringCompanyMutation } from '@/store/cateringApi'
import { toast } from 'react-toastify'
import CateringFields, { buildCateringPayload, emptyCateringForm, formFromCompany, CateringFormState } from './cateringFields'

const EditCateringCompanyDrawer = ({ item }: any) => {
  const [open, setOpen] = useState(false)

  const [formData, setFormData] = useState<CateringFormState>(emptyCateringForm)
  // counter value as loaded; it is only sent back if the user edits it
  const [originalLastSeq, setOriginalLastSeq] = useState<string>('0')

  // api
  const { data: cateringData } = useGetCateringCompanyByIdQuery(item._id)
  const [updateCatering, { isLoading: updateLoading }] = useUpdateCateringCompanyMutation()

  // set data
  useEffect(() => {
    if (cateringData) {
      const f = formFromCompany(cateringData)
      setFormData(f)
      setOriginalLastSeq(f.invoiceLastSeq)
    }
  }, [cateringData])

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    try {
      await updateCatering({
        id: item._id,
        data: buildCateringPayload(formData, originalLastSeq) as any,
      }).unwrap()
      toast.success('Catering company updated successfully')
      setOpen(false)
    } catch (error: any) {
      toast.error(error?.data?.message || 'Something went wrong')
    }
  }

  return (
    <>
      {/* OPEN BUTTON */}
      <button className="btn btn-soft-primary d-flex align-items-center gap-2" onClick={() => setOpen(true)}>
        <IconifyIcon icon="solar:pen-2-broken" />
      </button>

      {/* OVERLAY */}
      {open && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100"
          style={{
            background: 'rgba(0,0,0,0.5)',
            zIndex: 1040,
          }}
          onClick={() => setOpen(false)}
        />
      )}

      {/* DRAWER */}
      <div
        className="position-fixed top-0 end-0 bg-white h-100 shadow-lg"
        style={{
          width: '520px',
          maxWidth: '100%',
          zIndex: 1050,
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: '0.3s ease',
        }}>
        {/* HEADER */}
        <div className="p-3 border-bottom bg-light d-flex justify-content-between align-items-center">
          <h5 className="mb-0 fw-bold"> Edit Catering Company</h5>

          <button
            className="btn btn-sm btn-danger rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: 32, height: 32 }}
            onClick={() => setOpen(false)}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* BODY */}
          <div className="p-3" style={{ overflowY: 'auto', maxHeight: 'calc(100vh - 140px)' }}>
            <CateringFields formData={formData} setFormData={setFormData} lockOwnInvoiceNo={!!cateringData?.invoiceNoSettings} />
          </div>

          {/* FOOTER */}
          <div className="p-3 border-top d-flex gap-2">
            <button type="button" className="btn btn-light w-100" onClick={() => setOpen(false)}>
              Cancel
            </button>

            <button className="btn btn-primary w-100" type="submit" disabled={updateLoading}>
              <IconifyIcon icon="solar:diskette-broken" /> {updateLoading ? 'Updating...' : 'Update'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

export default EditCateringCompanyDrawer
