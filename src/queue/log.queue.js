const { Queue } = require("bullmq");
const IORedis = require("ioredis");

const connection = new IORedis({
  host: "127.0.0.1",
  port: 6379,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  keepAlive: 1,
});

const logQueue = new Queue("logs", { connection });

let buffer = [];
let timer = null;

const MAX_BATCH = 200; // increase batch size
const FLUSH_INTERVAL = 20; // faster flush

const flush = async () => {
  if (buffer.length === 0) return;

  const batch = buffer;
  buffer = [];

  logQueue.addBulk(batch); // no await
};

const addLogToQueue = (log) => {
  buffer.push({ name: "log", data: log });

  if (buffer.length >= MAX_BATCH) {
    flush();
  } else if (!timer) {
    timer = setTimeout(() => {
      flush();
      timer = null;
    }, FLUSH_INTERVAL);
  }
};

module.exports = { logQueue, addLogToQueue };
