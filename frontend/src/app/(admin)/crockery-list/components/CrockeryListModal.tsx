'use client'

import React, { useState, useEffect } from 'react'
import { Modal, Button, Table } from 'react-bootstrap'
import Swal from 'sweetalert2'
import { useRouter } from 'next/navigation'
import { useUpdateCrockeryBookingMutation, ICrockeryItem } from '@/store/bookingApi'
import { useGetAllCrockeryListQuery } from '@/store/crockeryApi'

interface Props {
  booking: any
  onCancel: () => void
}

const parseQtyNumber = (val: string) => {
  const match = String(val ?? '').match(/[\d.]+/)
  return match ? parseFloat(match[0]) : 0
}

const parseUnit = (val: string) => {
  const match = String(val ?? '').match(/[a-zA-Z]+/)
  return match ? match[0] : ''
}

// Content-only component (no own <Modal> wrapper) — see BuffetCountModal.tsx.
const CrockeryListModal = ({ booking, onCancel }: Props) => {
  const [items, setItems] = useState<ICrockeryItem[]>([])
  const [updateCrockeryBooking, { isLoading }] = useUpdateCrockeryBookingMutation()
  const { data: crockeryMaster } = useGetAllCrockeryListQuery()

  // Active crockery names from the master — extra items are picked from here instead of typed
  const masterNames = (crockeryMaster || []).filter((c) => !c.isDeleted && c.status !== 'Inactive').map((c) => c.crocekryName)
  const router = useRouter()

  useEffect(() => {
    if (!booking) return

    if (booking.crockeryList?.length) {
      setItems(booking.crockeryList)
      return
    }

    const guests = Number(booking.guests) || 0
    const crockeryMap: Record<string, ICrockeryItem> = {}

    ;(booking.menu as any[])?.forEach((menuItem: any) => {
      const item = menuItem.menuId
      const baseQty = Number(item?.qty) || 0
      const crockeryList = Array.isArray(item?.crocekryName) ? item.crocekryName : []

      crockeryList.forEach((entry: any) => {
        const crocName = entry.item?.crocekryName || '--'
        const entryQty = parseQtyNumber(entry.qty)
        const unit = parseUnit(entry.qty)
        const buffets = Number(booking.noOfBuffets) || 0
        const required = Number((entryQty * buffets).toFixed(2))

        if (crockeryMap[crocName]) {
          crockeryMap[crocName].currentQty += required
        } else {
          crockeryMap[crocName] = { name: crocName, unit, currentQty: required, additionalQty: 0 }
        }
      })
    })

    setItems(Object.values(crockeryMap))
  }, [booking])

  const handleAdditionalChange = (idx: number, value: string) => {
    setItems((prev) => {
      const updated = [...prev]
      updated[idx] = { ...updated[idx], additionalQty: Number(value) || 0 }
      return updated
    })
  }

  const handleNewRowNameChange = (value: string) => {
    setItems((prev) => [...prev, { name: value, unit: '', currentQty: 0, additionalQty: 0 }])
  }

  const handleNameChange = (idx: number, value: string) => {
    setItems((prev) => {
      const updated = [...prev]
      updated[idx] = { ...updated[idx], name: value }
      return updated
    })
  }

  const handleSave = async () => {
    try {
      const cleanItems = items.filter((i) => i.name.trim() !== '')
      await updateCrockeryBooking({ id: booking._id, data: { crockeryList: cleanItems } }).unwrap()
      onCancel()
      router.push(`/menu-selction/crockery/${booking._id}`)
    } catch {
      Swal.fire('Error', 'Failed to save crockery list', 'error')
    }
  }

  return (
    <>
      <Modal.Header closeButton onHide={onCancel}>
        <Modal.Title>🍽️ Crockery List</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Table bordered responsive size="sm">
          <thead>
            <tr>
              <th>#</th>
              <th>Item</th>
              <th>Current Qty</th>
              <th>Additional Qty</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr key={idx}>
                <td>{idx + 1}</td>
                <td>
                  {item.currentQty > 0 ? (
                    item.name
                  ) : (
                    <select className="form-select form-select-sm" value={item.name} onChange={(e) => handleNameChange(idx, e.target.value)}>
                      {/* keep an older manually typed name visible even if it is not in the master */}
                      {item.name && !masterNames.includes(item.name) && <option value={item.name}>{item.name}</option>}
                      {!item.name && <option value="">Select crockery item</option>}
                      {masterNames
                        .filter((n) => n === item.name || !items.some((i, i2) => i2 !== idx && i.name === n))
                        .map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                    </select>
                  )}
                </td>
                <td>{item.currentQty}</td>
                <td>
                  <input
                    type="number"
                    min={0}
                    className="form-control form-control-sm"
                    value={item.additionalQty}
                    onChange={(e) => handleAdditionalChange(idx, e.target.value)}
                  />
                </td>
                <td className="fw-bold">{item.currentQty + item.additionalQty}</td>
              </tr>
            ))}

            <tr>
              <td>{items.length + 1}</td>
              <td>
                <select className="form-select form-select-sm" value="" onChange={(e) => e.target.value && handleNewRowNameChange(e.target.value)}>
                  <option value="">Select crockery item</option>
                  {masterNames
                    .filter((n) => !items.some((i) => i.name === n))
                    .map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                </select>
              </td>
              <td>0</td>
              <td>—</td>
              <td>—</td>
            </tr>
          </tbody>
        </Table>
      </Modal.Body>

      <Modal.Footer>
        <Button variant="light" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant="success" onClick={handleSave} disabled={isLoading}>
          {isLoading ? 'Saving...' : 'Save Crockery'}
        </Button>
      </Modal.Footer>
    </>
  )
}

export default CrockeryListModal
