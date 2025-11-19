'use client'

import { ReactNode, useState } from 'react'
import { cn } from '@/lib/utils/cn'

interface Tab {
  id: string
  label: string
  icon?: ReactNode
  count?: number
}

interface TabsProps {
  tabs: Tab[]
  defaultTab?: string
  onChange?: (tabId: string) => void
  children: (activeTab: string) => ReactNode
}

export default function Tabs({ tabs, defaultTab, onChange, children }: TabsProps) {
  const [activeTab, setActiveTab] = useState(defaultTab || tabs[0]?.id)

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId)
    onChange?.(tabId)
  }

  return (
    <div className="w-full">
      {/* Tab Navigation */}
      <div className="border-b border-navy-200">
        <nav className="flex gap-1" aria-label="Tabs">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id

            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={cn(
                  'relative px-6 py-3 font-semibold text-sm transition-all duration-200',
                  'focus:outline-none focus:ring-2 focus:ring-orange-500 focus:ring-offset-2 rounded-t-lg',
                  isActive
                    ? 'text-orange-500'
                    : 'text-navy-600 hover:text-navy-900 hover:bg-navy-50'
                )}
              >
                <div className="flex items-center gap-2">
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={cn(
                        'px-2 py-0.5 text-xs font-bold rounded-full',
                        isActive
                          ? 'bg-orange-100 text-orange-700'
                          : 'bg-navy-100 text-navy-600'
                      )}
                    >
                      {tab.count}
                    </span>
                  )}
                </div>

                {/* Active Indicator */}
                {isActive && (
                  <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-orange-500 rounded-t-full" />
                )}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">{children(activeTab)}</div>
    </div>
  )
}
