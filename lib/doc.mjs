// 공용 문서 파서 + 버전 메타 추출 (인제스천 스크립트 / 서버 라우트 공용)
import * as hwp from '@ohah/hwpjs'
import { getDocumentProxy, extractText } from 'unpdf'
import mammoth from 'mammoth'
import matter from 'gray-matter'

// 파일 -> 텍스트 (전 포맷 텍스트로 정규화)
export async function parseToText(name, buf) {
  const ext = (name.toLowerCase().split('.').pop() ?? '')
  if (ext === 'hwp') {
    const r = hwp.toMarkdown(buf, { image: 'blob', include_version: false })
    return { kind: 'hwp', text: typeof r === 'string' ? r : r.markdown }
  }
  if (ext === 'pdf') {
    const pdf = await getDocumentProxy(new Uint8Array(buf))
    const r = await extractText(pdf, { mergePages: true })
    return { kind: 'pdf', text: Array.isArray(r.text) ? r.text.join('\n') : r.text }
  }
  if (ext === 'docx') {
    const r = await mammoth.extractRawText({ buffer: buf })
    return { kind: 'docx', text: r.value }
  }
  if (ext === 'md' || ext === 'txt') {
    return { kind: ext, text: buf.toString('utf-8') }
  }
  throw new Error(`지원하지 않는 형식: .${ext}`)
}

const TODAY = new Date().toISOString().slice(0, 10)

// 텍스트에서 버전/발효일/상태 추출 + 날짜기반 현행 판정
export function extractMeta(text, kind) {
  let fm = {}
  if (kind === 'md') {
    try { fm = matter(text).data || {} } catch { fm = {} }
  }
  const pick = (re) => { const m = text.match(re); return m ? m[1].trim() : null }
  // YAML은 YYYY-MM-DD를 Date 객체로 파싱함 -> 문자열로 정규화
  const toDateStr = (v) => {
    if (v == null) return null
    if (v instanceof Date) return v.toISOString().slice(0, 10)
    return String(v).trim()
  }

  const version = fm.version || pick(/버전[^v]{0,8}(v\d+)/i)
  const status = (fm.status || pick(/상태[^가-힣]{0,8}(현행|보관|만료|발효예정)/) || '') + ''
  const effective = toDateStr(fm.effective_date || pick(/발효일[^\d]{0,8}(\d{4}-\d{2}-\d{2})/))
  let expiry = toDateStr(fm.expiry_date ?? pick(/효력\s*종료[^\d]{0,8}(\d{4}-\d{2}-\d{2})/))
  if (expiry === 'null' || expiry === '—' || expiry === '-' || expiry === '') expiry = null

  const isCurrent = !!effective && effective <= TODAY && (!expiry || expiry >= TODAY)

  return {
    version: version || null,
    status: status.trim() || null,
    effectiveDate: effective || null,
    expiryDate: expiry || null,
    isCurrent,
    today: TODAY,
  }
}
