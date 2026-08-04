export const operatorConfig = {
  name: import.meta.env.VITE_OPERATOR_NAME || 'Kent & Surrey Bus Operations',
  shortName: import.meta.env.VITE_OPERATOR_SHORT_NAME || 'KSBO',
  publicOperatorCode: import.meta.env.VITE_OPERATOR_CODE || 'AKSS',
  supportEmail: import.meta.env.VITE_SUPPORT_EMAIL || 'operations@example.com',
  operationalModeForced: import.meta.env.VITE_ENABLE_VALID_TICKETS === 'true',
}
