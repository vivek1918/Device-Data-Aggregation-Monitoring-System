const mqtt = require("mqtt")
const { writeSensorData } = require("./influx")
const { redisClient, connectRedis } = require("./redisClient")

const MQTT_CONFIG = {
    host: "127.0.0.1",
    port: 1883,
    username: "admin",
    password: "server$4321",
    qos: 1,
    clientId: "SUBSCRIBER_" + Date.now()
}

const SUBSCRIBE_TOPIC = "devicesIn/+/data"
const PUBLISH_TOPIC_PREFIX = "devicesOut"

const mqttClient = mqtt.connect(MQTT_CONFIG)

function formatIst(dateValue) {
    return new Date(dateValue).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    })
}

async function init() {
    await connectRedis()
}

mqttClient.on("connect", async () => {
    console.log("[MQTT] Subscriber connected:", MQTT_CONFIG.clientId)

    await init()

    mqttClient.subscribe(SUBSCRIBE_TOPIC, { qos: 1 }, (err) => {
        if (err) {
            console.error("[MQTT] Subscribe error:", err.message)
        } else {
            console.log("[MQTT] Subscribed to topic:", SUBSCRIBE_TOPIC)
        }
    })
})

mqttClient.on("message", async (topic, message) => {
    try {
        const payload = JSON.parse(message.toString())
        const { device: deviceId, time: deviceTime, data: sensorData } = payload

        if (!deviceId || !sensorData || !Array.isArray(sensorData)) {
            console.error("[MQTT] Invalid payload format:", payload)
            return
        }

        const currentDataTime = Date.now()

        console.log(
            `[${formatIst(currentDataTime)} IST] Received data from device: ${deviceId} (${sensorData.length} sensors)`
        )

        await writeSensorData(deviceId, sensorData, deviceTime)

        const lastDataTimeStr = await redisClient.get(`device:${deviceId}:lastDataTime`)
        const lastDataTime = lastDataTimeStr ? parseInt(lastDataTimeStr) : null

        await redisClient.set(`device:${deviceId}:lastDataTime`, currentDataTime.toString())

        const timeoutStr = await redisClient.get("device_timeout")
        const timeout = timeoutStr ? parseInt(timeoutStr) : 6000

        let deviceStatus = "ACTIVE"
        let rssi = 22
        let delta = 0

        if (lastDataTime !== null) {
            delta = currentDataTime - lastDataTime

            if (delta <= timeout) {
                deviceStatus = "ACTIVE"
                rssi = 22
            } else {
                deviceStatus = "INACTIVE"
                rssi = -1
            }
        }

        await redisClient.set(`device:${deviceId}:status`, deviceStatus)

        console.log(
            `[Device: ${deviceId}] Delta: ${delta}ms | Timeout: ${timeout}ms | Status: ${deviceStatus} | RSSI: ${rssi}`
        )

        const publishTopic = `${PUBLISH_TOPIC_PREFIX}/${deviceId}/status`
        const statusPayload = {
            device: deviceId,
            status: deviceStatus,
            rssi: rssi,
            delta: delta,
            timeout: timeout,
            timestamp: currentDataTime
        }

        mqttClient.publish(publishTopic, JSON.stringify(statusPayload), { qos: 1 })
        console.log(`[MQTT] Published status to ${publishTopic}: ${deviceStatus} (RSSI: ${rssi})`)
    } catch (error) {
        console.error("[MQTT] Error processing message:", error.message)
    }
})

mqttClient.on("error", (err) => {
    console.error("[MQTT] Connection error:", err.message)
})