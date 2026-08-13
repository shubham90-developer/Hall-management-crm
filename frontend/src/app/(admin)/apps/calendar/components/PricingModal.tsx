'use client'

import React, { useState, useEffect } from 'react'
import { Modal, ModalHeader, ModalTitle, ModalBody, ModalFooter, Button, ButtonGroup, Row, Col } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import { useUpdatePricingBookingMutation, useUploadHallPaymentScreenshotMutation, IBooking, IPaymentDetails } from '@/store/bookingApi'
import { useGetGstQuery } from '@/store/gstApi'
import Swal from 'sweetalert2'
import CustomFlatpickr from '@/components/CustomFlatpickr'
interface Props {
  show: boolean
  onHide: () => void
  booking: IBooking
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

const PricingModal = ({ show, onHide, booking }: Props) => {
  const router = useRouter()
  const [hallAmount, setHallAmount] = useState<number>(booking.hallAmount || 0)
  const [hallAmountMethod, setHallAmountMethod] = useState<string>(booking.hallAmountMethod || 'Cash')
  const [taxType, setTaxType] = useState<'Exclusive' | 'Inclusive'>(booking.taxType || 'Exclusive')
  const [hallPaymentDetails, setHallPaymentDetails] = useState<IPaymentDetails>(booking.hallPaymentDetails || emptyPaymentDetails)
  const [updatePricing, { isLoading }] = useUpdatePricingBookingMutation()
  const [uploadHallPaymentScreenshot, { isLoading: uploadingScreenshot }] = useUploadHallPaymentScreenshotMutation()
  const { data: gstData } = useGetGstQuery()

  const isNB = booking.status === 'NB'

  useEffect(() => {
    setHallAmount(booking.hallAmount || 0)
    setHallAmountMethod(booking.hallAmountMethod || 'Cash')
    setTaxType(booking.taxType || 'Exclusive')
    setHallPaymentDetails(booking.hallPaymentDetails || emptyPaymentDetails)
  }, [booking, show])

  // Hall GST from the GST master is the combined rate — split equally between CGST and SGST
  const hallGst = gstData?.hallGst || 0
  const cgstRate = hallGst / 2 / 100
  const sgstRate = hallGst / 2 / 100

  // actualAmount = base (pre-GST) amount. Depends on whether the entered
  // hallAmount is the base (Exclusive) or the final total (Inclusive).
  let actualAmount = hallAmount
  let finalPayable = hallAmount

  if (!isNB && hallAmount > 0) {
    if (taxType === 'Inclusive') {
      actualAmount = Number((hallAmount / (1 + hallGst / 100)).toFixed(2))
      finalPayable = hallAmount
    } else {
      actualAmount = hallAmount
      finalPayable = Number((hallAmount * (1 + hallGst / 100)).toFixed(2))
    }
  }

  const cgst = isNB ? 0 : Number((actualAmount * cgstRate).toFixed(2))
  const sgst = isNB ? 0 : Number((actualAmount * sgstRate).toFixed(2))
  const totalGst = Number((cgst + sgst).toFixed(2))

  const handleClose = () => {
    if (!hallAmount || hallAmount <= 0) {
      Swal.fire('Missing Hall Amount', 'Please enter the hall amount before closing this step.', 'warning')
      return
    }
    onHide()
  }

  const handleSave = async () => {
    if (!hallAmount || hallAmount <= 0) {
      Swal.fire('Missing Hall Amount', 'Please enter the hall amount before saving.', 'warning')
      return
    }

    try {
      await updatePricing({
        id: booking._id,
        // Always persist the BASE (pre-GST) amount as hallAmount so downstream
        // code (bill page, hallFinalAmount calc, etc.) never has to guess
        // whether hallAmount means "base" or "total".
        data: { hallAmount: actualAmount, cgst, sgst, hallAmountMethod, taxType, hallPaymentDetails },
      }).unwrap()

      onHide()
      router.push(`/bookings/bookings-details/bill/${booking._id}`)
    } catch (err) {
      Swal.fire('Error', 'Failed to save pricing', 'error')
    }
  }

  return (
    <Modal show={show} onHide={handleClose} centered size="lg">
      <ModalHeader closeButton>
        <ModalTitle>💰 Add Hall Pricing</ModalTitle>
      </ModalHeader>

      <ModalBody>
        <div className="mb-3">
          <label className="form-label">Total Amount (Hall Amount)</label>
          <input type="number" className="form-control" value={hallAmount} onChange={(e) => setHallAmount(Number(e.target.value))} min={0} />
        </div>

        {!isNB && (
          <div className="mb-3">
            <label className="form-label d-block">Tax Type</label>
            <ButtonGroup>
              <Button type="button" variant={taxType === 'Exclusive' ? 'primary' : 'outline-primary'} onClick={() => setTaxType('Exclusive')}>
                Exclusive
              </Button>
              <Button type="button" variant={taxType === 'Inclusive' ? 'primary' : 'outline-primary'} onClick={() => setTaxType('Inclusive')}>
                Inclusive
              </Button>
            </ButtonGroup>
          </div>
        )}

        <div className="mb-3">
          <label className="form-label">💳 Payment Method</label>
          <select
            className="form-select"
            value={hallAmountMethod}
            onChange={(e) => {
              setHallAmountMethod(e.target.value)
              setHallPaymentDetails(emptyPaymentDetails)
            }}>
            <option value="--" disabled>
              Select Payment Method
            </option>
            <option value="Cash">💵 Cash</option>
            <option value="UPI">📱 UPI</option>
            <option value="PhonePe">📲 PhonePe</option>
            <option value="Google Pay">💳 Google Pay</option>
            <option value="Paytm">💰 Paytm</option>
            <option value="Bank Transfer">🏦 Bank Transfer</option>
            <option value="Cheque">🧾 Cheque</option>
            <option value="Card">💳 Debit / Credit Card</option>
            <option value="Net Banking">🌐 Net Banking</option>
            <option value="Pending">⏳ Pending</option>
          </select>
        </div>

        {/* 🏦 Bank / Cheque essential fields */}
        {['Cheque', 'Bank Transfer'].includes(hallAmountMethod) && (
          <Row className="g-3 mb-3">
            <Col md={6}>
              <label className="form-label">🏦 Bank Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="Enter bank name"
                value={hallPaymentDetails.chequeBankName}
                onChange={(e) => setHallPaymentDetails((p) => ({ ...p, chequeBankName: e.target.value }))}
              />
            </Col>
            <Col md={6}>
              <label className="form-label">🧾 {hallAmountMethod === 'Cheque' ? 'Cheque No' : 'Reference / UTR No'}</label>
              <input
                type="text"
                className="form-control"
                placeholder={hallAmountMethod === 'Cheque' ? 'Enter cheque number' : 'Enter reference number'}
                value={hallPaymentDetails.chequeNo}
                onChange={(e) => setHallPaymentDetails((p) => ({ ...p, chequeNo: e.target.value }))}
              />
            </Col>
            <Col md={6}>
              <label className="form-label">📅 {hallAmountMethod === 'Cheque' ? 'Cheque Date' : 'Transfer Date'}</label>
              <CustomFlatpickr
                className="form-control"
                placeholder="Select Date"
                value={hallPaymentDetails.chequeDate}
                onChange={(_, dateStr) => setHallPaymentDetails((p) => ({ ...p, chequeDate: dateStr }))}
                options={{ dateFormat: 'Y-m-d' }}
              />
            </Col>
            <Col md={6}>
              <label className="form-label">🏛️ Branch</label>
              <input
                type="text"
                className="form-control"
                placeholder="Enter branch name"
                value={hallPaymentDetails.chequeBranch}
                onChange={(e) => setHallPaymentDetails((p) => ({ ...p, chequeBranch: e.target.value }))}
              />
            </Col>
          </Row>
        )}

        {/* 📱 UPI essential fields */}
        {['UPI', 'PhonePe', 'Google Pay', 'Paytm'].includes(hallAmountMethod) && (
          <Row className="g-3 mb-3">
            <Col md={6}>
              <label className="form-label">🆔 UPI Transaction ID</label>
              <input
                type="text"
                className="form-control"
                placeholder="Enter UPI transaction ID"
                value={hallPaymentDetails.upiId}
                onChange={(e) => setHallPaymentDetails((p) => ({ ...p, upiId: e.target.value }))}
              />
            </Col>
            <Col md={6}>
              <label className="form-label">📅 Payment Date</label>
              <CustomFlatpickr
                className="form-control"
                placeholder="Select Date"
                value={hallPaymentDetails.upiDate}
                onChange={(_, dateStr) => setHallPaymentDetails((p) => ({ ...p, upiDate: dateStr }))}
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
                    const res = await uploadHallPaymentScreenshot({ id: booking._id, file }).unwrap()
                    setHallPaymentDetails((p) => ({ ...p, screenshotUrl: res.hallPaymentDetails?.screenshotUrl || '' }))
                  } catch (err) {
                    Swal.fire('Error', 'Screenshot upload failed', 'error')
                  }
                }}
              />
              {uploadingScreenshot && <small className="text-muted d-block mt-1">Uploading...</small>}
              {hallPaymentDetails.screenshotUrl && (
                <img
                  src={hallPaymentDetails.screenshotUrl}
                  alt="Payment screenshot"
                  style={{ maxWidth: 140, marginTop: 8, borderRadius: 8, border: '1px solid #dee2e6' }}
                />
              )}
            </Col>
          </Row>
        )}

        {!isNB && (
          <>
            <div className="d-flex justify-content-between mb-2">
              <span className="text-muted">Actual Amount</span>
              <span className="fw-semibold">₹{actualAmount}</span>
            </div>
            <div className="d-flex justify-content-between mb-2">
              <span className="text-muted">CGST ({(hallGst / 2).toFixed(2)}%)</span>
              <span className="fw-semibold">₹{cgst}</span>
            </div>
            <div className="d-flex justify-content-between mb-2">
              <span className="text-muted">SGST ({(hallGst / 2).toFixed(2)}%)</span>
              <span className="fw-semibold">₹{sgst}</span>
            </div>
          </>
        )}
        {isNB && <p className="text-danger small mb-2">NB booking — CGST/SGST not applicable</p>}

        {!isNB && (
          <div className="d-flex justify-content-between mb-2">
            <span className="text-muted fw-semibold">Total GST</span>
            <span className="fw-semibold">₹{totalGst}</span>
          </div>
        )}

        <hr />
        <div className="d-flex justify-content-between">
          <span className="fw-bold">Final Payable</span>
          <span className="fw-bold text-primary">₹{finalPayable}</span>
        </div>
      </ModalBody>

      <ModalFooter>
        <Button variant="light" onClick={handleClose}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSave} disabled={isLoading || !hallAmount || hallAmount <= 0}>
          {isLoading ? 'Saving...' : 'Save Pricing'}
        </Button>
      </ModalFooter>
    </Modal>
  )
}

export default PricingModal
