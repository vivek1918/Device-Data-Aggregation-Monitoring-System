const express = require("express")
const { PORT } = require("./config/constants")
const dataRoutes = require("./routes/dataRoutes")
const metaRoutes = require("./routes/metaRoutes")
const { connectRedis } = require("./redisClient")

const app = express()

app.use(express.json())
app.use("/api", dataRoutes)
app.use("/api", metaRoutes)

async function startServer() {
    try {
        await connectRedis()
    } catch (error) {
        console.error("[Redis] Startup warning:", error.message)
    }

    app.listen(PORT, () => {
        console.log(`[API] Server running on http://localhost:${PORT}`)
        console.log(`
  Endpoints:
    GET /api/devices
    GET /api/sensors
    GET /api/data?device=INEM_DEMO&operator=all
    GET /api/data?device=INEM_DEMO&StartTime=2026-03-10T00:00:00Z&EndTime=2026-03-11T00:00:00Z&operator=mean
    GET /api/operators?device=INEM_DEMO&StartTime=2026-03-10T00:00:00Z&EndTime=2026-03-11T00:00:00Z&operator=max
    GET /api/data/excel?device=INEM_DEMO&StartTime=2026-03-10T00:00:00Z&EndTime=2026-03-11T00:00:00Z&operator=consumption
    GET /api/data/excel/raw?device=INEM_DEMO&StartTime=2026-03-10T00:00:00Z&EndTime=2026-03-11T00:00:00Z
    GET /api/device-status?device=INEM_DEMO
    GET /api/aggregation?deviceId=INEM_DEMO&sensor=temperature&periodicity=hourly&startTime=2026-03-25T00:15:00%2B05:30&endTime=2026-03-26T05:45:00%2B05:30&operators=min,max,avg,consumption
    `)
    })
}

startServer()