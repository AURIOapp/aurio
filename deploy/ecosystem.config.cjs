module.exports = {
  apps: [
    {
      name: "aurio-web",
      cwd: "/opt/aurio",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3000",
      interpreter: "node",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
      autorestart: true,
      max_memory_restart: "700M",
    },
    {
      name: "aurio-worker",
      cwd: "/opt/aurio",
      script: "scripts/agent-worker.mjs",
      interpreter: "node",
      env: {
        AURIO_BASE_URL: "http://127.0.0.1:3000",
        AURIO_DB_PATH: "/opt/aurio/data/aurio.db",
      },
      autorestart: true,
    },
  ],
};
