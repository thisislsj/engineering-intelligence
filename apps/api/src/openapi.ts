import { z } from "zod";
import {
  OrganizationInput,
  ProjectInput,
  ProjectPatch,
  TeamInput,
} from "@ei/contracts";
const response = { description: "Successful response" };
function operation(summary: string, schema?: z.ZodType) {
  return {
    summary,
    security: [{ session: [] }],
    ...(schema
      ? {
          requestBody: {
            required: true,
            content: { "application/json": { schema: z.toJSONSchema(schema) } },
          },
        }
      : {}),
    responses: {
      "200": response,
      "201": response,
      "400": { description: "Invalid input" },
      "401": { description: "Authentication required" },
      "403": { description: "Permission denied" },
      "404": { description: "Resource not found" },
    },
  };
}
const organizationParameter = {
  name: "org",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};
const projectParameter = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};
export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "Engineering Intelligence API",
    version: "0.1.0",
    description:
      "Session-authenticated foundation API. Mutation requests require Origin matching APP_ORIGIN. Auth routes are provided separately by Better Auth.",
  },
  components: {
    securitySchemes: {
      session: {
        type: "apiKey",
        in: "cookie",
        name: "better-auth.session_token",
        description:
          "Better Auth uses __Secure-better-auth.session_token in HTTPS production.",
      },
    },
  },
  paths: {
    "/v1/organizations": {
      get: operation("List authorized organizations"),
      post: operation(
        "Create an organization as an existing owner",
        OrganizationInput,
      ),
    },
    "/v1/organizations/{org}": {
      parameters: [organizationParameter],
      patch: operation("Update organization as owner", OrganizationInput),
    },
    "/v1/organizations/{org}/projects": {
      parameters: [organizationParameter],
      get: operation("List authorized projects"),
      post: operation("Create project", ProjectInput),
    },
    "/v1/organizations/{org}/projects/{id}": {
      parameters: [organizationParameter, projectParameter],
      get: operation("Read authorized project"),
      patch: operation(
        "Update project without resetting omitted fields",
        ProjectPatch,
      ),
      delete: operation("Archive project without deleting history"),
    },
    "/v1/organizations/{org}/teams": {
      parameters: [organizationParameter],
      get: operation("List teams as a manager"),
      post: operation("Create team", TeamInput),
    },
    "/v1/organizations/{org}/audit": {
      parameters: [organizationParameter],
      get: operation("Read latest 100 administrative audit entries as owner"),
    },
  },
};
