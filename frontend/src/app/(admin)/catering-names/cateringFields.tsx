'use client'

import React from 'react'
import { ICateringCompany } from '@/store/cateringApi'

// ---------------------------------------------------------------------------
// Shared form state / helpers / fields for the Add + Edit catering drawers.
// ---------------------------------------------------------------------------

export interface CateringFormState {
  cateringCompanyName: string
  status: string
  phone: string
  email: string
  gstNo: string
  hsnNo: string
  address: string
  gstPercent: string
  gstType: 'Regular' | 'Composition'
  // own invoice numbering (optional)
  useOwnInvoiceNo: boolean
  invoicePrefix: string
  invoiceSeparator: string
  invoiceSuffix: string
  invoiceIncludeMonth: boolean
  invoiceLastSeq: string
}

export const emptyCateringForm: CateringFormState = {
  cateringCompanyName: '',
  status: 'Active',
  phone: '',
  email: '',
  gstNo: '',
  hsnNo: '',
  address: '',
  gstPercent: '',
  gstType: 'Regular',
  useOwnInvoiceNo: false,
  invoicePrefix: '',
  invoiceSeparator: '-',
  invoiceSuffix: '',
  invoiceIncludeMonth: true,
  invoiceLastSeq: '0',
}

export const formFromCompany = (c: ICateringCompany): CateringFormState => ({
  cateringCompanyName: c.cateringCompanyName || '',
  status: c.status || 'Active',
  phone: c.phone || '',
  email: c.email || '',
  gstNo: c.gstNo || '',
  hsnNo: c.hsnNo || '',
  address: c.address || '',
  gstPercent: c.gstPercent === undefined || c.gstPercent === null ? '' : String(c.gstPercent),
  gstType: c.gstType || 'Regular',
  useOwnInvoiceNo: !!c.invoiceNoSettings,
  invoicePrefix: c.invoiceNoSettings?.prefix || '',
  invoiceSeparator: c.invoiceNoSettings?.separator ?? '-',
  invoiceSuffix: c.invoiceNoSettings?.suffix || '',
  invoiceIncludeMonth: c.invoiceNoSettings?.includeMonth ?? true,
  invoiceLastSeq: String(c.invoiceNoSettings?.lastSeq ?? 0),
})

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// "INV-Dec-1950" style preview, same rule the backend uses
export const previewInvoiceNo = (f: CateringFormState) => {
  const next = (Number(f.invoiceLastSeq) || 0) + 1
  return [f.invoicePrefix, f.invoiceIncludeMonth ? MONTHS[new Date().getMonth()] : null, String(next), f.invoiceSuffix || null]
    .filter(Boolean)
    .join(f.invoiceSeparator)
}

/**
 * Builds the request body.
 * `originalLastSeq` (edit only): the counter is sent ONLY if the user changed it,
 * so a stale value in the form can never overwrite a counter that has moved on.
 */
export const buildCateringPayload = (f: CateringFormState, originalLastSeq?: string) => {
  const body: Record<string, any> = {
    cateringCompanyName: f.cateringCompanyName,
    phone: f.phone,
    email: f.email,
    gstNo: f.gstNo,
    hsnNo: f.hsnNo,
    address: f.address,
    gstType: f.gstType,
  }
  if (f.gstPercent !== '') body.gstPercent = Number(f.gstPercent)

  if (f.useOwnInvoiceNo && f.invoicePrefix.trim()) {
    const settings: Record<string, any> = {
      prefix: f.invoicePrefix.trim(),
      separator: f.invoiceSeparator,
      includeMonth: f.invoiceIncludeMonth,
      suffix: f.invoiceSuffix,
    }
    if (originalLastSeq === undefined || f.invoiceLastSeq !== originalLastSeq) {
      settings.lastSeq = Number(f.invoiceLastSeq) || 0
    }
    body.invoiceNoSettings = settings
  }
  return body
}

interface Props {
  formData: CateringFormState
  setFormData: React.Dispatch<React.SetStateAction<CateringFormState>>
  // edit mode: company already has its own numbering, so it cannot be switched off
  lockOwnInvoiceNo?: boolean
}

