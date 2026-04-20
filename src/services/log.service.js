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

  // 🔍 Full-text search (message)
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

module.exports = {
  getAllLogsService,
};
