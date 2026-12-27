import { z } from 'zod';
import { isValidCpf, normalizeCpf } from '../../../common/utils/cpf.js';
import { isoDateSchema } from '../../../common/utils/month.js';
import { normalizePhone } from '../../../common/utils/phone.js';
import {
  NOTIFY_CHANNELS,
  SUMMARY_FREQUENCIES,
} from '../../auth/entities/user.entity.js';

const todayIso = () =>
  new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

export const updateProfileDtoSchema = z
  .strictObject({
    cpf: z
      .string()
      .trim()
      .refine((value) => isValidCpf(value), 'CPF invalido')
      .transform((value) => normalizeCpf(value))
      .nullable()
      .optional(),
    phone: z
      .string()
      .trim()
      .refine((value) => normalizePhone(value) !== null, 'Telefone invalido')
      .transform((value) => normalizePhone(value) as string)
      .nullable()
      .optional(),
    birthDate: isoDateSchema
      .refine((value) => value <= todayIso(), 'Data de aniversario nao pode ser futura')
      .refine((value) => value >= '1900-01-01', 'Data de aniversario invalida')
      .nullable()
      .optional(),
    notifyChannel: z.enum(NOTIFY_CHANNELS).optional(),
    summaryFrequency: z.enum(SUMMARY_FREQUENCIES).optional(),
  })
  .refine(
    (data) =>
      data.cpf !== undefined ||
      data.phone !== undefined ||
      data.birthDate !== undefined ||
      data.notifyChannel !== undefined ||
      data.summaryFrequency !== undefined,
    'Informe ao menos um campo para atualizar',
  );

export type UpdateProfileDto = z.infer<typeof updateProfileDtoSchema>;
