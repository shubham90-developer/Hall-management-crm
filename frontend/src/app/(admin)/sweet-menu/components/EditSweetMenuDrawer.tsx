'use client'

import React, { useEffect, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { toast } from 'react-toastify'
import { useGetsweetMenuByIdQuery, useUpdatesweetMenuMutation } from '@/store/sweetMenuApi'
import { useGetAllBuggetNameQuery } from '@/store/buffetNameApi'
import Select from 'react-select'

const EditSweetMenuDrawer = ({ item }: any) => {
  const [open, setOpen] = useState(false)

  const [formData, setFormData] = useState({
    buffetName: [] as string[],
    itemName: '',
    price: '',
    status: 'Active',
  })
                                                   
  // api
  const { data: buffetName = [] } = useGetAllBuggetNameQuery()
  const { data: sweetMenuData, isLoading } = useGetsweetMenuByIdQuery(item._id)
  const [updateSweetMenu] = useUpdatesweetMenuMutation()

  const buffetOptions = buffetName.map((item: any) => ({ value: item._id, label: item.buffetName }))

  useEffect(() => {
    if (sweetMenuData) {
      const data = sweetMenuData as any
      setFormData({
        buffetName: Array.isArray(data.buffetName) ? data.buffetName.map((item: any) => item._id) : data.buffetName?._id ? [data.buffetName._id] : [],
        itemName: data.itemName || '',
        price: String(data.price || ''),
        status: data.status || 'Active',
      })
    }
  }, [sweetMenuData])

  //  handle change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    try {
      await updateSweetMenu({
        id: item._id,
        data: formData as any,
      }).unwrap()
      toast.success('Item updated successfully')
      setOpen(false)
      setFormData({
        buffetName: [],
        itemName: '',
        price: '',
        status: 'Active',
      })
    } catch (error) {
      toast.error('Something went wrong')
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
          width: '420px',
          maxWidth: '100%',
          zIndex: 1050,
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: '0.3s ease',
        }}>
        {/* HEADER */}
        <div className="p-3 border-bottom bg-light d-flex justify-content-between align-items-center">
          <h5 className="mb-0 fw-bold"> Edit Sweet menu Item </h5>

          <button
            className="btn btn-sm btn-danger rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: 32, height: 32 }}
            onClick={() => setOpen(false)}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* BODY */}
          <div className="p-3">
            <div className="mb-3">
              <label className="form-label">Buffet Name</label>
              <Select
                isMulti
                closeMenuOnSelect={false}
                hideSelectedOptions={false}
                classNamePrefix="react-select"
                options={buffetOptions}
                placeholder="🍽️ Choose Your Menu"
                value={buffetOptions.filter((option) => formData.buffetName?.includes(option.value))}
                onChange={(selected: any) =>
                  setFormData((prev) => ({
                    ...prev,
                    buffetName: selected ? selected.map((item: any) => item.value) : [],
                  }))
                }
                formatOptionLabel={(data, { selectValue }) => (
                  <div className="d-flex align-items-center gap-2">
                    <input type="checkbox" checked={selectValue.some((item: any) => item.value === data.value)} readOnly />
                    <span>{data.label}</span>
                  </div>
                )}
              />
            </div>
            {/* item Name */}
            <div className="mb-3">
              <label className="form-label"> Item Name</label>

              <input type="text" className="form-control" placeholder="" name="itemName" value={formData.itemName} onChange={handleChange} />
            </div>

            {/* item price */}
            <div className="mb-3">
              <label className="form-label"> Item Price</label>

              <input type="text" className="form-control" placeholder="" name="price" value={formData.price} onChange={handleChange} />
            </div>
          </div>

          {/* FOOTER */}
          <div className="p-3 border-top d-flex gap-2">
            <button className="btn btn-light w-100" onClick={() => setOpen(false)}>
              Cancel
            </button>

            <button className="btn btn-primary w-100" disabled={isLoading}>
              <IconifyIcon icon="solar:diskette-broken" /> {isLoading ? 'Adding...' : 'Add Item'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

export default EditSweetMenuDrawer
