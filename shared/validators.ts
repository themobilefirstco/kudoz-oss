import { z } from "zod";
import {
  MIN_PER_GIVE,
  MAX_PER_GIVE,
  MIN_LATE_MINUTES,
  MAX_LATE_MINUTES,
  QA_MIN_MULTIPLIER,
  QA_MAX_MULTIPLIER,
} from "./constants";

export const giveSchema = z.object({
  amount: z.number().int().min(MIN_PER_GIVE).max(MAX_PER_GIVE),
  recipientIds: z.array(z.string()).min(1),
  description: z.string().min(1).max(500),
});

export const lateSchema = z.object({
  minutes: z.number().int().min(MIN_LATE_MINUTES).max(MAX_LATE_MINUTES),
  lateUserIds: z.array(z.string()).min(1),
  meetingName: z.string().min(1).max(200),
});

export const qaStartSchema = z.object({
  multiplier: z.number().int().min(QA_MIN_MULTIPLIER).max(QA_MAX_MULTIPLIER),
  description: z.string().min(1).max(500),
});

export type GiveInput = z.infer<typeof giveSchema>;
export type LateInput = z.infer<typeof lateSchema>;
export type QaStartInput = z.infer<typeof qaStartSchema>;
