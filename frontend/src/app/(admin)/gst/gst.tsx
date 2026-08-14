'use client'

import React, { useEffect } from 'react'
import { Card, CardBody, CardHeader, CardTitle, Col, Row } from 'react-bootstrap'
import { useForm } from 'react-hook-form'
import * as yup from 'yup'
import { yupResolver } from '@hookform/resolvers/yup'
import { useGetGstQuery, useUpdateGstMutation } from '@/store/gstApi'
import { useNotificationContext } from '@/context/useNotificationContext'

const gstSchema = yup.object({
  gst: yup.number().typeError('GST must be a number').min(0, 'GST cannot be negative').required('GST is required'),
  hallGst: yup.number().typeError('Hall GST must be a number').min(0, 'Hall GST cannot be negative').required('Hall GST is required'),
})

type GstFields = yup.InferType<typeof gstSchema>

const GstSettings = () => {
  const { data: gstData, isLoading: fetching } = useGetGstQuery()
  const [updateGst, { isLoading: saving }] = useUpdateGstMutation()
  const { showNotification } = useNotificationContext()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<GstFields>({
    resolver: yupResolver(gstSchema),
  })

  useEffect(() => {
    if (gstData) {
      reset({ gst: gstData.gst, hallGst: gstData.hallGst })
    }
  }, [gstData, reset])

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateGst({ gst: values.gst, hallGst: values.hallGst }).unwrap()
      showNotification({ message: 'GST updated successfully', variant: 'success' })
    } catch (error: any) {
      showNotification({ message: error?.data?.message || 'Failed to update GST', variant: 'danger' })
    }
  })

  return (
    <form onSubmit={onSubmit}>
      <Card className="border-0 shadow-sm">
        <CardHeader className="bg-white border-bottom">
          <CardTitle as="h4" className="mb-0">
            GST Settings
          </CardTitle>
          <small className="text-muted">Configure GST percentages for catering and hall services.</small>
        </CardHeader>

        <CardBody className="p-4">
          <Row className="g-4">
            {/* Catering GST */}
            <Col md={6}>
              <label className="form-label fw-semibold">Catering GST (%)</label>

              <div className="input-group">
                <input
                  {...register('gst')}
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  className={`form-control ${errors.gst ? 'is-invalid' : ''}`}
                  placeholder="Enter catering GST"
                  disabled={fetching || saving}
                />
                <span className="input-group-text">%</span>
              </div>

              {errors.gst && <div className="text-danger small mt-1">{errors.gst.message}</div>}
            </Col>

            {/* Hall GST */}
            <Col md={6}>
              <label className="form-label fw-semibold">Hall GST (%)</label>

              <div className="input-group">
                <input
                  {...register('hallGst')}
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  className={`form-control ${errors.hallGst ? 'is-invalid' : ''}`}
                  placeholder="Enter hall GST"
                  disabled={fetching || saving}
                />
                <span className="input-group-text">%</span>
              </div>

              {errors.hallGst && <div className="text-danger small mt-1">{errors.hallGst.message}</div>}
            </Col>
          </Row>

          {/* Submit */}
          <div className="d-flex justify-content-end mt-4 pt-3 border-top">
            <button type="submit" className="btn btn-primary px-4" disabled={saving || fetching}>
              {saving ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
                  Saving...
                </>
              ) : (
                'Save GST Settings'
              )}
            </button>
          </div>
        </CardBody>
      </Card>
    </form>
  )
}

export default GstSettings
