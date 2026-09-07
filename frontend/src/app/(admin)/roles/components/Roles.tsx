'use client'

import React from 'react'
import { Card, CardBody, CardTitle, Col, Row } from 'react-bootstrap'
import AddRoleDrawer from './AddRoleDrawer'
import EditRoleDrawer from './EditRoleDrawer'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { IRole, useDeleteRoleMutation, useGetAllRolesQuery } from '@/store/roleApi'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'

const Roles = () => {
  const { data: roleData = [], isLoading, isError } = useGetAllRolesQuery()
  const [deleteRole] = useDeleteRoleMutation()

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'You want to delete this Role?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel',
    })

    if (!result.isConfirmed) return

    try {
      await deleteRole(id).unwrap()
      toast.success('Role deleted successfully')
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  if (isLoading) {
    return <div>Loading...</div>
  }
  if (isError) {
    return <div>Error</div>
  }

  return (
    <Row>
      <Col xl={12}>
        <Card>
          <div className="d-flex card-header justify-content-between align-items-center">
            <CardTitle as="h4">All Roles</CardTitle>
            <AddRoleDrawer />
          </div>

          <CardBody>
            <div className="table-responsive">
              <table className="table table-hover table-bordered align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>Sr No.</th>
                    <th>Role Name</th>
                    <th>Modules with Access</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {roleData?.length > 0 ? (
                    roleData.map((item: IRole, index: number) => {
                      const activeModules = Object.entries(item.permissions || {})
                        .filter(([, perms]: any) => perms.create || perms.read || perms.update || perms.delete)
                        .map(([key]) => key)

                      return (
                        <tr key={item._id}>
                          <td>{index + 1}</td>
                          <td>{item.roleName}</td>
                          <td>
                            {activeModules.length > 0 ? (
                              activeModules.map((m) => (
                                <span key={m} className="badge bg-soft-primary text-primary me-1">
                                  {m}
                                </span>
                              ))
                            ) : (
                              <span className="text-muted">No permissions set</span>
                            )}
                          </td>
                          <td>
                            <div className="d-flex gap-2">
                              <EditRoleDrawer item={item} />
                              <button className="btn btn-soft-danger btn-sm" onClick={() => handleDelete(item._id)}>
                                <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="fs-18" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="text-center">
                        No Data Found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      </Col>
    </Row>
  )
}

export default Roles
