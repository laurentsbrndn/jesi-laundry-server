export interface FaqDto {
  id: string
  question: string
  answer: string
}

export function toFaqDto(row: FaqDto): FaqDto {
  return { id: row.id, question: row.question, answer: row.answer }
}
