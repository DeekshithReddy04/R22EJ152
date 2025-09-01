
export async function logEvent(source, level, category, message) {
  const log = {
    timestamp: new Date().toISOString(),
    source,    
    level,      
    category,   
    message,    
  };

  try {
    const existing = JSON.parse(localStorage.getItem("afford_logs_v1") || "[]");

    existing.push(log);
    if (existing.length > 100) existing.shift();

    localStorage.setItem("afford_logs_v1", JSON.stringify(existing));
  } catch (e) {
    console.error("Logging failed:", e);
  }

  console[level === "error" ? "error" : "log"](
    `[${log.timestamp}] [${log.source}] [${log.level}] [${log.category}] ${log.message}`
  );
}
