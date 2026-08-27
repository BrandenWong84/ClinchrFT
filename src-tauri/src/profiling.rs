/**
 * Performance profiling utilities for database queries.
 * 
 * Captures query execution times and provides baseline measurements.
 * Usage: enable with CLINCHRFT_PROFILE_QUERIES=1 environment variable
 */

use std::time::Instant;

/// Query performance metrics
#[derive(Debug, Clone)]
pub struct QueryMetrics {
    pub query_name: String,
    pub execution_ms: f64,
    pub rows_returned: usize,
    pub timestamp: String,
}

/// Simple query timer wrapper
pub struct QueryTimer {
    name: String,
    start: Instant,
}

impl QueryTimer {
    pub fn start(name: &str) -> Self {
        if should_profile() {
            eprintln!("[PROFILE] Starting query: {}", name);
        }
        QueryTimer {
            name: name.to_string(),
            start: Instant::now(),
        }
    }

    pub fn end(self, rows: usize) -> QueryMetrics {
        let elapsed = self.start.elapsed().as_secs_f64() * 1000.0; // Convert to ms
        
        if should_profile() {
            eprintln!(
                "[PROFILE] Query '{}' completed in {:.2}ms, returned {} rows",
                self.name, elapsed, rows
            );
        }

        // Log slow queries (>100ms)
        if elapsed > 100.0 {
            eprintln!(
                "[SLOW_QUERY] '{}' took {:.2}ms (threshold: 100ms)",
                self.name, elapsed
            );
        }

        QueryMetrics {
            query_name: self.name,
            execution_ms: elapsed,
            rows_returned: rows,
            timestamp: chrono::Utc::now().to_rfc3339(),
        }
    }
}

/// Check if profiling is enabled
pub fn should_profile() -> bool {
    std::env::var("CLINCHRFT_PROFILE_QUERIES")
        .ok()
        .map(|v| v == "1" || v == "true")
        .unwrap_or(false)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::thread;
    use std::time::Duration;

    #[test]
    fn test_query_timer_measures_duration() {
        let timer = QueryTimer::start("test_query");
        thread::sleep(Duration::from_millis(50));
        let metrics = timer.end(42);

        assert_eq!(metrics.query_name, "test_query");
        assert!(metrics.execution_ms >= 50.0);
        assert_eq!(metrics.rows_returned, 42);
    }

    #[test]
    fn test_profiling_flag() {
        // Test that profiling can be toggled
        let is_enabled = should_profile();
        // Just verify it returns a bool (will be false in normal test runs)
        assert!(!is_enabled);
    }
}
