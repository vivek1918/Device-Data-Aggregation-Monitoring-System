const express = require("express")
const { query, validationResult } = require("express-validator")
const { fetchDevices, fetchSensors } = require("../services/influxService")
const { redisClient } = require("../redisClient")

const router = express.Router()

const deviceIdValidation = query("device")
    .exists({ checkFalsy: true })
    .withMessage("device query parameter is required")
    .bail()
    .custom((value) => typeof value === "string" && value.trim().length > 0)
    .withMessage("device must be a non-empty string")
    .customSanitizer((value) => String(value).trim())

const validateMetaQuery = (validations) => [
    ...validations,
    (request, response, next) => {
        const errors = validationResult(request)
        if (!errors.isEmpty()) {
            return response.status(400).json({
                error: "Validation failed",
                details: errors.array().map((item) => ({
                    field: item.path,
                    message: item.msg
                }))
            })
        }

        return next()
    }
]

router.get("/devices", async (_request, response) => {
    try {
        const devices = await fetchDevices()
        response.json({ devices })
    } catch (error) {
        console.error("Devices query error:", error.message)
        response.status(500).json({ error: "Failed to fetch devices" })
    }
})

router.get("/sensors", async (_request, response) => {
    try {
        const sensors = await fetchSensors()
        response.json({ sensors })
    } catch (error) {
        console.error("Sensors query error:", error.message)
        response.status(500).json({ error: "Failed to fetch sensors" })
    }
})

router.get("/device-status", validateMetaQuery([deviceIdValidation]), async (request, response) => {
    try {
        const { device: deviceId } = request.query

        if (!redisClient.isOpen) {
            return response.status(503).json({ error: "Redis is not connected" })
        }

        const status = await redisClient.get(`device:${deviceId}:status`) || "UNKNOWN"
        const lastDataTimeString = await redisClient.get(`device:${deviceId}:lastDataTime`)
        const timeoutString = await redisClient.get("device_timeout")
        const timeout = timeoutString ? parseInt(timeoutString, 10) : 6000
        const lastDataTime = lastDataTimeString ? parseInt(lastDataTimeString, 10) : null
        const rssi = status === "ACTIVE" ? 22 : status === "INACTIVE" ? -1 : 0

        response.json({
            device: deviceId,
            status,
            rssi,
            timeout,
            lastDataTime,
            lastDataAt: lastDataTime ? new Date(lastDataTime).toISOString() : null
        })
    } catch (error) {
        console.error("Device status error:", error.message)
        response.status(500).json({ error: "Failed to fetch device status" })
    }
})

module.exports = router