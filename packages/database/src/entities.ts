import { EntitySchema } from "typeorm";
export interface OrganizationRecord {
  id: string;
  name: string;
  timezone: string;
  baseCurrency: string;
  createdAt: Date;
}
export interface MembershipRecord {
  id: string;
  organizationId: string;
  userId: string;
  role: string;
}
export interface ProjectRecord {
  id: string;
  organizationId: string;
  name: string;
  description: string;
  status: string;
  createdAt: Date;
}
export interface TeamRecord {
  id: string;
  organizationId: string;
  name: string;
  createdAt: Date;
}
export interface AuditRecord {
  id: string;
  organizationId: string;
  actorId: string;
  action: string;
  resourceId: string;
  createdAt: Date;
}
const id = { type: "uuid" as const, primary: true, generated: "uuid" as const };
const organizationId = { type: "uuid" as const, name: "organization_id" };
const createdAt = {
  type: "timestamptz" as const,
  name: "created_at",
  createDate: true,
};
export const OrganizationEntity = new EntitySchema<OrganizationRecord>({
  name: "Organization",
  tableName: "organizations",
  columns: {
    id,
    name: { type: "text" },
    timezone: { type: "text" },
    baseCurrency: { type: "text", name: "base_currency" },
    createdAt,
  },
});
export const MembershipEntity = new EntitySchema<MembershipRecord>({
  name: "Membership",
  tableName: "memberships",
  columns: {
    id,
    organizationId,
    userId: { type: "uuid", name: "user_id" },
    role: { type: "text" },
  },
});
export const ProjectEntity = new EntitySchema<ProjectRecord>({
  name: "Project",
  tableName: "projects",
  columns: {
    id,
    organizationId,
    name: { type: "text" },
    description: { type: "text" },
    status: { type: "text" },
    createdAt,
  },
});
export const TeamEntity = new EntitySchema<TeamRecord>({
  name: "Team",
  tableName: "teams",
  columns: { id, organizationId, name: { type: "text" }, createdAt },
});
export const AuditEntity = new EntitySchema<AuditRecord>({
  name: "Audit",
  tableName: "audit_logs",
  columns: {
    id,
    organizationId,
    actorId: { type: "uuid", name: "actor_id" },
    action: { type: "text" },
    resourceId: { type: "uuid", name: "resource_id" },
    createdAt,
  },
});
export const entities = [
  OrganizationEntity,
  MembershipEntity,
  ProjectEntity,
  TeamEntity,
  AuditEntity,
];
