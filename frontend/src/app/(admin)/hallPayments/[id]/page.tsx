'use client'
import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import { useGetBookingByIdQuery, useDeleteHallPaymentMutation } from '@/store/bookingApi'
import HallPaymentModal from '../hallPaymentModal'
import Swal from 'sweetalert2'

const PaymentsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const { data: booking, isLoading } = useGetBookingByIdQuery(id as string)
  const [showModal, setShowModal] = useState(false)
  const [deletePayment] = useDeleteHallPaymentMutation()

  if (isLoading || !booking) return <div className="p-4">Loading...</div>

  const paid = booking.hallAmountPaid || 0
  const total = booking.hallFinalAmount || 0
  const pending = Math.max(total - paid, 0)

  const handleDelete = async (paymentId?: string) => {
    if (!paymentId) return
    const confirm = await Swal.fire({
      title: 'Delete this payment?',
      text: 'This will reduce the paid amount and cannot be undone.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Delete',
    })
    if (!confirm.isConfirmed) return
    try {
      await deletePayment({ id: booking._id, paymentId }).unwrap()
      Swal.fire('Deleted', 'Payment removed.', 'success')
    } catch {
      Swal.fire('Error', 'Failed to delete payment', 'error')
    }
  }

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4>🧾 Hall Payments — {booking.bookingNo}</h4>
        <button className="btn btn-success" disabled={pending <= 0} onClick={() => setShowModal(true)}>
          ➕ Add Receipt
        </button>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-md-4">
          <div className="text-muted small">Hall Final Amount</div>
          <div className="fw-bold">₹{total}</div>
        </div>
        <div className="col-md-4">
          <div className="text-muted small">Paid</div>
          <div className="fw-bold text-success">₹{paid}</div>
        </div>
        <div className="col-md-4">
          <div className="text-muted small">Pending</div>
          <div className="fw-bold text-danger">₹{pending}</div>
        </div>
      </div>

      <table className="table table-sm align-middle">
        <thead>
          <tr>
            <th>Receipt No</th>
            <th>Date</th>
            <th>Amount</th>
            <th>Method</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {(booking.hallPayments || []).map((p) => (
            <tr key={p.receiptNo}>
              <td>{p.receiptNo}</td>
              <td>{new Date(p.paidOn).toLocaleDateString()}</td>
              <td>₹{p.amount}</td>
              <td>{p.paymentMethod}</td>
              <td className="text-end">
                <button
                  className="btn btn-sm btn-outline-secondary me-2"
                  onClick={() => router.push(`/bookings/bookings-details/bill/${booking._id}?receipt=${p.receiptNo}`)}>
                  👁️ View
                </button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(p._id)}>
                  🗑️ Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <HallPaymentModal show={showModal} onHide={() => setShowModal(false)} booking={booking} />
    </div>
  )
}
export default PaymentsPage
