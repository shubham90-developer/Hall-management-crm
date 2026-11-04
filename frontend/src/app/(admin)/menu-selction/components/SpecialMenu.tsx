import React from 'react'
import Select from 'react-select'
import { IMenuList } from '@/store/menuListApi'
import { ISweetMenu } from '@/store/sweetMenuApi'
import { IOtherMenu } from '@/store/otherMenuApi'
import { IBuffetName } from '@/store/buffetNameApi'
import { IExternalItems } from '@/store/externalItemsApi'
import { IStartersMenu } from '@/store/startersMenuApi'
import { IChatMenu } from '@/store/chatMenuApi'
import Image from 'next/image'
import { useUpdatesweetMenuMutation } from '@/store/sweetMenuApi'
import { useUpdateotherMenuMutation } from '@/store/otherMenuApi'
import { toast } from 'react-toastify'

interface Props {
  step: 'buffet' | 'sweets' | 'additional'
  selectedBuffetId: string
  buffetList?: IBuffetName[]
  menuList: IMenuList[]
  sweetMenuList: ISweetMenu[]
  otherMenuList: IOtherMenu[]
  selectedMenu: string[]
  selectedSweets: string[]
  selectedAdditional: string[]
  onMenuChange: (ids: string[]) => void
  onSweetsChange: (ids: string[]) => void
  onAdditionalChange: (ids: string[]) => void
  externalItemsList: IExternalItems[]
  selectedExternalItems: string[]
  onExternalItemsChange: (ids: string[]) => void
  activeCategory?: string
  onCategoryChange?: (category: string) => void
  onCategoriesChange?: (categories: string[]) => void
  startersMenuList?: IStartersMenu[]
  chatMenuList?: IChatMenu[]
  selectedStarters?: string[]
  selectedChatMenu?: string[]
  onStartersChange?: (ids: string[]) => void
  onChatMenuChange?: (ids: string[]) => void
  menuNotes?: Record<string, string>
  onNoteChange?: (menuId: string, note: string) => void
}

const selectStyles = {
  menu: (base: any) => ({ ...base, zIndex: 9999 }),
}

// Inline master-price editor shown on Sweet / Additional cards in the Customize tab.
// Updates the MASTER price through the existing sweet-menu / other-menu update APIs.
// The item lists are refetched automatically (invalidatesTags), so totals recalculate.
const PriceEditor = ({ item }: { item: any }) => {
  const [value, setValue] = React.useState<string>(String(item.price ?? ''))
  const [updateSweet, { isLoading: savingSweet }] = useUpdatesweetMenuMutation()
  const [updateOther, { isLoading: savingOther }] = useUpdateotherMenuMutation()

  // keep the input in sync when the list refetches with a new price
  React.useEffect(() => {
    setValue(String(item.price ?? ''))
  }, [item.price])

  const numeric = Number(value)
  const isValid = value !== '' && Number.isFinite(numeric) && numeric >= 0
  const changed = isValid && numeric !== Number(item.price)
  const saving = savingSweet || savingOther

  const save = async () => {
    if (!changed) return
    if (!window.confirm(`Update master price of "${item.itemName}" to ₹${numeric}?\nThis will affect all bookings.`)) return
    try {
      // sweet-menu API expects price as a string, other-menu API expects a number
      if (item._kind === 'sweets') {
        await updateSweet({ id: item._id, data: { price: String(numeric) } as any }).unwrap()
      } else {
        await updateOther({ id: item._id, data: { price: numeric } as any }).unwrap()
      }
      toast.success('Price updated')
    } catch (error: any) {
      toast.error(error?.data?.message || 'Could not update price')
      setValue(String(item.price ?? ''))
    }
  }

  return (
    // stopPropagation so clicking/typing here doesn't toggle the card's checkbox
    <div className="input-group input-group-sm mt-1" onClick={(e) => e.stopPropagation()}>
      <span className="input-group-text">₹</span>
      <input
        type="number"
        min={0}
        className="form-control"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.key === 'Enter') {
            e.preventDefault()
            save()
          }
        }}
      />
      {changed && (
        <button type="button" className="btn btn-success" disabled={saving} onClick={save} title="Update master price">
          {saving ? '…' : '✓'}
        </button>
      )}
    </div>
  )
}

