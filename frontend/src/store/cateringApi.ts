import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { RootState as IRootState } from '@/store'
import Cookies from 'js-cookie'
export interface ICateringInvoiceNoSettings {
  prefix: string
  separator: string
  includeMonth: boolean
  suffix: string
  lastSeq: number
}

export interface ICateringCompany {
  _id: string
  cateringCompanyName: string
  // new optional details
  phone?: string
  email?: string
  gstNo?: string
  hsnNo?: string
  address?: string
  gstPercent?: number
  gstType?: 'Regular' | 'Composition'
  invoiceNoSettings?: ICateringInvoiceNoSettings
  status: string
  isDeleted: boolean
}

interface ICateringCompanyResponse {
  success: boolean
  statusCode: number
  message: string
  data: ICateringCompany | ICateringCompany[]
}

export const cateringCompanyApi = createApi({
  reducerPath: 'cateringCompanyApi',

  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,

    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as IRootState)?.auth?.token || Cookies.get('token')

      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }

      headers.set('Content-Type', 'application/json')

      return headers
    },
  }),

  tagTypes: ['CateringCompany'],

  endpoints: (builder) => ({
    // GET ALL
    getAllCateringCompanies: builder.query<ICateringCompany[], void>({
      query: () => ({
        url: '/catering-company',
        method: 'GET',
      }),

      transformResponse: (response: ICateringCompanyResponse): ICateringCompany[] => {
        return Array.isArray(response.data) ? response.data : [response.data]
      },

      providesTags: ['CateringCompany'],
    }),

    // GET BY ID
    getCateringCompanyById: builder.query<ICateringCompany, string>({
      query: (id) => ({
        url: `/catering-company/${id}`,
        method: 'GET',
      }),

      transformResponse: (response: ICateringCompanyResponse) => response.data as ICateringCompany,

      providesTags: (result, error, id) => [{ type: 'CateringCompany', id }],
    }),

    // create api
    createCateringCompany: builder.mutation<ICateringCompany, Partial<ICateringCompany>>({
      query: (body) => ({
        url: '/catering-company',
        method: 'POST',
        body,
      }),

      transformResponse: (response: ICateringCompanyResponse) => response.data as ICateringCompany,

      invalidatesTags: ['CateringCompany'],
    }),

    // update
    updateCateringCompany: builder.mutation<ICateringCompany, { id: string; data: Partial<ICateringCompany> }>({
      query: ({ id, data }) => ({
        url: `/catering-company/${id}`,
        method: 'PUT',
        body: data,
      }),

      transformResponse: (response: ICateringCompanyResponse) => response.data as ICateringCompany,

      invalidatesTags: ['CateringCompany'],
    }),

    // delete api

    deleteCateringCompany: builder.mutation<ICateringCompany | null, string>({
      query: (id) => ({
        url: `/catering-company/${id}`,
        method: 'DELETE',
      }),

      transformResponse: (response: ICateringCompanyResponse) => (response?.data as ICateringCompany) || null,

      invalidatesTags: ['CateringCompany'],
    }),
  }),
})

export const {
  useGetAllCateringCompaniesQuery,
  useGetCateringCompanyByIdQuery,
  useCreateCateringCompanyMutation,
  useUpdateCateringCompanyMutation,
  useDeleteCateringCompanyMutation,
} = cateringCompanyApi
