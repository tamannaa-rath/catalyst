import { z } from "zod";
import { cleanWhy } from "@/lib/why";

export const QuestionSchema = z.object({
  stem: z.string().min(5),
  options: z.array(z.string().min(1)).length(4),
  answer_index: z.number().int().min(0).max(3),
  why: z.string().min(3).transform(cleanWhy),
  concept: z.string().min(3),
  source_page: z.number().int().nullable(),
  mistakes: z.record(z.string(), z.string()),
});

export const QuizSchema = z.object({
  questions: z.array(QuestionSchema).min(1),
});

export type Question = z.infer<typeof QuestionSchema>;