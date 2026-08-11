'use client'
import { useParams } from 'next/navigation'
import { useGetBookingByIdQuery } from '@/store/bookingApi'
import HallReceipt from '../../../hallReceipt'

const ReceiptPage = () => {
  const { id, receiptNo } = useParams()
  const { data: booking, isLoading } = useGetBookingByIdQuery(id as string)

  if (isLoading || !booking) {
    return <div className="p-4">Loading...</div>
  }

  const payment = booking.hallPayments?.find((p) => p.receiptNo === receiptNo)

  if (!payment) {
    return <div className="p-4">Receipt not found</div>
  }

  return (
    <div className="container py-4">
      <HallReceipt booking={booking} payment={payment} />
    </div>
  )
}

export default ReceiptPage
