export interface DocItem {
  id: string
  filename: string
  kind: string
  version: string | null
  status: string | null
  effectiveDate: string | null
  expiryDate: string | null
  isCurrent: boolean
  chars: number
  text: string
  includeInChat: boolean
  source: 'existing' | 'new'
}

export interface FaqItem {
  id: string
  question: string
  answer: string
  enabled: boolean
}

// 샘플 FAQ 20개 (현행 v3 기준 답변)
export const SAMPLE_FAQS: { question: string; answer: string }[] = [
  { question: '활동비는 언제 지급되나요?', answer: '매월 10일에 지급되며, 10일이 휴일인 경우 직전 영업일에 지급됩니다.' },
  { question: '활동비는 어느 계좌로 받나요?', answer: '참여자 본인 명의 계좌로만 지급됩니다. 타인 명의 계좌로는 지급되지 않습니다.' },
  { question: '근무 요일이 어떻게 되나요?', answer: '정규 근무 요일은 화요일·목요일·금요일입니다.' },
  { question: '근무 시간은 몇 시부터인가요?', answer: '오전 9시부터 오전 12시까지입니다.' },
  { question: '출근 확인은 어떻게 하나요?', answer: '앱의 출근 버튼을 누르거나 현장 담당자에게 출석을 통보하시면 됩니다.' },
  { question: '지각 기준이 몇 분인가요?', answer: '근무 예정 시각을 15분 초과하여 도착하면 지각으로 봅니다.' },
  { question: '결근할 때는 어떻게 알리나요?', answer: '사전에 앱 또는 문자로 담당자에게 통보해 주세요.' },
  { question: '복장 규정이 있나요?', answer: '활동 시 안전조끼와 모자를 반드시 착용해야 합니다.' },
  { question: '안전교육은 얼마나 자주 있나요?', answer: '월 1회 정기적으로 실시합니다.' },
  { question: '제출 서류는 무엇인가요?', answer: '활동 개시 전 신분증 사본과 본인 명의 통장 사본을 제출합니다.' },
  { question: '영양 도시락 단가는 얼마인가요?', answer: '영양 도시락은 1개당 3,500원입니다.' },
  { question: '일반 도시락은 유료인가요?', answer: '일반 도시락은 기초수급 대상에게 무상(0원)으로 제공됩니다.' },
  { question: '죽 도시락 단가는 얼마인가요?', answer: '죽 도시락은 1개당 4,000원이며 거동이 불편한 참여자 대상입니다.' },
  { question: '추가 간식 단가는 얼마인가요?', answer: '추가 간식은 1개당 800원입니다.' },
  { question: '계좌를 변경하려면 어떻게 하나요?', answer: '지급일 7일 전까지 담당자에게 통보해 주세요.' },
  { question: '활동 실적이 없는 달도 활동비를 받나요?', answer: '활동 실적이 없는 월은 활동비가 지급되지 않습니다.' },
  { question: '안전교육을 이수하지 않으면 어떻게 되나요?', answer: '해당 기간 활동이 제한될 수 있습니다.' },
  { question: '집합 장소는 어디인가요?', answer: '센터 앞 광장이며, 우천 시 별도로 안내됩니다.' },
  { question: '활동비 지급 대상 조건은 무엇인가요?', answer: '해당 월의 출결이 확인된 참여자에 한하여 지급됩니다.' },
  { question: '문의는 누구에게 하나요?', answer: '사업단 담당자에게 문의하시면 됩니다.' },
]

export function useKnowledge() {
  const docs = useState<DocItem[]>('docs', () => [])
  const faqs = useState<FaqItem[]>('faqs', () =>
    SAMPLE_FAQS.map((f, i) => ({ id: `faq-${i}`, enabled: true, ...f })),
  )

  async function loadDocs() {
    if (docs.value.length) return
    const data = await $fetch<any[]>('/api/docs')
    docs.value = data.map((d) => ({ ...d, includeInChat: d.isCurrent, source: 'existing' as const }))
  }

  function addDoc(parsed: any) {
    docs.value.unshift({
      id: `new-${Date.now()}`,
      includeInChat: true,
      source: 'new',
      ...parsed,
    })
  }

  function addFaq(question: string, answer: string) {
    faqs.value.unshift({ id: `faq-${Date.now()}`, enabled: true, question, answer })
  }

  return { docs, faqs, loadDocs, addDoc, addFaq }
}
