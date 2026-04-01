const redis = require("redis")

const redisClient = redis.createClient({
    url: "redis://127.0.0.1:6379"
})

let redisSetupComplete = false

redisClient.on("connect", () => {
    console.log("[Redis] Connected")
})

redisClient.on("error", (err) => {
    console.error("[Redis] Error:", err.message)
})

async function connectRedis() {
    if (!redisClient.isOpen) {
        await redisClient.connect()
    }

    if (!redisSetupComplete) {
        await redisClient.set("device_timeout", "7000")
        redisSetupComplete = true
        console.log("[Redis] device_timeout set to 7000ms")
    }
}

module.exports = { redisClient, connectRedis }
