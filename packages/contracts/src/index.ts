import { z } from "zod";
export const Id = z.uuid();
export const OrganizationInput = z
  .object({
    name: z.string().trim().min(2).max(100),
    timezone: z.string().refine((value) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: value });
        return true;
      } catch {
        return false;
      }
    }, "Invalid IANA timezone"),
    baseCurrency: z.string().regex(/^[A-Z]{3}$/),
  })
  .strict();
export const ProjectInput = z
  .object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(2000).default(""),
    status: z.enum(["active", "paused", "archived"]).default("active"),
  })
  .strict();
export const TeamInput = z
  .object({ name: z.string().trim().min(2).max(100) })
  .strict();
export const roles = ["owner", "manager", "engineer", "finance"] as const;
export type Role = (typeof roles)[number];
export interface Organization {
  id: string;
  name: string;
  timezone: string;
  baseCurrency: string;
  role: Role;
}
export interface Project {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  status: "active" | "paused" | "archived";
  createdAt: string;
}
export interface Team {
  id: string;
  organizationId: string;
  name: string;
  createdAt: string;
}

export const ProjectPatch = z
  .object({
    name: ProjectInput.shape.name.optional(),
    description: ProjectInput.shape.description.removeDefault().optional(),
    status: ProjectInput.shape.status.removeDefault().optional(),
  })
  .strict();

export const IntegrationInput = z
  .object({
    name: z.string().trim().min(2).max(100),
    provider: z.enum(["synthetic", "csv"]),
    projectId: Id,
  })
  .strict();
export const IntegrationPatch = z.object({ enabled: z.boolean() }).strict();
