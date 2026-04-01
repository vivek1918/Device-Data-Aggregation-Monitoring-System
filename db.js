const mongoose = require("mongoose")

mongoose.connect("mongodb+srv://agent:eBWlQQiOnUZUhxKE@vivek.r6rsm4d.mongodb.net/?appName=Vivek")

mongoose.connection.on("connected", () => {
    console.log("MongoDB connected")
})

mongoose.connection.on("error", (err) => {
    console.log("MongoDB error:", err)
})