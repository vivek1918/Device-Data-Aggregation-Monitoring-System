const mqtt = require("mqtt")

const DEVICE_ID = "INEM_DEMO"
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

function publishData() {
    setInterval(() => {
        console.log("[Publisher] Sending data for", DEVICE_ID)

        const dataPacket = {
            device: DEVICE_ID,
            time: Date.now(),
            data: [
                { tag: "ACTIVE", value: randomValue() },
                { tag: "CUR1", value: randomValue() },
                { tag: "CUR2", value: randomValue() },
                { tag: "CUR3", value: randomValue() },
                { tag: "FREQ", value: randomValue() },
                { tag: "MD", value: randomValue() },
                { tag: "MDKW", value: randomValue() },
                { tag: "PF1", value: randomValue() },
                { tag: "PF2", value: randomValue() },
                { tag: "PF3", value: randomValue() },
                { tag: "PFAVG", value: randomValue() },
                { tag: "REACTIVE", value: randomValue() },
                { tag: "VOLTS1", value: randomValue() },
                { tag: "VOLTS2", value: randomValue() },
                { tag: "VOLTS3", value: randomValue() },
                { tag: "W1", value: randomValue() },
                { tag: "W2", value: randomValue() },
                { tag: "W3", value: randomValue() },
                { tag: "D18", value: randomValue() },
                { tag: "D19", value: randomValue() },
                { tag: "D20", value: randomValue() },
                { tag: "D21", value: randomValue() },
                { tag: "D22", value: randomValue() },
                { tag: "D23", value: randomValue() },
                { tag: "D24", value: randomValue() },
                { tag: "D25", value: randomValue() },
                { tag: "D26", value: randomValue() },
                { tag: "D27", value: randomValue() },
                { tag: "D28", value: randomValue() },
                { tag: "D29", value: randomValue() },
                { tag: "D30", value: randomValue() },
                { tag: "D31", value: randomValue() },
                { tag: "D32", value: randomValue() },
                { tag: "D33", value: randomValue() },
                { tag: "D34", value: randomValue() },
                { tag: "D35", value: randomValue() },
                { tag: "D36", value: randomValue() },
                { tag: "RSSI", value: 16 + randomValue() }
            ]
        };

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
    clientId: "PUBLISHER_" + Date.now()
}
mqttClient = mqtt.connect(MQTT_CONFIG)

mqttClient.on("connect", () => {
    console.log("[MQTT] Publisher connected:", MQTT_CONFIG.clientId)
    publishData()
})

mqttClient.on("error", (err) => {
    console.error("[MQTT] Connection error:", err.message)
})