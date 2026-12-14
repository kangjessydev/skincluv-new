import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import type { AdminOverviewSectionConfig } from './adminOverviewSections'

interface AdminOverviewSectionProps {
  section: AdminOverviewSectionConfig
}

export function AdminOverviewSection({ section }: AdminOverviewSectionProps) {
  return (
    <section aria-labelledby={`admin-sec-${section.id}`}>
      <div className="admin-section-block">
        <h2 id={`admin-sec-${section.id}`} className="admin-section-title">
          {section.title}
        </h2>
        <p className="admin-section-desc">{section.description}</p>
      </div>

      <div className="admin-overview-grid">
        {section.cards.map((card) => {
          const IconComponent = card.icon
          const iconWrapClass = ['cluv-card-icon-wrap', card.iconVariantClass]
            .filter(Boolean)
            .join(' ')
          const ctaClass = ['admin-overview-card-cta', card.ctaVariantClass]
            .filter(Boolean)
            .join(' ')

          const inner = (
            <>
              <div className="admin-overview-card-body">
                <div className={iconWrapClass}>
                  <IconComponent size={20} />
                </div>
                <h3 className="admin-overview-card-title">{card.title}</h3>
                <p className="admin-overview-card-desc">{card.description}</p>
              </div>
              <div className={ctaClass}>
                {card.staticBadge ? (
                  <>
                    <CheckCircle2 size={15} />
                    <span>{card.ctaLabel}</span>
                  </>
                ) : (
                  <>
                    <span>{card.ctaLabel}</span>
                    <ArrowRight size={14} />
                  </>
                )}
              </div>
            </>
          )

          if (card.to) {
            return (
              <Link
                key={card.id}
                to={card.to}
                className="cluv-card is-interactive cluv-hover-lift admin-overview-card"
              >
                {inner}
              </Link>
            )
          }

          return (
            <div key={card.id} className="cluv-card admin-overview-card">
              {inner}
            </div>
          )
        })}
      </div>
    </section>
  )
}
