<script setup lang="ts">
const { docs, loadDocs, addDoc } = useKnowledge()
const uploading = ref(false)
const error = ref('')
const selectedId = useState<string | null>('selectedDoc', () => null)

onMounted(async () => {
  await loadDocs()
  if (!selectedId.value && docs.value.length) selectedId.value = docs.value[0].id
})

const selected = computed(() => docs.value.find((d) => d.id === selectedId.value) || null)

async function onFile(e: Event) {
  const input = e.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  uploading.value = true
  error.value = ''
  try {
    const fd = new FormData()
    fd.append('file', file)
    const parsed = await $fetch('/api/parse', { method: 'POST', body: fd })
    addDoc(parsed)
    selectedId.value = docs.value[0].id
  } catch (err: any) {
    error.value = err?.statusMessage || err?.message || '파싱 실패'
  } finally {
    uploading.value = false
    input.value = ''
  }
}

function badge(d: DocItem) {
  if (d.isCurrent) return { t: '현행 · 인용', c: 'bg-emerald-100 text-emerald-700' }
  return { t: (d.status ?? '구버전') + ' · 차단', c: 'bg-red-100 text-red-600' }
}
</script>

<template>
  <div class="flex h-screen">
    <!-- 좌: 문서 목록 -->
    <div class="flex w-[380px] shrink-0 flex-col border-r border-slate-200 bg-white">
      <div class="border-b border-slate-200 p-5">
        <h1 class="text-lg font-bold">문서 등록 <span class="text-sm font-normal text-slate-400">RAG</span></h1>
        <label class="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs transition hover:border-emerald-500 hover:bg-emerald-50/50">
          <span>➕ 신규 등록</span>
          <span class="text-slate-400">pdf·hwp·docx·md</span>
          <input type="file" accept=".pdf,.hwp,.docx,.md,.txt" class="hidden" @change="onFile" />
        </label>
        <p v-if="uploading" class="mt-2 animate-pulse text-xs text-emerald-600">파싱 중…</p>
        <p v-if="error" class="mt-2 rounded bg-red-50 px-2 py-1 text-xs text-red-600">⛔ {{ error }}</p>
      </div>

      <div class="flex-1 overflow-auto p-3">
        <button
          v-for="d in docs"
          :key="d.id"
          class="mb-1.5 flex w-full items-center gap-2 rounded-lg border px-3 py-2.5 text-left transition"
          :class="selectedId === d.id ? 'border-emerald-400 bg-emerald-50' : 'border-slate-200 bg-white hover:bg-slate-50'"
          @click="selectedId = d.id"
        >
          <input v-model="d.includeInChat" type="checkbox" class="h-4 w-4 shrink-0 accent-emerald-600" @click.stop />
          <div class="min-w-0 flex-1">
            <p class="truncate text-xs text-slate-800">
              {{ d.filename }}
              <span v-if="d.source === 'new'" class="ml-1 rounded bg-emerald-100 px-1 text-[9px] text-emerald-700">NEW</span>
            </p>
            <p class="text-[10px] text-slate-400">{{ d.kind }} · {{ d.version || '?' }}</p>
          </div>
          <span class="shrink-0 rounded-full px-2 py-0.5 text-[10px]" :class="badge(d).c">{{ badge(d).t }}</span>
        </button>
        <p v-if="!docs.length" class="py-8 text-center text-xs text-slate-400">불러오는 중…</p>
      </div>
    </div>

    <!-- 우: 파싱 결과 -->
    <div class="flex flex-1 flex-col bg-slate-50">
      <template v-if="selected">
        <div class="border-b border-slate-200 bg-white p-5">
          <div class="flex items-center gap-2">
            <h2 class="truncate font-medium">{{ selected.filename }}</h2>
            <span class="shrink-0 rounded-full px-2 py-0.5 text-[11px]" :class="badge(selected).c">{{ badge(selected).t }}</span>
          </div>
          <div class="mt-2 flex flex-wrap gap-1.5 text-[11px]">
            <span class="rounded bg-emerald-100 px-2 py-0.5 uppercase text-emerald-700">{{ selected.kind }}</span>
            <span class="rounded bg-slate-100 px-2 py-0.5 text-slate-600">{{ selected.version || '?' }}</span>
            <span class="rounded bg-slate-100 px-2 py-0.5 text-slate-600">발효 {{ selected.effectiveDate || '?' }}</span>
            <span class="rounded bg-slate-100 px-2 py-0.5 text-slate-600">종료 {{ selected.expiryDate || '현재' }}</span>
            <span class="rounded px-2 py-0.5" :class="selected.text?.length ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-600'">
              {{ selected.text?.length ? `✅ 파싱 성공 · ${selected.chars?.toLocaleString()}자` : '⛔ 텍스트 없음' }}
            </span>
          </div>
        </div>
        <pre class="flex-1 overflow-auto whitespace-pre-wrap p-5 text-[13px] leading-relaxed text-slate-700">{{ selected.text }}</pre>
      </template>
      <div v-else class="flex flex-1 items-center justify-center text-sm text-slate-400">
        ← 문서를 선택하면 파싱된 텍스트가 표시됩니다
      </div>
    </div>
  </div>
</template>
