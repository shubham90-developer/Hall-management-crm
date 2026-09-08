import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { RootState as IRootState } from '@/store'
import Cookies from 'js-cookie'
import { setCredentials } from './authSlice'
export interface INumberSettings {
  prefix: string
  separator: string
  includeMonth: boolean
  suffix: string
  lastSeq: number
}

interface IUpdateCompanyDetailsInput {
  companyName?: string
  companyPhone?: string
  companyEmail?: string
  companyAddress?: string
  companyGst?: string
  companyHsn?: string
  cateringGst?: string
  cateringHsn?: string
  cateringCompanyName?: string
  cateringPhone?: string
  cateringEmail?: string
  cateringAddress?: string
}

export interface IUser {
  _id: string
  companyName?: string
  companyPhone?: string
  companyEmail?: string
  companyAddress?: string
  companyGst?: string
  companyHsn?: string
  cateringGst?: string
  cateringHsn?: string
  cateringCompanyName?: string
  cateringPhone?: string
  cateringEmail?: string
  cateringAddress?: string
  username: string
  email: string
  role: string
  logo?: string
  secondaryLogo?: string
  bookingNoSettings?: INumberSettings
  invoiceNoSettings?: INumberSettings
  createdAt: string
  updatedAt: string
  // Present only for staff logins created via the Role module
  roleName?: string
  permissions?: import('./permissionModules').IPermissions
}

interface IAuthResponse {
  message: string
  success: boolean
  statusCode: number
  data: {
    user: IUser
    token: string
  }
}

interface ILoginInput {
  email: string
  password: string
}

interface IChangePasswordInput {
  username: string
  newPassword: string
}

interface IUpdateNumberSettingsInput {
  bookingNoSettings?: Partial<INumberSettings>
  invoiceNoSettings?: Partial<INumberSettings>
}

interface IUpdateNumberSettingsResponse {
  message: string
  success: boolean
  statusCode: number
  data: {
    bookingNoSettings: INumberSettings
    invoiceNoSettings: INumberSettings
  }
}

export const authApi = createApi({
  reducerPath: 'authApi',

  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,

    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as IRootState)?.auth?.token || Cookies.get('token') || Cookies.get('token') || ''

      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }

      return headers
    },
  }),

  endpoints: (builder) => ({
    login: builder.mutation<{ user: IUser; token: string }, ILoginInput>({
      query: (data) => ({
        url: '/auth/login',
        method: 'POST',
        body: data,
      }),
      transformResponse: (response: IAuthResponse) => ({
        user: response.data.user,
        token: response.data.token,
      }),
    }),

    changePassword: builder.mutation<void, IChangePasswordInput>({
      query: (data) => ({
        url: '/auth/change-password',
        method: 'PATCH',
        body: data,
      }),
    }),
    getMe: builder.query<IUser, void>({
      query: () => ({
        url: '/auth/me',
        method: 'GET',
      }),
      transformResponse: (response: { data: IUser }) => response.data,
      async onQueryStarted(_, { dispatch, queryFulfilled, getState }) {
        try {
          const { data: user } = await queryFulfilled
          const token = (getState() as IRootState)?.auth?.token || Cookies.get('token') || ''
          dispatch(setCredentials({ user, token }))
        } catch {
          // invalid/expired token — leave state as-is
        }
      },
    }),
    updateLogo: builder.mutation<IUser, FormData>({
      query: (formData) => ({
        url: '/auth/logo',
        method: 'PATCH',
        body: formData,
      }),
      transformResponse: (response: { data: IUser }) => response.data,
    }),
    updateSecondaryLogo: builder.mutation<IUser, FormData>({
      query: (formData) => ({
        url: '/auth/secondary-logo',
        method: 'PATCH',
        body: formData,
      }),
      transformResponse: (response: { data: IUser }) => response.data,
    }),
    updateNumberSettings: builder.mutation<{ bookingNoSettings: INumberSettings; invoiceNoSettings: INumberSettings }, IUpdateNumberSettingsInput>({
      query: (data) => ({
        url: '/auth/number-settings',
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: IUpdateNumberSettingsResponse) => response.data,
    }),
    updateCompanyDetails: builder.mutation<IUser, IUpdateCompanyDetailsInput>({
      query: (data) => ({
        url: '/auth/company-details',
        method: 'PATCH',
        body: data,
      }),
      transformResponse: (response: { data: IUser }) => response.data,
    }),
  }),
})

export const {
  useUpdateSecondaryLogoMutation,
  useGetMeQuery,
  useLoginMutation,
  useChangePasswordMutation,
  useUpdateLogoMutation,
  useUpdateNumberSettingsMutation,
  useUpdateCompanyDetailsMutation,
} = authApi
