'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardBody, CardTitle, Col, Row } from 'react-bootstrap'
import { DragDropContext, Draggable, Droppable, DropResult } from '@hello-pangea/dnd'
import AddMenuDrawer from './AddMenuDrawer'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import EditMenuDrawer from './EditMenuDrawer'
import { IMenuCategory, useDeleteMenuCategoryMutation, useGetAllMenuCategoryQuery, useReorderMenuCategoryMutation } from '@/store/menuCategoryApi'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'

const MenuCategory = () => {
  const { data: menuCategoryData = [], isLoading, isError } = useGetAllMenuCategoryQuery()
  const [deleteMenuCategory] = useDeleteMenuCategoryMutation()
  const [reorderMenuCategory] = useReorderMenuCategoryMutation()

  // local copy so drag-and-drop can reorder instantly without waiting on the server
  const [categories, setCategories] = useState<IMenuCategory[]>([])

  useEffect(() => {
    setCategories(menuCategoryData)
  }, [menuCategoryData])

  // delete
  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'Are you sure?',
      text: 'You want to delete this Menu Category?',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete it!',
      cancelButtonText: 'Cancel',
    })

    if (!result.isConfirmed) return

    try {
      await deleteMenuCategory(id).unwrap()
      toast.success('Menu Category deleted successfully')
    } catch (error) {
      toast.error('Something went wrong')
    }
  }

  // reorder
  const handleDragEnd = async (result: DropResult) => {
    const { source, destination } = result

    // dropped outside the list, or dropped back in the same spot
    if (!destination || source.index === destination.index) return

    const reordered = Array.from(categories)
    const [moved] = reordered.splice(source.index, 1)
    reordered.splice(destination.index, 0, moved)

    // update UI immediately
    setCategories(reordered)

    // persist new order to the server
    try {
      await reorderMenuCategory({
        items: reordered.map((item, index) => ({ id: item._id, order: index })),
      }).unwrap()
    } catch (error) {
      toast.error('Failed to save new order')
      setCategories(menuCategoryData) // revert on failure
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
            <CardTitle as="h4">All Menu Category List</CardTitle>

            <AddMenuDrawer />
          </div>

          <CardBody>
            <div className="table-responsive">
              <table className="table table-hover table-bordered align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr>
                    <th style={{ width: 40 }}></th>
                    <th>Sr No.</th>
                    <th>Category Name</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <DragDropContext onDragEnd={handleDragEnd}>
                  <Droppable droppableId="menu-category-list">
                    {(droppableProvided) => (
                      <tbody ref={droppableProvided.innerRef} {...droppableProvided.droppableProps}>
                        {categories?.length > 0 ? (
                          categories.map((item: IMenuCategory, index: number) => (
                            <Draggable key={item._id} draggableId={item._id} index={index}>
                              {(draggableProvided, snapshot) => (
                                <tr
                                  ref={draggableProvided.innerRef}
                                  {...draggableProvided.draggableProps}
                                  style={{
                                    ...draggableProvided.draggableProps.style,
                                    background: snapshot.isDragging ? '#f1f5f9' : undefined,
                                  }}>
                                  <td {...draggableProvided.dragHandleProps} style={{ cursor: 'grab', textAlign: 'center' }}>
                                    <IconifyIcon icon="solar:hamburger-menu-broken" className="fs-18 text-muted" />
                                  </td>
                                  <td>{index + 1}</td>
                                  <td>{item.categoryName}</td>

                                  <td>
                                    <div className="d-flex gap-2">
                                      <EditMenuDrawer item={item} />

                                      <button className="btn btn-soft-danger btn-sm" onClick={() => handleDelete(item._id)}>
                                        <IconifyIcon icon="solar:trash-bin-minimalistic-2-broken" className="fs-18" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </Draggable>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={4} className="text-center">
                              No Data Found
                            </td>
                          </tr>
                        )}
                        {droppableProvided.placeholder}
                      </tbody>
                    )}
                  </Droppable>
                </DragDropContext>
              </table>
            </div>
          </CardBody>
        </Card>
      </Col>
    </Row>
  )
}

export default MenuCategory
