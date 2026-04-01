const mqtt = require("mqtt")

const DEVICE_ID = "INEM_STRING_DEMO"
const PUBLISH_TOPIC = `devicesIn/${DEVICE_ID}/data`
const MAX_VALUE = 100
const MIN_VALUE = 10
let mqttClient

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

function randomValue(min = MIN_VALUE, max = MAX_VALUE) {
    return (Math.random() * (max - min)) + min
}

function randomStringFloat(min = MIN_VALUE, max = MAX_VALUE) {
    return randomValue(min, max).toFixed(3)
}

function publishData() {
    setInterval(() => {
        console.log("[Publisher] Sending string-float data for", DEVICE_ID)

        const dataPacket = {
            device: DEVICE_ID,
            time: Date.now(),
            data: [
                { tag: "ACTIVE", value: randomStringFloat() },
                { tag: "CUR1", value: randomStringFloat() },
                { tag: "CUR2", value: randomStringFloat() },
                { tag: "CUR3", value: randomStringFloat() },
                { tag: "FREQ", value: randomStringFloat() },
                { tag: "MD", value: randomStringFloat() },
                { tag: "MDKW", value: randomStringFloat() },
                { tag: "PF1", value: randomStringFloat() },
                { tag: "PF2", value: randomStringFloat() },
                { tag: "PF3", value: randomStringFloat() },
                { tag: "PFAVG", value: randomStringFloat() },
                { tag: "REACTIVE", value: randomStringFloat() },
                { tag: "VOLTS1", value: randomStringFloat() },
                { tag: "VOLTS2", value: randomStringFloat() },
                { tag: "VOLTS3", value: randomStringFloat() },
                { tag: "W1", value: randomStringFloat() },
                { tag: "W2", value: randomStringFloat() },
                { tag: "W3", value: randomStringFloat() },
                { tag: "D18", value: randomStringFloat() },
                { tag: "D19", value: randomStringFloat() },
                { tag: "D20", value: randomStringFloat() },
                { tag: "D21", value: randomStringFloat() },
                { tag: "D22", value: randomStringFloat() },
                { tag: "D23", value: randomStringFloat() },
                { tag: "D24", value: randomStringFloat() },
                { tag: "D25", value: randomStringFloat() },
                { tag: "D26", value: randomStringFloat() },
                { tag: "D27", value: randomStringFloat() },
                { tag: "D28", value: randomStringFloat() },
                { tag: "D29", value: randomStringFloat() },
                { tag: "D30", value: randomStringFloat() },
                { tag: "D31", value: randomStringFloat() },
                { tag: "D32", value: randomStringFloat() },
                { tag: "D33", value: randomStringFloat() },
                { tag: "D34", value: randomStringFloat() },
                { tag: "D35", value: randomStringFloat() },
                { tag: "D36", value: randomStringFloat() },
                { tag: "RSSI", value: randomStringFloat(16, 32) }
            ]
        }

        mqttClient.publish(PUBLISH_TOPIC, JSON.stringify(dataPacket))
        console.log("[Publisher] Published at (IST)", formatIst(Date.now()))
    }, 6000)
}

const MQTT_CONFIG = {
    host: "127.0.0.1",
    port: 1883,
    username: "admin",
    password: "server$4321",
    qos: 1,
    clientId: "PUBLISHER_STRING_" + Date.now()
}

mqttClient = mqtt.connect(MQTT_CONFIG)

mqttClient.on("connect", () => {
    console.log("[MQTT] String publisher connected:", MQTT_CONFIG.clientId)
    publishData()
})

mqttClient.on("error", (err) => {
    console.error("[MQTT] Connection error:", err.message)
})
