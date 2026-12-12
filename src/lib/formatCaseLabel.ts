import type { CaseStatus, PestType, Severity } from '../types'

export function formatCaseLabel(value: PestType | Severity | CaseStatus): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
