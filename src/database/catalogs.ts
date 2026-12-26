export const CATEGORY_CATALOG = [
  { name: 'Alimentacao', color: '#EF4444' },
  { name: 'Moradia', color: '#3B82F6' },
  { name: 'Transporte', color: '#F59E0B' },
  { name: 'Saude', color: '#10B981' },
  { name: 'Educacao', color: '#8B5CF6' },
  { name: 'Lazer', color: '#EC4899' },
  { name: 'Assinaturas', color: '#6366F1' },
  { name: 'Outros', color: '#6B7280' },
] as const;

export const PAYMENT_METHOD_CATALOG = [
  { code: 'PIX', name: 'Pix' },
  { code: 'CREDIT', name: 'Credito' },
  { code: 'DEBIT', name: 'Debito' },
  { code: 'BOLETO', name: 'Boleto' },
  { code: 'VOUCHER', name: 'Voucher' },
  { code: 'CASH', name: 'Dinheiro' },
  { code: 'TRANSFER', name: 'Transferencia' },
  { code: 'OTHER', name: 'Outro' },
] as const;
