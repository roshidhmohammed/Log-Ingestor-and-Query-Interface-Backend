const express = require("express");
const { ingestLogs } = require("../controllers/ingest.controller");
const {
  searchLogs,
  getLogsMetrics,
} = require("../controllers/query.controller");
const { getAllLogs } = require("../controllers/log.controller");

const router = express.Router();

router.post("/logs", ingestLogs);
router.get("/logs/search", searchLogs);
router.get("/logs/metrics", getLogsMetrics);
router.get("/logs", getAllLogs);

module.exports = router;
