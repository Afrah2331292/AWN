// External APIs (no keys needed). Both are rate-limited, so errors are surfaced to the UI.
const get = async (url, opts) => { const r = await fetch(url, opts); if (!r.ok) throw new Error(`Request failed (${r.status})`); return r.json(); };
export const searchPapers = async (topic) => {
  const d = await get(`https://api.openalex.org/works?search=${encodeURIComponent(topic)}&per-page=6&sort=cited_by_count:desc`);
  return d.results.map((w) => ({ id: w.id, title: w.display_name, year: w.publication_year, cites: w.cited_by_count, url: w.doi || w.id }));
};
export const searchRepos = async (topic) => {
  const d = await get(`https://api.github.com/search/repositories?q=${encodeURIComponent(topic)}+in:topics,description&sort=stars&per_page=6`, { headers: { Accept: 'application/vnd.github+json' } });
  return d.items.map((r) => ({ id: r.id, name: r.full_name, desc: r.description, stars: r.stargazers_count, url: r.html_url }));
};
