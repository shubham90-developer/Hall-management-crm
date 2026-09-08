import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { RootState as IRootState } from '@/store'
import Cookies from 'js-cookie'
export interface IDairy {
  _id: string
  dairyName: string
  status: string
  isDeleted: boolean
}

interface IDairyResponse {
  message: string
  success: boolean
  statusCode: number
  data: IDairy | IDairy[]
}

export const dairyApi = createApi({
  reducerPath: 'dairyApi',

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

  tagTypes: ['DairyList'],

  endpoints: (builder) => ({
    // Example: GET ALL
    getAllDairyList: builder.query<IDairy[], void>({
      query: () => ({
        url: '/dairy-list',
        method: 'GET',
      }),

      transformResponse: (response: IDairyResponse): IDairy[] => {
        return Array.isArray(response.data) ? response.data : [response.data]
      },
      providesTags: ['DairyList'],
    }),

    // get by id
    getDairyById: builder.query<IDairy, string>({
      query: (id) => ({
        url: `/dairy-list/${id}`,
        method: 'GET',
      }),
      transformResponse: (response: IDairyResponse) => response.data as IDairy,
      providesTags: (result, error, id) => [{ type: 'DairyList', id }],
    }),

    // create api
    createDairy: builder.mutation<IDairy, FormData>({
      query: (formData) => ({
        url: '/dairy-list',
        method: 'POST',
        body: formData,
      }),
      transformResponse: (response: IDairyResponse) => response.data as IDairy,
      invalidatesTags: ['DairyList'],
    }),

    // update api
    updateDairy: builder.mutation<IDairy, { id: string; data: FormData }>({
      query: ({ id, data }) => ({
        url: `/dairy-list/${id}`,
        method: 'PUT',
        body: data,
      }),
      transformResponse: (response: IDairyResponse) => response.data as IDairy,
      invalidatesTags: ['DairyList'],
    }),

    // delete api
    deleteDairy: builder.mutation<IDairy, string>({
      query: (id) => ({
        url: `/dairy-list/${id}`,
        method: 'DELETE',
      }),
      transformResponse: (response: IDairyResponse) => response.data as IDairy,
      invalidatesTags: ['DairyList'],
    }),
  }),
})

export const { useGetAllDairyListQuery, useGetDairyByIdQuery, useCreateDairyMutation, useUpdateDairyMutation, useDeleteDairyMutation } = dairyApi
