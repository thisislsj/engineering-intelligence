import { z } from "zod";
const instant = z.iso
  .datetime({ offset: true })
  .transform((value) => new Date(value).toISOString());
const base = {
  externalId: z.string().min(1).max(200),
  updatedAt: instant,
  sourceUrl: z
    .url()
    .refine((s) => s.startsWith("https://"), "HTTPS source URL required")
    .optional(),
};
export const CanonicalRecord = z.discriminatedUnion("kind", [
  z
    .object({
      ...base,
      kind: z.literal("pull_request"),
      title: z.string().max(300),
      createdAt: instant,
      mergedAt: instant.nullable(),
      readyAt: instant.nullable(),
      authorId: z.string().max(200),
      isBot: z.boolean(),
      additions: z.number().int().nonnegative().nullable(),
      deletions: z.number().int().nonnegative().nullable(),
    })
    .strict(),
  z
    .object({
      ...base,
      kind: z.literal("review"),
      pullRequestId: z.string().max(200),
      reviewerId: z.string().max(200),
      submittedAt: instant,
      state: z.enum([
        "approved",
        "changes_requested",
        "commented",
        "dismissed",
        "pending",
      ]),
      isBot: z.boolean(),
    })
    .strict(),
  z
    .object({
      ...base,
      kind: z.literal("work_item"),
      title: z.string().max(300),
      createdAt: instant,
      status: z.enum(["backlog", "active", "blocked", "accepted"]),
      acceptedAt: instant.nullable(),
      startedAt: instant.nullable(),
      category: z.enum(["task", "bug", "change", "duplicate", "environment"]),
      resolvedAt: instant.nullable(),
      reopenedAt: instant.nullable(),
      historyComplete: z.boolean(),
    })
    .strict(),
]);
export type CanonicalRecord = z.infer<typeof CanonicalRecord>;
export const EventEnvelope = z
  .object({
    dedupeKey: z.string().min(1).max(250),
    occurredAt: instant,
    record: CanonicalRecord,
  })
  .strict();
export type EventEnvelope = z.infer<typeof EventEnvelope>;
export const IngestionBatch = z
  .object({
    events: z.array(EventEnvelope).max(100),
    checkpoint: z
      .object({
        stream: z.string().min(1).max(100),
        expectedCursor: z.string().max(1000).nullable(),
        nextCursor: z.string().max(1000),
        coverageStart: instant.nullable(),
        coverageEnd: instant.nullable(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((batch, ctx) => {
    if (!batch.events.length && !batch.checkpoint)
      ctx.addIssue({
        code: "custom",
        path: ["events"],
        message: "An empty batch requires a checkpoint",
      });
    const c = batch.checkpoint;
    if (c && (c.coverageStart === null) !== (c.coverageEnd === null))
      ctx.addIssue({
        code: "custom",
        path: ["checkpoint"],
        message: "Coverage bounds must both be known or both null",
      });
    if (
      c?.coverageStart &&
      c.coverageEnd &&
      Date.parse(c.coverageStart) > Date.parse(c.coverageEnd)
    )
      ctx.addIssue({
        code: "custom",
        path: ["checkpoint"],
        message: "Coverage start must not follow coverage end",
      });
  });
export type IngestionBatch = z.infer<typeof IngestionBatch>;
export interface Capability {
  status: "supported" | "unsupported" | "unknown";
  evidence: string;
  coverageStart?: string;
}
export interface IntegrationAdapter {
  readonly provider: string;
  capabilities(): Record<string, Capability>;
  normalize(event: EventEnvelope): CanonicalRecord;
}
export class SyntheticAdapter implements IntegrationAdapter {
  readonly provider = "synthetic";
  capabilities() {
    return {
      metadata: {
        status: "supported" as const,
        evidence: "Validated synthetic metadata only; no external collection",
      },
    };
  }
  normalize(event: EventEnvelope) {
    return CanonicalRecord.parse(event.record);
  }
}
