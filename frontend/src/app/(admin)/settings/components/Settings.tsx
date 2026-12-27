'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardBody, CardHeader, CardTitle } from 'react-bootstrap'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'
import {
  useChangePasswordMutation,
  useUpdateLogoMutation,
  useUpdateSecondaryLogoMutation,
  useGetMeQuery,
  useUpdateNumberSettingsMutation,
  useUpdateCompanyDetailsMutation,
  INumberSettings,
} from '@/store/authApi'
import { useGetAllCateringCompaniesQuery } from '@/store/cateringApi'
import { useGetGstQuery, useUpdateGstMutation } from '@/store/gstApi'
import { useNotificationContext } from '@/context/useNotificationContext'
import Cookies from 'js-cookie'
import { useRouter } from 'next/navigation'

const changePasswordSchema = yup.object({
  username: yup.string().required('Username is required'),
  newPassword: yup.string().min(6).required('New password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('newPassword')], 'Passwords do not match')
    .required('Confirm password is required'),
})

type ChangePasswordFields = yup.InferType<typeof changePasswordSchema>

const gstSchema = yup.object({
  gst: yup.number().typeError('GST must be a number').min(0, 'GST cannot be negative').required('GST is required'),
  gstType: yup.string().oneOf(['Regular', 'Composition']).required('GST type is required'),
  hallGst: yup.number().typeError('Hall GST must be a number').min(0, 'Hall GST cannot be negative').required('Hall GST is required'),
  hallGstType: yup.string().oneOf(['Regular', 'Composition']).required('Hall GST type is required'),
})

type GstFields = yup.InferType<typeof gstSchema>

const GST_SCHEMES = ['Regular', 'Composition'] as const

const DEFAULT_BOOKING_SETTINGS: INumberSettings = {
  prefix: 'B',
  separator: '',
  includeMonth: true,
  suffix: '',
  lastSeq: 0,
}

const DEFAULT_INVOICE_SETTINGS: INumberSettings = {
  prefix: 'INV',
  separator: '-',
  includeMonth: true,
  suffix: '',
  lastSeq: 0,
}

// NEW: default/local shape for company details form
interface ICompanyDetails {
  companyName: string
  companyPhone: string
  companyEmail: string
  companyAddress: string
  companyGst: string
  companyHsn: string
  cateringGst: string
  cateringHsn: string
  cateringCompanyName: string
  cateringPhone: string
  cateringEmail: string
  cateringAddress: string
}

const DEFAULT_COMPANY_DETAILS: ICompanyDetails = {
  companyName: '',
  companyPhone: '',
  companyEmail: '',
  companyAddress: '',
  companyGst: '',
  companyHsn: '',
  cateringGst: '',
  cateringHsn: '',
  cateringCompanyName: '',
  cateringPhone: '',
  cateringEmail: '',
  cateringAddress: '',
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// Builds a sample preview string from current form values (client-side only)
// Shows what the NEXT generated number will look like (lastSeq + 1)
const buildPreview = (s: INumberSettings) => {
  const now = new Date()
  const month = MONTH_NAMES[now.getMonth()]
  const nextSeq = s.lastSeq + 1
  return [s.prefix, s.includeMonth ? month : null, String(nextSeq), s.suffix || null].filter(Boolean).join(s.separator)
}

const Settings = () => {
  const [changePassword, { isLoading }] = useChangePasswordMutation()
  const [updateLogo, { isLoading: isLogoUploading }] = useUpdateLogoMutation()
  const [updateSecondaryLogo, { isLoading: isSecondaryLogoUploading }] = useUpdateSecondaryLogoMutation()
  const [updateNumberSettings, { isLoading: isSavingNumberSettings }] = useUpdateNumberSettingsMutation()
  const [updateCompanyDetails, { isLoading: isSavingCompanyDetails }] = useUpdateCompanyDetailsMutation() // NEW
  const { data: currentUser, refetch: refetchMe } = useGetMeQuery()
  const { data: cateringCompanies = [] } = useGetAllCateringCompaniesQuery()
  const { data: gstData, isLoading: fetchingGst } = useGetGstQuery()
  const [updateGst, { isLoading: savingGst }] = useUpdateGstMutation()
  const { showNotification } = useNotificationContext()
  const router = useRouter()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFields>({
    resolver: yupResolver(changePasswordSchema),
  })

  // GST form (hall + catering), validated with the same rules as the old GstSettings component
  const {
    register: registerGst,
    reset: resetGst,
    trigger: triggerGst,
    getValues: getGstValues,
    formState: { errors: gstErrors },
  } = useForm<GstFields>({
    resolver: yupResolver(gstSchema),
    defaultValues: {
      gstType: 'Regular',
      hallGstType: 'Regular',
    },
  })

  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)

  const [secondaryLogoFile, setSecondaryLogoFile] = useState<File | null>(null)
  const [secondaryLogoPreview, setSecondaryLogoPreview] = useState<string | null>(null)

  // Local form state for booking/invoice number settings
  const [bookingSettings, setBookingSettings] = useState<INumberSettings>(DEFAULT_BOOKING_SETTINGS)
  const [invoiceSettings, setInvoiceSettings] = useState<INumberSettings>(DEFAULT_INVOICE_SETTINGS)

  // NEW: Local form state for company details
  const [companyDetails, setCompanyDetails] = useState<ICompanyDetails>(DEFAULT_COMPANY_DETAILS)

  // Sync local form state once currentUser data arrives
  useEffect(() => {
    if (currentUser?.bookingNoSettings) {
      setBookingSettings(currentUser.bookingNoSettings)
    }
    if (currentUser?.invoiceNoSettings) {
      setInvoiceSettings(currentUser.invoiceNoSettings)
    }
    // NEW: sync company details
    setCompanyDetails({
      companyName: currentUser?.companyName || '',
      companyPhone: currentUser?.companyPhone || '',
      companyEmail: currentUser?.companyEmail || '',
      companyAddress: currentUser?.companyAddress || '',
      companyGst: currentUser?.companyGst || '',
      companyHsn: currentUser?.companyHsn || '',
      cateringGst: currentUser?.cateringGst || '',
      cateringHsn: currentUser?.cateringHsn || '',
      cateringCompanyName: currentUser?.cateringCompanyName || '',
      cateringPhone: currentUser?.cateringPhone || '',
      cateringEmail: currentUser?.cateringEmail || '',
      cateringAddress: currentUser?.cateringAddress || '',
    })
  }, [currentUser])

  // Sync GST form once saved GST settings arrive
  useEffect(() => {
    if (gstData) {
      resetGst({
        gst: gstData.gst,
        gstType: gstData.gstType || 'Regular',
        hallGst: gstData.hallGst,
        hallGstType: gstData.hallGstType || 'Regular',
      })
    }
  }, [gstData, resetGst])

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setLogoFile(file)
    setLogoPreview(URL.createObjectURL(file))
  }

  const handleSecondaryLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setSecondaryLogoFile(file)
    setSecondaryLogoPreview(URL.createObjectURL(file))
  }

  const handleLogoUpload = async () => {
    if (!logoFile) {
      showNotification({ message: 'Please select an image first', variant: 'danger' })
      return
    }

    try {
      const formData = new FormData()
      formData.append('logo', logoFile)

      await updateLogo(formData).unwrap()
      showNotification({ message: 'Logo updated successfully', variant: 'success' })
      setLogoFile(null)
      setLogoPreview(null)
      refetchMe() // pulls the fresh logo URL from server
    } catch (error: any) {
      showNotification({ message: error?.data?.message || 'Failed to update logo', variant: 'danger' })
    }
  }

  const handleSecondaryLogoUpload = async () => {
    if (!secondaryLogoFile) {
      showNotification({ message: 'Please select an image first', variant: 'danger' })
      return
    }

    try {
      const formData = new FormData()
      formData.append('logo', secondaryLogoFile) // backend field name is still 'logo' — see multer config

      await updateSecondaryLogo(formData).unwrap()
      showNotification({ message: 'Secondary logo updated successfully', variant: 'success' })
      setSecondaryLogoFile(null)
      setSecondaryLogoPreview(null)
      refetchMe()
    } catch (error: any) {
      showNotification({ message: error?.data?.message || 'Failed to update secondary logo', variant: 'danger' })
    }
  }

  // UPDATED: single combined handler saves both booking + invoice number
  // settings in one API call, so one button updates both correctly.
  const handleSaveNumberSettings = async () => {
    try {
      await updateNumberSettings({
        bookingNoSettings: bookingSettings,
        invoiceNoSettings: invoiceSettings,
      }).unwrap()
      showNotification({ message: 'Number formats updated successfully', variant: 'success' })
      refetchMe()
    } catch (error: any) {
      showNotification({ message: error?.data?.message || 'Failed to update number formats', variant: 'danger' })
    }
  }

  // Builds the GST payload from the GST form (numbers cast explicitly)
  const buildGstPayload = () => {
    const v = getGstValues()
    return {
      gst: Number(v.gst),
      gstType: v.gstType,
      hallGst: Number(v.hallGst),
      hallGstType: v.hallGstType,
    }
  }

  // Used by both the Hall and Catering "Save" buttons. Company details and GST
  // are saved together; GST is validated as a whole before anything is sent.
  const handleSaveCompanyDetails = async () => {
    const gstValid = await triggerGst()
    if (!gstValid) {
      showNotification({ message: 'Please fix the GST fields before saving', variant: 'danger' })
      return
    }

    try {
      await updateCompanyDetails(companyDetails).unwrap()
      await updateGst(buildGstPayload()).unwrap()
      showNotification({ message: 'Company details updated successfully', variant: 'success' })
      refetchMe()
    } catch (error: any) {
      showNotification({ message: error?.data?.message || 'Failed to update company details', variant: 'danger' })
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      await changePassword({
        username: values.username,
        newPassword: values.newPassword,
      }).unwrap()
      showNotification({ message: 'Password changed successfully', variant: 'success' })
      reset()
      Cookies.remove('token')
      router.push('auth/sign-in')
    } catch (error: any) {
      showNotification({ message: error?.data?.message || 'Failed to change password', variant: 'danger' })
    }
  })

  // ---- Catering company is now managed in the Catering Company section. ----
  // Picking one here copies its details into the form (read-only). A company
  // that has no details yet (not migrated) leaves the fields editable as before.
  const selectedCatering = cateringCompanies.find((c) => !c.isDeleted && c.cateringCompanyName === companyDetails.cateringCompanyName)
  const cateringLocked =
    !!selectedCatering &&
    !!(
      selectedCatering.phone ||
      selectedCatering.email ||
      selectedCatering.gstNo ||
      selectedCatering.hsnNo ||
      selectedCatering.address ||
      selectedCatering.gstPercent != null
    )

  const handleSelectCatering = (name: string) => {
    const c = cateringCompanies.find((x) => !x.isDeleted && x.cateringCompanyName === name)
    if (!c) {
      setCompanyDetails({ ...companyDetails, cateringCompanyName: name })
      return
    }
    setCompanyDetails({
      ...companyDetails,
      cateringCompanyName: c.cateringCompanyName,
      cateringPhone: c.phone || '',
      cateringEmail: c.email || '',
      cateringGst: c.gstNo || '',
      cateringHsn: c.hsnNo || '',
      cateringAddress: c.address || '',
    })
    if (c.gstPercent !== undefined && c.gstPercent !== null) {
      resetGst({ ...getGstValues(), gst: c.gstPercent, gstType: c.gstType || 'Regular' })
    }
  }

  // Renders one GST block (percentage + Regular/Composition scheme).
  // Reused for hall GST and catering GST so both look identical.
  const renderGstInputs = (
    label: string,
    percentName: 'gst' | 'hallGst',
    typeName: 'gstType' | 'hallGstType',
    placeholder: string,
    readOnly = false,
  ) => {
    const busy = fetchingGst || savingGst
    return (
      <>
        <label className="form-label">{label}</label>
        <div className="input-group">
          <input
            {...registerGst(percentName)}
            type="number"
            step="0.01"
            min="0"
            max="100"
            className={`form-control ${gstErrors[percentName] ? 'is-invalid' : ''}`}
            placeholder={placeholder}
            disabled={busy}
            readOnly={readOnly}
          />
          <span className="input-group-text">%</span>
        </div>
        {gstErrors[percentName] && <div className="text-danger small mt-1">{gstErrors[percentName]?.message}</div>}

        <div className="d-flex gap-3 mt-2">
          {GST_SCHEMES.map((scheme) => (
            <div className="form-check" key={scheme}>
              <input
                {...registerGst(typeName)}
                className="form-check-input"
                type="radio"
                value={scheme}
                id={`${typeName}${scheme}`}
                disabled={busy}
                style={readOnly ? { pointerEvents: 'none' } : undefined}
                tabIndex={readOnly ? -1 : undefined}
              />
              <label className="form-check-label" htmlFor={`${typeName}${scheme}`}>
                {scheme}
              </label>
            </div>
          ))}
        </div>
        {gstErrors[typeName] && <div className="text-danger small mt-1">{gstErrors[typeName]?.message}</div>}
      </>
    )
  }

  // Show newly picked file preview if present, otherwise fall back to saved logo
  const displayImage = logoPreview || currentUser?.logo
  const secondaryDisplayImage = secondaryLogoPreview || currentUser?.secondaryLogo

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle as={'h4'}>Update Hall Logo</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="mb-3">
            <label className="form-label">Hall Logo</label>
            <input type="file" accept="image/*" className="form-control" onChange={handleLogoChange} />
          </div>
          {displayImage && (
            <div className="mb-3">
              <img src={displayImage} alt="Logo Preview" style={{ maxHeight: 100 }} className="rounded border" />
            </div>
          )}
          <button type="button" className="btn btn-primary w-100 mt-1" disabled={isLogoUploading} onClick={handleLogoUpload}>
            {isLogoUploading ? 'Uploading...' : 'Upload Hall Logo'}
          </button>
        </CardBody>
      </Card>

      <Card className="mt-4">
        <CardHeader>
          <CardTitle as={'h4'}>Update Catering Logo</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="mb-3">
            <label className="form-label">Catering Logo</label>
            <input type="file" accept="image/*" className="form-control" onChange={handleSecondaryLogoChange} />
          </div>
          {secondaryDisplayImage && (
            <div className="mb-3">
              <img src={secondaryDisplayImage} alt="Secondary Logo Preview" style={{ maxHeight: 100 }} className="rounded border" />
            </div>
          )}
          <button type="button" className="btn btn-primary w-100 mt-1" disabled={isSecondaryLogoUploading} onClick={handleSecondaryLogoUpload}>
            {isSecondaryLogoUploading ? 'Uploading...' : 'Upload Catering Logo'}
          </button>
        </CardBody>
      </Card>

      {/* Company Details Card */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle as={'h4'}>Company Details</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label">Company Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Shree Ganesh Caterers"
                value={companyDetails.companyName}
                onChange={(e) => setCompanyDetails({ ...companyDetails, companyName: e.target.value })}
              />
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label">Phone</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. +91 9988776655"
                value={companyDetails.companyPhone}
                onChange={(e) => setCompanyDetails({ ...companyDetails, companyPhone: e.target.value })}
              />
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                placeholder="e.g. support@shreeganesh.com"
                value={companyDetails.companyEmail}
                onChange={(e) => setCompanyDetails({ ...companyDetails, companyEmail: e.target.value })}
              />
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label">GST No.</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 27ABCDE1234F1Z5"
                value={companyDetails.companyGst}
                onChange={(e) => setCompanyDetails({ ...companyDetails, companyGst: e.target.value })}
              />
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label">HSN No.</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 996311"
                value={companyDetails.companyHsn}
                onChange={(e) => setCompanyDetails({ ...companyDetails, companyHsn: e.target.value })}
              />
            </div>
            {/* NEW: Hall GST */}
            <div className="col-md-6 mb-3">{renderGstInputs('Hall GST (%)', 'hallGst', 'hallGstType', 'Enter hall GST')}</div>
            <div className="col-md-12 mb-3">
              <label className="form-label">Address</label>
              <textarea
                rows={2}
                className="form-control"
                placeholder="e.g. MG Road, Pune"
                value={companyDetails.companyAddress}
                onChange={(e) => setCompanyDetails({ ...companyDetails, companyAddress: e.target.value })}
              />
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary w-100 mt-1"
            disabled={isSavingCompanyDetails || savingGst || fetchingGst}
            onClick={handleSaveCompanyDetails}>
            {isSavingCompanyDetails || savingGst ? 'Saving...' : 'Save Company Details'}
          </button>
        </CardBody>
      </Card>

      {/* Catering Company Details Card */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle as={'h4'}>Catering Company Details</CardTitle>
        </CardHeader>
        <CardBody>
          <p className="text-muted small">Pick a catering company to use its details here. Add or edit companies in the Catering Company section.</p>
          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label">Company Name</label>
              <select className="form-select" value={companyDetails.cateringCompanyName} onChange={(e) => handleSelectCatering(e.target.value)}>
                <option value="">Select Catering Company</option>
                {/* keep an already saved name visible even if it is not in the master list */}
                {companyDetails.cateringCompanyName &&
                  !cateringCompanies.some((c) => c.cateringCompanyName === companyDetails.cateringCompanyName) && (
                    <option value={companyDetails.cateringCompanyName}>{companyDetails.cateringCompanyName}</option>
                  )}
                {cateringCompanies
                  .filter((c) => !c.isDeleted && c.status !== 'Inactive')
                  .map((c) => (
                    <option key={c._id} value={c.cateringCompanyName}>
                      {c.cateringCompanyName}
                    </option>
                  ))}
              </select>
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label">Phone</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 9876543210"
                value={companyDetails.cateringPhone}
                onChange={(e) => setCompanyDetails({ ...companyDetails, cateringPhone: e.target.value })}
                readOnly={cateringLocked}
              />
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label">Email</label>
              <input
                type="email"
                className="form-control"
                placeholder="e.g. catering@shreeganesh.com"
                value={companyDetails.cateringEmail}
                onChange={(e) => setCompanyDetails({ ...companyDetails, cateringEmail: e.target.value })}
                readOnly={cateringLocked}
              />
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label">GST No.</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. GSTIN6756888"
                value={companyDetails.cateringGst}
                onChange={(e) => setCompanyDetails({ ...companyDetails, cateringGst: e.target.value })}
                readOnly={cateringLocked}
              />
            </div>
            <div className="col-md-6 mb-3">
              <label className="form-label">HSN No.</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. 996333"
                value={companyDetails.cateringHsn}
                onChange={(e) => setCompanyDetails({ ...companyDetails, cateringHsn: e.target.value })}
                readOnly={cateringLocked}
              />
            </div>
            {/* NEW: Catering GST */}
            <div className="col-md-6 mb-3">
              {renderGstInputs('Catering GST (%)', 'gst', 'gstType', 'Enter catering GST', cateringLocked && selectedCatering?.gstPercent != null)}
            </div>
            <div className="col-md-12 mb-3">
              <label className="form-label">Address</label>
              <textarea
                rows={2}
                className="form-control"
                placeholder="e.g. MG Road, Pune"
                value={companyDetails.cateringAddress}
                onChange={(e) => setCompanyDetails({ ...companyDetails, cateringAddress: e.target.value })}
                readOnly={cateringLocked}
              />
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary w-100 mt-1"
            disabled={isSavingCompanyDetails || savingGst || fetchingGst}
            onClick={handleSaveCompanyDetails}>
            {isSavingCompanyDetails || savingGst ? 'Saving...' : 'Save Catering Details'}
          </button>
        </CardBody>
      </Card>

      {/* Booking Number Format */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle as={'h4'}>Hall Booking Invoice Format</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="row">
            <div className="col-md-3 mb-3">
              <label className="form-label">Prefix</label>
              <input
                type="text"
                className="form-control"
                value={bookingSettings.prefix}
                onChange={(e) => setBookingSettings({ ...bookingSettings, prefix: e.target.value })}
              />
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Separator</label>
              <input
                type="text"
                className="form-control"
                value={bookingSettings.separator}
                onChange={(e) => setBookingSettings({ ...bookingSettings, separator: e.target.value })}
              />
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Suffix</label>
              <input
                type="text"
                className="form-control"
                value={bookingSettings.suffix}
                onChange={(e) => setBookingSettings({ ...bookingSettings, suffix: e.target.value })}
              />
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Set Counter (next no. will be this + 1)</label>
              <input
                type="number"
                min={0}
                className="form-control"
                value={bookingSettings.lastSeq}
                onChange={(e) => setBookingSettings({ ...bookingSettings, lastSeq: Number(e.target.value) })}
              />
            </div>
            <div className="col-md-4 mb-3 d-flex align-items-end">
              <div className="form-check">
                <input
                  type="checkbox"
                  className="form-check-input"
                  id="bookingIncludeMonth"
                  checked={bookingSettings.includeMonth}
                  onChange={(e) => setBookingSettings({ ...bookingSettings, includeMonth: e.target.checked })}
                />
                <label className="form-check-label" htmlFor="bookingIncludeMonth">
                  Include Month
                </label>
              </div>
            </div>
          </div>
          <div className="text-muted mb-3">
            Preview: <strong>{buildPreview(bookingSettings)}</strong>
          </div>
        </CardBody>
      </Card>

      {/* Invoice Number Format */}
      <Card className="mt-4">
        <CardHeader>
          <CardTitle as={'h4'}>Catering Booking Invoice Format</CardTitle>
        </CardHeader>
        <CardBody>
          <div className="row">
            <div className="col-md-3 mb-3">
              <label className="form-label">Prefix</label>
              <input
                type="text"
                className="form-control"
                value={invoiceSettings.prefix}
                onChange={(e) => setInvoiceSettings({ ...invoiceSettings, prefix: e.target.value })}
              />
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Separator</label>
              <input
                type="text"
                className="form-control"
                value={invoiceSettings.separator}
                onChange={(e) => setInvoiceSettings({ ...invoiceSettings, separator: e.target.value })}
              />
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Suffix</label>
              <input
                type="text"
                className="form-control"
                value={invoiceSettings.suffix}
                onChange={(e) => setInvoiceSettings({ ...invoiceSettings, suffix: e.target.value })}
              />
            </div>
            <div className="col-md-3 mb-3">
              <label className="form-label">Set Counter (next no. will be this + 1)</label>
              <input
                type="number"
                min={0}
                className="form-control"
                value={invoiceSettings.lastSeq}
                onChange={(e) => setInvoiceSettings({ ...invoiceSettings, lastSeq: Number(e.target.value) })}
              />
            </div>
            <div className="col-md-4 mb-3 d-flex align-items-end">
              <div className="form-check">
                <input
                  type="checkbox"
                  className="form-check-input"
                  id="invoiceIncludeMonth"
                  checked={invoiceSettings.includeMonth}
                  onChange={(e) => setInvoiceSettings({ ...invoiceSettings, includeMonth: e.target.checked })}
                />
                <label className="form-check-label" htmlFor="invoiceIncludeMonth">
                  Include Month
                </label>
              </div>
            </div>
          </div>
          <div className="text-muted mb-3">
            Preview: <strong>{buildPreview(invoiceSettings)}</strong>
          </div>
        </CardBody>
      </Card>

      {/* UPDATED: single button saves both Booking + Invoice number formats together */}
      <Card className="mt-4">
        <CardBody>
          <button type="button" className="btn btn-primary w-100" disabled={isSavingNumberSettings} onClick={handleSaveNumberSettings}>
            {isSavingNumberSettings ? 'Saving...' : 'Save Number Formats'}
          </button>
        </CardBody>
      </Card>

      <form onSubmit={onSubmit} className="mt-4">
        <Card>
          <CardHeader>
            <CardTitle as={'h4'}>Change Password</CardTitle>
          </CardHeader>
          <CardBody>
            <div className="mb-3">
              <label className="form-label">Username</label>
              <input {...register('username')} type="text" className="form-control" placeholder="Enter Username" />
              {errors.username && <small className="text-danger">{errors.username.message}</small>}
            </div>
            <div className="mb-3">
              <label className="form-label">New Password</label>
              <input {...register('newPassword')} type="password" className="form-control" placeholder="Enter New Password" />
              {errors.newPassword && <small className="text-danger">{errors.newPassword.message}</small>}
            </div>
            <div className="mb-3">
              <label className="form-label">Confirm Password</label>
              <input {...register('confirmPassword')} type="password" className="form-control" placeholder="Confirm New Password" />
              {errors.confirmPassword && <small className="text-danger">{errors.confirmPassword.message}</small>}
            </div>
            <button type="submit" className="btn btn-primary w-100 mt-1" disabled={isLoading}>
              {isLoading ? 'Submitting...' : 'Submit'}
            </button>
          </CardBody>
        </Card>
      </form>
    </>
  )
}

export default Settings
