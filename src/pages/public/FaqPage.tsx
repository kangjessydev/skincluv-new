import { useMemo, useState } from 'react'
import { ArrowRight, ChevronDown, CircleHelp, Mail, MessageCircle, MessageSquare, Sparkles } from 'lucide-react'
import { useAuthStore } from '@/store/authStore'
import { useFaqPricingContext } from '@/hooks/useFaqPricingContext'
import { buildSupportMailto } from '@/config/contact'
import { buildAppFaqItems, matchesFaqSearch, type FaqCategoryKey } from '@/components/faq/appFaqData'
import { buildPublicFaqData } from '@/components/faq/publicFaqData'
import { FaqCard } from '@/components/faq/FaqCard'
import { FaqFilterBar } from '@/components/faq/FaqFilterBar'
import { Badge, Button, Card, PageHeader } from '@/components/ui'
import { cn } from '@/lib/utils'

export default function FaqPage() {
  const user = useAuthStore((s) => s.user)
  const isLoggedIn = Boolean(user)
  const pricingContext = useFaqPricingContext()

  const publicCategories = useMemo(() => buildPublicFaqData(pricingContext), [pricingContext])
  const appFaqItems = useMemo(() => buildAppFaqItems(pricingContext), [pricingContext])

  const [publicOpenIds, setPublicOpenIds] = useState<Record<string, boolean>>({
    'tool-1': true,
    'pay-1': true,
  })
  const [activeCategory, setActiveCategory] = useState<FaqCategoryKey>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [appOpenIds, setAppOpenIds] = useState<string[]>(['pay-1'])
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false)

  const filteredFaqs = useMemo(
    () =>
      appFaqItems.filter((item) => {
        const matchesCategory = activeCategory === 'all' || item.category === activeCategory
        return matchesCategory && matchesFaqSearch(item, searchQuery)
      }),
    [appFaqItems, activeCategory, searchQuery]
  )

  const togglePublicItem = (id: string) => {
    setPublicOpenIds((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const toggleAppCard = (id: string) => {
    setAppOpenIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]))
  }

  const handleSearchChange = (val: string) => {
    setSearchQuery(val)
    if (val.trim().length > 1) {
      const match = appFaqItems.find((f) => matchesFaqSearch(f, val))
      if (match && !appOpenIds.includes(match.id)) {
        setAppOpenIds((prev) => [...prev, match.id])
      }
    }
  }

  const handleSelectQuickChip = (query: string) => {
    setSearchQuery(query)
    setActiveCategory('all')
    const match = appFaqItems.find((f) => matchesFaqSearch(f, query))
    if (match && !appOpenIds.includes(match.id)) {
      setAppOpenIds((prev) => [...prev, match.id])
    }
  }

  const handleResetSearch = () => {
    setSearchQuery('')
    setActiveCategory('all')
    setAppOpenIds(['pay-1'])
  }

  if (isLoggedIn) {
    return (
      <div className="mx-auto w-full max-w-5xl px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
        <PageHeader
          hideTitleOnMobile
          title="Bantuan & Tanya Jawab"
          subtitle="Temukan jawaban langsung seputar paket prabayar, kuota analisis AI, verifikasi Tripay, dan keamanan datamu."
          badge={
            <Badge variant="brand" size="sm" icon={<CircleHelp className="h-3.5 w-3.5" aria-hidden="true" />}>
              PUSAT BANTUAN SKINCLUV
            </Badge>
          }
        />

        <FaqFilterBar
          faqItems={appFaqItems}
          activeCategory={activeCategory}
          searchQuery={searchQuery}
          isFilterSheetOpen={isFilterSheetOpen}
          onSearchChange={handleSearchChange}
          onSelectCategory={(cat) => {
            setActiveCategory(cat)
            setSearchQuery('')
          }}
          onSelectQuickChip={handleSelectQuickChip}
          onOpenFilterSheet={() => setIsFilterSheetOpen(true)}
          onCloseFilterSheet={() => setIsFilterSheetOpen(false)}
        />

        {filteredFaqs.length > 0 ? (
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {filteredFaqs.map((faq) => (
              <FaqCard
                key={faq.id}
                faq={faq}
                isOpen={appOpenIds.includes(faq.id)}
                onToggle={toggleAppCard}
              />
            ))}
          </div>
        ) : (
          <Card className="mb-6 flex flex-col items-center gap-3 py-10 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
              <CircleHelp className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 className="text-base font-bold text-foreground">Pertanyaan Tidak Ditemukan</h3>
            <p className="max-w-md text-xs leading-relaxed text-muted-foreground sm:text-sm">
              Tidak ada jawaban yang cocok dengan kata kunci &quot;<strong>{searchQuery}</strong>&quot;.
              Kamu bisa mereset pencarian atau menanyakannya langsung ke asisten AI kami.
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
              <Button variant="outline" size="sm" onClick={handleResetSearch}>
                Reset Pencarian
              </Button>
              <Button
                variant="primary"
                size="sm"
                iconLeft={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                to="/contact"
              >
                Hubungi Dukungan
              </Button>
            </div>
          </Card>
        )}

        <Card variant="tinted" className="mb-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-foreground">
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground">
                  Masih punya pertanyaan yang belum terjawab?
                </h3>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Kirim pesan melalui halaman Kontak atau email dukungan resmi untuk kendala tagihan
                  Tripay, kuota paket, maupun Hosted Widget.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Button
                variant="primary"
                size="sm"
                iconLeft={<MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />}
                to="/contact"
                className="w-full sm:w-auto"
              >
                Halaman Kontak
              </Button>
              <Button
                variant="outline"
                size="sm"
                iconLeft={<Mail className="h-3.5 w-3.5" aria-hidden="true" />}
                href={buildSupportMailto('Bantuan Aplikasi Skincluv')}
                className="w-full sm:w-auto"
              >
                Email Support
              </Button>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="bg-background py-10 sm:py-14 lg:py-16">
      <section className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <header className="mx-auto mb-10 max-w-2xl space-y-3 text-center">
          <Badge variant="brand" icon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}>
            Tanya Jawab Skincluv Sintesis
          </Badge>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Pertanyaan yang Sering Diajukan
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
            Jawaban ringkas seputar cek skrip anti-AHR/BPOM, cek bentrok bahan INCI, Hosted Widget
            brand, privasi UU PDP, dan paket prabayar tanpa auto-debit.
          </p>
        </header>

        <div className="flex flex-col gap-5">
          {publicCategories.map((cat) => {
            const IconComponent = cat.icon
            return (
              <Card key={cat.category}>
                <div className="mb-4 flex items-center gap-3 border-b border-border pb-4">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-foreground">
                    <IconComponent className="h-[18px] w-[18px]" aria-hidden="true" />
                  </div>
                  <h2 className="text-base font-bold text-foreground">{cat.category}</h2>
                </div>

                <div className="divide-y divide-border">
                  {cat.items.map((item) => {
                    const isOpen = Boolean(publicOpenIds[item.id])
                    const bodyId = `public-faq-body-${item.id}`
                    return (
                      <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => togglePublicItem(item.id)}
                          aria-expanded={isOpen}
                          aria-controls={bodyId}
                          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg py-1 text-left text-sm font-bold text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <span>{item.question}</span>
                          <ChevronDown
                            className={cn(
                              'h-[18px] w-[18px] shrink-0 text-muted-foreground transition-transform duration-150',
                              isOpen && 'rotate-180'
                            )}
                            aria-hidden="true"
                          />
                        </button>
                        {isOpen && (
                          <div id={bodyId} className="pt-2 text-sm leading-relaxed text-muted-foreground">
                            {item.answer}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </Card>
            )
          })}
        </div>

        <Card variant="tinted" className="mt-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-md space-y-1">
              <h2 className="text-base font-bold text-foreground">
                Belum menemukan jawaban yang kamu cari?
              </h2>
              <p className="text-sm text-muted-foreground">
                Jangan ragu buat menyapa Customer Support kami. Kami siap mendengarkan dan membantumu.
              </p>
            </div>
            <Button
              variant="primary"
              size="md"
              to="/contact"
              iconLeft={<MessageSquare className="h-4 w-4" aria-hidden="true" />}
              iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              Hubungi Tim Dukungan
            </Button>
          </div>
        </Card>
      </section>
    </div>
  )
}
