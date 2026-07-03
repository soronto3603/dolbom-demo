<script setup lang="ts">
const links = [
  { to: '/', label: '문서 등록 (RAG)', icon: '📄' },
  { to: '/faq', label: 'FAQ 등록', icon: '💬' },
  { to: '/chat', label: '채팅 데모', icon: '🤖' },
]
</script>

<template>
  <div class="flex min-h-screen bg-slate-50 text-slate-900">
    <aside class="w-60 shrink-0 border-r border-slate-200 bg-white p-4">
      <p class="mb-8 text-xs font-semibold uppercase tracking-widest text-emerald-600">
        돌봄다리 어드민
      </p>
      <nav class="space-y-1">
        <NuxtLink
          v-for="l in links"
          :key="l.to"
          :to="l.to"
          class="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-100"
          exact-active-class="bg-emerald-50 !text-emerald-700 font-medium"
        >
          <span>{{ l.icon }}</span> {{ l.label }}
        </NuxtLink>
      </nav>
    </aside>
    <main class="flex-1 overflow-auto">
      <slot />
    </main>
  </div>
</template>
