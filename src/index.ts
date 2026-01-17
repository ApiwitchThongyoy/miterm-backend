import { serve } from '@hono/node-server'
import { Hono } from 'hono'
import treatmentrecordRoutes from './TreatmentRecord/index.js'

const app = new Hono()

app.route('/api/treatmentrecord', treatmentrecordRoutes)

serve({
  fetch: app.fetch,
  port: 3000
}, (info) => {
  console.log(`Server is running on http://localhost:${info.port}`)
})
