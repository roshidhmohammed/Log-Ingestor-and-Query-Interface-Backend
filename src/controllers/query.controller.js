const { searchLogsService } = require("../services/query.service");

const searchLogs = async (req, res) => {
  try {
    const results = await searchLogsService(req.query);
    res.json(results);
  } catch (error) {
    console.error("Error searching logs:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

module.exports = { searchLogs };
