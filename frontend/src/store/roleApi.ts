import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { RootState as IRootState } from '@/store'
import { IPermissions } from './permissionModules'
import Cookies from 'js-cookie'
export interface IRole {
  _id: string
  employeeName: string
  roleName: string
  email: string
  permissions: IPermissions
  status: 'active' | 'inactive'
  createdAt: string
  updatedAt: string
}

interface IRoleResponse {
  message: string
  success: boolean
  statusCode: number
  data: IRole | IRole[]
}

export interface ICreateRoleInput {
  employeeName: string
  roleName: string
  email: string
  password: string
  permissions: IPermissions
  status?: 'active' | 'inactive'
}

export type IUpdateRoleInput = Partial<Omit<ICreateRoleInput, 'password'>> & {
  id: string
  password?: string // omit to keep the existing password
}

export const roleApi = createApi({
  reducerPath: 'roleApi',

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

  tagTypes: ['Role'],

  endpoints: (builder) => ({
    getRole: builder.query<IRole[], void>({
      query: () => ({ url: '/role', method: 'GET' }),
      transformResponse: (response: IRoleResponse): IRole[] => (Array.isArray(response.data) ? response.data : response.data ? [response.data] : []),
      providesTags: ['Role'],
    }),

    getRoleById: builder.query<IRole, string>({
      query: (id) => ({ url: `/role/${id}`, method: 'GET' }),
      transformResponse: (response: IRoleResponse) => response.data as IRole,
      providesTags: (result, error, id) => [{ type: 'Role', id }],
    }),

    createRole: builder.mutation<IRole, ICreateRoleInput>({
      query: (data) => ({ url: '/role', method: 'POST', body: data }),
      transformResponse: (response: IRoleResponse) => response.data as IRole,
      invalidatesTags: ['Role'],
    }),

    updateRole: builder.mutation<IRole, IUpdateRoleInput>({
      query: ({ id, ...data }) => ({ url: `/role/${id}`, method: 'PATCH', body: data }),
      transformResponse: (response: IRoleResponse) => response.data as IRole,
      invalidatesTags: ['Role'],
    }),

    deleteRole: builder.mutation<IRole, string>({
      query: (id) => ({ url: `/role/${id}`, method: 'DELETE' }),
      transformResponse: (response: IRoleResponse) => response.data as IRole,
      invalidatesTags: ['Role'],
    }),
  }),
})

export const { useGetRoleQuery, useGetRoleByIdQuery, useCreateRoleMutation, useUpdateRoleMutation, useDeleteRoleMutation } = roleApi
