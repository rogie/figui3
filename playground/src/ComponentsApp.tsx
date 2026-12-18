import { memo, useState } from "react";
import ThemeToggle from "./components/ThemeToggle";
import { componentGroups } from "./data/componentGallery";
import { useTheme } from "./hooks/useTheme";
import "./ComponentsApp.css";

const components = Object.entries(componentGroups).flatMap(([group, items]) =>
  items.map((item) => ({ ...item, group })),
);

// Keep live elements mounted during search so edits survive filtering.
const Preview = memo(function Preview({ markup }: { markup: string }) {
  return (
    <div className="gallery-preview" dangerouslySetInnerHTML={{ __html: markup }} />
  );
});

export default function ComponentsApp() {
  const { isDark, setTheme } = useTheme();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const words = query.trim().toLowerCase().split(/[\s-]+/);
  const matches = components.filter(({ tag, group }) =>
    (category === "All" || group === category) &&
    words.every((word) => tag.includes(word)),
  );

  return (
    <main className="gallery">
      <header className="gallery-header">
        <div className="gallery-title">
          <span className="gallery-logo" aria-hidden="true"><i /><i /><i /><i /></span>
          <a href="/propskit">FigUI3</a>
          <span aria-hidden="true">/</span>
          <h1>Components</h1>
          <span className="gallery-count" aria-live="polite">{matches.length}</span>
        </div>
        <div className="gallery-tools">
          <fig-input-text
            type="search"
            placeholder="Search components…"
            aria-label="Search components"
            value={query}
            onInput={(event: React.FormEvent<HTMLElement>) =>
              setQuery((event.currentTarget as HTMLElement & { value: string }).value)
            }
          ></fig-input-text>
          <ThemeToggle isDark={isDark} setTheme={setTheme} />
        </div>
      </header>
      <div className="gallery-filters" role="group" aria-label="Component category">
        {["All", ...Object.keys(componentGroups)].map((name) => (
          <button
            type="button"
            key={name}
            aria-pressed={category === name}
            onClick={() => setCategory(name)}
          >
            {name}
          </button>
        ))}
      </div>
      {matches.length === 0 && (
        <div className="gallery-empty">
          No matching components
          <button onClick={() => { setQuery(""); setCategory("All"); }}>Clear filters</button>
        </div>
      )}
      <div className="gallery-grid">
        {components.map((item) => (
          <article key={item.tag} id={item.tag} hidden={!matches.includes(item)}>
            <Preview markup={item.markup} />
            <a href={item.href} aria-label={`Open ${item.tag} in PropsKit`}>
              <code>{item.tag}</code>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M4 12 12 4M5 4h7v7" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </a>
          </article>
        ))}
      </div>
    </main>
  );
}
