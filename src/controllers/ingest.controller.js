const { logSchema } = require("../validators/log.validator");
const { addLogToQueue } = require("../queue/log.queue");

const ingestLogs = async (req, res) => {
  try {
    // const parsed = logSchema.parse(req.body);

    //  addLogToQueue(parsed);
    await addLogToQueue(req.body); // skip validation

    return res.status(202).end();
  } catch (error) {
    // Better error handling for validation vs unknown errors
    if (error.name === "ZodError") {
      return res.status(400).json({
        error: "Invalid log format",
        details: error.errors,
      });
    }

    console.error("Ingest error:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

module.exports = { ingestLogs };
