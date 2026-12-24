import { profile } from "../data/profile";
type Repo = {
  name: string;
  stargazers_count: number;
  language: string | null;
  description: string | null;
  fork: boolean;
  updated_at: string;
};
type Activity = { created_at: string; type: string; repo: { name: string } };
async function api<T>(path: string): Promise<T> {
  const res = await fetch(
    "https://api.github.com/users/" + profile.github + path,
    {
      headers: {
        Accept: "application/vnd.github+json",
        ...(process.env.GITHUB_TOKEN
          ? { Authorization: "Bearer " + process.env.GITHUB_TOKEN }
          : {}),
      },
      signal: AbortSignal.timeout(9000),
      cache: "no-store",
    },
  );
  if (!res.ok) throw Error(String(res.status));
  return res.json();
}
export async function loadGithub() {
  const [repos, events] = await Promise.all([
    api<Repo[]>("/repos?type=owner&sort=updated&per_page=100"),
    api<Activity[]>("/events/public?per_page=100"),
  ]);
  let n = 2;
  while (repos.length === (n - 1) * 100) {
    repos.push(
      ...(await api<Repo[]>(
        "/repos?type=owner&sort=updated&per_page=100&page=" + n,
      )),
    );
    n++;
  }
  const langs: Record<string, number> = {};
  for (const r of repos)
    if (r.language) langs[r.language] = (langs[r.language] || 0) + 1;
  const recent = repos.slice(0, 4);
  const featured = repos.filter((r) =>
    [
      "skflow-dsml",
      "SK_canvas_ZK_studios",
      "hushh_Tech_website",
      "LLM_SCRATCH",
      "AutoML",
      "ML-Project",
    ].includes(r.name),
  );
  return {
    date: new Date().toISOString(),
    count: repos.length,
    stars: repos.reduce((s, r) => s + r.stargazers_count, 0),
    langs,
    events: events.map((e) => ({
      date: e.created_at.slice(0, 10),
      type: e.type.replace(/Event$/, ""),
      repo: e.repo.name,
    })),
    repos: [...new Set([...featured, ...recent])].map((r) => ({
      name: r.name,
      description: r.description,
      language: r.language,
      updated: r.updated_at.slice(0, 10),
      featured: featured.includes(r),
      recent: recent.includes(r),
    })),
  };
}
export type Dashboard = Awaited<ReturnType<typeof loadGithub>>;
export async function calendar() {
  const res = await fetch(
    "https://github.com/users/" + profile.github + "/contributions",
    { signal: AbortSignal.timeout(8000), cache: "no-store" },
  );
  const html = await res.text();
  const days = [
    ...html.matchAll(
      /data-date="([\d-]+)"[^>]+><\/td>\s*<tool-tip [^>]*>(No|\d+) contribution/g,
    ),
  ];
  if (days.length < 350) throw Error("No complete calendar");
  return Object.fromEntries(
    days.map(([, date, n]) => [date, n === "No" ? 0 : Number(n)]).sort(),
  );
}
