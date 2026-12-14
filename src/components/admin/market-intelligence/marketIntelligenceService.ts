import { supabase } from '@/lib/supabase'
import { sanitizeAdminError } from '@/utils/adminPermissions'
import {
  parseCorrelations,
  parseIntelligenceData,
  type CorrelationItem,
  type IntelligenceData,
} from './types'

export async function fetchMarketIntelligenceStats(): Promise<IntelligenceData> {
  const { data, error } = await supabase.rpc('get_market_intelligence_stats')
  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengambil statistik intelijen pasar.'))
  }
  return parseIntelligenceData(data)
}

export async function fetchMarketCorrelations(concern: string): Promise<CorrelationItem[]> {
  const { data, error } = await supabase.rpc(
    'get_market_correlations',
    concern === 'all' ? undefined : { p_concern: concern }
  )
  if (error) {
    throw new Error(sanitizeAdminError(error, 'Gagal mengambil matriks korelasi pasar.'))
  }
  return parseCorrelations(data)
}
