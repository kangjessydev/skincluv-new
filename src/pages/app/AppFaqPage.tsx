// src/pages/app/AppFaqPage.tsx
// Pusat Bantuan & Tanya Jawab Dashboard (<= 300 baris, DB-backed pricing/quota, 0 oxlint warning).

import { useMemo, useState } from 'react'
import { CircleHelp, Mail, MessageCircle, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui'
import { useFaqPricingContext } from '@/hooks/useFaqPricingContext'
import {
  buildAppFaqItems,
  matchesFaqSearch,
  type FaqCategoryKey,
} from '@/components/faq/appFaqData'
import { FaqCard } from '@/components/faq/FaqCard'
import { FaqFilterBar } from '@/components/faq/FaqFilterBar'

export default function AppFaqPage() {
  const pricingContext = useFaqPricingContext()
  const faqItems = useMemo(() => buildAppFaqItems(pricingContext), [pricingContext])

  const [activeCategory, setActiveCategory] = useState<FaqCategoryKey>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [openIds, setOpenIds] = useState<string[]>(['pay-1'])
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false)

  const filteredFaqs = useMemo(() => {
    return faqItems.filter((item) => {
      const matchesCategory = activeCategory === 'all' || item.category === activeCategory
      return matchesCategory && matchesFaqSearch(item, searchQuery)
    })
  }, [faqItems, activeCategory, searchQuery])

  const toggleCard = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }

  const handleSearchChange = (val: string) => {
    setSearchQuery(val)
    if (val.trim().length > 1) {
      const match = faqItems.find((f) => matchesFaqSearch(f, val))
      if (match && !openIds.includes(match.id)) {
        setOpenIds((prev) => [...prev, match.id])
      }
    }
  }

  const handleSelectQuickChip = (query: string) => {
    setSearchQuery(query)
    setActiveCategory('all')
    const match = faqItems.find((f) => matchesFaqSearch(f, query))
    if (match && !openIds.includes(match.id)) {
      setOpenIds((prev) => [...prev, match.id])
    }
  }

  const handleSelectCategory = (cat: FaqCategoryKey) => {
    setActiveCategory(cat)
    setSearchQuery('')
  }

  const handleResetSearch = () => {
    setSearchQuery('')
    setActiveCategory('all')
    setOpenIds(['pay-1'])
  }

  return (
    <div className="cluv-canvas-grid cluv-animate-fade">
      <header className="cluv-hide-mobile cluv-mb-6">
        <div className="cluv-badge is-teal is-sm cluv-mb-2">
          <CircleHelp size={13} />
          <span>PUSAT BANTUAN SAHABAT</span>
        </div>
        <h1 className="cluv-title-section cluv-m-0">Bantuan &amp; Tanya Jawab</h1>
        <p className="cluv-subtitle cluv-mt-1">
          Temukan jawaban langsung seputar paket prabayar, kuota analisis AI, verifikasi Tripay, dan
          keamanan datamu.
        </p>
      </header>

      <FaqFilterBar
        faqItems={faqItems}
        activeCategory={activeCategory}
        searchQuery={searchQuery}
        isFilterSheetOpen={isFilterSheetOpen}
        onSearchChange={handleSearchChange}
        onSelectCategory={handleSelectCategory}
        onSelectQuickChip={handleSelectQuickChip}
        onOpenFilterSheet={() => setIsFilterSheetOpen(true)}
        onCloseFilterSheet={() => setIsFilterSheetOpen(false)}
      />

      {filteredFaqs.length > 0 ? (
        <div className="cluv-grid cols-2 cluv-gap-4 cluv-mb-6">
          {filteredFaqs.map((faq) => (
            <FaqCard
              key={faq.id}
              faq={faq}
              isOpen={openIds.includes(faq.id)}
              onToggle={toggleCard}
            />
          ))}
        </div>
      ) : (
        <div className="cluv-card cluv-text-center cluv-p-6 cluv-mb-6">
          <div className="cluv-card-icon-wrap is-lg is-slate cluv-mx-auto cluv-mb-3">
            <CircleHelp size={28} />
          </div>
          <h3 className="cluv-title-card cluv-m-0">Pertanyaan Tidak Ditemukan</h3>
          <p className="cluv-caption cluv-text-muted cluv-mt-1 cluv-max-w-md cluv-mx-auto">
            Tidak ada jawaban yang cocok dengan kata kunci &quot;<strong>{searchQuery}</strong>
            &quot;. Kamu bisa mereset pencarian atau menanyakannya langsung ke asisten AI kami.
          </p>

          <div className="cluv-flex-center cluv-gap-3 cluv-mt-4">
            <Button variant="outline" size="sm" onClick={handleResetSearch}>
              Reset Pencarian
            </Button>
            <Button
              variant="primary"
              size="sm"
              iconLeft={<Sparkles size={14} />}
              to={`/chatbot?q=${encodeURIComponent(searchQuery)}`}
            >
              Tanyakan ke Skinsistant AI
            </Button>
          </div>
        </div>
      )}

      <div className="cluv-card is-highlight cluv-mb-6">
        <div className="cluv-flex-responsive cluv-gap-4">
          <div className="cluv-flex-row cluv-items-start cluv-gap-3">
            <div className="cluv-card-icon-wrap is-sm is-teal cluv-flex-shrink-0 cluv-mt-0.5">
              <MessageCircle size={20} />
            </div>
            <div className="cluv-flex-col cluv-gap-1">
              <h3 className="cluv-title-card cluv-m-0">Masih punya pertanyaan yang belum terjawab?</h3>
              <p className="cluv-caption cluv-text-muted cluv-m-0">
                Skinsistant AI siap berdiskusi edukatif 24/7, atau hubungi tim bantuan kami untuk
                kendala verifikasi transaksi.
              </p>
            </div>
          </div>

          <div className="cluv-flex-row cluv-items-center cluv-gap-2.5 cluv-flex-col-mobile cluv-w-full-mobile">
            <Button
              variant="primary"
              size="sm"
              iconLeft={<Sparkles size={14} />}
              to="/chatbot"
              className="cluv-w-full-mobile"
            >
              Tanya Skinsistant AI
            </Button>
            <Button
              variant="outline"
              size="sm"
              iconLeft={<Mail size={14} />}
              href="mailto:support@skincluv.com?subject=Bantuan%20Aplikasi%20Skincluv"
              className="cluv-w-full-mobile"
            >
              Email Support
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
