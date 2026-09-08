'use client'

import React, { useEffect, useState } from 'react'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { IRole, useUpdateRoleMutation } from '@/store/roleApi'
import { toast } from 'react-toastify'
import { emptyPermissions, IPermissions } from '@/store/permissionModules'
import PermissionGrid from './PermissionGrid'

const EditRole = ({ role }: { role: IRole }) => {
  const [show, setShow] = useState(false)
  const [permissions, setPermissions] = useState<IPermissions>(emptyPermissions())
  const [formData, setFormData] = useState({
    employeeName: '',
    roleName: '',
    email: '',
    password: '', // left blank = keep existing password
  })

  const [updateRole, { isLoading }] = useUpdateRoleMutation()

  useEffect(() => {
    if (role) {
      setFormData({
        employeeName: role.employeeName,
        roleName: role.roleName,
        email: role.email,
        password: '',
      })
      setPermissions({ ...emptyPermissions(), ...role.permissions })
    }
  }, [role])

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      const payload: Record<string, unknown> = {
        employeeName: formData.employeeName,
        roleName: formData.roleName,
        email: formData.email,
        permissions,
      }
      if (formData.password) payload.password = formData.password

      await updateRole({ id: role._id, ...payload }).unwrap()

      toast.success('Role updated successfully')
      setShow(false)
    } catch (error: any) {
      toast.error(error?.data?.message || 'Something went wrong')
    }
  }

  return (
    <>
      <button className="btn btn-sm btn-soft-primary d-flex align-items-center" onClick={() => setShow(true)}>
        <IconifyIcon icon="solar:pen-2-broken" />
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
          <h5 className="mb-0">Edit Role & Permission</h5>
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
                  name="employeeName"
                  onChange={handleFormChange}
                  value={formData.employeeName}
                  required
                />
              </div>

              <div className="col-md-3">
                <label className="form-label">Role Name</label>
                <input type="text" className="form-control" name="roleName" onChange={handleFormChange} value={formData.roleName} required />
              </div>

              <div className="col-md-3">
                <label className="form-label">Email</label>
                <input type="email" className="form-control" name="email" onChange={handleFormChange} value={formData.email} required />
              </div>

              <div className="col-md-3">
                <label className="form-label">New Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Leave blank to keep current"
                  name="password"
                  onChange={handleFormChange}
                  value={formData.password}
                  minLength={6}
                />
              </div>

              <div className="col-md-12">
                <label className="form-label fw-bold">Permissions (per module)</label>
                <PermissionGrid value={permissions} onChange={setPermissions} />
              </div>
            </div>

            <button type="submit" className="btn btn-primary w-100 mt-4" disabled={isLoading}>
              {isLoading ? 'Updating...' : 'Update Role'}
            </button>
          </form>
        </div>
      </div>
    </>
  )
}

export default EditRole