const SpecialMenu = ({
  step,
  selectedBuffetId,
  buffetList = [],
  menuList,
  sweetMenuList,
  otherMenuList,
  selectedMenu,
  selectedSweets,
  selectedAdditional,
  onMenuChange,
  onSweetsChange,
  onAdditionalChange,
  externalItemsList,
  selectedExternalItems,
  onExternalItemsChange,
  activeCategory: activeCategoryProp,
  onCategoryChange,
  onCategoriesChange,
  startersMenuList = [],
  chatMenuList = [],
  selectedStarters = [],
  selectedChatMenu = [],
  onStartersChange,
  onChatMenuChange,
  menuNotes = {},
  onNoteChange,
}: Props) => {
  const [internalActiveCategory, setInternalActiveCategory] = React.useState<string>('')
  const activeCategory = activeCategoryProp ?? internalActiveCategory
  const setActiveCategory = onCategoryChange ?? setInternalActiveCategory

  const scrollRef = React.useRef<HTMLDivElement>(null)

  const scrollByCard = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return
    const cardWidth = 220 // matches the fixed card width used below
    scrollRef.current.scrollBy({
      left: direction === 'left' ? -cardWidth : cardWidth,
      behavior: 'smooth',
    })
  }
  React.useEffect(() => {
    const cats = Object.keys(groupedMenu)
    onCategoriesChange?.(cats)
    if (cats.length > 0 && !cats.includes(activeCategory)) {
      setActiveCategory(cats[0])
    }
  }, [selectedBuffetId, menuList, startersMenuList, chatMenuList])

  const matchesBuffet = (buffetField: any) => {
    const ids = Array.isArray(buffetField)
      ? buffetField.map((b: any) => (typeof b === 'object' ? b._id : b))
      : [typeof buffetField === 'object' ? buffetField?._id : buffetField]
    return ids.includes(selectedBuffetId)
  }

  const isStartersTab = selectedBuffetId === 'starters'
  const isChatMenuTab = selectedBuffetId === 'chatmenu'
  const isCustomizeTab = selectedBuffetId === 'customize'
  const isSpecialTab = isStartersTab || isChatMenuTab

  const filteredMenuList = selectedBuffetId === 'customize' ? menuList : menuList.filter((item) => matchesBuffet(item.buffetName))

  const specialSourceList: any[] = isStartersTab ? startersMenuList : isChatMenuTab ? chatMenuList : []

  const filteredSweetList = selectedBuffetId === 'customize' ? sweetMenuList : sweetMenuList.filter((item) => matchesBuffet(item.buffetName))

  const filteredOtherList = selectedBuffetId === 'customize' ? otherMenuList : otherMenuList.filter((item) => matchesBuffet(item.buffetName))

  // Each item is tagged with `_kind` so the row renderer knows whether to
  // route its selection to selectedMenu (single-pick-per-category) or to
  // selectedStarters/selectedChatMenu (multi-select), regardless of which
  // tab (Starters / Chat Menu / Customize) it's being shown under.
  const groupedMenu = (isSpecialTab ? specialSourceList : filteredMenuList).reduce(
    (acc: Record<string, any[]>, item) => {
      const cat = item.categoryName?.categoryName || 'Other'
      const kind = isStartersTab ? 'starters' : isChatMenuTab ? 'chatmenu' : 'menu'
      if (!acc[cat]) acc[cat] = []
      acc[cat].push({ ...item, _kind: kind })
      return acc
    },
    {} as Record<string, any[]>,
  )

  if (isCustomizeTab) {
    if (startersMenuList.length > 0) {
      groupedMenu['🥗 Starters'] = startersMenuList.map((item) => ({ ...item, _kind: 'starters' }))
    }
    if (chatMenuList.length > 0) {
      groupedMenu['🍜 Chat Menu'] = chatMenuList.map((item) => ({ ...item, _kind: 'chatmenu' }))
    }
    if (filteredSweetList.length > 0) {
      groupedMenu['🍨 Sweet Items'] = filteredSweetList.map((item) => ({ ...item, _kind: 'sweets' }))
    }
    if (filteredOtherList.length > 0) {
      groupedMenu['🍽️ Additional Items'] = filteredOtherList.map((item) => ({ ...item, _kind: 'additional' }))
    }
  }

  const toOptions = (items: IMenuList[]) => items.map((i) => ({ value: i._id, label: i.itemName }))
  const filteredExternalList =
    selectedBuffetId === 'customize'
      ? externalItemsList
      : externalItemsList.filter((item) => {
          const buffetId = typeof item.buffet === 'object' ? (item.buffet as any)._id : item.buffet
          return buffetId === selectedBuffetId
        })
  const handleMenuChange = (category: string, selected: any) => {
    const categoryItems = groupedMenu[category] || []
    const categoryIds = categoryItems.map((i) => i._id)

    const otherSelected = selectedMenu.map((id) => (typeof id === 'object' ? (id as any)._id : id)).filter((id) => !categoryIds.includes(id))

    const newIds = selected ? [selected.value] : []
    onMenuChange([...otherSelected, ...newIds])
  }
  const getSelectedForCategory = (category: string) => {
    const categoryItems = groupedMenu[category] || []
    const found = categoryItems.find((i) =>
      selectedMenu.some((id) => {
        const idStr = typeof id === 'object' ? (id as any)._id : id
        return idStr === i._id
      }),
    )

    return found ? { value: found._id, label: found.itemName } : null
  }

  // Generic per-item helpers — used so Starters/Chat Menu items behave the
  // same way (multi-select, price column) whether they're shown under their
  // own dedicated tab or as extra categories inside the Customize tab.
  const isItemChecked = (item: any) => {
    const kind = item._kind || 'menu'
    if (kind === 'starters') return selectedStarters.includes(item._id)
    if (kind === 'chatmenu') return selectedChatMenu.includes(item._id)
    if (kind === 'sweets') return selectedSweets.includes(item._id)
    if (kind === 'additional') return selectedAdditional.includes(item._id)
    return selectedMenu.some((id) => (typeof id === 'object' ? (id as any)._id : id) === item._id)
  }

  const handleItemToggle = (category: string, item: any, checked: boolean) => {
    const kind = item._kind || 'menu'
    if (kind === 'starters') {
      if (!onStartersChange) return
      if (checked) onStartersChange([...new Set([...selectedStarters, item._id])])
      else onStartersChange(selectedStarters.filter((id) => id !== item._id))
      return
    }
    if (kind === 'chatmenu') {
      if (!onChatMenuChange) return
      if (checked) onChatMenuChange([...new Set([...selectedChatMenu, item._id])])
      else onChatMenuChange(selectedChatMenu.filter((id) => id !== item._id))
      return
    }
    if (kind === 'sweets') {
      if (checked) onSweetsChange([...new Set([...selectedSweets, item._id])])
      else onSweetsChange(selectedSweets.filter((id) => id !== item._id))
      return
    }
    if (kind === 'additional') {
      if (checked) onAdditionalChange([...new Set([...selectedAdditional, item._id])])
      else onAdditionalChange(selectedAdditional.filter((id) => id !== item._id))
      return
    }
    if (isCustomizeTab) {
      const currentIds = selectedMenu.map((id) => (typeof id === 'object' ? (id as any)._id : id))
      if (checked) {
        onMenuChange([...new Set([...currentIds, item._id])])
      } else {
        onMenuChange(currentIds.filter((id) => id !== item._id))
      }
      return
    }
    handleMenuChange(category, checked ? { value: item._id } : null)
  }
  return (
    <div className="p-0 pt-0 overflow-hidden" style={{ height: 'calc(100% - 60px)' }}>
      <div className="row g-3">
        {step === 'buffet' && (
          <div className="col-12">
            {/* Category Tabs */}
            <div className="d-flex gap-2 flex-wrap mb-3">
              {Object.keys(groupedMenu).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`btn btn-sm ${activeCategory === cat ? 'btn-primary' : 'btn-outline-secondary'}`}
                  onClick={() => setActiveCategory(cat)}>
                  {cat}
                </button>
              ))}
            </div>

            {/* Items of active tab — same table style as sweet/additional below */}
            {/* Items of active tab — horizontally scrollable cards with slide buttons */}
            {activeCategory && groupedMenu[activeCategory] && (
              <div className="position-relative">
                {/* LEFT arrow */}
                <button
                  type="button"
                  className="btn btn-light border rounded-circle shadow-sm position-absolute top-50 start-0 translate-middle-y"
                  style={{ zIndex: 3, width: 36, height: 36 }}
                  onClick={() => scrollByCard('left')}>
                  ‹
                </button>

                {/* scrollable track */}
                <div
                  ref={scrollRef}
                  className="d-flex flex-nowrap gap-3 overflow-auto px-4 py-1"
                  style={{ scrollBehavior: 'smooth', scrollbarWidth: 'none' }}>
                  {groupedMenu[activeCategory].map((item) => {
                    const checked = isItemChecked(item)
                    return (
                      <div key={item._id} style={{ flex: '0 0 200px', width: 200 }}>
                        <div
                          role="button"
                          onClick={() => handleItemToggle(activeCategory, item, !checked)}
                          className={`border rounded-3 h-100 overflow-hidden position-relative ${
                            checked ? 'border-primary shadow-sm bg-primary-subtle' : 'bg-white'
                          }`}
                          style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}>
                          <div className="position-absolute top-0 end-0 m-2" style={{ zIndex: 2 }}>
                            {item._kind === 'menu' && !isCustomizeTab ? (
                              // regular buffet: only one item per category -> radio
                              <input
                                type="radio"
                                name={`buffet-category-${activeCategory}`}
                                className="form-check-input"
                                checked={checked}
                                onChange={(e) => {
                                  e.stopPropagation()
                                  handleItemToggle(activeCategory, item, true)
                                }}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  // clicking the already selected radio clears the category choice
                                  if (checked) handleItemToggle(activeCategory, item, false)
                                }}
                              />
                            ) : (
                              <input
                                type="checkbox"
                                className="form-check-input"
                                checked={checked}
                                onChange={(e) => {
                                  e.stopPropagation()
                                  handleItemToggle(activeCategory, item, e.target.checked)
                                }}
                                onClick={(e) => e.stopPropagation()}
                              />
                            )}
                          </div>
                          {item.jain && (
                            <span className="position-absolute top-0 start-0 m-2 badge bg-black" style={{ zIndex: 2 }}>
                              🕉️ Jain
                            </span>
                          )}

                          {item.menuImage || item.itemImage ? (
                            <Image
                              src={item.menuImage || item.itemImage}
                              alt={item.itemName}
                              width={200}
                              height={110}
                              style={{ width: '100%', height: 110, objectFit: 'cover' }}
                            />
                          ) : (
                            <div className="d-flex align-items-center justify-content-center bg-light text-muted" style={{ height: 110 }}>
                              No Image
                            </div>
                          )}

                          <div className="p-2">
                            <h6 className="mb-1 fw-semibold" title={item.itemName}>
                              {item.itemName}
                            </h6>

                            {item.description && (
                              <p className="text-muted small mb-1 text-truncate" title={item.description}>
                                {item.description}
                              </p>
                            )}

                            {isCustomizeTab && (item._kind === 'sweets' || item._kind === 'additional') ? (
                              <PriceEditor item={item} />
                            ) : (
                              item._kind !== 'menu' && <span className="badge bg-warning-subtle text-dark">₹{item.price}/-</span>
                            )}

                            {item._kind === 'menu' && (
                              <textarea
                                className="form-control form-control-sm mt-2"
                                rows={2}
                                placeholder="Add note"
                                value={menuNotes[item._id] || ''}
                                onClick={(e) => e.stopPropagation()}
                                onFocus={(e) => e.stopPropagation()}
                                onChange={(e) => onNoteChange?.(item._id, e.target.value)}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* RIGHT arrow */}
                <button
                  type="button"
                  className="btn btn-light border rounded-circle shadow-sm position-absolute top-50 end-0 translate-middle-y"
                  style={{ zIndex: 3, width: 36, height: 36 }}
                  onClick={() => scrollByCard('right')}>
                  ›
                </button>
              </div>
            )}
          </div>
        )}

        {/* 👇 ONLY CHANGE 1: Added this line */}
        <div className="w-100"></div>

        {/* 👇 ONLY CHANGE 2: col-md-6 → col-md-4 */}
        {step === 'sweets' && (
          <div>
            <label className="form-label">🍨 Sweet Items</label>
            <div className="table-responsive">
              <table className="table align-middle mb-0 table-hover table-centered table-bordered">
                <thead className="bg-light-subtle">
                  <tr>
                    <th style={{ width: 20 }}></th>
                    <th className="text-nowrap">Item Name</th>
                    <th className="text-nowrap">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSweetList.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <div className="form-check">
                          <input
                            type="radio"
                            name="sweetItem"
                            className="form-check-input"
                            checked={selectedSweets.includes(item._id)}
                            onChange={() => onSweetsChange([item._id])}
                          />
                          <label className="form-check-label">&nbsp;</label>
                        </div>
                      </td>
                      <td className="text-nowrap">{item.itemName}</td>
                      <td className="text-nowrap">₹{item.price}/-</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 👇 ONLY CHANGE 3: col-md-6 → col-md-4 */}
        {step === 'additional' && (
          <div>
            <label className="form-label">🍽️ Additional Items</label>
            <div className="table-responsive">
              <table className="table align-middle mb-0 table-hover table-centered table-bordered">
                <thead className="bg-light-subtle">
                  <tr>
                    <th style={{ width: 20 }}></th>
                    <th className="text-nowrap">Item Name</th>
                    <th className="text-nowrap">Price</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredOtherList.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <div className="form-check">
                          <input
                            type="radio"
                            name="additionalItem"
                            className="form-check-input"
                            checked={selectedAdditional.includes(item._id)}
                            onChange={() => onAdditionalChange([item._id])}
                          />
                          <label className="form-check-label">&nbsp;</label>
                        </div>
                      </td>
                      <td className="text-nowrap">{item.itemName}</td>
                      <td className="text-nowrap">₹{item.price}/-</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 👇 ONLY CHANGE 4: col-md-6 → col-md-4
        <div className="col-md-4 mt-3">
          <label className="form-label">📦 External Items</label>
          <div className="table-responsive">
            <table className="table align-middle mb-0 table-hover table-centered table-bordered">
              <thead className="bg-light-subtle">
                <tr>
                  <th style={{ width: 20 }}>
                    <div className="form-check">
                      <input
                        type="checkbox"
                        className="form-check-input"
                        onChange={(e) => {
                          if (e.target.checked) {
                            onExternalItemsChange([...new Set(filteredExternalList.map((s) => s._id))])
                          } else {
                            onExternalItemsChange([])
                          }
                        }}
                        checked={filteredExternalList.length > 0 && selectedExternalItems.length === filteredExternalList.length}
                      />
                    </div>
                  </th>
                  <th className="text-nowrap">Item Name</th>
                  <th className="text-nowrap">Buffet Category</th>
                </tr>
              </thead>
              <tbody>
                {filteredExternalList.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="text-center text-muted py-3">
                      No external items found
                    </td>
                  </tr>
                ) : (
                  filteredExternalList.map((item) => (
                    <tr key={item._id}>
                      <td>
                        <div className="form-check">
                          <input
                            type="checkbox"
                            className="form-check-input"
                            checked={selectedExternalItems.includes(item._id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                onExternalItemsChange([...new Set([...selectedExternalItems, item._id])])
                              } else {
                                onExternalItemsChange(selectedExternalItems.filter((id) => id !== item._id))
                              }
                            }}
                          />
                          <label className="form-check-label">&nbsp;</label>
                        </div>
                      </td>
                      <td className="text-nowrap">{item.itemName}</td>
                      <td className="text-nowrap">{typeof item.buffet === 'object' ? (item.buffet as any).buffetName : '-'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div> */}
      </div>
    </div>
  )
}

export default SpecialMenu
