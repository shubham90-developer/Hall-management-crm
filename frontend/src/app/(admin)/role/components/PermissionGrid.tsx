'use client'

import React from 'react'
import { PERMISSION_MODULES, PERMISSION_ACTIONS, IPermissions } from '@/store/permissionModules'

interface Props {
  value: IPermissions
  onChange: (next: IPermissions) => void
}

const PermissionGrid = ({ value, onChange }: Props) => {
  const toggle = (moduleKey: string, action: (typeof PERMISSION_ACTIONS)[number]) => {
    const current = value[moduleKey] || { create: false, read: false, update: false, delete: false }
    onChange({
      ...value,
      [moduleKey]: { ...current, [action]: !current[action] },
    })
  }

  const toggleAllForModule = (moduleKey: string, checked: boolean) => {
    onChange({
      ...value,
      [moduleKey]: { create: checked, read: checked, update: checked, delete: checked },
    })
  }

  const isModuleFullyChecked = (moduleKey: string) => {
    const perm = value[moduleKey]
    return !!perm && PERMISSION_ACTIONS.every((a) => perm[a])
  }

  return (
    <div className="table-responsive">
      <table className="table table-sm align-middle table-bordered mb-0">
        <thead className="bg-light-subtle">
          <tr>
            <th style={{ minWidth: 180 }}>Module</th>
            {PERMISSION_ACTIONS.map((action) => (
              <th key={action} className="text-center text-capitalize">
                {action}
              </th>
            ))}
            <th className="text-center">All</th>
          </tr>
        </thead>
        <tbody>
          {PERMISSION_MODULES.map((mod) => (
            <tr key={mod.key}>
              <td>{mod.label}</td>
              {PERMISSION_ACTIONS.map((action) => (
                <td key={action} className="text-center">
                  <input
                    type="checkbox"
                    className="form-check-input"
                    checked={!!value[mod.key]?.[action]}
                    onChange={() => toggle(mod.key, action)}
                  />
                </td>
              ))}
              <td className="text-center">
                <input
                  type="checkbox"
                  className="form-check-input"
                  checked={isModuleFullyChecked(mod.key)}
                  onChange={(e) => toggleAllForModule(mod.key, e.target.checked)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default PermissionGrid
