import { useState, useEffect, useMemo, useRef } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { useChatStream } from '@/hooks/useChatStream'
import { useChatbotSession } from '@/hooks/useChatbotSession'
import { useChatImageAttachment } from '@/hooks/useChatImageAttachment'
import { useDashboardData } from '@/hooks/useDashboardData'
import { useConsumerShellSlot } from '@/components/layout/consumerShellContext'
import { resolveFaceScanChatPrefill } from '@/lib/chatbotPersistence'
import { getFeatureCreditCost, hasPaidAiQuota, isActivePremium } from '@/utils/subscriptionHelpers'
import { Toast } from '@/components/ui'
import CoinConfirmModal from '@/components/ui/CoinConfirmModal'
import FaceScanDetailModal from '@/components/scans/FaceScanDetailModal'
import IngredientScanDetailModal from '@/components/scans/IngredientScanDetailModal'
import ChatMemoryModal from '@/components/chat/ChatMemoryModal'
import ChatConfirmSheet from '@/components/chat/ChatConfirmSheet'
import ChatMessageList from '@/components/chat/ChatMessageList'
import ChatComposer from '@/components/chat/ChatComposer'
import { ChatConsentBanner, ChatTopbarActions } from '@/components/chat/ChatShellSlotElements'
import type { FaceScan, IngredientScan } from '@/types/database'
import {
  DEFAULT_PHOTO_ANALYSIS_PROMPT, buildErrorBotMessage, buildLocalMessage,
  extractBotReplyPayload, formatPhotoChatBubbleText, getTrivialGreetingReply,
} from './chatbotTypes'

