import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  Activity,
  ArrowUpRight,
  FolderKanban,
  Users,
  Settings,
  ShieldCheck,
  LogOut,
  Plus,
  ArrowRight,
  Layers,
  Search,
  Check,
  Ellipsis,
} from "lucide-react";
import type { Organization, Project, Team } from "@ei/contracts";
import "./style.css";
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } },
});
async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(path, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message ?? "Request failed");
  return data;
}
function Notice({ error }: { error: unknown }) {
  return error ? (
    <div className="notice" role="alert">
      {error instanceof Error ? error.message : "Something went wrong"}
    </div>
  ) : null;
}
function Login() {
  const qc = useQueryClient();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const login = useMutation({
    mutationFn: () =>
      api("/api/auth/sign-in/email", "POST", { email, password }),
    onSuccess: () => qc.invalidateQueries(),
  });
  return (
    <main className="login">
      <div className="login-story">
        <div className="brand">
          <Activity /> Engineering Intelligence
        </div>
        <span className="eyebrow">A CLEARER PICTURE OF ENGINEERING</span>
        <h1>
          Better decisions.
          <br />
          Grounded in evidence.
        </h1>
        <p>
          Bring your teams, projects and delivery signals together. Understand
          the work. Improve what matters.
        </p>
        <div className="story-foot">
          <ShieldCheck size={18} /> Self-hosted. Your data stays yours.
        </div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          login.mutate();
        }}
        className="login-form"
      >
        <span className="eyebrow">YOUR WORKSPACE</span>
        <h2>Welcome back</h2>
        <p>Sign in to your engineering workspace.</p>
        <label>
          Email
          <input
            required
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            required
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <Notice error={login.error} />
        <button disabled={login.isPending}>
          {login.isPending ? "Signing in…" : "Sign in"}
          <ArrowRight size={17} />
        </button>
        <small>
          New instance? Create the first owner using the documented bootstrap
          command.
        </small>
      </form>
    </main>
  );
}
type Page = "overview" | "projects" | "teams" | "settings" | "audit";
const nav = [
  ["overview", "Overview", Activity],
  ["projects", "Projects", FolderKanban],
  ["teams", "Teams", Users],
  ["audit", "Audit log", ShieldCheck],
  ["settings", "Settings", Settings],
] as const;
function App() {
  const session = useQuery({
    queryKey: ["session"],
    queryFn: () =>
      api<{ user: { name: string; email: string } } | null>(
        "/api/auth/get-session",
      ),
  });
  const organizations = useQuery({
    queryKey: ["organizations"],
    queryFn: () => api<Organization[]>("/v1/organizations"),
    enabled: !!session.data,
  });
  const [selected, setSelected] = useState("");
  const [page, setPage] = useState<Page>("overview");
  const qc = useQueryClient();
  const logout = useMutation({
    mutationFn: () => api("/api/auth/sign-out", "POST"),
    onSuccess: () => {
      qc.clear();
      location.reload();
    },
  });
  if (session.isPending)
    return <div className="loading">Opening your workspace…</div>;
  if (session.error)
    return (
      <div className="loading">
        <Notice error={session.error} />
        <button onClick={() => session.refetch()}>Try again</button>
      </div>
    );
  if (!session.data) return <Login />;
  const org =
    organizations.data?.find((o) => o.id === selected) ??
    organizations.data?.[0];
  return (
    <div className="shell">
      <aside>
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setPage("overview");
          }}
        >
          <div className="brand-symbol">
            <Activity size={23} />
          </div>
          <span>
            Engineering
            <br />
            <b>Intelligence</b>
          </span>
        </a>
        <label className="workspace-label">
          WORKSPACE
          <select
            aria-label="Organization"
            value={org?.id ?? ""}
            onChange={(e) => {
              setSelected(e.target.value);
              setPage("overview");
            }}
          >
            {organizations.data?.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        <nav>
          {nav
            .filter(
              ([id]) =>
                org?.role === "owner" || !["audit", "settings"].includes(id),
            )
            .filter(
              ([id]) =>
                ["owner", "manager"].includes(org?.role ?? "") ||
                id !== "teams",
            )
            .map(([id, label, Icon]) => (
              <button
                className={page === id ? "selected" : ""}
                key={id}
                onClick={() => setPage(id)}
              >
                <Icon size={18} />
                {label}
                {page === id && <span className="nav-dot" />}
              </button>
            ))}
        </nav>
        <div className="sidebar-note">
          <ShieldCheck size={19} />
          <b>Built on trust</b>
          <p>
            Evidence before assumptions.
            <br />
            People before productivity scores.
          </p>
        </div>
        <button
          className="user"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          <span className="avatar">
            {session.data.user.name.slice(0, 2).toUpperCase()}
          </span>
          <span>
            {session.data.user.name}
            <small>{org?.role ?? "Member"}</small>
          </span>
          <LogOut size={16} />
        </button>
      </aside>
      <div className="workspace">
        <header>
          <span>
            Workspace <span className="slash">/</span>{" "}
            {nav.find((n) => n[0] === page)?.[1]}
          </span>
          <span className="private">
            <span /> Private workspace
          </span>
        </header>
        <main>
          <Notice error={organizations.error ?? logout.error} />
          {organizations.isPending ? (
            <p>Loading organizations…</p>
          ) : org ? (
            <Workspace
              key={org.id + page}
              org={org}
              page={page}
              navigate={setPage}
            />
          ) : (
            <div className="empty">
              <h2>No organization access</h2>
              <p>Ask your instance owner to provision a membership.</p>
            </div>
          )}
        </main>
        <footer>
          Engineering Intelligence <span>SELF-HOSTED · FOUNDATION RELEASE</span>
        </footer>
      </div>
    </div>
  );
}
function Workspace({
  org,
  page,
  navigate,
}: {
  org: Organization;
  page: Page;
  navigate: (p: Page) => void;
}) {
  const qc = useQueryClient();
  const projects = useQuery({
    queryKey: ["projects", org.id],
    queryFn: () => api<Project[]>(`/v1/organizations/${org.id}/projects`),
  });
  const teams = useQuery({
    queryKey: ["teams", org.id],
    queryFn: () => api<Team[]>(`/v1/organizations/${org.id}/teams`),
    enabled: ["owner", "manager"].includes(org.role),
  });
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const create = useMutation({
    mutationFn: () =>
      page === "teams"
        ? api(`/v1/organizations/${org.id}/teams`, "POST", { name })
        : api(`/v1/organizations/${org.id}/projects`, "POST", {
            name,
            description,
            status: "active",
          }),
    onSuccess: () => {
      qc.invalidateQueries({
        queryKey: [page === "teams" ? "teams" : "projects", org.id],
      });
      setShowForm(false);
      setName("");
      setDescription("");
    },
  });
  const update = useMutation({
    mutationFn: (p: Project) =>
      api(`/v1/organizations/${org.id}/projects/${p.id}`, "PATCH", {
        status: p.status === "archived" ? "active" : "archived",
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["projects", org.id] }),
  });
  if (page === "settings") return <SettingsPage org={org} />;
  if (page === "audit") return <Audit org={org} />;
  const canManage = ["owner", "manager"].includes(org.role);
  const heading =
    page === "overview"
      ? "A clearer view of your engineering."
      : page === "projects"
        ? "Projects"
        : "Your teams";
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">
            {page === "overview"
              ? "ORGANIZATION OVERVIEW"
              : org.name.toUpperCase()}
          </div>
          <h1>{heading}</h1>
          <p>
            {page === "overview"
              ? `Welcome to ${org.name}. Start with a strong data foundation.`
              : page === "projects"
                ? "A shared home for the work your organization delivers."
                : "Organize the people behind the work."}
          </p>
        </div>
        {canManage && page !== "overview" && (
          <button onClick={() => setShowForm(!showForm)}>
            <Plus size={17} />
            {page === "teams" ? "New team" : "New project"}
          </button>
        )}
      </div>
      <Notice
        error={projects.error ?? teams.error ?? create.error ?? update.error}
      />
      {page === "overview" ? (
        <>
          <div className="stats">
            <Stat
              label="Projects"
              value={projects.data?.length}
              detail="Across your workspace"
              icon={<FolderKanban size={18} />}
            />
            <Stat
              label="Active projects"
              value={projects.data?.filter((p) => p.status === "active").length}
              detail="Ready for delivery tracking"
              icon={<Layers size={18} />}
            />
            {canManage && (
              <Stat
                label="Teams"
                value={teams.data?.length}
                detail="Your organization structure"
                icon={<Users size={18} />}
              />
            )}
          </div>
          <div className="overview-grid">
            <section className="card setup">
              <span className="tag">GETTING STARTED</span>
              <h2>
                Good insights start with
                <br />
                good foundations.
              </h2>
              <p>
                Your workspace is ready. Set up your projects and teams before
                connecting delivery data.
              </p>
              <div className="step">
                <span className="done">
                  <Check size={15} />
                </span>
                <div>
                  <b>Create your organization</b>
                  <small>
                    {org.name} · {org.timezone}
                  </small>
                </div>
              </div>
              <button
                className="step link-step"
                onClick={() => navigate("projects")}
              >
                <span
                  className={projects.data?.length ? "done" : "step-number"}
                >
                  {projects.data?.length ? <Check size={15} /> : 2}
                </span>
                <div>
                  <b>Define your projects</b>
                  <small>Give every delivery stream a home</small>
                </div>
                <ArrowUpRight size={17} />
              </button>
              {canManage && (
                <button
                  className="step link-step"
                  onClick={() => navigate("teams")}
                >
                  <span className={teams.data?.length ? "done" : "step-number"}>
                    {teams.data?.length ? <Check size={15} /> : 3}
                  </span>
                  <div>
                    <b>Organize your teams</b>
                    <small>Make collaboration visible</small>
                  </div>
                  <ArrowUpRight size={17} />
                </button>
              )}
            </section>
            <section className="card signal">
              <div className="card-title">
                <h3>Delivery signals</h3>
                <span className="tag muted">NOT CONNECTED</span>
              </div>
              <div className="signal-art">
                <Activity size={48} strokeWidth={1} />
              </div>
              <h3>Your data will tell the story.</h3>
              <p>
                Delivery and review metrics become available when source
                integrations are implemented and connected. Missing data is
                never shown as zero.
              </p>
              <div className="data-rule">
                <ShieldCheck size={17} /> Every metric will link to its
                evidence.
              </div>
            </section>
          </div>
          <div className="section-heading">
            <h2>Recent projects</h2>
            <button
              className="text-button"
              onClick={() => navigate("projects")}
            >
              View projects <ArrowRight size={16} />
            </button>
          </div>
          <ProjectList
            projects={projects.data?.slice(0, 4) ?? []}
            loading={projects.isPending}
          />
        </>
      ) : (
        <>
          {showForm && (
            <form
              className="card inline-form"
              onSubmit={(e) => {
                e.preventDefault();
                create.mutate();
              }}
            >
              <h3>{page === "teams" ? "Create a team" : "Create a project"}</h3>
              <label>
                Name
                <input
                  autoFocus
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              {page === "projects" && (
                <label>
                  Description
                  <textarea
                    maxLength={2000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                  />
                </label>
              )}
              <div className="actions">
                <button disabled={create.isPending}>
                  Create {page === "teams" ? "team" : "project"}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
          <div className="search">
            <Search size={17} />
            <input
              aria-label="Search by name"
              placeholder="Search by name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          {page === "projects" ? (
            <ProjectList
              projects={
                projects.data?.filter((p) =>
                  p.name.toLowerCase().includes(search.toLowerCase()),
                ) ?? []
              }
              loading={projects.isPending}
              action={canManage ? (p) => update.mutate(p) : undefined}
              pending={update.isPending}
            />
          ) : (
            <div className="team-grid">
              {teams.data
                ?.filter((t) =>
                  t.name.toLowerCase().includes(search.toLowerCase()),
                )
                .map((t) => (
                  <section className="card team" key={t.id}>
                    <div className="team-icon">
                      <Users size={22} />
                    </div>
                    <h3>{t.name}</h3>
                    <p>Created {new Date(t.createdAt).toLocaleDateString()}</p>
                  </section>
                ))}
              {!teams.data?.length && (
                <div className="empty">
                  <Users />
                  <h3>No teams yet</h3>
                  <p>
                    Create your first team to establish your organization
                    structure.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
function Stat({
  label,
  value,
  detail,
  icon,
}: {
  label: string;
  value: number | undefined;
  detail: string;
  icon: React.ReactNode;
}) {
  return (
    <section className="card stat">
      <div>
        {label}
        {icon}
      </div>
      <strong>{value ?? "—"}</strong>
      <small>{detail}</small>
    </section>
  );
}
function ProjectList({
  projects,
  loading,
  action,
  pending,
}: {
  projects: Project[];
  loading: boolean;
  action?: (p: Project) => void;
  pending?: boolean;
}) {
  if (loading) return <p>Loading projects…</p>;
  return (
    <div className="card project-list">
      {projects.length ? (
        <>
          <div className="table-heading">
            <span>PROJECT</span>
            <span>STATUS</span>
            <span>CREATED</span>
            <span />
          </div>
          {projects.map((p) => (
            <div className="project-row" key={p.id}>
              <div className="project-name">
                <span className="project-icon">
                  <FolderKanban size={19} />
                </span>
                <div>
                  <b>{p.name}</b>
                  <small>{p.description || "No description added"}</small>
                </div>
              </div>
              <span className={"status " + p.status}>
                <i />
                {p.status}
              </span>
              <span className="date">
                {new Date(p.createdAt).toLocaleDateString()}
              </span>
              {action ? (
                <button
                  disabled={pending}
                  className="text-button"
                  onClick={() => action(p)}
                >
                  {p.status === "archived" ? "Restore" : "Archive"}
                </button>
              ) : (
                <Ellipsis size={18} />
              )}
            </div>
          ))}
        </>
      ) : (
        <div className="empty">
          <FolderKanban />
          <h3>No projects to show</h3>
          <p>Create a project or adjust your search to get started.</p>
        </div>
      )}
    </div>
  );
}
function SettingsPage({ org }: { org: Organization }) {
  const qc = useQueryClient();
  const [name, setName] = useState(org.name);
  const [timezone, setTimezone] = useState(org.timezone);
  const [currency, setCurrency] = useState(org.baseCurrency);
  const save = useMutation({
    mutationFn: () =>
      api(`/v1/organizations/${org.id}`, "PATCH", {
        name,
        timezone,
        baseCurrency: currency,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["organizations"] }),
  });
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">WORKSPACE SETTINGS</div>
          <h1>Organization details</h1>
          <p>The context behind your reporting.</p>
        </div>
      </div>
      <form
        className="card settings-form"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <label>
          Organization name
          <input
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Reporting timezone
          <input
            required
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
          />
          <small>Use an IANA timezone, such as Asia/Colombo.</small>
        </label>
        <label>
          Base currency
          <input
            required
            pattern="[A-Z]{3}"
            maxLength={3}
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
          />
        </label>
        <Notice error={save.error} />
        {save.isSuccess && (
          <p role="status" className="success">
            Organization settings saved.
          </p>
        )}
        <button disabled={save.isPending}>Save changes</button>
      </form>
    </>
  );
}
function Audit({ org }: { org: Organization }) {
  const audit = useQuery({
    queryKey: ["audit", org.id],
    queryFn: () =>
      api<
        { id: string; action: string; resourceId: string; createdAt: string }[]
      >(`/v1/organizations/${org.id}/audit`),
  });
  return (
    <>
      <div className="page-heading">
        <div>
          <div className="eyebrow">GOVERNANCE</div>
          <h1>A clear record of changes.</h1>
          <p>The latest 100 administrative actions in this organization.</p>
        </div>
      </div>
      <Notice error={audit.error} />
      <section className="card audit-list">
        {audit.isPending ? (
          <p>Loading audit log…</p>
        ) : (
          audit.data?.map((a) => (
            <div key={a.id}>
              <ShieldCheck size={18} />
              <span>
                <b>{a.action}</b>
                <small>{a.resourceId}</small>
              </span>
              <time>{new Date(a.createdAt).toLocaleString()}</time>
            </div>
          ))
        )}
      </section>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={client}>
      <App />
    </QueryClientProvider>
  </React.StrictMode>,
);
