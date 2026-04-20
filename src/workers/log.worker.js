const { Worker } = require("bullmq");
const IORedis = require("ioredis");
const { client } = require("../config/elastic");

const connection = new IORedis({
  host: "127.0.0.1",
  port: 6379,
  maxRetriesPerRequest: null,
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  keepAlive: 1,
});

console.log("Worker started...");

let buffer = [];

const flush = async () => {
  if (buffer.length === 0) return;

  const body = buffer.flatMap((doc) => [{ index: { _index: "logs" } }, doc]);

  await client.bulk({ body });

  console.log(`Inserted ${buffer.length} logs`);

  buffer = [];
};

setInterval(flush, 2000);

new Worker(
  "logs",
  async (job) => {
    console.log("Processing log:", job.data);

    buffer.push(job.data);

    if (buffer.length >= 500) {
      await flush();
    }
  },
  { connection },
);
