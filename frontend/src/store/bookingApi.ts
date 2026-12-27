import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { RootState as IRootState } from '@/store'
import Cookies from 'js-cookie'
export interface ICrockeryItem {
  name: string
  unit: string
  currentQty: number
  additionalQty: number
}

export interface IHallPayment {
  _id?: string
  receiptNo: string
  amount: number
  paymentMethod: string
  paymentDetails?: IPaymentDetails
  paidOn: string
}

export interface ICateringPayment {
  _id?: string
  receiptNo: string
  amount: number
  paymentMethod: string
  paymentDetails?: IPaymentDetails
  paidOn: string
}

export interface IPaymentDetails {
  chequeBankName?: string
  chequeNo?: string
  chequeDate?: string
  chequeBranch?: string
  upiId?: string
  upiDate?: string
  screenshotUrl?: string
}

export interface IBooking {
  _id: string
  bookingNo?: string
  bookingType?: 'Booking' | 'Parcel'
  enquiry: {
    _id: string
    customerName: string
    mobileNo: string
    alternateMobileNo: string
    email: string
    date1?: string
    date2?: string
    date3?: string
    guestCount?: number
    functionName: {
      _id: string
      functionName: string
    }
  }
  address: string
  gstNo?: string
  hsnNo?: string
  bookingDate?: string
  functionDate: string
  functionEndDate?: string | null
  functionType: {
    _id: string
    functionName: string
  }
  cateringCompany?: string | { _id: string; cateringCompanyName: string }
  hall?: {
    _id: string
    hallName: string
    hallType: string
  }
  hallType?: 'Ac' | 'Non-Ac'
  startTime?: string
  endTime?: string
  advance: number
  paymentMethod: string
  paymentDetails?: IPaymentDetails
  status: 'Confirmed' | 'Pencil' | 'Cancelled' | 'NB'

  Muhurat?: string
  guests?: number
  seatingArrangement?: string
  mealTime?: string | null
  menu?: { menuId: string | { _id: string; itemName?: string; [key: string]: any }; note?: string }[]
  sweets?: string[]
  additional?: string[]
  externalItems?: string[]
  matchedItems?: string[]
  other?: { id: string; startTime: string; endTime: string }[]
  starters?: string[]
  chatMenu?: string[]
  menuType?: 'buffet' | 'starters' | 'chatmenu' | 'customize'
  selectedBuffetId?: string | { _id: string } | null
  totalAmount?: number
  additionalAmount?: number
  specialMenuAmount?: number
  subtotalamount?: number
  gst?: number
  hallPayments?: IHallPayment[]
  hallAmountPaid?: number
  cateringPayments?: ICateringPayment[]
  cateringAmountPaid?: number
  cateringPaymentDetails?: IPaymentDetails
  grandTotal?: number
  discount?: number
  finalAmount?: number
  pendingAmount?: number
  hallAmount?: number
  hallPaymentDetails?: IPaymentDetails
  taxType?: 'Exclusive' | 'Inclusive'
  cgst?: number
  sgst?: number
  hallFinalAmount?: number
  hallAmountMethod?: string
  crockeryList?: ICrockeryItem[]
  menu_note: string
  noOfBuffets?: number
  createdAt: string
  updatedAt: string
}

export interface IDayRequirementItem {
  name: string
  qty: number
  unit: string
}

export interface IDayRequirements {
  functionDate: string
  bookingsCount: number
  crockery: IDayRequirementItem[]
  grocery: IDayRequirementItem[]
  vegetables: IDayRequirementItem[]
  dairy: IDayRequirementItem[]
}

interface IBookingResponse {
  message: string
  success: boolean
  statusCode: number
  data: IBooking | IBooking[]
}

interface ICreateBooking {
  enquiry: string
  address: string
  gstNo?: string
  hsnNo?: string
  bookingDate?: string
  functionDate: string
  functionEndDate?: string | null
  functionType: string
  cateringCompany?: string
  bookingType?: 'Booking' | 'Parcel'
  hall?: string
  hallType?: 'Ac' | 'Non-Ac'
  startTime?: string
  endTime?: string
  advance: number
  paymentDetails?: IPaymentDetails
  paymentMethod: string
  status: 'Confirmed' | 'Pencil' | 'Cancelled' | 'NB'
}

