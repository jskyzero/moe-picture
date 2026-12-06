use crate::models::PerfSnapshot;
use chrono::Utc;
use sysinfo::{Pid, ProcessesToUpdate, System};

pub struct PerfMonitor {
    system: System,
    pid: Pid,
}

impl PerfMonitor {
    pub fn new() -> Self {
        let mut system = System::new();
        let pid = Pid::from_u32(std::process::id());
        system.refresh_processes(ProcessesToUpdate::Some(&[pid]), true);
        Self { system, pid }
    }

    pub fn snapshot(&mut self, active_downloads: usize) -> PerfSnapshot {
        self.system
            .refresh_processes(ProcessesToUpdate::Some(&[self.pid]), true);

        let (memory_mb, cpu_percent, read_delta_kb, write_delta_kb, read_total_mb, write_total_mb) =
            if let Some(proc_info) = self.system.process(self.pid) {
                let disk = proc_info.disk_usage();
                (
                    proc_info.memory() as f64 / (1024.0 * 1024.0),
                    proc_info.cpu_usage(),
                    disk.read_bytes as f64 / 1024.0,
                    disk.written_bytes as f64 / 1024.0,
                    disk.total_read_bytes as f64 / (1024.0 * 1024.0),
                    disk.total_written_bytes as f64 / (1024.0 * 1024.0),
                )
            } else {
                (0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
            };

        PerfSnapshot {
            memory_mb,
            cpu_percent,
            disk_read_delta_kb: read_delta_kb,
            disk_write_delta_kb: write_delta_kb,
            disk_read_total_mb: read_total_mb,
            disk_write_total_mb: write_total_mb,
            active_downloads,
            timestamp_ms: Utc::now().timestamp_millis(),
        }
    }
}
