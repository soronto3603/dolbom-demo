import { parseToText, extractMeta } from '~~/lib/doc.mjs'

// 신규 업로드 파일 -> 텍스트 + 버전 메타
export default defineEventHandler(async (event) => {
  const parts = await readMultipartFormData(event)
  const file = parts?.find((p) => p.name === 'file' && p.filename)
  if (!file) throw createError({ statusCode: 400, statusMessage: '파일이 없습니다.' })

  const name = file.filename as string
  const started = Date.now()
  try {
    const { kind, text } = await parseToText(name, file.data)
    const meta = extractMeta(text, kind)
    // 데모: 신규로 등록된 문서는 무조건 통과(현행)로 처리
    return {
      filename: name,
      kind,
      ...meta,
      status: meta.status || '현행',
      isCurrent: true,
      sizeKB: +(file.data.length / 1024).toFixed(1),
      chars: text.length,
      ms: Date.now() - started,
      text,
    }
  } catch (e: any) {
    throw createError({ statusCode: 500, statusMessage: e.message })
  }
})
