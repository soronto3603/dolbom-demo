// 기존 첨부 문서(data/docs) -> 파싱 + 메타 -> data/index.json
// "인제스천"은 서버가 아니라, 문서 바뀔 때만 돌리는 스크립트. (node ingest.mjs)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseToText, extractMeta } from './lib/doc.mjs'

const DIR = 'data/docs'
const out = []

for (const f of readdirSync(DIR).sort()) {
  if (f === 'sample_report.hwp') continue // hwp 파싱 테스트용 파일은 코퍼스에서 제외
  if (!/\.(md|docx|pdf|hwp|txt)$/i.test(f)) continue
  const buf = readFileSync(join(DIR, f))
  try {
    const { kind, text } = await parseToText(f, buf)
    const meta = extractMeta(text, kind)
    out.push({ id: f, filename: f, kind, ...meta, chars: text.length, text })
    const flag = meta.isCurrent ? '✅현행' : `⛔${meta.status || '?'}`
    console.log(`${flag}  ${f}  [${meta.version || '?'} · 발효 ${meta.effectiveDate || '?'} · 종료 ${meta.expiryDate || '현재'}]  ${text.length}자`)
  } catch (e) {
    console.log(`❌  ${f}  파싱실패: ${e.message}`)
  }
}

writeFileSync('data/index.json', JSON.stringify(out, null, 2))
console.log(`\n-> data/index.json 저장 (문서 ${out.length}개, 오늘=${out[0]?.today})`)
