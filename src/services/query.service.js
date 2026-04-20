const { client } = require("../config/elastic");

const searchLogsService = async (params) => {
  const {
    level,
    query,
    message,
    resourceId,
    traceId,
    spanId,
    commit,
    parentResourceId,
    startTime,
    endTime,
    page = 1,
    limit = 50,
  } = params;

  const must = [];
  const filter = [];

  const textToSearch = query || message;

  if (textToSearch) {
    const isRegex = /[.*+?^${}()|[\]\\]/.test(textToSearch); //  detect regex chars

    if (isRegex) {
      // Regexp search: run across all key text fields in parallel
      must.push({
        bool: {
          should: [
            {
              regexp: {
                message: {
                  value: textToSearch,
                  flags: "ALL",
                  case_insensitive: true,
                },
              },
            },
            {
              regexp: {
                resourceId: {
                  value: textToSearch,
                  flags: "ALL",
                  case_insensitive: true,
                },
              },
            },
            {
              regexp: {
                level: {
                  value: textToSearch,
                  flags: "ALL",
                  case_insensitive: true,
                },
              },
            },
            {
              regexp: {
                traceId: {
                  value: textToSearch,
                  flags: "ALL",
                  case_insensitive: true,
                },
              },
            },
            {
              regexp: {
                spanId: {
                  value: textToSearch,
                  flags: "ALL",
                  case_insensitive: true,
                },
              },
            },
            {
              regexp: {
                commit: {
                  value: textToSearch,
                  flags: "ALL",
                  case_insensitive: true,
                },
              },
            },
            {
              regexp: {
                "metadata.parentResourceId": {
                  value: textToSearch,
                  flags: "ALL",
                  case_insensitive: true,
                },
              },
            },
          ],
          minimum_should_match: 1,
        },
      });
    } else {
      // Full-text search: multi_match across all analysed text fields
      must.push({
        multi_match: {
          query: textToSearch,
          fields: [
            "message^3", // boost message matches (most relevant)
            "resourceId^2",
            "level",
            "traceId",
            "spanId",
            "commit",
            "metadata.parentResourceId",
          ],
          type: "best_fields", // score by best matching field
          fuzziness: "AUTO", // tolerate typos (e.g. "erorr" → "error")
          operator: "and", // all terms must appear (more precise)
        },
      });
    }
  }

  if (level) filter.push({ term: { level } });
  if (resourceId) filter.push({ term: { resourceId } });
  if (traceId) filter.push({ term: { traceId } });
  if (spanId) filter.push({ term: { spanId } });
  if (commit) filter.push({ term: { commit } });
  if (parentResourceId)
    filter.push({ term: { "metadata.parentResourceId": parentResourceId } });

  if (startTime || endTime) {
    const range = {};
    if (startTime) range.gte = startTime;
    if (endTime) range.lte = endTime;
    filter.push({ range: { timestamp: range } });
  }

  const from = (page - 1) * limit;

  const result = await client.search({
    index: "logs",
    from,
    size: Number(limit),
    sort: [{ timestamp: { order: "desc" } }],
    query: {
      bool: {
        must,
        filter,
      },
    },
    //  return highlighted snippets so the UI can bold matched terms
    highlight: {
      fields: {
        message: { pre_tags: ["<mark>"], post_tags: ["</mark>"] },
        resourceId: { pre_tags: ["<mark>"], post_tags: ["</mark>"] },
      },
    },
  });

  const hits = result.hits.hits;

  return {
    data: hits.map((hit) => ({
      ...hit._source,
      highlights: hit.highlight || {}, //  attach highlights for the frontend
    })),
    total: result.hits.total.value,
    hasMore: from + hits.length < result.hits.total.value,
  };
};

const getLogsMetricsService = async () => {
  const result = await client.search({
    index: "logs",
    size: 0, // only aggregations
    aggs: {
      total_logs: {
        value_count: {
          field: "level",
        },
      },
      levels: {
        terms: {
          field: "level",
          size: 10,
        },
      },
      top_service: {
        terms: {
          field: "resourceId",
          size: 1,
        },
      },
      error_logs: {
        filter: {
          term: { level: "error" },
        },
      },
    },
  });

  const totalLogs = result.aggregations.total_logs.value;

  const levelBuckets = result.aggregations.levels.buckets;

  const levelCounts = {
    ERROR: 0,
    WARN: 0,
    INFO: 0,
    DEBUG: 0,
    FATAL: 0,
  };

  levelBuckets.forEach((bucket) => {
    const key = bucket.key.toUpperCase();
    levelCounts[key] = bucket.doc_count;
  });

  const errorCount = result.aggregations.error_logs.doc_count;

  const errorRate = totalLogs ? ((errorCount / totalLogs) * 100).toFixed(2) : 0;

  const topService = result.aggregations.top_service.buckets[0]?.key || null;

  return {
    totalLogs,
    errorRate: `${errorRate}%`,
    topService,
    levels: levelCounts,
  };
};

module.exports = { searchLogsService, getLogsMetricsService };
