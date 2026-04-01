const axios = require("axios")

const INFLUX_URL = "http://127.0.0.1:8086/write?db=iot_data&precision=ms"
const STRING_DEVICE_ID = "INEM_STRING_DEMO"

function escapeFieldKey(value) {
    return String(value).replace(/([ ,=])/g, "\\$1")
}

function escapeStringFieldValue(value) {
    return String(value).replace(/\\/g, "\\\\").replace(/"/g, "\\\"")
}

function toInfluxFieldPair(tag, value) {
    const key = escapeFieldKey(tag)

    if (typeof value === "string") {
        return `${key}="${escapeStringFieldValue(value)}"`
    }

    if (typeof value === "number" && Number.isFinite(value)) {
        return `${key}=${value}`
    }

    if (typeof value === "boolean") {
        return `${key}=${value}`
    }

    return `${key}="${escapeStringFieldValue(value)}"`
}

function toSensorFieldPairs(sensor) {
    const tag = String(sensor.tag)
    const rawValue = sensor.value

    return [toInfluxFieldPair(tag, rawValue)]
}

function toStringDeviceFieldPairs(sensor) {
    const tag = String(sensor.tag)
    const rawValue = sensor.value

    if (typeof rawValue !== "string") {
        return [toInfluxFieldPair(tag, rawValue)]
    }

    const stringValue = String(rawValue)
    return [toInfluxFieldPair(`${tag}_value_string`, stringValue)]
}

async function writeSensorData(deviceId, sensorData, timestamp) {
    const arrivedAt = Date.now()
    const fields = sensorData
        .flatMap((sensor) => {
            if (deviceId === STRING_DEVICE_ID) {
                return toStringDeviceFieldPairs(sensor)
            }

            return toSensorFieldPairs(sensor)
        })
        .join(",")

    const lineProtocol = `sensor_data,device=${deviceId} ${fields},arrivedAt=${arrivedAt}i ${timestamp}`

    try {
        const response = await axios.post(
            INFLUX_URL,
            lineProtocol,
            {
                headers: {
                    "Content-Type": "text/plain"
                }
            }
        )

        if (response.status === 204) {
            console.log(`[InfluxDB] Data written for device: ${deviceId} (${sensorData.length} fields, arrivedAt: ${arrivedAt})`)
        }
    } catch (error) {
        if (error.response) {
            console.error(
                "[InfluxDB] Error writing:",
                `status=${error.response.status}`,
                `body=${JSON.stringify(error.response.data)}`
            )
        } else {
            console.error("[InfluxDB] Error writing:", error.message)
        }
    }
}

module.exports = { writeSensorData }