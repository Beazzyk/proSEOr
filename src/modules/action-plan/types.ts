import { z } from 'zod';

export const ActionSchema = z.object({
  title: z.string().min(5).max(200),
  impact: z.enum(['High', 'Medium', 'Low']),
  rationale: z.string().min(10).max(400),
});

// .length(3) is the Zod idiom for exactly 3 — rejects fewer or more (per D-locked decision)
export const ActionPlanSchema = z.object({
  actions: z.array(ActionSchema).length(3),
});

export type ActionPlanAction = z.infer<typeof ActionSchema>;
export type ActionPlan = z.infer<typeof ActionPlanSchema>;
