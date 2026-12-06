import { useEffect, useState } from "react";
import { Activity, Cpu, Download, HardDrive, MemoryStick, X } from "lucide-react";
import { useI18n } from "../i18n";
import { api } from "../services/api";
import { useAppStore } from "../stores/useAppStore";
import type { PerfSnapshot } from "../models";

export function PerformanceModal() {
  const { t } = useI18n();
  const { perfModalOpen, setPerfModalOpen } = useAppStore();
  const [samples, setSamples] = useState<PerfSnapshot[]>([]);

  useEffect(() => {
    if (!perfModalOpen) return;
    let active = true;

    const poll = async () => {
      try {
        const snap = await api.getPerfSnapshot();
        if (active) {
          setSamples((prev) => [...prev.slice(-29), snap]);
        }
      } catch {
        // ignore
      }
    };

    void poll();
    const id = window.setInterval(() => void poll(), 1000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, [perfModalOpen]);

  if (!perfModalOpen) return null;

  const latest = samples[samples.length - 1];
  const prev = samples[samples.length - 2];

  const memDelta = latest && prev ? latest.memory_mb - prev.memory_mb : 0;

  return (
    <div
      className="acrylic-lightbox-veil fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={() => setPerfModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="acrylic-pill w-full max-w-lg rounded-2xl p-5 text-[var(--text-primary)]"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[15px] font-semibold">
            <Activity className="h-4.5 w-4.5 text-[var(--accent-text)]" />
            <span>{t.performance}</span>
          </div>
          <button
            onClick={() => setPerfModalOpen(false)}
            className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--hover-bg)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <MetricCard
            icon={<MemoryStick className="h-4 w-4 text-sky-500" />}
            label={t.perfMemory}
            value={latest ? `${latest.memory_mb.toFixed(1)} MB` : "--"}
            sub={
              latest
                ? t.perfMemoryDelta(
                    `${memDelta >= 0 ? "+" : ""}${memDelta.toFixed(2)}`,
                  )
                : t.perfSampling
            }
          />
          <MetricCard
            icon={<Cpu className="h-4 w-4 text-[var(--accent-text)]" />}
            label={t.perfCpu}
            value={latest ? `${latest.cpu_percent.toFixed(1)} %` : "--"}
            sub={t.perfRealtime}
          />
          <MetricCard
            icon={<HardDrive className="h-4 w-4 text-emerald-500" />}
            label={t.perfDiskRead}
            value={latest ? `${latest.disk_read_delta_kb.toFixed(1)} KB/s` : "--"}
            sub={
              latest ? t.perfTotal(latest.disk_read_total_mb.toFixed(2)) : "--"
            }
          />
          <MetricCard
            icon={<HardDrive className="h-4 w-4 text-amber-500" />}
            label={t.perfDiskWrite}
            value={
              latest ? `${latest.disk_write_delta_kb.toFixed(1)} KB/s` : "--"
            }
            sub={
              latest ? t.perfTotal(latest.disk_write_total_mb.toFixed(2)) : "--"
            }
          />
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--well-bg)] px-3.5 py-2.5 text-[12.5px]">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Download className="h-4 w-4 text-[var(--accent-text)]" />
            <span>{t.perfDownloads}</span>
          </div>
          <span className="font-mono text-[14px] font-semibold text-[var(--accent-text)]">
            {latest ? latest.active_downloads : 0}
          </span>
        </div>

        {samples.length > 1 && (
          <div className="mt-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--well-bg)] p-3">
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
              <span>{t.perfTrend(samples.length)}</span>
              <span>{t.perfUnitMb}</span>
            </div>
            <Sparkline values={samples.map((s) => s.memory_mb)} />
          </div>
        )}
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--well-bg)] p-3.5">
      <div className="flex items-center gap-1.5 text-[11.5px] text-[var(--text-secondary)]">
        {icon}
        <span>{label}</span>
      </div>
      <div className="mt-1.5 font-mono text-[18px] font-semibold text-[var(--text-primary)]">
        {value}
      </div>
      <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{sub}</div>
    </div>
  );
}

function Sparkline({ values }: { values: number[] }) {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = Math.max(max - min, 1);
  const points = values
    .map((v, i) => {
      const x = (i / Math.max(values.length - 1, 1)) * 100;
      const y = 32 - ((v - min) / span) * 26 - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  return (
    <svg viewBox="0 0 100 32" className="h-9 w-full overflow-visible">
      <polyline
        fill="none"
        stroke="rgb(244, 114, 182)"
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
        points={points}
      />
    </svg>
  );
}
