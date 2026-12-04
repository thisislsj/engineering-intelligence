import type { MigrationInterface, QueryRunner } from "typeorm";
// Better Auth 1.7.29 core schema, reviewed against getAuthTables (no plugins).
export class Foundation1733270400000 implements MigrationInterface {
  async up(q: QueryRunner): Promise<void> {
    await q.query(`
 CREATE TABLE auth_user (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, email text NOT NULL UNIQUE, "emailVerified" boolean NOT NULL DEFAULT false, image text, "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now());
 CREATE TABLE auth_session (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "expiresAt" timestamptz NOT NULL, token text NOT NULL UNIQUE, "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(), "ipAddress" text, "userAgent" text, "userId" uuid NOT NULL REFERENCES auth_user(id) ON DELETE CASCADE);
 CREATE INDEX auth_session_user ON auth_session("userId");
 CREATE TABLE auth_account (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), "accountId" text NOT NULL, "providerId" text NOT NULL, "userId" uuid NOT NULL REFERENCES auth_user(id) ON DELETE CASCADE, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, scope text, password text, "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(), UNIQUE("providerId","accountId"));
 CREATE INDEX auth_account_user ON auth_account("userId");
 CREATE TABLE auth_verification (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), identifier text NOT NULL, value text NOT NULL, "expiresAt" timestamptz NOT NULL, "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now());
 CREATE INDEX auth_verification_identifier ON auth_verification(identifier);
 CREATE TABLE auth_rate_limit (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), key text NOT NULL UNIQUE, count integer NOT NULL, "lastRequest" bigint NOT NULL);
 CREATE TABLE organizations (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, timezone text NOT NULL, base_currency text NOT NULL CHECK(base_currency ~ '^[A-Z]{3}$'), created_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE memberships (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), user_id uuid NOT NULL REFERENCES auth_user(id), role text NOT NULL CHECK(role IN ('owner','manager','engineer','finance')), UNIQUE(organization_id,user_id), UNIQUE(organization_id,id));
 CREATE TABLE projects (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), name text NOT NULL, description text NOT NULL DEFAULT '', status text NOT NULL DEFAULT 'active' CHECK(status IN ('active','paused','archived')), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(organization_id,id));
 CREATE INDEX projects_organization ON projects(organization_id);
 CREATE TABLE teams (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), name text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(organization_id,id));
 CREATE TABLE team_projects (organization_id uuid NOT NULL, team_id uuid NOT NULL, project_id uuid NOT NULL, PRIMARY KEY(organization_id,team_id,project_id), FOREIGN KEY(organization_id,team_id) REFERENCES teams(organization_id,id), FOREIGN KEY(organization_id,project_id) REFERENCES projects(organization_id,id));
 CREATE TABLE project_grants (organization_id uuid NOT NULL, project_id uuid NOT NULL, user_id uuid NOT NULL, PRIMARY KEY(organization_id,project_id,user_id), FOREIGN KEY(organization_id,project_id) REFERENCES projects(organization_id,id), FOREIGN KEY(organization_id,user_id) REFERENCES memberships(organization_id,user_id));
 CREATE TABLE audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES organizations(id), actor_id uuid NOT NULL REFERENCES auth_user(id), action text NOT NULL, resource_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(organization_id,id));
 CREATE INDEX audit_organization_time ON audit_logs(organization_id,created_at);
 `);
  }
  async down(q: QueryRunner): Promise<void> {
    await q.query(
      "DROP TABLE audit_logs, project_grants, team_projects, teams, projects, memberships, organizations, auth_rate_limit, auth_verification, auth_account, auth_session, auth_user",
    );
  }
}
