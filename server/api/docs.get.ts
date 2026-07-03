import { readFileSync } from 'node:fs'

// 기존 첨부 문서 색인(data/index.json) 반환
export default defineEventHandler(() => {
  try {
    return JSON.parse(readFileSync('data/index.json', 'utf-8'))
  } catch {
    return []
  }
})
