import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, PlugZap, RefreshCw } from "lucide-react";
import type { Organization, Project } from "@ei/contracts";
import { api, Notice } from "./api.js";
type Integration = {
  id: string;
  name: string;
  provider: string;
  projectId: string;
  enabled: boolean;
  eventCount: number;
  recordCount: number;
  lastSyncAt: string | null;
};
type Job = {
  id: string;
  state: string;
  attempts: number;
  errorCode: string | null;
  integrationName: string;
  createdAt: string;
};
export function IntegrationsPage({ org }: { org: Organization }) {
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState("");
  const [target, setTarget] = useState("");
  const [payload, setPayload] = useState("");
  const path = `/v1/organizations/${org.id}`;
  const integrations = useQuery({
    queryKey: ["integrations", org.id],
    queryFn: () => api<Integration[]>(path + "/integrations"),
    refetchInterval: 5000,
  });
  const jobs = useQuery({
    queryKey: ["jobs", org.id],
    queryFn: () => api<Job[]>(path + "/ingestion/jobs"),
    refetchInterval: 5000,
  });
  const projects = useQuery({
    queryKey: ["projects", org.id],
    queryFn: () => api<Project[]>(path + "/projects"),
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["integrations", org.id] });
    qc.invalidateQueries({ queryKey: ["jobs", org.id] });
  };
  const create = useMutation({
    mutationFn: () =>
      api(path + "/integrations", "POST", {
        name,
        projectId,
        provider: "synthetic",
      }),
    onSuccess: () => {
      refresh();
      setShowForm(false);
      setName("");
    },
  });
  const toggle = useMutation({
    mutationFn: (integration: Integration) =>
      api(path + "/integrations/" + integration.id, "PATCH", {
        enabled: !integration.enabled,
      }),
    onSuccess: refresh,
  });
  const ingest = useMutation({
    mutationFn: () =>
      api<{ accepted: number; duplicates: number }>(
        path + "/integrations/" + target + "/events",
        "POST",
        JSON.parse(payload),
      ),
    onSuccess: refresh,
  });
  const retry = useMutation({
    mutationFn: (id: string) =>
      api(path + "/ingestion/jobs/" + id + "/replay", "POST"),
    onSuccess: refresh,
  });
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">YOUR DATA FOUNDATION</div>
          <h1>Connected sources. Clear evidence.</h1>
          <p>Manage source connections and monitor durable event processing.</p>
        </div>
        <button onClick={() => setShowForm(!showForm)}>
          <Plus size={17} />
          New test connection
        </button>
      </div>
      <Notice
        error={
          integrations.error ??
          jobs.error ??
          create.error ??
          toggle.error ??
          ingest.error ??
          retry.error
        }
      />
      <div className="card integration-note">
        <PlugZap size={20} />
        <div>
          <b>Start with a synthetic connection</b>
          <p>
            Validate ingestion using sample metadata. GitHub and Orbit
            connections are not yet available in this release.
          </p>
        </div>
      </div>
      {showForm && (
        <form
          className="card inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            create.mutate();
          }}
        >
          <h3>Create a synthetic connection</h3>
          <label>
            Connection name
            <input
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Project
            <select
              required
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">Choose a project</option>
              {projects.data
                ?.filter((p) => p.status === "active")
                .map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
            </select>
          </label>
          <button disabled={create.isPending}>Create connection</button>
        </form>
      )}
      <div className="team-grid">
        {integrations.data?.map((i) => (
          <section className="card team" key={i.id}>
            <div className="card-title">
              <h3>{i.name}</h3>
              <span className="tag">{i.enabled ? "ENABLED" : "DISABLED"}</span>
            </div>
            <p>
              {i.provider} ·{" "}
              {projects.data?.find((p) => p.id === i.projectId)?.name}
            </p>
            <div className="connection-counts">
              <b>
                {i.eventCount}
                <small>Accepted events</small>
              </b>
              <b>
                {i.recordCount}
                <small>Canonical records</small>
              </b>
            </div>
            <small>
              Last import:{" "}
              {i.lastSyncAt
                ? new Date(i.lastSyncAt).toLocaleString()
                : "Not yet imported"}
            </small>
            <div className="actions">
              <button
                className="secondary"
                disabled={toggle.isPending}
                onClick={() => toggle.mutate(i)}
              >
                {i.enabled ? "Disable" : "Enable"}
              </button>
              <button
                className="text-button"
                disabled={!i.enabled}
                onClick={() => {
                  setTarget(i.id);
                  ingest.reset();
                }}
              >
                Import sample
              </button>
            </div>
          </section>
        ))}
      </div>
      {integrations.data?.length === 0 && (
        <div className="card empty">
          <PlugZap />
          <h3>No sources connected</h3>
          <p>Create a test connection to validate your ingestion workflow.</p>
        </div>
      )}
      {target && (
        <form
          className="card inline-form"
          onSubmit={(e) => {
            e.preventDefault();
            ingest.mutate();
          }}
        >
          <h3>Import sample metadata</h3>
          <p>
            Use the documented event envelope. Source code and extra payload
            fields are rejected.
          </p>
          <label>
            Event batch (JSON)
            <textarea
              required
              rows={8}
              maxLength={60000}
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
            />
          </label>
          {ingest.data && (
            <p role="status" className="success">
              {ingest.data.accepted} accepted · {ingest.data.duplicates}{" "}
              duplicates skipped
            </p>
          )}
          <div className="actions">
            <button disabled={ingest.isPending}>Submit batch</button>
            <button
              className="secondary"
              type="button"
              onClick={() => setTarget("")}
            >
              Close
            </button>
          </div>
        </form>
      )}
      <div className="section-heading">
        <h2>Processing activity</h2>
        <button className="text-button" onClick={refresh}>
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>
      <div className="card audit-list">
        {jobs.data?.length ? (
          jobs.data.map((j) => (
            <div key={j.id}>
              <span
                className={
                  "status " + (j.state === "failed" ? "paused" : "active")
                }
              >
                {j.state}
              </span>
              <span>
                <b>{j.integrationName}</b>
                <small>
                  {j.errorCode ?? "No processing errors"} · {j.attempts} failed
                  attempts
                </small>
              </span>
              <time>{new Date(j.createdAt).toLocaleString()}</time>
              {j.state === "failed" && (
                <button
                  className="secondary"
                  disabled={retry.isPending}
                  onClick={() => retry.mutate(j.id)}
                >
                  Retry
                </button>
              )}
            </div>
          ))
        ) : (
          <div className="empty">
            <p>No events processed yet.</p>
          </div>
        )}
      </div>
    </>
  );
}