export default function ChatbotPage() {
  const { sessionId } = useParams<{ sessionId?: string }>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user, profile, setProfile, coinBalance, subscription } = useAuthStore()
  const stream = useChatStream()
  const dashboard = useDashboardData()

  const currentCoins = coinBalance?.balance ?? 0
  const chatbotCost = getFeatureCreditCost('chatbot')
  const isFreeTierOutOfCredits = !hasPaidAiQuota(subscription) && currentCoins < chatbotCost
  const chat = useChatbotSession({ sessionId, userId: user?.id, profile, setProfile, navigate })

  const [inputText, setInputText] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [isComposerFocused, setIsComposerFocused] = useState(false)
  const imageAttachment = useChatImageAttachment()
  const [activeFaceModalScan, setActiveFaceModalScan] = useState<FaceScan | null>(null)
  const [activeIngredientModalScan, setActiveIngredientModalScan] = useState<IngredientScan | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const composerFileInputRef = useRef<HTMLInputElement>(null)
  const chatActionsRef = useRef(chat)
  chatActionsRef.current = chat

  useEffect(() => {
    const promptQuery = searchParams.get('q')
    if (promptQuery) setInputText((prev) => prev || promptQuery)
  }, [searchParams])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const scanId = params.get('scan_id')
    const queryPrompt = params.get('q') || params.get('initialPrompt')
    if (scanId) {
      void resolveFaceScanChatPrefill(scanId, queryPrompt).then((prefill) => {
        if (prefill) setInputText(prefill)
      })
    } else if (queryPrompt) {
      setInputText(queryPrompt)
    }
  }, [])

  useEffect(() => {
    if (chat.messages.length > 0 || isSending || Boolean(stream.streamingText)) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [chat.messages, isSending, stream.streamingText, stream.liveStages])

  const activeSession = chat.sessions.find((s) => s.id === sessionId)
  const memoryCount = chat.clinicalMemories.length
  const hasResettableMessages = Boolean(sessionId && chat.messages.length > 0)
  const showConsentBanner = Boolean(chat.showConsentBanner && user?.id)
  const shouldHideBottomNav = chat.messages.length > 0 || isSending || isComposerFocused

  const topbarRightActions = useMemo(
    () => (
      <ChatTopbarActions
        memoryCount={memoryCount}
        hasResettableMessages={hasResettableMessages}
        onOpenMemory={() => {
          void chatActionsRef.current.fetchClinicalMemories()
          chatActionsRef.current.setShowMemoryModal(true)
        }}
        onRequestReset={() => chatActionsRef.current.setPendingConfirm('reset_session')}
      />
    ),
    [memoryCount, hasResettableMessages]
  )

  const consentBanner = useMemo(
    () => showConsentBanner ? (
      <ChatConsentBanner
        onAccept={() => void chatActionsRef.current.handleSetMemoryConsent(true)}
        onSkip={() => void chatActionsRef.current.handleSetMemoryConsent(false)}
      />
    ) : null,
    [showConsentBanner]
  )

  useConsumerShellSlot({
    title: activeSession?.title || 'Skinsistant AI',
    rightActions: topbarRightActions,
    banner: consentBanner,
    isImmersive: false,
    hideMobileBottomNav: shouldHideBottomNav,
  })

  const userName = profile?.full_name?.split(' ')[0] || 'Pengguna'
  const userInitials = profile?.full_name
    ? profile.full_name.split(' ').map((n) => n[0]).join('').substring(0, 2).toUpperCase()
    : 'PE'

  const handleSendMessage = async (textToSend?: string) => {
    const activePhoto = textToSend ? null : imageAttachment.attachment
    const rawQuery = (textToSend ?? inputText).trim()
    if ((!rawQuery && !activePhoto) || isSending) return
    const query = rawQuery || DEFAULT_PHOTO_ANALYSIS_PROMPT

    const trivialReply = activePhoto ? null : getTrivialGreetingReply(query)
    if (trivialReply) {
      const activeSid = await chat.ensureActiveSessionForSend()
      if (!activeSid) return
      chat.setMessages((prev) => [
        ...prev,
        buildLocalMessage('user', query),
        buildLocalMessage('bot', trivialReply, { idPrefix: 'bot-greet' }),
      ])
      setInputText('')
      await chat.persistMessages([
        { session_id: activeSid, role: 'user', content: query },
        { session_id: activeSid, role: 'assistant', content: trivialReply },
      ])
      await chat.touchSessionActivity(activeSid, query)
      return
    }

    const hasQuota = hasPaidAiQuota(subscription)
    if (!hasQuota && currentCoins < chatbotCost) {
      chat.setMessages((prev) => [...prev, buildErrorBotMessage('INSUFFICIENT_CREDITS', chatbotCost)])
      return
    }
    let useCoinsUpfront = false
    if (!hasQuota) {
      const confirmed = await stream.askCoinConfirmation(chatbotCost, 'Konsultasi Skinsistant AI')
      if (!confirmed) return
      useCoinsUpfront = true
    }

    const activeSid = await chat.ensureActiveSessionForSend()
    if (!activeSid) return
    const bubbleText = formatPhotoChatBubbleText(query, Boolean(activePhoto))
    const localUserMsg = buildLocalMessage('user', bubbleText)
    chat.setMessages((prev) => [...prev, localUserMsg])
    setInputText('')
    if (activePhoto) imageAttachment.clearAttachment()
    setIsSending(true)

    try {
      const maxHistory = isActivePremium(subscription) ? 20 : 14
      const historyFormatted = chat.messages.slice(-maxHistory).map((m) => ({
        role: m.sender === 'user' ? ('user' as const) : ('assistant' as const),
        content: m.text,
      }))
      const result = await stream.sendChatStream({
        messages: [...historyFormatted, { role: 'user', content: query }],
        input_context: activePhoto ? { image_base64: activePhoto.base64, image_mime_type: activePhoto.mimeType } : undefined,
        session_id: activeSid,
        message_count: chat.messages.length + 1,
        use_coins: useCoinsUpfront,
      })

      if (result.kind === 'done') {
        const { replyText, metadata } = extractBotReplyPayload(result.payload)
        chat.setMessages((prev) => [...prev, buildLocalMessage('bot', replyText, { metadata })])
        await chat.persistMessages([
          { session_id: activeSid, role: 'user', content: bubbleText },
          { session_id: activeSid, role: 'assistant', content: replyText, metadata },
        ])
        await chat.touchSessionActivity(activeSid, query)
        chat.scheduleMemoryRefresh()
      } else if (result.kind === 'aborted') {
        const trimmedPartial = result.partialText.trim()
        const rows = [{ session_id: activeSid, role: 'user', content: bubbleText }]
        if (trimmedPartial) {
          const stoppedText = `${trimmedPartial}\n\n*(Respons dihentikan oleh pengguna)*`
          chat.setMessages((prev) => [...prev, buildLocalMessage('bot', stoppedText)])
          rows.push({ session_id: activeSid, role: 'assistant', content: stoppedText })
        }
        await chat.persistMessages(rows)
        await chat.touchSessionActivity(activeSid, query)
      } else if (result.kind === 'cancelled') {
        chat.setMessages((prev) => prev.filter((m) => m.id !== localUserMsg.id))
        setInputText(rawQuery)
        if (activePhoto) imageAttachment.restoreAttachment(activePhoto)
      } else {
        chat.setMessages((prev) => [...prev, buildErrorBotMessage(result.error, chatbotCost)])
      }
    } catch (err) {
      console.error('AI invoke error:', err)
      chat.setMessages((prev) => [
        ...prev,
        buildLocalMessage('bot', 'Maaf, terjadi kendala koneksi ke server AI. Credit-mu tidak berkurang. Silakan coba kirim pesan lagi.', { idPrefix: 'error' }),
      ])
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background">
      {stream.pendingCoinConfirm && (
        <CoinConfirmModal
          isOpen={true}
          coinCost={stream.pendingCoinConfirm.coinCost}
          currentBalance={currentCoins}
          featureName={stream.pendingCoinConfirm.featureName || 'Skinsistant AI Chat'}
          onConfirm={stream.confirmCoinUsage}
          onCancel={stream.cancelCoinUsage}
        />
      )}

      <ChatMemoryModal
        isOpen={chat.showMemoryModal}
        onClose={() => chat.setShowMemoryModal(false)}
        memoryConsent={chat.memoryConsent}
        onToggleMemoryConsent={(next) => void chat.handleSetMemoryConsent(next)}
        scanMasterConsent={chat.scanMasterConsent}
        scanFaceConsent={chat.scanFaceConsent}
        scanProductConsent={chat.scanProductConsent}
        onUpdateScanConsent={(m, f, p) => void chat.handleSetScanConsent(m, f, p)}
        clinicalMemories={chat.clinicalMemories}
        isLoadingMemories={chat.isLoadingMemories}
        onDeleteSingleMemory={(id) => void chat.handleDeleteSingleMemory(id)}
        onRequestClearMemories={() => chat.setPendingConfirm('clear_memories')}
      />

      <ChatConfirmSheet
        pendingConfirm={chat.pendingConfirm}
        isProcessingConfirm={chat.isProcessingConfirm}
        onCancel={chat.cancelPendingConfirm}
        onConfirm={() => void chat.confirmPendingAction()}
      />

      <ChatMessageList
        messages={chat.messages}
        isLoadingMessages={chat.isLoadingMessages}
        isSending={isSending}
        liveStages={stream.liveStages}
        streamingText={stream.streamingText}
        userName={userName}
        userInitials={userInitials}
        chatbotCost={chatbotCost}
        skinAssessment={dashboard.data?.skin_assessment}
        isLoadingSkin={dashboard.loading}
        messagesEndRef={messagesEndRef}
        onSuggestionClick={(chip) => void handleSendMessage(chip)}
        onNavigate={(path) => navigate(path)}
        onOpenFaceScan={(scan) => setActiveFaceModalScan(scan)}
        onOpenIngredientScan={(scan) => setActiveIngredientModalScan(scan)}
        onTriggerPhotoUpload={() => composerFileInputRef.current?.click()}
      />

      <ChatComposer
        inputText={inputText}
        isSending={isSending}
        isFreeTierOutOfCredits={isFreeTierOutOfCredits}
        hasBottomNavClearance={!shouldHideBottomNav}
        fileInputRef={composerFileInputRef}
        attachment={imageAttachment.attachment}
        isCompressingAttachment={imageAttachment.isCompressing}
        attachmentError={imageAttachment.error}
        onSelectImage={(file) => void imageAttachment.selectFile(file)}
        onRemoveAttachment={imageAttachment.clearAttachment}
        onInputChange={setInputText}
        onFocusChange={setIsComposerFocused}
        onSubmit={() => void handleSendMessage()}
        onStop={stream.abortStream}
        onNavigate={(path) => navigate(path)}
      />

      <FaceScanDetailModal scan={activeFaceModalScan} onClose={() => setActiveFaceModalScan(null)} />
      <IngredientScanDetailModal scan={activeIngredientModalScan} onClose={() => setActiveIngredientModalScan(null)} />
      <Toast
        isOpen={Boolean(chat.toastNotice)}
        onClose={chat.clearToastNotice}
        variant={chat.toastNotice?.variant ?? 'info'}
        message={chat.toastNotice?.message ?? ''}
      />
    </div>
  )
}
