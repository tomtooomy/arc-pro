module.exports = {
  apps: [
    {
      name: 'arc-pro',
      script: 'python3',
      args: '-m http.server 8080 --bind 0.0.0.0',
      cwd: '/root/CascadeProjects/arc-pro',
      interpreter: 'none',
      autorestart: true,
      max_restarts: 50,
      restart_delay: 1000,
      watch: false,
      out_file: '/root/.pm2/logs/arc-pro.out.log',
      error_file: '/root/.pm2/logs/arc-pro.err.log',
      env: { PYTHONUNBUFFERED: '1' },
    },
  ],
};
