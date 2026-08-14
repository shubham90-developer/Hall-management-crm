'use client'

import React, { useEffect, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useGetStartersMenuByIdQuery, useUpdateStartersMenuMutation } from '@/store/startersMenuApi'
import { useGetAllStartersMenuCategoryQuery } from '@/store/startersMenuCategory'
import { toast } from 'react-toastify'
import Image from 'next/image'

const EditStartersMenuDrawer = ({ item }: any) => {
  const [open, setOpen] = useState(false)

  const [formData, setFormData] = useState({
    categoryName: '',
    itemName: '',
    price: '',
    status: 'Active',
  })

  const [itemImageFile, setItemImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>('')

  // api
  const { data: createStartersMenu = [] } = useGetAllStartersMenuCategoryQuery()
  const { data: startersMenuData, isLoading } = useGetStartersMenuByIdQuery(item._id)
  const [updateStartersMenu] = useUpdateStartersMenuMutation()

  useEffect(() => {
    if (startersMenuData) {
      setFormData({
        categoryName: startersMenuData.categoryName?._id || '',
        itemName: startersMenuData.itemName || '',
        price: String(startersMenuData.price || ''),
        status: startersMenuData.status || 'Active',
      })
      setImagePreview(startersMenuData.itemImage || '')
    }
  }, [startersMenuData])

  //  handle change
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setItemImageFile(file)
    setImagePreview(URL.createObjectURL(file))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    try {
      const body = new FormData()
      body.append('categoryName', formData.categoryName)
      body.append('itemName', formData.itemName)
      body.append('price', formData.price)
      if (itemImageFile) {
        body.append('itemImage', itemImageFile) // field name must match upload.single("itemImage") on backend
      }

      await updateStartersMenu({
        id: item._id,
        data: body as any,
      }).unwrap()
      toast.success('Item updated successfully')
      setOpen(false)
      setItemImageFile(null)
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
          <h5 className="mb-0 fw-bold"> Edit Starters menu Item </h5>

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
            {/* category */}
            <div className="mb-3">
              <label className="form-label">Select Category</label>

              <select className="form-select" name="categoryName" value={formData.categoryName} onChange={handleChange}>
                <option value="">🍽️ Choose Your Menu</option>

                {createStartersMenu?.map((item: any) => (
                  <option key={item._id} value={item._id}>
                    {item.categoryName}
                  </option>
                ))}
              </select>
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

            {/* item image */}
            <div className="mb-3">
              <label className="form-label">Item Image</label>
              <input type="file" accept="image/*" className="form-control" onChange={handleImageChange} />
              {imagePreview && (
                <div className="mt-2">
                  <Image
                    src={imagePreview}
                    alt="item preview"
                    width={70}
                    height={70}
                    style={{ width: 70, height: 70, objectFit: 'cover', borderRadius: 6 }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* FOOTER */}
          <div className="p-3 border-top d-flex gap-2">
            <button className="btn btn-light w-100" onClick={() => setOpen(false)}>
              Cancel
            </button>

            <button className="btn btn-primary w-100" disabled={isLoading}>
              <IconifyIcon icon="solar:diskette-broken" /> {isLoading ? 'Adding...' : 'Add'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

export default EditStartersMenuDrawer
