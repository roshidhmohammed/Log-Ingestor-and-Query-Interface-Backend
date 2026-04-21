const { client } = require("../config/elastic");

const getAllLogsService = async (query) => {
  const {
    page = 1,
    limit = 10,
    level,
    resourceId,
    startTime,
    endTime,
    search,
  } = query;

  const from = (page - 1) * limit;

  const must = [];
  const filter = [];

  //  Full-text search (message)
  if (search) {
    must.push({
      match: {
        message: search,
      },
    });
  }

  // Filters
  if (level) {
    filter.push({ term: { level } });
  }

  if (resourceId) {
    filter.push({ term: { resourceId } });
  }

  // Date range filter
  if (startTime && endTime) {
    filter.push({
      range: {
        timestamp: {
          gte: startTime,
          lte: endTime,
        },
      },
    });
  }

  const result = await client.search({
    index: "logs",
    from,
    size: limit,
    sort: [
      {
        timestamp: {
          order: "desc", // latest first
        },
      },
    ],
    query: {
      bool: {
        must,
        filter,
      },
    },
  });

  return {
    total: result.hits.total.value,
    page: Number(page),
    limit: Number(limit),
    logs: result.hits.hits.map((hit) => hit._source),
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

module.exports = {
  getAllLogsService,
  getLogsMetricsService,
};
