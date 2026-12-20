// src/components/ui/DropdownMenu.tsx
// Accessible Dropdown Menu (Radix DropdownMenu + Motion domAnimation)
// Uses .cluv-menu-* classes isolated from legacy shell .cluv-dropdown-* styles.

import { useState, type ReactNode } from 'react'
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu'
import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { DROPDOWN_MOTION } from '@/lib/motionFeatures'

export type DropdownMenuEntry =
  | {
      type?: 'item'
      id: string
      label: ReactNode
      icon?: ReactNode
      onSelect: () => void
      danger?: boolean
      disabled?: boolean
    }
  | {
      type: 'separator'
      id: string
    }
  | {
      type: 'label'
      id: string
      label: ReactNode
    }

export interface DropdownMenuProps {
  trigger: ReactNode
  items: readonly DropdownMenuEntry[]
  align?: 'start' | 'center' | 'end'
  side?: 'top' | 'right' | 'bottom' | 'left'
  sideOffset?: number
  open?: boolean
  onOpenChange?: (open: boolean) => void
  className?: string
}

export function DropdownMenu({
  trigger,
  items,
  align = 'end',
  side = 'bottom',
  sideOffset = 6,
  open: controlledOpen,
  onOpenChange,
  className = '',
}: DropdownMenuProps) {
  const [internalOpen, setInternalOpen] = useState(false)
  const isOpen = controlledOpen ?? internalOpen

  const handleOpenChange = (next: boolean) => {
    if (controlledOpen === undefined) setInternalOpen(next)
    onOpenChange?.(next)
  }

  return (
    <DropdownMenuPrimitive.Root open={isOpen} onOpenChange={handleOpenChange}>
      <DropdownMenuPrimitive.Trigger asChild>{trigger}</DropdownMenuPrimitive.Trigger>

      <AnimatePresence>
        {isOpen && (
          <DropdownMenuPrimitive.Portal forceMount>
            <DropdownMenuPrimitive.Content
              forceMount
              align={align}
              side={side}
              sideOffset={sideOffset}
              collisionPadding={12}
              asChild
            >
              <m.div
                className={`cluv-menu-content ${className}`.trim()}
                initial={DROPDOWN_MOTION.initial}
                animate={DROPDOWN_MOTION.animate}
                exit={{ ...DROPDOWN_MOTION.exit, pointerEvents: 'none' }}
              >
                {items.map((entry) => {
                  if (entry.type === 'separator') {
                    return (
                      <DropdownMenuPrimitive.Separator
                        key={entry.id}
                        className="cluv-menu-separator"
                      />
                    )
                  }
                  if (entry.type === 'label') {
                    return (
                      <DropdownMenuPrimitive.Label
                        key={entry.id}
                        className="cluv-menu-label"
                      >
                        {entry.label}
                      </DropdownMenuPrimitive.Label>
                    )
                  }
                  return (
                    <DropdownMenuPrimitive.Item
                      key={entry.id}
                      disabled={entry.disabled}
                      onSelect={entry.onSelect}
                      className={`cluv-menu-item ${entry.danger ? 'is-danger' : ''}`.trim()}
                    >
                      {entry.icon && (
                        <span className="cluv-flex cluv-items-center cluv-flex-shrink-0">
                          {entry.icon}
                        </span>
                      )}
                      <span>{entry.label}</span>
                    </DropdownMenuPrimitive.Item>
                  )
                })}
              </m.div>
            </DropdownMenuPrimitive.Content>
          </DropdownMenuPrimitive.Portal>
        )}
      </AnimatePresence>
    </DropdownMenuPrimitive.Root>
  )
}
