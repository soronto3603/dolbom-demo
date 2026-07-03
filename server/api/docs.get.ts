// 빌드 타임에 번들 포함 (Vercel 서버리스에서 파일시스템 읽기 대신 import)
import index from '~~/data/index.json'

export default defineEventHandler(() => index)
