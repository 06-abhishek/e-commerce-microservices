module.exports = {
    apps: [
      {
        name: 'harborleaf_backend',
        script: 'node_modules/.bin/ts-node',
        args: './src/index.ts',
        instances: 'max', // or "max" to auto scale based on CPU count
        exec_mode: 'cluster',
        env: {
          NODE_ENV: 'production'
        }
      }
    ]
  }
