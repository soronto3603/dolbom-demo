// 빌드 타임에 번들 포함 (Vercel 서버리스에서 파일시스템 읽기 대신 import)
import index from '~~/data/index.json'

// index.json 의 isCurrent 는 빌드 시점에 고정된 값이라, 시간이 지나면
// 실제 발효일/종료일과 어긋난다. 요청 시점의 오늘 날짜로 다시 판정해서
// "차단(만료/보관/발효예정)" 이 항상 실제 날짜 기준으로 의미가 통하도록 한다.
export default defineEventHandler(() => {
  const today = new Date().toISOString().slice(0, 10)
  return (index as any[]).map((d) => {
    const eff = d.effectiveDate
    const exp = d.expiryDate
    const isCurrent = !!eff && eff <= today && (!exp || exp >= today)
    // 상태 라벨도 날짜 기준으로 재계산 (배지의 "· 차단" 앞 문구)
    let status: string
    if (isCurrent) status = '현행'
    else if (eff && eff > today) status = '발효예정'
    else if (exp && exp < today) status = '만료'
    else status = d.status || '구버전'
    return { ...d, isCurrent, status, today }
  })
})