const CateringFields = ({ formData, setFormData, lockOwnInvoiceNo }: Props) => {
  const set = (name: keyof CateringFormState, value: any) => setFormData((prev) => ({ ...prev, [name]: value }))

  const onText = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    set(e.target.name as keyof CateringFormState, e.target.value)

  return (
    <>
      <div className="mb-3">
        <label className="form-label">Catering Company Name</label>
        <input type="text" className="form-control" name="cateringCompanyName" value={formData.cateringCompanyName} onChange={onText} />
      </div>

      <div className="row">
        <div className="col-md-6 mb-3">
          <label className="form-label">Phone</label>
          <input type="text" className="form-control" name="phone" placeholder="e.g. 9876543210" value={formData.phone} onChange={onText} />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label">Email</label>
          <input type="email" className="form-control" name="email" placeholder="e.g. catering@gmail.com" value={formData.email} onChange={onText} />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label">GST No.</label>
          <input type="text" className="form-control" name="gstNo" value={formData.gstNo} onChange={onText} />
        </div>
        <div className="col-md-6 mb-3">
          <label className="form-label">HSN No.</label>
          <input type="text" className="form-control" name="hsnNo" value={formData.hsnNo} onChange={onText} />
        </div>
      </div>

      <div className="mb-3">
        <label className="form-label">Catering GST (%)</label>
        <div className="input-group">
          <input
            type="number"
            step="0.01"
            min="0"
            max="100"
            className="form-control"
            name="gstPercent"
            placeholder="e.g. 5"
            value={formData.gstPercent}
            onChange={onText}
          />
          <span className="input-group-text">%</span>
        </div>
        <div className="d-flex gap-3 mt-2">
          {(['Regular', 'Composition'] as const).map((scheme) => (
            <div className="form-check" key={scheme}>
              <input
                className="form-check-input"
                type="radio"
                id={`cateringGstType-${scheme}`}
                checked={formData.gstType === scheme}
                onChange={() => set('gstType', scheme)}
              />
              <label className="form-check-label" htmlFor={`cateringGstType-${scheme}`}>
                {scheme}
              </label>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-3">
        <label className="form-label">Address</label>
        <textarea rows={2} className="form-control" name="address" value={formData.address} onChange={onText} />
      </div>

      <hr />

      <div className="form-check mb-2">
        <input
          className="form-check-input"
          type="checkbox"
          id="useOwnInvoiceNo"
          checked={formData.useOwnInvoiceNo}
          disabled={lockOwnInvoiceNo}
          onChange={(e) => set('useOwnInvoiceNo', e.target.checked)}
        />
        <label className="form-check-label fw-semibold" htmlFor="useOwnInvoiceNo">
          Separate invoice numbers for this company
        </label>
      </div>
      <p className="text-muted small mb-2">If off, this company&apos;s bookings keep using the common invoice numbering from Settings.</p>

      {formData.useOwnInvoiceNo && (
        <div className="row">
          <div className="col-md-4 mb-3">
            <label className="form-label">Prefix</label>
            <input
              type="text"
              className="form-control"
              name="invoicePrefix"
              placeholder="e.g. SGC"
              value={formData.invoicePrefix}
              onChange={onText}
            />
          </div>
          <div className="col-md-4 mb-3">
            <label className="form-label">Separator</label>
            <input type="text" className="form-control" name="invoiceSeparator" value={formData.invoiceSeparator} onChange={onText} />
          </div>
          <div className="col-md-4 mb-3">
            <label className="form-label">Suffix</label>
            <input type="text" className="form-control" name="invoiceSuffix" value={formData.invoiceSuffix} onChange={onText} />
          </div>
          <div className="col-md-8 mb-3">
            <label className="form-label">Set Counter (next no. will be this + 1)</label>
            <input type="number" min="0" className="form-control" name="invoiceLastSeq" value={formData.invoiceLastSeq} onChange={onText} />
          </div>
          <div className="col-md-4 mb-3 d-flex align-items-end">
            <div className="form-check">
              <input
                className="form-check-input"
                type="checkbox"
                id="invoiceIncludeMonth"
                checked={formData.invoiceIncludeMonth}
                onChange={(e) => set('invoiceIncludeMonth', e.target.checked)}
              />
              <label className="form-check-label" htmlFor="invoiceIncludeMonth">
                Include Month
              </label>
            </div>
          </div>
          <div className="col-12 mb-2">
            <span className="text-muted">Preview: </span>
            <strong>{formData.invoicePrefix ? previewInvoiceNo(formData) : '--'}</strong>
          </div>
        </div>
      )}
    </>
  )
}

export default CateringFields
