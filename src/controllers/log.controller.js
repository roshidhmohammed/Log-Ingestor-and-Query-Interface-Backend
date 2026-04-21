const {
  getAllLogsService,
  getLogsMetricsService,
} = require("../services/log.service.js");

const getAllLogs = async (req, res) => {
  try {
    const data = await getAllLogsService(req.query);

    // Emit fetched logs (optional)
    if (global.io) {
      global.io.emit("logs-fetched", data.logs);
    }

    res.json(data);
  } catch (error) {
    console.error("Get Logs Error:", error);
    res.status(500).json({ error: "Failed to fetch logs" });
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

module.exports = {
  getAllLogs,
  getLogsMetrics,
};
