'use client'
import { useParams } from 'next/navigation'
import { useGetBookingByIdQuery } from '@/store/bookingApi'
import CateringReceipt from '../../../cateringReceipt'

const CateringReceiptPage = () => {
  const { id, receiptNo } = useParams()
  const { data: booking, isLoading } = useGetBookingByIdQuery(id as string)

  if (isLoading || !booking) {
    return <div className="p-4">Loading...</div>
  }

  const payment = booking.cateringPayments?.find((p) => p.receiptNo === receiptNo)

  if (!payment) {
    return <div className="p-4">Receipt not found</div>
  }

  return (
    <div className="container py-4">
      <CateringReceipt booking={booking} payment={payment} />
    </div>
  )
}

export default CateringReceiptPage
