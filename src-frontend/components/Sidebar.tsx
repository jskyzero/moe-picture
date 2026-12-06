import { FormEvent, useEffect, useState } from "react";
import {
  Activity,
  Clock,
  Heart,
  Search,
  Settings,
  X,
} from "lucide-react";
import { useI18n } from "../i18n";
import { useAppStore } from "../stores/useAppStore";
import { ALL_SITES } from "../models";

export function Sidebar() {
  const { t } = useI18n();
  const {
    activeView,
    site,
    searchTag,
    sidebarCollapsed,
    library,
    selectSite,
    searchByTag,
    setActiveView,
    setPerfModalOpen,
    toggleSidebar,
  } = useAppStore();

  const [query, setQuery] = useState(searchTag);

  useEffect(() => {
    setQuery(searchTag);
  }, [searchTag]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void searchByTag(query);
  };

  const handleClearSearch = () => {
    setQuery("");
    if (searchTag) {
      void searchByTag("");
    }
  };

  return (
    <aside
      className={`acrylic-pane relative z-20 flex h-full shrink-0 flex-col border-r transition-all duration-200 ${
        sidebarCollapsed ? "w-[58px]" : "w-[228px]"
      }`}
    >
      {/* Tag Search Box */}
      <div className="p-2.5">
        {sidebarCollapsed ? (
          <button
            onClick={toggleSidebar}
            title={t.searchTooltip}
            className="flex h-9 w-full items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--well-bg)] text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
          >
            <Search className="h-4 w-4" />
          </button>
        ) : (
          <form onSubmit={handleSubmit} className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="h-9 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--input-bg)] pr-7 pl-8 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition focus:border-pink-400/60 focus:bg-[var(--input-focus-bg)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={handleClearSearch}
                title={t.clearSearch}
                className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </form>
        )}
      </div>

      {/* Booru Sites */}
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-2">
        {!sidebarCollapsed && (
          <div className="px-2.5 pt-1 pb-1.5 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            {t.sources}
          </div>
        )}

        {ALL_SITES.map((s) => {
          const isActive = activeView === "gallery" && site === s.id;
          const desc = t.siteDesc[s.id];
          return (
            <button
              key={s.id}
              onClick={() => void selectSite(s.id)}
              title={sidebarCollapsed ? `${s.label} — ${desc}` : desc}
              className={`group relative flex w-full items-center rounded-lg py-1.5 text-left text-[13px] transition ${
                sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
              } ${
                isActive
                  ? "bg-[var(--active-bg)] font-medium text-[var(--text-primary)] shadow-[inset_0_1px_0_var(--specular-top),0_1px_2px_rgba(0,0,0,0.06)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
              }`}
            >
              {isActive && (
                <span className="absolute top-2 bottom-2 left-0.5 w-[3px] rounded-full bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.75)]" />
              )}
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[12px] font-bold tracking-tight transition ${
                  isActive
                    ? "bg-[var(--accent-pill-bg)] text-[var(--accent-text)] ring-1 ring-[var(--accent-pill-ring)]"
                    : "bg-[var(--badge-bg)] text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]"
                }`}
              >
                {s.initial}
              </span>
              {!sidebarCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="truncate leading-tight">{s.label}</div>
                </div>
              )}
            </button>
          );
        })}

        <div className="my-2.5 border-t border-[var(--border-subtle)]" />

        {!sidebarCollapsed && (
          <div className="px-2.5 pb-1.5 text-[10.5px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
            {t.library}
          </div>
        )}

        <button
          onClick={() => setActiveView("favorites")}
          title={t.favorites}
          className={`group relative flex w-full items-center rounded-lg py-2 text-left text-[13px] transition ${
            sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
          } ${
            activeView === "favorites"
              ? "bg-[var(--active-bg)] font-medium text-[var(--text-primary)] shadow-[inset_0_1px_0_var(--specular-top),0_1px_2px_rgba(0,0,0,0.06)]"
              : "text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
          }`}
        >
          {activeView === "favorites" && (
            <span className="absolute top-2 bottom-2 left-0.5 w-[3px] rounded-full bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.75)]" />
          )}
          <Heart
            className={`h-4 w-4 shrink-0 ${
              activeView === "favorites"
                ? "fill-current text-[var(--accent-text)]"
                : "text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]"
            }`}
          />
          {!sidebarCollapsed && (
            <>
              <span className="flex-1 truncate">{t.favorites}</span>
              {library.favorites.length > 0 && (
                <span className="rounded-full bg-[var(--badge-bg)] px-1.5 py-0.5 text-[10.5px] text-[var(--text-secondary)]">
                  {library.favorites.length}
                </span>
              )}
            </>
          )}
        </button>

        <button
          onClick={() => setActiveView("history")}
          title={t.history}
          className={`group relative flex w-full items-center rounded-lg py-2 text-left text-[13px] transition ${
            sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
          } ${
            activeView === "history"
              ? "bg-[var(--active-bg)] font-medium text-[var(--text-primary)] shadow-[inset_0_1px_0_var(--specular-top),0_1px_2px_rgba(0,0,0,0.06)]"
              : "text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
          }`}
        >
          {activeView === "history" && (
            <span className="absolute top-2 bottom-2 left-0.5 w-[3px] rounded-full bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.75)]" />
          )}
          <Clock
            className={`h-4 w-4 shrink-0 ${
              activeView === "history"
                ? "text-[var(--accent-text)]"
                : "text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]"
            }`}
          />
          {!sidebarCollapsed && (
            <>
              <span className="flex-1 truncate">{t.history}</span>
              {library.history.length > 0 && (
                <span className="rounded-full bg-[var(--badge-bg)] px-1.5 py-0.5 text-[10.5px] text-[var(--text-secondary)]">
                  {library.history.length}
                </span>
              )}
            </>
          )}
        </button>
      </nav>

      {/* Footer Actions */}
      <div className="space-y-0.5 border-t border-[var(--border-subtle)] p-2">
        <button
          onClick={() => setPerfModalOpen(true)}
          title={t.performance}
          className={`flex w-full items-center rounded-lg py-2 text-[13px] text-[var(--text-secondary)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)] ${
            sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
          }`}
        >
          <Activity className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
          {!sidebarCollapsed && <span className="truncate">{t.performance}</span>}
        </button>

        <button
          onClick={() => setActiveView("settings")}
          title={t.settings}
          className={`relative flex w-full items-center rounded-lg py-2 text-[13px] transition ${
            sidebarCollapsed ? "justify-center px-0" : "gap-2.5 px-2.5"
          } ${
            activeView === "settings"
              ? "bg-[var(--active-bg)] font-medium text-[var(--text-primary)] shadow-[inset_0_1px_0_var(--specular-top),0_1px_2px_rgba(0,0,0,0.06)]"
              : "text-[var(--text-secondary)] hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
          }`}
        >
          {activeView === "settings" && (
            <span className="absolute top-2 bottom-2 left-0.5 w-[3px] rounded-full bg-pink-400 shadow-[0_0_8px_rgba(244,114,182,0.75)]" />
          )}
          <Settings
            className={`h-4 w-4 shrink-0 ${
              activeView === "settings"
                ? "text-[var(--accent-text)]"
                : "text-[var(--text-muted)]"
            }`}
          />
          {!sidebarCollapsed && <span className="truncate">{t.settings}</span>}
        </button>
      </div>
    </aside>
  );
}
