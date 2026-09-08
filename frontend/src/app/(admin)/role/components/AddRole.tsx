'use client'

import React, { useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { useCreateRoleMutation } from '@/store/roleApi'
import { toast } from 'react-toastify'
import { emptyPermissions, IPermissions } from '@/store/permissionModules'

import PermissionGrid from './PermissionGrid'

const initialForm = {
  employeeName: '',
  roleName: '',
  email: '',
  password: '',
}

const AddRole = () => {
  const [show, setShow] = useState(false)
  const [permissions, setPermissions] = useState<IPermissions>(emptyPermissions())
  const [formData, setFormData] = useState(initialForm)

  const [createRole, { isLoading }] = useCreateRoleMutation()

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const resetForm = () => {
    setFormData(initialForm)
    setPermissions(emptyPermissions())
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      await createRole({
        ...formData,
        permissions,
      }).unwrap()

      toast.success('Role created successfully')
      resetForm()
      setShow(false)
    } catch (error: any) {
      toast.error(error?.data?.message || 'Something went wrong')
    }
  }

  return (
    <>
      <button className="btn btn-sm btn-primary d-flex align-items-center" onClick={() => setShow(true)}>
        <IconifyIcon width={16} height={16} className="me-1" icon="bx:plus" />
        Add Role
      </button>

      {show && (
        <div className="position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50" style={{ zIndex: 1040 }} onClick={() => setShow(false)} />
      )}

      <div
        className={`position-fixed top-0 end-0 h-100 bg-white shadow ${show ? 'translate-show' : 'translate-hide'}`}
        style={{
          width: '900px',
          maxWidth: '95vw',
          zIndex: 1050,
          transition: 'transform 0.3s ease',
          transform: show ? 'translateX(0)' : 'translateX(100%)',
        }}>
        <div className="d-flex justify-content-between align-items-center p-3 border-bottom">
          <h5 className="mb-0">Add Role & Permission</h5>
          <button className="btn-close bg-red text-white p-2" onClick={() => setShow(false)} />
        </div>

        <div className="p-3 overflow-auto" style={{ height: 'calc(100% - 60px)' }}>
          <form onSubmit={handleSubmit}>
            <div className="row g-3">
              <div className="col-md-3">
                <label className="form-label">Employee Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Enter employee name"
                  name="employeeName"
                  onChange={handleFormChange}
                  value={formData.employeeName}
                  required
                />
              </div>

              <div className="col-md-3">
                <label className="form-label">Role Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Receptionist"
                  name="roleName"
                  onChange={handleFormChange}
                  value={formData.roleName}
                  required
                />
              </div>

              <div className="col-md-3">
                <label className="form-label">Email</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="Enter login email"
                  name="email"
                  onChange={handleFormChange}
                  value={formData.email}
                  required
                />
              </div>

              <div className="col-md-3">
                <label className="form-label">Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Enter password"
                  name="password"
                  onChange={handleFormChange}
                  value={formData.password}
                  minLength={6}
                  required
                />
              </div>

              <div className="col-md-12">
                <label className="form-label fw-bold">Permissions (per module)</label>
                <PermissionGrid value={permissions} onChange={setPermissions} />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-100 mt-4" disabled={isLoading}>
              {isLoading ? 'Creating...' : 'Create Role'}
            </button>
          </form>
        </div>
      </div>
    </>
  )
}

export default AddRole
