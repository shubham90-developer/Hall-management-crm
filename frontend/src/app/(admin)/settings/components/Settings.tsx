'use client'

import React, { useEffect, useState } from 'react'
import { Card, CardBody, CardHeader, CardTitle, Col, Row } from 'react-bootstrap'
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
import { useNotificationContext } from '@/context/useNotificationContext'
import Cookies from 'js-cookie'
import { useRouter } from 'next/navigation'
import Image from 'next/image'

const changePasswordSchema = yup.object({
  username: yup.string().required('Username is required'),
  newPassword: yup.string().min(6).required('New password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('newPassword')], 'Passwords do not match')
    .required('Confirm password is required'),
})

type ChangePasswordFields = yup.InferType<typeof changePasswordSchema>

const DEFAULT_BOOKING_SETTINGS: INumberSettings = {
  prefix: 'B',
  separator: '',
  includeMonth: true,
  includeYear: true,
  yearFormat: 'YY',
  counterDigits: 4,
  resetCounter: 'monthly',
}

const DEFAULT_INVOICE_SETTINGS: INumberSettings = {
  prefix: 'INV',
  separator: '-',
  includeMonth: true,
  includeYear: true,
  yearFormat: 'YY',
  counterDigits: 4,
  resetCounter: 'monthly',
}

// NEW: default/local shape for company details form
interface ICompanyDetails {
  companyName: string
  companyPhone: string
  companyEmail: string
  companyAddress: string
  companyGst: string
  cateringGst: string
}

const DEFAULT_COMPANY_DETAILS: ICompanyDetails = {
  companyName: '',
  companyPhone: '',
  companyEmail: '',
  companyAddress: '',
  companyGst: '',
  cateringGst: '',
}

// Builds a sample preview string from current form values (client-side only)
const buildPreview = (s: INumberSettings) => {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const year = s.yearFormat === 'YY' ? String(now.getFullYear()).slice(-2) : String(now.getFullYear())
  return [s.prefix, s.includeMonth ? month : null, '1'.padStart(s.counterDigits, '0'), s.includeYear ? year : null].filter(Boolean).join(s.separator)
}

const Settings = () => {
  const [changePassword, { isLoading }] = useChangePasswordMutation()
  const [updateLogo, { isLoading: isLogoUploading }] = useUpdateLogoMutation()
  const [updateSecondaryLogo, { isLoading: isSecondaryLogoUploading }] = useUpdateSecondaryLogoMutation()
  const [updateNumberSettings, { isLoading: isSavingNumberSettings }] = useUpdateNumberSettingsMutation()
  const [updateCompanyDetails, { isLoading: isSavingCompanyDetails }] = useUpdateCompanyDetailsMutation() // NEW
  const { data: currentUser, refetch: refetchMe } = useGetMeQuery()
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
      cateringGst: currentUser?.cateringGst || '',
    })
  }, [currentUser])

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

  // NEW: Save handler for company details
  const handleSaveCompanyDetails = async () => {
    try {
      await updateCompanyDetails(companyDetails).unwrap()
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

  // Show newly picked file preview if present, otherwise fall back to saved logo
  const displayImage = logoPreview || currentUser?.logo
  const secondaryDisplayImage = secondaryLogoPreview || currentUser?.secondaryLogo

  return (
    <>
      <Row>
        <Col lg={8}>
          <Row>
            <Col lg={6}>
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
                      <Image src={displayImage} alt="Logo Preview" width={200} height={200} style={{ maxHeight: 100 }} className="rounded border" />
                    </div>
                  )}
                  <button type="button" className="btn btn-primary w-100 mt-1" disabled={isLogoUploading} onClick={handleLogoUpload}>
                    {isLogoUploading ? 'Uploading...' : 'Upload Hall Logo'}
                  </button>
                </CardBody>
              </Card>
            </Col>
            <Col lg={6}>
              <Card className="mt-0">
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
                      <Image
                        src={secondaryDisplayImage}
                        alt="Secondary Logo Preview"
                        width={200}
                        height={200}
                        style={{ maxHeight: 100 }}
                        className="rounded border"
                      />
                    </div>
                  )}
                  <button
                    type="button"
                    className="btn btn-primary w-100 mt-1"
                    disabled={isSecondaryLogoUploading}
                    onClick={handleSecondaryLogoUpload}>
                    {isSecondaryLogoUploading ? 'Uploading...' : 'Upload Catering Logo'}
                  </button>
                </CardBody>
              </Card>
            </Col>
            <Col lg={12}>
              {/* NEW: Company Details Card */}
              <Card className="mt-0">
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
                    <div className="col-md-4 mb-3">
                      <label className="form-label">Email</label>
                      <input
                        type="email"
                        className="form-control"
                        placeholder="e.g. support@shreeganesh.com"
                        value={companyDetails.companyEmail}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, companyEmail: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label">Hall GST No.</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. 27ABCDE1234F1Z5"
                        value={companyDetails.companyGst}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, companyGst: e.target.value })}
                      />
                    </div>
                    <div className="col-md-4 mb-3">
                      <label className="form-label">Catering GST No.</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. 27ABCDE1234F1Z5"
                        value={companyDetails.cateringGst}
                        onChange={(e) => setCompanyDetails({ ...companyDetails, cateringGst: e.target.value })}
                      />
                    </div>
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
                  <button type="button" className="btn btn-primary w-100 mt-1" disabled={isSavingCompanyDetails} onClick={handleSaveCompanyDetails}>
                    {isSavingCompanyDetails ? 'Saving...' : 'Save Company Details'}
                  </button>
                </CardBody>
              </Card>
            </Col>
            <Col lg={12}>
              <Card>
                <Row>
                  <Col lg={6}>
                    {/* Booking Number Format */}
                    <Card className="mt-0 border">
                      <CardHeader>
                        <CardTitle as={'h4'}>Booking Number Format</CardTitle>
                      </CardHeader>
                      <CardBody>
                        <div className="row">
                          <div className="col-md-6 mb-3">
                            <label className="form-label">Prefix</label>
                            <input
                              type="text"
                              className="form-control"
                              value={bookingSettings.prefix}
                              onChange={(e) => setBookingSettings({ ...bookingSettings, prefix: e.target.value })}
                            />
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="form-label">Separator</label>
                            <input
                              type="text"
                              className="form-control"
                              value={bookingSettings.separator}
                              onChange={(e) => setBookingSettings({ ...bookingSettings, separator: e.target.value })}
                            />
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="form-label">Year Format</label>
                            <select
                              className="form-control"
                              value={bookingSettings.yearFormat}
                              onChange={(e) => setBookingSettings({ ...bookingSettings, yearFormat: e.target.value as 'YY' | 'YYYY' })}>
                              <option value="YY">YY</option>
                              <option value="YYYY">YYYY</option>
                            </select>
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="form-label">Counter Digits</label>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              className="form-control"
                              value={bookingSettings.counterDigits}
                              onChange={(e) => setBookingSettings({ ...bookingSettings, counterDigits: Number(e.target.value) })}
                            />
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="form-label">Reset Counter</label>
                            <select
                              className="form-control"
                              value={bookingSettings.resetCounter}
                              onChange={(e) =>
                                setBookingSettings({ ...bookingSettings, resetCounter: e.target.value as INumberSettings['resetCounter'] })
                              }>
                              <option value="never">Never</option>
                              <option value="monthly">Monthly</option>
                              <option value="yearly">Yearly</option>
                            </select>
                          </div>
                          <div className="col-md-4 mb-3 d-flex align-items-end">
                            <div className="form-check me-4">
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
                            <div className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                id="bookingIncludeYear"
                                checked={bookingSettings.includeYear}
                                onChange={(e) => setBookingSettings({ ...bookingSettings, includeYear: e.target.checked })}
                              />
                              <label className="form-check-label" htmlFor="bookingIncludeYear">
                                Include Year
                              </label>
                            </div>
                          </div>
                        </div>
                        <div className="text-muted mb-3">
                          Preview: <strong>{buildPreview(bookingSettings)}</strong>
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                  <Col lg={6}>
                    {/* Invoice Number Format */}
                    <Card className="mt-0 border">
                      <CardHeader>
                        <CardTitle as={'h4'}>Invoice Number Format</CardTitle>
                      </CardHeader>
                      <CardBody>
                        <div className="row">
                          <div className="col-md-6 mb-3">
                            <label className="form-label">Prefix</label>
                            <input
                              type="text"
                              className="form-control"
                              value={invoiceSettings.prefix}
                              onChange={(e) => setInvoiceSettings({ ...invoiceSettings, prefix: e.target.value })}
                            />
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="form-label">Separator</label>
                            <input
                              type="text"
                              className="form-control"
                              value={invoiceSettings.separator}
                              onChange={(e) => setInvoiceSettings({ ...invoiceSettings, separator: e.target.value })}
                            />
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="form-label">Year Format</label>
                            <select
                              className="form-control"
                              value={invoiceSettings.yearFormat}
                              onChange={(e) => setInvoiceSettings({ ...invoiceSettings, yearFormat: e.target.value as 'YY' | 'YYYY' })}>
                              <option value="YY">YY</option>
                              <option value="YYYY">YYYY</option>
                            </select>
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="form-label">Counter Digits</label>
                            <input
                              type="number"
                              min={1}
                              max={10}
                              className="form-control"
                              value={invoiceSettings.counterDigits}
                              onChange={(e) => setInvoiceSettings({ ...invoiceSettings, counterDigits: Number(e.target.value) })}
                            />
                          </div>
                          <div className="col-md-6 mb-3">
                            <label className="form-label">Reset Counter</label>
                            <select
                              className="form-control"
                              value={invoiceSettings.resetCounter}
                              onChange={(e) =>
                                setInvoiceSettings({ ...invoiceSettings, resetCounter: e.target.value as INumberSettings['resetCounter'] })
                              }>
                              <option value="never">Never</option>
                              <option value="monthly">Monthly</option>
                              <option value="yearly">Yearly</option>
                            </select>
                          </div>
                          <div className="col-md-4 mb-3 d-flex align-items-end">
                            <div className="form-check me-4">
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
                            <div className="form-check">
                              <input
                                type="checkbox"
                                className="form-check-input"
                                id="invoiceIncludeYear"
                                checked={invoiceSettings.includeYear}
                                onChange={(e) => setInvoiceSettings({ ...invoiceSettings, includeYear: e.target.checked })}
                              />
                              <label className="form-check-label" htmlFor="invoiceIncludeYear">
                                Include Year
                              </label>
                            </div>
                          </div>
                        </div>
                        <div className="text-muted mb-3">
                          Preview: <strong>{buildPreview(invoiceSettings)}</strong>
                        </div>
                      </CardBody>
                    </Card>
                  </Col>
                  <Col lg={12}>
                    {/* UPDATED: single button saves both Booking + Invoice number formats together */}
                    <Card className="mt-0">
                      <CardBody>
                        <button type="button" className="btn btn-primary w-100" disabled={isSavingNumberSettings} onClick={handleSaveNumberSettings}>
                          {isSavingNumberSettings ? 'Saving...' : 'Save Number Formats'}
                        </button>
                      </CardBody>
                    </Card>
                  </Col>
                </Row>
              </Card>
            </Col>
          </Row>
        </Col>
        <Col lg={4}>
          <form onSubmit={onSubmit} className="mt-0">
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
        </Col>
      </Row>
    </>
  )
}

export default Settings
