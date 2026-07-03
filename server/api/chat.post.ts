import Anthropic from '@anthropic-ai/sdk'
import OpenAI from 'openai'
import { GoogleGenAI } from '@google/genai'

// 모델 ID (필요시 여기만 수정)
const MODELS: Record<string, string> = {
  claude: 'claude-haiku-4-5',
  openai: 'gpt-5-mini',
  gemini: 'gemini-2.5-flash',
}
// $/1M tokens [input, output]
const PRICING: Record<string, [number, number]> = {
  claude: [1, 5],
  openai: [0.25, 2],
  gemini: [1.5, 9],
}

const SYSTEM = `너는 돌봄다리 시니어 일자리 상담원이다. 시니어에게 존댓말로 친절하고 간결하게 답한다.
규칙:
1. 먼저 [FAQ]에 해당하는 질문이면 그 승인된 답변을 우선 사용한다.
2. FAQ에 없으면 [문서 근거] 중 '현행·인용가능' 문서만 근거로 답한다.
3. '인용금지'(만료/보관/발효예정) 문서의 내용은 절대 답변에 사용하지 않는다.
4. 답변 끝에 근거 출처를 (출처: 문서명 버전) 형식으로 표시한다. FAQ 기반이면 (출처: FAQ).
5. 현행 근거로도 답할 수 없으면 "담당자에게 연결해 드리겠습니다."라고만 답한다. 추측하지 않는다.`

export default defineEventHandler(async (event) => {
  const { question, docs = [], faqs = [], provider = 'claude' } = await readBody(event)
  if (!question) throw createError({ statusCode: 400, statusMessage: '질문이 없습니다.' })

  const faqBlock = faqs.length
    ? faqs.map((f: any, i: number) => `${i + 1}. Q: ${f.question}\n   A: ${f.answer}`).join('\n')
    : '(등록된 FAQ 없음)'
  const docBlock = docs.length
    ? docs
        .map((d: any) => {
          const tag = d.isCurrent ? '현행·인용가능' : `${d.status || '구버전'}·인용금지`
          return `[문서: ${d.filename} · ${d.version || '?'} · ${tag}]\n${(d.text || '').slice(0, 3500)}`
        })
        .join('\n\n---\n\n')
    : '(등록된 문서 없음)'
  const content = `[FAQ]\n${faqBlock}\n\n[문서 근거]\n${docBlock}\n\n[질문]\n${question}`

  const model = MODELS[provider] ?? MODELS.claude
  let answer = ''
  let inTok = 0
  let outTok = 0

  try {
    if (provider === 'openai') {
      const openai = new OpenAI()
      const r = await openai.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content },
        ],
        max_completion_tokens: 1024,
      })
      answer = r.choices[0]?.message?.content ?? ''
      inTok = r.usage?.prompt_tokens ?? 0
      outTok = r.usage?.completion_tokens ?? 0
    } else if (provider === 'gemini') {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
      const r = await ai.models.generateContent({
        model,
        contents: content,
        config: { systemInstruction: SYSTEM },
      })
      answer = r.text ?? ''
      inTok = r.usageMetadata?.promptTokenCount ?? 0
      outTok = r.usageMetadata?.candidatesTokenCount ?? 0
    } else {
      const client = new Anthropic()
      const msg = await client.messages.create({
        model,
        max_tokens: 1024,
        system: SYSTEM,
        messages: [{ role: 'user', content }],
      })
      answer = msg.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('')
      inTok = msg.usage.input_tokens
      outTok = msg.usage.output_tokens
    }
  } catch (e: any) {
    throw createError({ statusCode: 500, statusMessage: `[${provider}] ${e.message}` })
  }

  const [pin, pout] = PRICING[provider] ?? [0, 0]
  const costUsd = (inTok * pin + outTok * pout) / 1e6

  return { answer, provider, model, inTok, outTok, costUsd }
})
