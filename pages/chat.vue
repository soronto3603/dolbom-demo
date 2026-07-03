<script setup lang="ts">
interface Msg {
  role: 'user' | 'assistant'
  text: string
  provider?: string
  model?: string
  inTok?: number
  outTok?: number
  costUsd?: number
}
interface Usage { calls: number; inTok: number; outTok: number; costUsd: number }

const { docs, faqs, loadDocs } = useKnowledge()
onMounted(loadDocs)

const PROVIDERS = [
  { id: 'claude', label: 'Claude', model: 'haiku-4.5' },
  { id: 'openai', label: 'OpenAI', model: 'gpt-5-mini' },
  { id: 'gemini', label: 'Gemini', model: '2.5-flash' },
]

const input = ref('')
const loading = ref(false)
const provider = useState<string>('provider', () => 'claude')
const messages = useState<Msg[]>('chatMessages', () => [])
const usage = useState<Record<string, Usage>>('usageByProvider', () => ({
  claude: { calls: 0, inTok: 0, outTok: 0, costUsd: 0 },
  openai: { calls: 0, inTok: 0, outTok: 0, costUsd: 0 },
  gemini: { calls: 0, inTok: 0, outTok: 0, costUsd: 0 },
}))

const activeDocs = computed(() => docs.value.filter((d) => d.includeInChat))
const activeFaqs = computed(() => faqs.value.filter((f) => f.enabled))

async function send() {
  const question = input.value.trim()
  if (!question || loading.value) return
  messages.value.push({ role: 'user', text: question })
  input.value = ''
  loading.value = true
  try {
    const res = await $fetch<{ answer: string; provider: string; model: string; inTok: number; outTok: number; costUsd: number }>('/api/chat', {
      method: 'POST',
      body: {
        question,
        provider: provider.value,
        docs: activeDocs.value.map((d) => ({
          filename: d.filename, version: d.version, isCurrent: d.isCurrent, status: d.status, text: d.text,
        })),
        faqs: activeFaqs.value.map((f) => ({ question: f.question, answer: f.answer })),
      },
    })
    messages.value.push({
      role: 'assistant',
      text: res.answer,
      provider: res.provider,
      model: res.model,
      inTok: res.inTok,
      outTok: res.outTok,
    })
    const u = usage.value[res.provider!]
    if (u) {
      u.calls++; u.inTok += res.inTok || 0; u.outTok += res.outTok || 0; u.costUsd += res.costUsd || 0
    }
  } catch (err: any) {
    messages.value.push({ role: 'assistant', text: '⛔ ' + (err?.statusMessage || err?.message || '오류') })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex h-screen max-w-3xl flex-col px-8 py-6">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-bold">채팅 데모</h1>
      <button v-if="messages.length" class="text-xs text-slate-400 hover:text-slate-600" @click="messages = []">대화 초기화</button>
    </div>

    <!-- provider 셀렉터 -->
    <div class="mt-3 flex gap-1 rounded-lg border border-slate-200 bg-white p-1 text-sm shadow-sm">
      <button
        v-for="p in PROVIDERS"
        :key="p.id"
        class="flex-1 rounded-md px-3 py-1.5 transition"
        :class="provider === p.id ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'"
        @click="provider = p.id"
      >
        {{ p.label }} <span class="text-[10px] opacity-70">{{ p.model }}</span>
      </button>
    </div>

    <!-- provider별 누적 사용량 -->
    <div class="mt-2 grid grid-cols-3 gap-2 text-[11px]">
      <div v-for="p in PROVIDERS" :key="p.id" class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
        <p class="font-medium text-slate-700">{{ p.label }}</p>
        <p class="text-slate-500">{{ usage[p.id].calls }}콜 · {{ ((usage[p.id].inTok + usage[p.id].outTok) / 1000).toFixed(1) }}k tok</p>
      </div>
    </div>
    <p class="mt-1 text-[10px] text-slate-400">
      근거 {{ activeDocs.length }} · FAQ {{ activeFaqs.length }} · ※ 세션 누적(잔액 아님, 잔액은 API 미지원)
    </p>

    <div class="mt-3 flex-1 space-y-3 overflow-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p v-if="!messages.length" class="pt-10 text-center text-sm text-slate-400">
        예) "활동비 언제 지급돼요?" · "근무 요일이 언제예요?" · "영양 도시락 얼마예요?"
      </p>
      <div v-for="(m, i) in messages" :key="i" class="flex flex-col" :class="m.role === 'user' ? 'items-end' : 'items-start'">
        <div
          class="max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm"
          :class="m.role === 'user' ? 'bg-emerald-600 text-white' : 'border border-slate-200 bg-slate-50 text-slate-800'"
        >{{ m.text }}</div>
        <p v-if="m.role === 'assistant' && m.model" class="mt-1 px-1 text-[10px] text-slate-400">
          {{ m.provider }} · {{ m.model }} · in {{ m.inTok }}/out {{ m.outTok }}
        </p>
      </div>
      <div v-if="loading" class="flex justify-start"><div class="animate-pulse rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-400">답변 생성 중…</div></div>
    </div>

    <form class="mt-3 flex gap-2" @submit.prevent="send">
      <input v-model="input" placeholder="질문을 입력하세요" class="flex-1 rounded-xl bg-white px-4 py-3 text-sm text-slate-800 outline-none ring-1 ring-slate-300 focus:ring-2 focus:ring-emerald-500" />
      <button type="submit" :disabled="loading" class="rounded-xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50">전송</button>
    </form>
  </div>
</template>
