'use client'

import React, { useState, useEffect } from 'react'
import { Modal, ModalHeader, ModalTitle, ModalBody, ModalFooter, Button, Row, Col } from 'react-bootstrap'
import {
  useAddCateringPaymentMutation,
  useUploadCateringPaymentScreenshotMutation,
  IBooking,
  IPaymentDetails,
  ICateringPayment,
} from '@/store/bookingApi'
import Swal from 'sweetalert2'
import CustomFlatpickr from '@/components/CustomFlatpickr'
interface Props {
  show: boolean
  onHide: () => void
  booking: IBooking
  onReceiptCreated?: (payment: ICateringPayment) => void
}

const emptyPaymentDetails: IPaymentDetails = {
  chequeBankName: '',
  chequeNo: '',
  chequeDate: '',
  chequeBranch: '',
  upiId: '',
  upiDate: '',
  screenshotUrl: '',
}

const CateringPaymentModal = ({ show, onHide, booking, onReceiptCreated }: Props) => {
  const totalDue = Number(booking.finalAmount || 0)
  const advance = Number(booking.advance || 0)
  const alreadyPaid = Number(booking.cateringAmountPaid || 0)
  const pending = Math.max(totalDue - advance - alreadyPaid, 0)

  const [amount, setAmount] = useState<number>(pending)
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash')
  const [paymentDetails, setPaymentDetails] = useState<IPaymentDetails>(emptyPaymentDetails)

  const [addCateringPayment, { isLoading }] = useAddCateringPaymentMutation()
  const [uploadCateringPaymentScreenshot, { isLoading: uploadingScreenshot }] = useUploadCateringPaymentScreenshotMutation()

  useEffect(() => {
    if (show) {
      setAmount(pending)
      setPaymentMethod('Cash')
      setPaymentDetails(emptyPaymentDetails)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show])

  const handleSave = async () => {
    if (!amount || amount <= 0) {
      Swal.fire('Missing Amount', 'Please enter the amount received.', 'warning')
      return
    }
    if (amount > pending) {
      Swal.fire('Amount too high', `Amount cannot exceed the pending balance of ₹${pending}.`, 'warning')
      return
    }
    try {
      const res = await addCateringPayment({ id: booking._id, amount, paymentMethod, paymentDetails }).unwrap()
      onReceiptCreated?.(res.payment)
      onHide()
      Swal.fire('Receipt Created', `Receipt ${res.payment.receiptNo} generated for ₹${amount}.`, 'success')
    } catch (err: any) {
      Swal.fire('Error', err?.data?.message || 'Failed to record payment', 'error')
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered size="lg">
      <ModalHeader closeButton>
        <ModalTitle>🍽️ Create Catering Payment Receipt</ModalTitle>
      </ModalHeader>
      <ModalBody>
        <div className="d-flex justify-content-between mb-1">
          <span className="text-muted">Catering Final Amount</span>
          <span className="fw-semibold">₹{totalDue}</span>
        </div>
        <div className="d-flex justify-content-between mb-3">
          <span className="text-muted">Advance Deducted</span>
          <span className="fw-semibold text-primary">₹{advance}</span>
        </div>
        <div className="d-flex justify-content-between mb-3">
          <span className="text-muted">Already Paid</span>
          <span className="fw-semibold text-success">₹{alreadyPaid}</span>
        </div>
        <div className="d-flex justify-content-between mb-3">
          <span className="text-muted fw-semibold">Pending Balance</span>
          <span className="fw-bold text-danger">₹{pending}</span>
        </div>

        <div className="mb-3">
          <label className="form-label">Amount Received</label>
          <input type="number" className="form-control" value={amount} min={0} max={pending} onChange={(e) => setAmount(Number(e.target.value))} />
        </div>

        <div className="mb-3">
          <label className="form-label">💳 Payment Method</label>
          <select
            className="form-select"
            value={paymentMethod}
            onChange={(e) => {
              setPaymentMethod(e.target.value)
              setPaymentDetails(emptyPaymentDetails)
            }}>
            <option value="Cash">💵 Cash</option>
            <option value="UPI">📱 UPI</option>
            <option value="PhonePe">📲 PhonePe</option>
            <option value="Google Pay">💳 Google Pay</option>
            <option value="Paytm">💰 Paytm</option>
            <option value="Bank Transfer">🏦 Bank Transfer</option>
            <option value="Cheque">🧾 Cheque</option>
            <option value="Card">💳 Debit / Credit Card</option>
            <option value="Net Banking">🌐 Net Banking</option>
          </select>
        </div>

        {['Cheque', 'Bank Transfer'].includes(paymentMethod) && (
          <Row className="g-3 mb-3">
            <Col md={6}>
              <label className="form-label">🏦 Bank Name</label>
              <input
                type="text"
                className="form-control"
                value={paymentDetails.chequeBankName}
                onChange={(e) => setPaymentDetails((p) => ({ ...p, chequeBankName: e.target.value }))}
              />
            </Col>
            <Col md={6}>
              <label className="form-label">🧾 {paymentMethod === 'Cheque' ? 'Cheque No' : 'Reference / UTR No'}</label>
              <input
                type="text"
                className="form-control"
                value={paymentDetails.chequeNo}
                onChange={(e) => setPaymentDetails((p) => ({ ...p, chequeNo: e.target.value }))}
              />
            </Col>
            <Col md={6}>
              <label className="form-label">📅 {paymentMethod === 'Cheque' ? 'Cheque Date' : 'Transfer Date'}</label>
              <CustomFlatpickr
                className="form-control"
                placeholder="Select Date"
                value={paymentDetails.chequeDate}
                onChange={(_, dateStr) => setPaymentDetails((p) => ({ ...p, chequeDate: dateStr }))}
                options={{ dateFormat: 'Y-m-d' }}
              />
            </Col>
            <Col md={6}>
              <label className="form-label">🏛️ Branch</label>
              <input
                type="text"
                className="form-control"
                value={paymentDetails.chequeBranch}
                onChange={(e) => setPaymentDetails((p) => ({ ...p, chequeBranch: e.target.value }))}
              />
            </Col>
            {paymentMethod === 'Cheque' && (
              <Col md={12}>
                <label className="form-label">📸 Cheque Image</label>
                <input
                  type="file"
                  accept="image/*"
                  className="form-control"
                  disabled={uploadingScreenshot}
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    try {
                      const res = await uploadCateringPaymentScreenshot({ id: booking._id, file }).unwrap()
                      setPaymentDetails((p) => ({ ...p, screenshotUrl: res.cateringPaymentDetails?.screenshotUrl || '' }))
                    } catch {
                      Swal.fire('Error', 'Screenshot upload failed', 'error')
                    }
                  }}
                />
                {uploadingScreenshot && <small className="text-muted d-block mt-1">Uploading...</small>}
                {paymentDetails.screenshotUrl && (
                  <img
                    src={paymentDetails.screenshotUrl}
                    alt="Cheque image"
                    style={{ maxWidth: 140, marginTop: 8, borderRadius: 8, border: '1px solid #dee2e6' }}
                  />
                )}
              </Col>
            )}
          </Row>
        )}

        {['UPI', 'PhonePe', 'Google Pay', 'Paytm'].includes(paymentMethod) && (
          <Row className="g-3 mb-3">
            <Col md={6}>
              <label className="form-label">🆔 UPI Transaction ID</label>
              <input
                type="text"
                className="form-control"
                value={paymentDetails.upiId}
                onChange={(e) => setPaymentDetails((p) => ({ ...p, upiId: e.target.value }))}
              />
            </Col>
            <Col md={6}>
              <label className="form-label">📅 Payment Date</label>
              <CustomFlatpickr
                className="form-control"
                placeholder="Select Date"
                value={paymentDetails.upiDate}
                onChange={(_, dateStr) => setPaymentDetails((p) => ({ ...p, upiDate: dateStr }))}
                options={{ dateFormat: 'Y-m-d' }}
              />
            </Col>
            <Col md={12}>
              <label className="form-label">📸 Payment Screenshot</label>
              <input
                type="file"
                accept="image/*"
                className="form-control"
                disabled={uploadingScreenshot}
                onChange={async (e) => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  try {
                    const res = await uploadCateringPaymentScreenshot({ id: booking._id, file }).unwrap()
                    setPaymentDetails((p) => ({ ...p, screenshotUrl: res.cateringPaymentDetails?.screenshotUrl || '' }))
                  } catch {
                    Swal.fire('Error', 'Screenshot upload failed', 'error')
                  }
                }}
              />
              {uploadingScreenshot && <small className="text-muted d-block mt-1">Uploading...</small>}
              {paymentDetails.screenshotUrl && (
                <img
                  src={paymentDetails.screenshotUrl}
                  alt="Payment screenshot"
                  style={{ maxWidth: 140, marginTop: 8, borderRadius: 8, border: '1px solid #dee2e6' }}
                />
              )}
            </Col>
          </Row>
        )}
      </ModalBody>
      <ModalFooter>
        <Button variant="light" onClick={onHide}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSave} disabled={isLoading || pending <= 0}>
          {isLoading ? 'Saving...' : '🍽️ Create Receipt'}
        </Button>
      </ModalFooter>
    </Modal>
  )
}

export default CateringPaymentModal
