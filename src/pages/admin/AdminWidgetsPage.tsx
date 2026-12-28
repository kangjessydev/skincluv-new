import { Badge, PageHeader } from '@/components/ui'
import { AdminBrandWidgetsPanel } from '@/components/admin/brand-widgets/AdminBrandWidgetsPanel'

export default function AdminWidgetsPage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Widget Brand"
        subtitle="Moderasi Hosted Brand Widget (/w/:brandSlug), status tayang, dan daftar SKU aktif setiap brand."
        badge={
          <Badge variant="brand" size="sm">
            B2B Brand Suite
          </Badge>
        }
      />

      <AdminBrandWidgetsPanel />
    </div>
  )
}
