const KEYWORD_RULES = {
  POTHOLE: ["pothole", "road", "asphalt", "crater", "pavement", "highway", "bump", "pit"],
  GARBAGE: ["garbage", "trash", "waste", "dump", "litter", "rubbish", "bin", "sanitation", "odor", "smell", "debris"],
  STREETLIGHT: ["streetlight", "street light", "lamp", "dark", "bulb", "pole", "lighting", "wire", "sparking"],
  WATER: ["water", "pipe", "leak", "burst", "tap", "supply", "pipeline", "shortage", "drinking", "tanker"],
  DRAINAGE: ["drain", "drainage", "sewer", "sewage", "clogged", "flood", "waterlogging", "manhole", "gutter"],
  TRAFFIC: ["traffic", "signal", "jam", "congestion", "parking", "intersection", "accident", "crosswalk"],
  PUBLIC_SAFETY: ["safety", "crime", "theft", "assault", "harassment", "fire", "danger", "emergency", "violence", "stray"],
  PARK: ["park", "garden", "playground", "bench", "tree", "lawn", "grass", "recreation"],
  ENCROACHMENT: ["encroachment", "illegal", "footpath", "sidewalk", "unauthorized", "hawker", "squatter", "vendor"]
};

const CRITICAL_TERMS = ["fire", "live wire", "electrocution", "collapse", "emergency", "critical", "fatal", "gas leak", "sparking"];
const HIGH_TERMS = ["severe", "dangerous", "urgent", "major", "blocked", "broken", "overflowing", "burst", "unsafe", "hazard", "flooding"];
const LOW_TERMS = ["minor", "small", "paint", "trim", "suggestion", "cosmetic"];

export const classifyGrievance = async ({ title = "", description = "" }) => {
  const lower = `${title} ${description}`.toLowerCase();
  let bestCategory = "OTHER";
  let bestCount = 0;

  for (const [category, keywords] of Object.entries(KEYWORD_RULES)) {
    const count = keywords.reduce((sum, kw) => (lower.includes(kw) ? sum + 1 : sum), 0);
    if (count > bestCount) {
      bestCount = count;
      bestCategory = category;
    }
  }

  let priority = "MEDIUM";
  if (CRITICAL_TERMS.some((term) => lower.includes(term))) {
    priority = "CRITICAL";
  } else if (HIGH_TERMS.some((term) => lower.includes(term))) {
    priority = "HIGH";
  } else if (LOW_TERMS.some((term) => lower.includes(term))) {
    priority = "LOW";
  }

  const confidence = bestCount > 0 ? Math.min(0.95, Number((0.68 + bestCount * 0.08).toFixed(2))) : 0.5;

  return {
    category: bestCategory,
    priority,
    confidence,
    reason: `Automatically routed as ${bestCategory} (${priority} priority) via keyword rules.`
  };
};
