import { MENU_ITEMS } from '@/assets/data/menu-items'
import type { MenuItemType } from '@/types/menu'
import { IPermissions, PermissionModuleKey } from '@/store/permissionModules'

export const getMenuItems = (): MenuItemType[] => {
  return MENU_ITEMS
}

// Maps a sidebar menu item's `key` (from assets/data/menu-items.ts) to the
// permission module key it should be gated by. Menu keys with no entry here
// (dashboard, calendar, section titles, settings, etc.) are always shown.
const MENU_KEY_TO_MODULE: Partial<Record<string, PermissionModuleKey>> = {
  enquiry: 'enquiry',
  mynote: 'termsConditions',
  'function-name': 'functionType',
  'hall-type': 'hallType',
  'buffet-name': 'buffetName',
  'menu-category': 'menuCategory',
  'menu-list': 'menuList',
  'sweet-menu': 'sweetMenu',
  'other-menu': 'otherMenu',
  'startes-menu': 'startersMenu',
  'chat-menu': 'chatMenu',
  'crockery-list': 'crockeryList',
  'grocery-list': 'grosaryList',
  'vegetables-list': 'vegitablesList',
  'dairy-list': 'dairyList',
  'other-list': 'otherList',
  GST: 'gst',
  Invoices: 'invoice',
  role: 'role',
}

// ← added: admin sees everything; a staff login only sees items it has at
// least "read" access to. Section titles (isTitle) are kept only if at
// least one of their children remains visible.
export const filterMenuByPermission = (items: MenuItemType[], isAdmin: boolean, permissions: IPermissions | undefined): MenuItemType[] => {
  if (isAdmin) return items

  const canRead = (menuKey: string): boolean => {
    const moduleKey = MENU_KEY_TO_MODULE[menuKey]
    if (!moduleKey) return true // ungated items (dashboard, calendar, settings, titles)
    return Boolean(permissions?.[moduleKey]?.read)
  }

  const walk = (list: MenuItemType[]): MenuItemType[] => {
    return list.reduce<MenuItemType[]>((acc, item) => {
      if (item.children && item.children.length > 0) {
        const children = walk(item.children)
        if (item.isTitle || children.length > 0) {
          acc.push({ ...item, children })
        }
        return acc
      }

      if (item.isTitle) {
        // Titles with no children are kept; caller trims empty sections below.
        acc.push(item)
        return acc
      }

      if (canRead(item.key)) {
        acc.push(item)
      }
      return acc
    }, [])
  }

  const walked = walk(items)

  // Drop a section title if every item under it (until the next title) was filtered out.
  const result: MenuItemType[] = []
  for (let i = 0; i < walked.length; i++) {
    const item = walked[i]
    if (item.isTitle) {
      const next = walked[i + 1]
      if (!next || next.isTitle) continue // empty section, skip the title
    }
    result.push(item)
  }

  return result
}

export const findAllParent = (menuItems: MenuItemType[], menuItem: MenuItemType): string[] => {
  let parents: string[] = []
  const parent = findMenuItem(menuItems, menuItem.parentKey)
  if (parent) {
    parents.push(parent.key)
    if (parent.parentKey) {
      parents = [...parents, ...findAllParent(menuItems, parent)]
    }
  }
  return parents
}

export const getMenuItemFromURL = (items: MenuItemType | MenuItemType[], url: string): MenuItemType | undefined => {
  if (items instanceof Array) {
    for (const item of items) {
      const foundItem = getMenuItemFromURL(item, url)
      if (foundItem) {
        return foundItem
      }
    }
  } else {
    if (items.url == url) return items
    if (items.children != null) {
      for (const item of items.children) {
        if (item.url == url) return item
      }
    }
  }
}

export const findMenuItem = (menuItems: MenuItemType[] | undefined, menuItemKey: MenuItemType['key'] | undefined): MenuItemType | null => {
  if (menuItems && menuItemKey) {
    for (const item of menuItems) {
      if (item.key === menuItemKey) {
        return item
      }
      const found = findMenuItem(item.children, menuItemKey)
      if (found) return found
    }
  }
  return null
}
