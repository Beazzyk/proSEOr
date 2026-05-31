import { z } from 'zod';

export const FaqItemSchema = z.object({
  question: z.string().min(5).max(200),
  answer: z.string().min(10).max(600),
});

export const ContentSectionSchema = z.object({
  heading: z.string().min(3).max(120),
  purpose: z.string().min(10).max(400),
});

export const ContentGeneratorOutputSchema = z.object({
  faqItems: z.array(FaqItemSchema).min(5).max(10),
  contentBrief: z.object({
    proposedTitle: z.string().min(5).max(120),
    sections: z.array(ContentSectionSchema).min(4).max(8),
  }),
});

export type ContentGeneratorOutput = z.infer<typeof ContentGeneratorOutputSchema>;
