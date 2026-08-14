'use client'

import React, { useEffect, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { toast } from 'react-toastify'
import { useGetChatMenuByIdQuery, useUpdateChatMenuMutation } from '@/store/chatMenuApi'
import { useGetAllChatMenuCategoryQuery } from '@/store/chatMenuCategoryApi'
import Select from 'react-select'

const EditChatMenuDrawer = ({ item }: any) => {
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
  const { data: chatMenu, isLoading } = useGetChatMenuByIdQuery(item._id)
  const [updateChatMenu] = useUpdateChatMenuMutation()
  const { data: categoryList = [] } = useGetAllChatMenuCategoryQuery()

  const categoryOptions = categoryList.map((cat) => ({ value: cat._id, label: cat.categoryName }))

  useEffect(() => {
    if (chatMenu) {
      setFormData({
        categoryName: (chatMenu as any).categoryName?._id || (chatMenu as any).categoryName || '',
        itemName: chatMenu.itemName,
        price: chatMenu.price,
        status: chatMenu.status,
      })
      setImagePreview((chatMenu as any).itemImage || '')
    }
  }, [chatMenu])

  //  handlechange
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => {
      return {
        ...prev,
        [name]: value,
      }
    })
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
        body.append('itemImage', itemImageFile) // only sent if a new image was picked; backend keeps old one otherwise
      }

      await updateChatMenu({
        id: item._id,
        data: body as any,
      }).unwrap()
      toast.success('Item updated successfully')
      setOpen(false)
      setFormData({
        categoryName: '',
        itemName: '',
        price: '',
        status: 'Active',
      })
      setItemImageFile(null)
      setImagePreview('')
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
          <h5 className="mb-0 fw-bold"> Edit Chat menu Item </h5>

          <button
            className="btn btn-sm btn-danger rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: 32, height: 32 }}
            onClick={() => setOpen(false)}>
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
              e.preventDefault()
            }
          }}>
          {/* BODY */}
          <div className="p-3">
            {/* category */}
            <div className="mb-3">
              <label className="form-label">Category</label>
              <Select
                classNamePrefix="react-select"
                options={categoryOptions}
                placeholder="Select Category"
                value={categoryOptions.find((option) => option.value === formData.categoryName) || null}
                onChange={(selected: any) =>
                  setFormData((prev) => ({
                    ...prev,
                    categoryName: selected ? selected.value : '',
                  }))
                }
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

            {/* item image */}
            <div className="mb-3">
              <label className="form-label">Item Image</label>
              <input type="file" accept="image/*" className="form-control" onChange={handleImageChange} />
              {imagePreview && (
                <div className="mt-2">
                  <img src={imagePreview} alt="item preview" width={70} height={70} style={{ objectFit: 'cover', borderRadius: 6 }} />
                </div>
              )}
            </div>
          </div>

          {/* FOOTER */}
          <div className="p-3 border-top d-flex gap-2">
            <button type="button" className="btn btn-light w-100" onClick={() => setOpen(false)}>
              Cancel
            </button>

            <button type="submit" className="btn btn-primary w-100" disabled={isLoading}>
              <IconifyIcon icon="solar:diskette-broken" /> {isLoading ? 'Adding...' : 'Add Item'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

export default EditChatMenuDrawer
