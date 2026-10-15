'use client'
import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import { Card, CardBody, CardTitle, Col, Row } from 'react-bootstrap'
import { useGetBookingByIdQuery, useDeleteCateringPaymentMutation } from '@/store/bookingApi'
import CateringPaymentModal from '../cateringPaymentModal'
import Swal from 'sweetalert2'

const CateringPaymentsPage = () => {
  const { id } = useParams()
  const router = useRouter()
  const { data: booking, isLoading } = useGetBookingByIdQuery(id as string)
  const [showModal, setShowModal] = useState(false)
  const [deletePayment] = useDeleteCateringPaymentMutation()

  if (isLoading || !booking) return <div className="p-4">Loading...</div>

  const paid = booking.cateringAmountPaid || 0
  const total = booking.finalAmount || 0
  const advance = booking.advance || 0
  const pending = Math.max(total - advance - paid, 0)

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
    <Row>
      <Col xl={12}>
        <Card>
          <div className="d-flex card-header justify-content-between align-items-center">
            <CardTitle as="h4">🍽️ Catering Payments — {booking.bookingNo}</CardTitle>
            <div className="d-flex gap-2 align-items-center">
              <button className="btn btn-success" disabled={pending <= 0} onClick={() => setShowModal(true)}>
                + Add Receipt
              </button>
            </div>
          </div>

          <CardBody>
            <div className="row g-3 mb-4">
              {/* Catering Final Amount */}
              <div className="col-md-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body d-flex align-items-center justify-content-between">
                    <div>
                      <div className="text-muted small fw-medium mb-1">Catering Final Amount</div>
                      <div className="fs-5 fw-bold text-dark">₹{total}</div>
                    </div>

                    <div className="bg-primary-subtle text-primary rounded-circle p-3">
                      <i className="bi bi-receipt fs-5"></i>
                    </div>
                  </div>
                </div>
              </div>
              {/* Advance */}
              <div className="col-md-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body d-flex align-items-center justify-content-between">
                    <div>
                      <div className="text-muted small fw-medium mb-1">Advance Deducted</div>
                      <div className="fs-5 fw-bold text-primary">₹{advance}</div>
                    </div>
                    <div className="bg-primary-subtle text-primary rounded-circle p-3">
                      <i className="bi bi-wallet2 fs-5"></i>
                    </div>
                  </div>
                </div>
              </div>

              {/* Paid */}
              <div className="col-md-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body d-flex align-items-center justify-content-between">
                    <div>
                      <div className="text-muted small fw-medium mb-1">Paid</div>
                      <div className="fs-5 fw-bold text-success">₹{paid}</div>
                    </div>

                    <div className="bg-success-subtle text-success rounded-circle p-3">
                      <i className="bi bi-check-circle fs-5"></i>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pending */}
              <div className="col-md-3">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body d-flex align-items-center justify-content-between">
                    <div>
                      <div className="text-muted small fw-medium mb-1">Pending</div>
                      <div className="fs-5 fw-bold text-danger">₹{pending}</div>
                    </div>

                    <div className="bg-danger-subtle text-danger rounded-circle p-3">
                      <i className="bi bi-clock-history fs-5"></i>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="table-responsive">
              <table className="table table-hover table-bordered align-middle mb-0">
                <thead className="bg-light-subtle">
                  <tr>
                    <th>Receipt No</th>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {(booking.cateringPayments || []).map((p) => (
                    <tr key={p.receiptNo}>
                      <td>{p.receiptNo}</td>
                      <td>{new Date(p.paidOn).toLocaleDateString()}</td>
                      <td>₹{p.amount}</td>
                      <td>{p.paymentMethod}</td>
                      <td className="text-end">
                        <button
                          className="btn btn-sm btn-outline-secondary me-2"
                          onClick={() => router.push(`/cateringPayments/${booking._id}/receipt/${p.receiptNo}`)}>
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
            </div>
          </CardBody>
        </Card>
      </Col>

      <CateringPaymentModal show={showModal} onHide={() => setShowModal(false)} booking={booking} />
    </Row>
  )
}
export default CateringPaymentsPage
