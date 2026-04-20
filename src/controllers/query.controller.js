const {
  searchLogsService,
  getLogsMetricsService,
} = require("../services/query.service");

const searchLogs = async (req, res) => {
  try {
    const results = await searchLogsService(req.query);
    res.json(results);
  } catch (error) {
    console.error("Error searching logs:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

const getLogsMetrics = async (req, res) => {
  try {
    const data = await getLogsMetricsService();
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch metrics" });
  }
};

module.exports = { searchLogs, getLogsMetrics };
