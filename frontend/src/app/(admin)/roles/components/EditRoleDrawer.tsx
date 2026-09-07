'use client'

import React, { useEffect, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useGetRoleByIdQuery, useUpdateRoleMutation, IPermissions, IRole } from '@/store/roleApi'
import { toast } from 'react-toastify'

const MODULES: { key: keyof IPermissions; label: string }[] = [
  { key: 'bookings', label: 'Bookings' },
  { key: 'invoices', label: 'Invoices' },
  { key: 'enquiry', label: 'Enquiry' },
  { key: 'menuCategory', label: 'Menu Category' },
  { key: 'menuList', label: 'Menu List' },
  { key: 'gst', label: 'GST Settings' },
  { key: 'users', label: 'Users & Roles' },
]

const emptyPermission = { create: false, read: false, update: false, delete: false }

const emptyPermissions: IPermissions = {
  bookings: { ...emptyPermission },
  invoices: { ...emptyPermission },
  enquiry: { ...emptyPermission },
  menuCategory: { ...emptyPermission },
  menuList: { ...emptyPermission },
  gst: { ...emptyPermission },
  users: { ...emptyPermission },
}

const EditRoleDrawer = ({ item }: { item: IRole }) => {
  const [open, setOpen] = useState(false)
  const [roleName, setRoleName] = useState('')
  const [permissions, setPermissions] = useState<IPermissions>(emptyPermissions)

  const { data: roleData, isLoading } = useGetRoleByIdQuery(item._id, { skip: !open })
  const [updateRole] = useUpdateRoleMutation()

  useEffect(() => {
    if (roleData) {
      setRoleName(roleData.roleName || '')
      setPermissions(roleData.permissions || emptyPermissions)
    }
  }, [roleData])

  const togglePermission = (moduleKey: keyof IPermissions, action: keyof typeof emptyPermission) => {
    setPermissions((prev) => ({
      ...prev,
      [moduleKey]: {
        ...prev[moduleKey],
        [action]: !prev[moduleKey][action],
      },
    }))
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    try {
      await updateRole({ id: item._id, data: { roleName, permissions } }).unwrap()
      toast.success('Role updated successfully')
      setOpen(false)
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  return (
    <>
      <button className="btn btn-soft-primary d-flex align-items-center gap-2" onClick={() => setOpen(true)}>
        <IconifyIcon icon="solar:pen-2-broken" />
      </button>

      {open && (
        <div
          className="position-fixed top-0 start-0 w-100 h-100"
          style={{ background: 'rgba(0,0,0,0.5)', zIndex: 1040 }}
          onClick={() => setOpen(false)}
        />
      )}

      <div
        className="position-fixed top-0 end-0 bg-white h-100 shadow-lg"
        style={{
          width: '560px',
          maxWidth: '100%',
          zIndex: 1050,
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: '0.3s ease',
          overflowY: 'auto',
        }}>
        <div className="p-3 border-bottom bg-light d-flex justify-content-between align-items-center">
          <h5 className="mb-0 fw-bold">Edit Role</h5>
          <button
            className="btn btn-sm btn-danger rounded-circle d-flex align-items-center justify-content-center"
            style={{ width: 32, height: 32 }}
            onClick={() => setOpen(false)}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="p-3">
            <div className="mb-3">
              <label className="form-label">Role Name</label>
              <input type="text" className="form-control" value={roleName} onChange={(e) => setRoleName(e.target.value)} required />
            </div>

            <label className="form-label fw-semibold mt-2">Permissions</label>
            <div className="table-responsive">
              <table className="table table-bordered align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>Module</th>
                    <th className="text-center">Create</th>
                    <th className="text-center">Read</th>
                    <th className="text-center">Update</th>
                    <th className="text-center">Delete</th>
                  </tr>
                </thead>
                <tbody>
                  {MODULES.map((mod) => (
                    <tr key={mod.key}>
                      <td>{mod.label}</td>
                      {(['create', 'read', 'update', 'delete'] as const).map((action) => (
                        <td className="text-center" key={action}>
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={permissions[mod.key]?.[action] || false}
                            onChange={() => togglePermission(mod.key, action)}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="p-3 border-top d-flex gap-2">
            <button type="button" className="btn btn-light w-100" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button className="btn btn-primary w-100" disabled={isLoading}>
              <IconifyIcon icon="solar:diskette-broken" /> {isLoading ? 'Updating...' : 'Update'}
            </button>
          </div>
        </form>
      </div>
    </>
  )
}

export default EditRoleDrawer
