/** The public response never echoes the submitted data or any server-side field. */
export interface InquiryCreatedDto {
  id: string
}

export function toInquiryCreatedDto(row: { id: string }): InquiryCreatedDto {
  return { id: row.id }
}
