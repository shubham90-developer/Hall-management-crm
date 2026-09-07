import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { RootState as IRootState } from '@/store'
import Cookies from 'js-cookie'
export interface IModulePermission {
  create: boolean
  read: boolean
  update: boolean
  delete: boolean
}

export interface IPermissions {
  bookings: IModulePermission
  invoices: IModulePermission
  enquiry: IModulePermission
  menuCategory: IModulePermission
  menuList: IModulePermission
  gst: IModulePermission
  users: IModulePermission
}

export interface IRole {
  _id: string
  roleName: string
  permissions: IPermissions
  isDeleted: boolean
}

interface IRoleResponse {
  message: string
  success: boolean
  statusCode: number
  data: IRole | IRole[]
}

export const roleApi = createApi({
  reducerPath: 'roleApi',
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = (getState() as IRootState)?.auth?.token || Cookies.get('token') || ''
      if (token) {
        headers.set('Authorization', `Bearer ${token}`)
      }
      headers.set('Content-Type', 'application/json')
      return headers
    },
  }),
  tagTypes: ['Role'],
  endpoints: (builder) => ({
    getAllRoles: builder.query<IRole[], void>({
      query: () => ({
        url: '/role',
        method: 'GET',
      }),
      transformResponse: (response: IRoleResponse) => {
        return Array.isArray(response.data) ? response.data : [response.data]
      },
      providesTags: ['Role'],
    }),

    getRoleById: builder.query<IRole, string>({
      query: (id) => ({
        url: `/role/${id}`,
        method: 'GET',
      }),
      transformResponse: (response: IRoleResponse) => response.data as IRole,
      providesTags: (result, error, id) => [{ type: 'Role', id }],
    }),

    createRole: builder.mutation<IRole, { roleName: string; permissions: IPermissions }>({
      query: (data) => ({
        url: '/role',
        method: 'POST',
        body: data,
      }),
      transformResponse: (response: IRoleResponse) => response.data as IRole,
      invalidatesTags: ['Role'],
    }),

    updateRole: builder.mutation<IRole, { id: string; data: { roleName: string; permissions: IPermissions } }>({
      query: ({ id, data }) => ({
        url: `/role/${id}`,
        method: 'PUT',
        body: data,
      }),
      transformResponse: (response: IRoleResponse) => response.data as IRole,
      invalidatesTags: ['Role'],
    }),

    deleteRole: builder.mutation<IRole, string>({
      query: (id) => ({
        url: `/role/${id}`,
        method: 'DELETE',
      }),
      transformResponse: (response: IRoleResponse) => response.data as IRole,
      invalidatesTags: ['Role'],
    }),
  }),
})

export const { useGetAllRolesQuery, useGetRoleByIdQuery, useCreateRoleMutation, useUpdateRoleMutation, useDeleteRoleMutation } = roleApi
