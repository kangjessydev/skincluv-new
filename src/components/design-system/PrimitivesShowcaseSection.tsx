// src/components/design-system/PrimitivesShowcaseSection.tsx
// Dev-only Preview-First Showcase untuk Primitif & Motion Fase A (ADR 003)

import { useState } from 'react'
import { MoreHorizontal, Pencil, Trash2, Sparkles, Search, ShieldCheck } from 'lucide-react'
import {
  Badge,
  BottomSheet,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  DropdownMenu,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  Textarea,
  Toast,
  type DataTableColumn,
  type DropdownMenuEntry,
  type SortDirection,
} from '@/components/ui'

interface SampleRow {
  id: string
  label: string
  category: string
  credits: number
  status: 'aktif' | 'draf'
}

const SAMPLE_ROWS: readonly SampleRow[] = [
  { id: 'r1', label: 'AI Skin Assessment', category: 'Observasi Visual', credits: 5, status: 'aktif' },
  { id: 'r2', label: 'Analisis Komposisi', category: 'Bahan Aktif', credits: 3, status: 'aktif' },
  { id: 'r3', label: 'Skinsistant AI', category: 'Asisten Edukasi', credits: 1, status: 'draf' },
]

export function PrimitivesShowcaseSection() {
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [toastOpen, setToastOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'form' | 'table'>('overview')
  const [sortBy, setSortBy] = useState<string>('label')
  const [sortDir, setSortDir] = useState<SortDirection>('asc')
  const [note, setNote] = useState('')
  const [topic, setTopic] = useState('skincare')

  const sortedRows = [...SAMPLE_ROWS].sort((a, b) => {
    const dir = sortDir === 'asc' ? 1 : -1
    if (sortBy === 'credits') return (a.credits - b.credits) * dir
    return a.label.localeCompare(b.label) * dir
  })

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
      return
    }
    setSortBy(key)
    setSortDir('asc')
  }

  const columns: readonly DataTableColumn<SampleRow>[] = [
    { key: 'label', header: 'Fitur', sortable: true, render: (row) => <strong>{row.label}</strong> },
    { key: 'category', header: 'Kategori', render: (row) => row.category },
    { key: 'credits', header: 'AI Credits', align: 'right', numeric: true, sortable: true, render: (row) => row.credits },
    {
      key: 'status',
      header: 'Status',
      render: (row) => (
        <Badge variant={row.status === 'aktif' ? 'teal' : 'slate'} size="sm">
          {row.status === 'aktif' ? 'Aktif' : 'Draf'}
        </Badge>
      ),
    },
  ]

  const menuItems: readonly DropdownMenuEntry[] = [
    { type: 'label', id: 'lbl', label: 'Aksi Cepat' },
    { id: 'edit', label: 'Ubah Ringkasan', icon: <Pencil size={15} aria-hidden="true" />, onSelect: () => setModalOpen(true) },
    { id: 'sheet', label: 'Buka Panel Bawah', icon: <Sparkles size={15} aria-hidden="true" />, onSelect: () => setSheetOpen(true) },
    { type: 'separator', id: 'sep' },
    { id: 'delete', label: 'Hapus Item', icon: <Trash2 size={15} aria-hidden="true" />, danger: true, onSelect: () => setConfirmOpen(true) },
  ]

  return (
    <div className="cluv-showcase-stack">
      <PageHeader
        title="Primitif & Motion (Fase A)"
        subtitle="Pratinjau langsung komponen Radix + Motion domAnimation GPU-only dan token Cluv murni."
        badge={<Badge variant="teal" size="sm">ADR 003</Badge>}
        actions={
          <DropdownMenu
            items={menuItems}
            trigger={
              <Button variant="outline" size="sm" iconRight={<MoreHorizontal size={16} aria-hidden="true" />}>
                Menu Aksi
              </Button>
            }
          />
        }
      />

      <Tabs
        ariaLabel="Demo primitif Fase A"
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          {
            value: 'overview',
            label: 'Overlay & Atom',
            count: 5,
            content: (
              <div className="cluv-showcase-stack">
                <Card variant="default" size="md">
                  <div className="cluv-showcase-row">
                    <Button variant="primary" size="sm" onClick={() => setModalOpen(true)}>
                      Buka Modal
                    </Button>
                    <Button variant="danger-outline" size="sm" onClick={() => setConfirmOpen(true)}>
                      Buka ConfirmDialog
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setSheetOpen(true)}>
                      Buka BottomSheet
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setToastOpen(true)}>
                      Tampilkan Toast
                    </Button>
                  </div>
                </Card>

                <div className="cluv-showcase-grid">
                  <Card variant="default" size="sm" hoverable>
                    <h3 className="cluv-showcase-card-title">Card Default</h3>
                    <p className="cluv-showcase-card-desc">Migrasi dari legacy ke .cluv-card murni.</p>
                  </Card>
                  <Card variant="tinted" size="sm">
                    <h3 className="cluv-showcase-card-title">Card Tinted</h3>
                    <p className="cluv-showcase-card-desc">Permukaan sorotan memakai token teal lembut.</p>
                  </Card>
                  <Card variant="flat" size="sm">
                    <h3 className="cluv-showcase-card-title">Card Flat</h3>
                    <p className="cluv-showcase-card-desc">Tanpa elevasi untuk daftar sekunder padat.</p>
                  </Card>
                </div>
              </div>
            ),
          },
          {
            value: 'form',
            label: 'Form Inputs',
            content: (
              <Card variant="default" size="md">
                <div className="cluv-showcase-stack">
                  <Field id="sc-search" label="Pencarian Bahan" required hint="Gunakan nama INCI umum.">
                    <Input id="sc-search" placeholder="Cari Niacinamide…" leadingIcon={<Search size={16} />} />
                  </Field>
                  <Field id="sc-topic" label="Topik Edukasi">
                    <Select
                      id="sc-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      options={[
                        { value: 'skincare', label: 'Perawatan Harian' },
                        { value: 'ingredients', label: 'Analisis Komposisi' },
                      ]}
                    />
                  </Field>
                  <Field id="sc-note" label="Catatan Singkat" error={note.length > 120 ? 'Maksimal 120 karakter.' : undefined}>
                    <Textarea
                      id="sc-note"
                      value={note}
                      invalid={note.length > 120}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="Tulis observasi ringan…"
                    />
                  </Field>
                </div>
              </Card>
            ),
          },
          {
            value: 'table',
            label: 'DataTable',
            count: SAMPLE_ROWS.length,
            content: (
              <DataTable
                caption="Contoh daftar fitur Fase A"
                columns={columns}
                data={sortedRows}
                rowKey={(row) => row.id}
                sortBy={sortBy}
                sortDirection={sortDir}
                onSort={handleSort}
                mobileCardRender={(row) => (
                  <div className="cluv-showcase-mobile-card">
                    <div className="cluv-showcase-mobile-row">
                      <strong>{row.label}</strong>
                      <Badge variant={row.status === 'aktif' ? 'teal' : 'slate'} size="sm">
                        {row.status === 'aktif' ? 'Aktif' : 'Draf'}
                      </Badge>
                    </div>
                    <div className="cluv-showcase-mobile-row">
                      <span className="cluv-showcase-card-desc">{row.category}</span>
                      <span className="cluv-showcase-num">{row.credits} Credits</span>
                    </div>
                  </div>
                )}
              />
            ),
          },
        ]}
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Contoh Modal Dialog"
        description="Animasi masuk/keluar GPU-only dengan focus trap Radix dan dukungan Back stack."
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setModalOpen(false)}>Batal</Button>
            <Button variant="primary" size="sm" onClick={() => setModalOpen(false)}>Selesai</Button>
          </>
        }
      >
        <p className="cluv-showcase-card-desc">
          Gunakan satu tombol tutup × berukuran minimal 44×44px, tap backdrop, tombol Escape, atau tombol Back perangkat.
        </p>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false)
          setToastOpen(true)
        }}
        variant="danger"
        title="Hapus Item Contoh?"
        description="Tindakan ini hanya simulasi pada halaman Design System dev-only."
        confirmTextMatch="HAPUS"
        confirmLabel="Ya, Hapus"
      />

      <BottomSheet
        isOpen={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="BottomSheet 3-Zona"
        subtitle="Header tetap, isi scroll contain, footer aman safe-area."
        footer={
          <Button variant="primary" size="sm" iconLeft={<ShieldCheck size={16} aria-hidden="true" />} onClick={() => setSheetOpen(false)}>
            Mengerti
          </Button>
        }
      >
        <p className="cluv-showcase-card-desc">
          Kelas .cluv-sheet-overlay dan .cluv-sheet-panel tetap dipertahankan demi kompatibilitas penuh guard workspace chat.
        </p>
      </BottomSheet>

      <Toast
        isOpen={toastOpen}
        onClose={() => setToastOpen(false)}
        variant="success"
        title="Aksi Berhasil"
        message="Animasi masuk dan keluar Toast berjalan mulus melalui Motion domAnimation."
      />
    </div>
  )
}
