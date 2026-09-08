import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { RootState as IRootState } from '@/store'
import Cookies from 'js-cookie'
export interface ITerms {
  _id: string
  content: string
  userId: string
}

interface ITermsResponse {
  success: boolean
  statusCode: number
  message: string
  data: ITerms | ITerms[]
}

export const termsApi = createApi({
  reducerPath: 'termsApi',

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

  tagTypes: ['Terms'],

  endpoints: (builder) => ({
    // GET NOTES
    getTerms: builder.query<ITerms[], void>({
      query: () => ({
        url: '/terms-conditions',
        method: 'GET',
      }),

      transformResponse: (response: ITermsResponse) => {
        if (Array.isArray(response.data)) {
          return response.data
        }

        return response.data ? [response.data] : []
      },

      providesTags: ['Terms'],
    }),

    // CREATE NOTE
    createTerms: builder.mutation<
      ITerms,
      {
        content: string
      }
    >({
      query: (body) => ({
        url: '/terms-conditions',
        method: 'POST',
        body,
      }),

      transformResponse: (response: ITermsResponse) => response.data as ITerms,

      invalidatesTags: ['Terms'],
    }),

    // UPDATE NOTE
    updateTerms: builder.mutation<
      ITerms,
      {
        _id: string
        content: string
      }
    >({
      query: ({ _id, content }) => ({
        url: `/terms-conditions/${_id}`,
        method: 'PUT',
        body: {
          content,
        },
      }),

      transformResponse: (response: ITermsResponse) => response.data as ITerms,

      invalidatesTags: ['Terms'],
    }),
  }),
})

export const { useGetTermsQuery, useCreateTermsMutation, useUpdateTermsMutation } = termsApi
