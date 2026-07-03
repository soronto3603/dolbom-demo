<script setup lang="ts">
const { faqs, addFaq } = useKnowledge()
const q = ref('')
const a = ref('')

function add() {
  if (!q.value.trim() || !a.value.trim()) return
  addFaq(q.value.trim(), a.value.trim())
  q.value = ''
  a.value = ''
}
</script>

<template>
  <div class="mx-auto max-w-3xl px-8 py-10">
    <h1 class="text-2xl font-bold">FAQ 등록 <span class="text-base font-normal text-slate-400">{{ faqs.length }}개</span></h1>
    <p class="mt-1 text-sm text-slate-500">활성화된 FAQ는 챗에서 우선 답변으로 사용됩니다. (저장 안 함 · 세션 메모리)</p>

    <!-- 추가 폼 -->
    <div class="mt-6 space-y-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <input v-model="q" placeholder="질문 (예: 활동비 언제 줘요?)" class="w-full rounded-lg bg-white px-3 py-2 text-sm text-slate-800 outline-none ring-1 ring-slate-300 focus:ring-2 focus:ring-emerald-500" />
      <textarea v-model="a" rows="2" placeholder="승인된 답변" class="w-full rounded-lg bg-white px-3 py-2 text-sm text-slate-800 outline-none ring-1 ring-slate-300 focus:ring-2 focus:ring-emerald-500" />
      <button @click="add" class="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700">+ FAQ 추가</button>
    </div>

    <!-- 목록 -->
    <div class="mt-6 space-y-2">
      <div v-for="f in faqs" :key="f.id" class="flex gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <input v-model="f.enabled" type="checkbox" class="mt-1 h-4 w-4 shrink-0 accent-emerald-600" />
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium text-slate-800">Q. {{ f.question }}</p>
          <p class="mt-0.5 text-sm text-slate-500">A. {{ f.answer }}</p>
        </div>
      </div>
    </div>
  </div>
</template>