interface IUpdateMenuBooking {
  Muhurat?: string
  guests?: number
  seatingArrangement?: string
  mealTime?: string | null
  menu?: { menuId: string; note?: string }[]
  sweets?: string[]
  additional?: string[]
  externalItems?: string[]
  starters?: string[]
  chatMenu?: string[]
  menu_note: string
  menuType?: 'buffet' | 'starters' | 'chatmenu' | 'customize'
  selectedBuffetId?: string | null
  other?: { id: string; startTime: string; endTime: string }[]
}

interface IUpdatePricingBooking {
  totalAmount?: number
  additionalAmount?: number
  specialMenuAmount?: number
  subtotalamount?: number
  gst?: number
  discount?: number
  grandTotal?: number
  finalAmount?: number
  pendingAmount?: number
  hallAmount?: number
  taxType?: 'Exclusive' | 'Inclusive'
  cgst?: number
  sgst?: number
  hallAmountMethod?: string
  hallPaymentDetails?: IPaymentDetails
}

export const bookingApi = createApi({
  reducerPath: 'bookingApi',

  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
    fetchFn: (input, init) => fetch(input, { ...init, cache: 'no-store' }),
    prepareHeaders: (headers, { getState, endpoint }) => {
      const token = (getState() as IRootState)?.auth?.token || Cookies.get('token') || Cookies.get('token') || ''

      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }

      if (endpoint !== 'uploadPaymentScreenshot' && endpoint !== 'uploadHallPaymentScreenshot' && endpoint !== 'uploadCateringPaymentScreenshot') {
        headers.set('Content-Type', 'application/json')
      }
      return headers
    },
  }),

  tagTypes: ['Booking'],

  endpoints: (builder) => ({
    getAllBookings: builder.query<IBooking[], void>({
      query: () => ({
        url: '/booking',
        method: 'GET',
      }),
      transformResponse: (response: IBookingResponse): IBooking[] => {
        return Array.isArray(response.data) ? response.data : [response.data]
      },
      providesTags: ['Booking'],
    }),

    getBookingById: builder.query<IBooking, string>({
      query: (id) => ({
        url: `/booking/${id}`,
        method: 'GET',
      }),
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      providesTags: (result, error, id) => [{ type: 'Booking', id }],
    }),

    createBooking: builder.mutation<IBooking, ICreateBooking>({
      query: (data) => ({
        url: '/booking',
        method: 'POST',
        body: data,
      }),
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      invalidatesTags: ['Booking'],
    }),

    // step=basic
    updateBasicBooking: builder.mutation<IBooking, { id: string; data: Partial<ICreateBooking> }>({
      query: ({ id, data }) => ({
        url: `/booking/${id}?step=basic`,
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      invalidatesTags: ['Booking'],
    }),

    // step=menu
    updateMenuBooking: builder.mutation<IBooking, { id: string; data: IUpdateMenuBooking }>({
      query: ({ id, data }) => ({
        url: `/booking/${id}?step=menu`,
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      invalidatesTags: ['Booking'],
    }),

    // step=pricing
    updatePricingBooking: builder.mutation<IBooking, { id: string; data: IUpdatePricingBooking }>({
      query: ({ id, data }) => ({
        url: `/booking/${id}?step=pricing`,
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      invalidatesTags: ['Booking'],
    }),
    // step=crockery
    updateCrockeryBooking: builder.mutation<IBooking, { id: string; data: { crockeryList?: ICrockeryItem[]; noOfBuffets?: number } }>({
      query: ({ id, data }) => ({
        url: `/booking/${id}?step=crockery`,
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      invalidatesTags: ['Booking'],
    }),
    cancelBooking: builder.mutation<IBooking, string>({
      query: (id) => ({
        url: `/booking/${id}/cancel`,
        method: 'PATCH',
      }),
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      invalidatesTags: ['Booking'],
    }),

    deleteBooking: builder.mutation<IBooking, string>({
      query: (id) => ({
        url: `/booking/${id}`,
        method: 'DELETE',
      }),
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      invalidatesTags: ['Booking'],
    }),
    getDayRequirements: builder.query<IDayRequirements, string>({
      query: (functionDate) => ({
        url: `/booking/day-requirements?functionDate=${functionDate}`,
        method: 'GET',
      }),
      transformResponse: (response: any) => response.data,
      providesTags: ['Booking'],
    }),
    getUpcomingExternalBookings: builder.query<IBooking[], void>({
      query: () => ({
        url: '/booking/upcoming-external',
        method: 'GET',
      }),
      transformResponse: (response: any) => (Array.isArray(response.data) ? response.data : [response.data]),
      providesTags: ['Booking'],
    }),
    getRangeRequirements: builder.query<IDayRequirements, { from: string; to: string }>({
      query: ({ from, to }) => `/bookings/day-requirements?fromDate=${from}&toDate=${to}`,
    }),
    uploadPaymentScreenshot: builder.mutation<IBooking, { id: string; file: File }>({
      query: ({ id, file }) => {
        const formData = new FormData()
        formData.append('screenshot', file)
        return {
          url: `/booking/${id}/payment-screenshot`,
          method: 'PATCH',
          body: formData,
        }
      },
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      invalidatesTags: ['Booking'],
    }),
    uploadHallPaymentScreenshot: builder.mutation<IBooking, { id: string; file: File }>({
      query: ({ id, file }) => {
        const formData = new FormData()
        formData.append('screenshot', file)
        return {
          url: `/booking/${id}/hall-payment-screenshot`,
          method: 'PATCH',
          body: formData,
        }
      },
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      invalidatesTags: ['Booking'],
    }),
    addHallPayment: builder.mutation<
      { booking: IBooking; payment: IHallPayment },
      {
        id: string
        amount: number
        paymentMethod: string
        paymentDetails?: IPaymentDetails
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/booking/${id}/hall-payment`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => response.data,
      invalidatesTags: ['Booking'],
    }),
    deleteHallPayment: builder.mutation<IBooking, { id: string; paymentId: string }>({
      query: ({ id, paymentId }) => ({
        url: `/booking/${id}/hall-payment/${paymentId}`,
        method: 'DELETE',
      }),
      transformResponse: (response: any) => response.data,
      invalidatesTags: ['Booking'],
    }),
    uploadCateringPaymentScreenshot: builder.mutation<IBooking, { id: string; file: File }>({
      query: ({ id, file }) => {
        const formData = new FormData()
        formData.append('screenshot', file)
        return {
          url: `/booking/${id}/catering-payment-screenshot`,
          method: 'PATCH',
          body: formData,
        }
      },
      transformResponse: (response: IBookingResponse) => response.data as IBooking,
      invalidatesTags: ['Booking'],
    }),
    addCateringPayment: builder.mutation<
      { booking: IBooking; payment: ICateringPayment },
      {
        id: string
        amount: number
        paymentMethod: string
        paymentDetails?: IPaymentDetails
      }
    >({
      query: ({ id, ...body }) => ({
        url: `/booking/${id}/catering-payment`,
        method: 'POST',
        body,
      }),
      transformResponse: (response: any) => response.data,
      invalidatesTags: ['Booking'],
    }),
    deleteCateringPayment: builder.mutation<IBooking, { id: string; paymentId: string }>({
      query: ({ id, paymentId }) => ({
        url: `/booking/${id}/catering-payment/${paymentId}`,
        method: 'DELETE',
      }),
      transformResponse: (response: any) => response.data,
      invalidatesTags: ['Booking'],
    }),
  }),
})

export const {
  useGetRangeRequirementsQuery,
  useGetAllBookingsQuery,
  useGetBookingByIdQuery,
  useCreateBookingMutation,
  useUpdateBasicBookingMutation,
  useUpdateMenuBookingMutation,
  useUpdatePricingBookingMutation,
  useCancelBookingMutation,
  useDeleteBookingMutation,
  useGetUpcomingExternalBookingsQuery,
  useGetDayRequirementsQuery,
  useUpdateCrockeryBookingMutation,
  useUploadPaymentScreenshotMutation,
  useUploadHallPaymentScreenshotMutation,
  useAddHallPaymentMutation,
  useDeleteHallPaymentMutation,
  useUploadCateringPaymentScreenshotMutation,
  useAddCateringPaymentMutation,
  useDeleteCateringPaymentMutation,
} = bookingApi
