import CustomFlatpickr from '@/components/CustomFlatpickr'
import React, { useState } from 'react'
import { Card, CardBody, CardHeader } from 'react-bootstrap'
import { IOtherList } from '@/store/otherListApi'
import { useUpdateOtherListMutation } from '@/store/otherListApi'
import { toast } from 'react-toastify'
import Swal from 'sweetalert2'
export const SEATING_PRICES: Record<string, number> = {
  Basic: 0,
  Standard: 15,
  Premium: 30,
  Pangat: 50,
}
interface Props {
  otherList: IOtherList[]
  selectedOther: { id: string; startTime: string; endTime: string; qty: number }[]
  onOtherChange: (items: { id: string; startTime: string; endTime: string; qty: number }[]) => void
  seatingArrangement: string
  onSeatingChange: (val: string) => void
}

const OtherMenu = ({ otherList, selectedOther, onOtherChange, seatingArrangement, onSeatingChange }: Props) => {
  const [updateOtherList, { isLoading: updatingPrice }] = useUpdateOtherListMutation()

  const isSelected = (id: string) => selectedOther.some((o) => o.id === id)

  const toggleItem = (id: string) => {
    if (!id) return
    if (isSelected(id)) {
      onOtherChange(selectedOther.filter((o) => o.id !== id))
    } else {
      onOtherChange([...selectedOther, { id, startTime: '', endTime: '', qty: 1 }])
    }
  }

  const handleTimeChange = (id: string, field: 'startTime' | 'endTime', val: string) => {
    onOtherChange(selectedOther.map((o) => (o.id === id ? { ...o, [field]: val } : o)))
  }

  const handleQtyChange = (id: string, qty: number) => {
    onOtherChange(selectedOther.map((o) => (o.id === id ? { ...o, qty } : o)))
  }
  const getQty = (id: string) => selectedOther.find((o) => o.id === id)?.qty ?? 1
  const getTime = (id: string, field: 'startTime' | 'endTime') => selectedOther.find((o) => o.id === id)?.[field] || ''

  const handlePriceUpdate = async (item: IOtherList, newPrice: string) => {
    if (newPrice === '' || Number(newPrice) < 0 || isNaN(Number(newPrice))) {
      toast.error('Please enter a valid price')
      return
    }
    if (newPrice === String(item.price)) return // nothing changed, skip the call

    const confirm = await Swal.fire({
      title: 'Update master price?',
      text: `This will change "${item.itemName}" price to ₹${newPrice} everywhere it's used.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, update',
    })
    if (!confirm.isConfirmed) return

    try {
      await updateOtherList({ id: item._id, data: { price: newPrice } as any }).unwrap()
      toast.success(`Price updated to ₹${newPrice}`)
    } catch (err: any) {
      toast.error(err?.data?.message || 'Failed to update price')
    }
  }

  return (
    <Card>
      <CardHeader as="h4" className="text-dark">
        Add Other Menu Items
      </CardHeader>
      <CardBody>
        <div className="table-responsive">
          <table className="table align-middle mb-0 table-hover table-centered table-bordered">
            <thead className="bg-light-subtle">
              <tr>
                <td>Select</td>
                <td>Menu Name</td>
                <td>Price</td>
                <td>Qty</td>
                <td>Start Time</td>
                <td>End Time</td>
              </tr>
            </thead>
            <tbody>
              {otherList.map((item) => {
                return (
                  <tr key={item._id}>
                    <td>
                      <div className="form-check">
                        <input type="checkbox" className="form-check-input" checked={isSelected(item._id)} onChange={() => toggleItem(item._id)} />
                      </div>
                    </td>
                    <td className="fw-bold text-dark">{item.itemName}</td>
                    <td>
                      <div className="input-group" style={{ width: 130 }}>
                        <span className="input-group-text">₹</span>
                        <input
                          type="number"
                          min={0}
                          className="form-control"
                          disabled={updatingPrice}
                          defaultValue={item.price}
                          onBlur={(e) => handlePriceUpdate(item, e.target.value)}
                        />
                      </div>
                    </td>
                    <td>
                      <input
                        type="number"
                        min={1}
                        className="form-control"
                        style={{ width: 80 }}
                        disabled={!isSelected(item._id)}
                        value={getQty(item._id)}
                        onChange={(e) => handleQtyChange(item._id, Number(e.target.value) || 1)}
                      />
                    </td>
                    <td>
                      <CustomFlatpickr
                        className="form-control"
                        placeholder="Select Time"
                        value={getTime(item._id, 'startTime')}
                        onChange={(_, dateStr) => handleTimeChange(item._id, 'startTime', dateStr)}
                        options={{ enableTime: true, noCalendar: true, dateFormat: 'h:i K', time_24hr: false, minTime: '09:00' }}
                      />
                    </td>
                    <td>
                      <CustomFlatpickr
                        className="form-control"
                        placeholder="Select Time"
                        value={getTime(item._id, 'endTime')}
                        onChange={(_, dateStr) => handleTimeChange(item._id, 'endTime', dateStr)}
                        options={{ enableTime: true, noCalendar: true, dateFormat: 'h:i K', time_24hr: false, minTime: '09:00' }}
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardBody>
      <div className="mt-3 ">
        <label className="form-label">🍽️ Seating Arrangement for Meal</label>
        <select className="form-select" value={seatingArrangement} onChange={(e) => onSeatingChange(e.target.value)}>
          <option value="">Select Dining Type</option>
          <option value="Basic">🥗 बेसिक बुफे - निःशुल्क</option>
          <option value="Standard">🥗 स्टँडर्ड बुफे - ₹15/प्लेट</option>
          <option value="Premium">🍛 प्रीमियम बुफे - ₹30/प्लेट</option>
          <option value="Pangat">🍛 पंगत - ₹50/प्लेट</option>
        </select>
      </div>
    </Card>
  )
}

export default OtherMenu
