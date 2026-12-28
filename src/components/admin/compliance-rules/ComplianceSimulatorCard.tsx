import { useState } from 'react'
import { CheckCircle2, FlaskConical, Play, RotateCcw } from 'lucide-react'
import { Alert, Badge, Button, Card, Textarea } from '@/components/ui'
import {
  COMPLIANCE_CATEGORY_LABELS,
  evaluateComplianceTextForAdmin,
  type ComplianceSimulationFinding,
} from './complianceRulesService'

const SAMPLE_TEST_SCRIPT =
  'Serum ini ampuh menghilangkan jerawat dan memutihkan wajah dalam 3 hari! Order cepat via WA 081234567890, dijamin halal tanpa sertifikat.'

export function ComplianceSimulatorCard() {
  const [inputText, setInputText] = useState('')
  const [isTesting, setIsTesting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [findings, setFindings] = useState<ComplianceSimulationFinding[] | null>(null)

  const handleRunTest = async () => {
    const trimmed = inputText.trim()
    if (!trimmed || isTesting) return
    setIsTesting(true)
    setErrorMsg(null)
    try {
      const results = await evaluateComplianceTextForAdmin(trimmed)
      setFindings(results)
    } catch (err) {
      setFindings(null)
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menjalankan simulasi aturan.')
    } finally {
      setIsTesting(false)
    }
  }

  const highCount = findings ? findings.filter((f) => f.severity === 'high').length : 0
  const mediumCount = findings ? findings.filter((f) => f.severity !== 'high').length : 0

  return (
    <Card size="sm" aria-label="Mini Simulator Uji Naskah Kepatuhan">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-brand-line/70 bg-brand-soft text-brand-foreground"
          >
            <FlaskConical className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Mini Simulator Uji Naskah (Rp 0 AI)
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Uji langsung naskah terhadap aturan aktif di PostgreSQL setelah mengaktifkan atau
              mematikan aturan di bawah.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setInputText(SAMPLE_TEST_SCRIPT)
            setFindings(null)
            setErrorMsg(null)
          }}
        >
          Isi Contoh Naskah
        </Button>
      </div>

      <div className="mt-3 space-y-2.5">
        <Textarea
          rows={3}
          maxLength={5000}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          aria-label="Naskah uji kepatuhan"
          placeholder="Tempel contoh naskah LIVE atau deskripsi produk untuk menguji efek aturan aktif…"
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground tabular-nums">
            {inputText.length.toLocaleString('id-ID')} / 5.000 karakter · 100% deterministik (Rp 0
            AI)
          </span>
          <div className="flex items-center gap-2">
            {(inputText || findings !== null) && (
              <Button
                variant="outline"
                size="sm"
                disabled={isTesting}
                onClick={() => {
                  setInputText('')
                  setFindings(null)
                  setErrorMsg(null)
                }}
                iconLeft={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Reset
              </Button>
            )}
            <Button
              variant="primary"
              size="sm"
              loading={isTesting}
              disabled={isTesting || inputText.trim().length === 0}
              onClick={() => void handleRunTest()}
              iconLeft={!isTesting ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : undefined}
            >
              Uji Aturan
            </Button>
          </div>
        </div>

        {errorMsg && (
          <Alert variant="danger" compact>
            {errorMsg}
          </Alert>
        )}

        {findings !== null && (
          <div className="rounded-xl border border-border bg-muted/40 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {findings.length === 0 ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Lolos seluruh aturan aktif (0 temuan)
                </span>
              ) : (
                <span className="text-xs font-bold text-foreground tabular-nums">
                  Terdeteksi {findings.length} temuan ({highCount} Tinggi · {mediumCount} Sedang)
                </span>
              )}
              <Badge size="sm" variant={findings.length === 0 ? 'teal' : 'rose'}>
                {findings.length === 0 ? 'Aman' : `${findings.length} Peringatan`}
              </Badge>
            </div>

            {findings.length > 0 && (
              <ul className="space-y-1.5">
                {findings.map((f) => (
                  <li
                    key={`${f.rule_id}-${f.matched_snippet}`}
                    className="rounded-lg border border-border bg-card px-3 py-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <code className="rounded bg-danger-soft px-1.5 py-0.5 font-mono text-[11px] font-semibold text-destructive">
                        {f.matched_snippet}
                      </code>
                      <Badge size="sm" variant={f.severity === 'high' ? 'rose' : 'gold'}>
                        {f.severity === 'high' ? 'Tinggi' : 'Sedang'}
                      </Badge>
                      <Badge size="sm" variant="neutral">
                        {COMPLIANCE_CATEGORY_LABELS[f.category] ?? f.category}
                      </Badge>
                      <span className="text-muted-foreground">· {f.regulation_ref}</span>
                    </div>
                    <p className="mt-1 text-muted-foreground">{f.reason_id}</p>
                    <p className="mt-0.5 text-brand-foreground">Saran: {f.safe_alternative_id}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </Card>
  )
}
