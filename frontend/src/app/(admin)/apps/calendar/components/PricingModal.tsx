'use client'

import React, { useState, useEffect, useRef } from 'react'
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
  /**
   * 'edit' (default) = existing behaviour: used from the Hall Bill tab / after
   *   updating an existing booking. Closing requires an amount, Save redirects
   *   to the bill page.
   * 'newBooking' = used as "step 2" while creating a brand new booking. Cancel
   *   goes BACK to the booking form (onBack) instead of closing outright, and
   *   Save finalizes the whole booking (onSaved) instead of navigating away.
   */
  mode?: 'edit' | 'newBooking'
  onBack?: () => void
  onSaved?: () => void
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

const PricingModal = ({ show, onHide, booking, mode = 'edit', onBack, onSaved }: Props) => {
  const router = useRouter()
  const [hallAmount, setHallAmount] = useState<number>(booking.hallAmount || 0)
  const [hallAmountMethod, setHallAmountMethod] = useState<string>(booking.hallAmountMethod || 'Cash')
  const [taxType, setTaxType] = useState<'Exclusive' | 'Inclusive'>(booking.taxType || 'Exclusive')
  const [hallPaymentDetails, setHallPaymentDetails] = useState<IPaymentDetails>(booking.hallPaymentDetails || emptyPaymentDetails)
  const [updatePricing, { isLoading }] = useUpdatePricingBookingMutation()
  const [uploadHallPaymentScreenshot, { isLoading: uploadingScreenshot }] = useUploadHallPaymentScreenshotMutation()
  const { data: gstData } = useGetGstQuery()
  const lastLoadedBookingIdRef = useRef<string | null>(null)
  // Sub-steps used only in mode === 'newBooking': first capture the hall
  // amount + tax type, then ask whether to add a receipt — Save Booking only
  // appears on the final sub-step.
  const [paymentStep, setPaymentStep] = useState<'amount' | 'receipt'>('amount')

  const isNB = booking.status === 'NB'

  useEffect(() => {
    if (mode === 'newBooking' && show) {
      setPaymentStep('amount')
    }
  }, [show, mode])

  useEffect(() => {
    if (mode === 'newBooking') {
      // Keep whatever the user already typed when they go Back to the booking
      // form and Continue again — only re-sync from `booking` the first time
      // this booking id is loaded into the modal.
      if (booking._id && booking._id === lastLoadedBookingIdRef.current) return
      lastLoadedBookingIdRef.current = booking._id
    }
    setHallAmount(booking.hallAmount || 0)
    setHallAmountMethod(booking.hallAmountMethod || 'Cash')
    setTaxType(booking.taxType || 'Exclusive')
    setHallPaymentDetails(booking.hallPaymentDetails || emptyPaymentDetails)
  }, [booking, show, mode])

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
    if (mode === 'newBooking') {
      if (paymentStep === 'receipt') {
        // Step back from the Receipt question to the Hall Amount sub-step
        setPaymentStep('amount')
        return
      }
      // Already on the Hall Amount sub-step — step back to the booking form
      onBack?.()
      return
    }
    if (!hallAmount || hallAmount <= 0) {
      Swal.fire('Missing Hall Amount', 'Please enter the hall amount before closing this step.', 'warning')
      return
    }
    onHide()
  }

  const handleContinueToReceipt = () => {
    if (!hallAmount || hallAmount <= 0) {
      Swal.fire('Missing Hall Amount', 'Please enter the hall amount before continuing.', 'warning')
      return
    }
    setPaymentStep('receipt')
  }

  const handleSave = async (addReceipt = false) => {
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
        // New booking: no payment is taken here (payments go through receipts),
        // so the method is stored as '--' instead of the default 'Cash'.
        data:
          mode === 'newBooking'
            ? { hallAmount: actualAmount, cgst, sgst, hallAmountMethod: '--', taxType }
            : { hallAmount: actualAmount, cgst, sgst, hallAmountMethod, taxType, hallPaymentDetails },
      }).unwrap()

      onHide()

      if (mode === 'newBooking') {
        onSaved?.()
        if (addReceipt) {
          router.push(`/hallPayments/${booking._id}`)
        }
        return
      }

      router.push(`/bookings/bookings-details/bill/${booking._id}`)
    } catch (err) {
      Swal.fire('Error', 'Failed to save pricing', 'error')
    }
  }

  return (
    <Modal show={show} onHide={handleClose} centered size="lg">
      <ModalHeader closeButton>
        <ModalTitle>
          💰 Add Hall Pricing{' '}
          {mode === 'newBooking' && <small className="text-muted fs-6">(Step 2 of 2 — {paymentStep === 'amount' ? 'Hall Amount' : 'Receipt'})</small>}
        </ModalTitle>
      </ModalHeader>

      <ModalBody>
        {(mode !== 'newBooking' || paymentStep === 'amount') && (
          <div className="mb-3">
            <label className="form-label">Total Amount (Hall Amount)</label>
            <input type="number" className="form-control" value={hallAmount} onChange={(e) => setHallAmount(Number(e.target.value))} min={0} />
          </div>
        )}

        {!isNB && (mode !== 'newBooking' || paymentStep === 'amount') && (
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

        {mode !== 'newBooking' && (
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
        )}

        {/* 🏦 Bank / Cheque essential fields */}
        {mode !== 'newBooking' && ['Cheque', 'Bank Transfer'].includes(hallAmountMethod) && (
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
            {hallAmountMethod === 'Cheque' && (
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
                    alt="Cheque image"
                    style={{ maxWidth: 140, marginTop: 8, borderRadius: 8, border: '1px solid #dee2e6' }}
                  />
                )}
              </Col>
            )}
          </Row>
        )}

        {/* 📱 UPI essential fields */}
        {mode !== 'newBooking' && ['UPI', 'PhonePe', 'Google Pay', 'Paytm'].includes(hallAmountMethod) && (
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

        {(mode !== 'newBooking' || paymentStep === 'amount') && (
          <>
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
          </>
        )}

        {mode === 'newBooking' && paymentStep === 'receipt' && (
          <>
            <div className="d-flex justify-content-between mb-3">
              <span className="fw-bold">Final Payable</span>
              <span className="fw-bold text-primary">₹{finalPayable}</span>
            </div>
            <div className="pt-3 border-top">
              <h6 className="mb-1">🧾 Do you want to add a receipt?</h6>
              <small className="text-muted">Choose Yes to open the Hall Payments page after saving, where you can add the receipt.</small>
            </div>
          </>
        )}
      </ModalBody>

      <ModalFooter>
        {mode === 'newBooking' && paymentStep === 'amount' && (
          <>
            <Button variant="light" onClick={handleClose}>
              ⬅ Back
            </Button>
            <Button variant="primary" onClick={handleContinueToReceipt} disabled={!hallAmount || hallAmount <= 0}>
              Next ➡
            </Button>
          </>
        )}

        {mode === 'newBooking' && paymentStep === 'receipt' && (
          <>
            <Button variant="light" onClick={handleClose} disabled={isLoading}>
              ⬅ Back
            </Button>
            <Button variant="outline-primary" onClick={() => handleSave(false)} disabled={isLoading || !hallAmount || hallAmount <= 0}>
              {isLoading ? 'Saving...' : 'No, Save Booking'}
            </Button>
            <Button variant="primary" onClick={() => handleSave(true)} disabled={isLoading || !hallAmount || hallAmount <= 0}>
              {isLoading ? 'Saving...' : 'Yes, Add Receipt'}
            </Button>
          </>
        )}

        {mode !== 'newBooking' && (
          <>
            <Button variant="light" onClick={handleClose}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => handleSave()} disabled={isLoading || !hallAmount || hallAmount <= 0}>
              {isLoading ? 'Saving...' : 'Save Pricing'}
            </Button>
          </>
        )}
      </ModalFooter>
    </Modal>
  )
}

export default PricingModal
