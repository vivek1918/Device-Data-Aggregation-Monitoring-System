const STRING_DEVICE_PROFILE = {
    unitSelected: {
        RSSI: "",
        MD: "KVAr",
        MDKW: "KW",
        ACTIVE: "KW",
        REACTIVE: "KVAr",
        FREQ: "Hz",
        PFAVG: "",
        PF3: "",
        PF2: "",
        PF1: "",
        W3: "KW",
        W2: "KW",
        W1: "KW",
        CUR3: "A",
        CUR2: "A",
        CUR1: "A",
        VOLTS3: "V",
        VOLTS2: "V",
        VOLTS1: "V",
        demand15: "KwH",
        demand30: "Kwh",
        Demand15: "",
        Demand30: "",
        TEST: "MWH",
        Testss: ""
    },
    params: {
        VOLTS1: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1000" }
        ],
        VOLTS2: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1000" }
        ],
        VOLTS3: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1000" }
        ],
        CUR1: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "100" }
        ],
        CUR2: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "100" }
        ],
        CUR3: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "100" }
        ],
        W1: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1000" }
        ],
        W2: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1000" }
        ],
        W3: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1000" }
        ],
        PF1: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1" }
        ],
        PF2: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1" }
        ],
        PF3: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1" }
        ],
        PFAVG: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1" }
        ],
        FREQ: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "100" }
        ],
        REACTIVE: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1000" }
        ],
        ACTIVE: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1000" }
        ],
        MDKW: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1000" }
        ],
        MD: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" },
            { paramName: "max", paramValue: "1000" }
        ],
        Demand15: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" }
        ],
        Demand30: [
            { paramName: "m", paramValue: "1" },
            { paramName: "c", paramValue: "0" },
            { paramName: "min", paramValue: "0" }
        ],
        TEST: [
            { paramName: "m", paramValue: "1" }
        ],
        Testss: [
            { paramName: "m", paramValue: "1" }
        ],
        RSSI: [
            { paramName: "m", paramValue: "1" }
        ]
    },
    sensors: [
        { sensorId: "VOLTS1", sensorName: "Voltage 1" },
        { sensorId: "VOLTS2", sensorName: "Voltage 2" },
        { sensorId: "VOLTS3", sensorName: "Voltage 3" },
        { sensorId: "CUR1", sensorName: "Current 1" },
        { sensorId: "CUR2", sensorName: "Current 2" },
        { sensorId: "CUR3", sensorName: "Current 3" },
        { sensorId: "W1", sensorName: "Power 1" },
        { sensorId: "W2", sensorName: "Power 2" },
        { sensorId: "W3", sensorName: "Power 3" },
        { sensorId: "PF1", sensorName: "Power Factor 1" },
        { sensorId: "PF2", sensorName: "Power Factor 2" },
        { sensorId: "PF3", sensorName: "Power Factor 3" },
        { sensorId: "PFAVG", sensorName: "Avg. Power Factor" },
        { sensorId: "FREQ", sensorName: "Frequency" },
        { sensorId: "REACTIVE", sensorName: "Reactive Power" },
        { sensorId: "ACTIVE", sensorName: "Active Power" },
        { sensorId: "MDKW", sensorName: "Max. Demand (kW)" },
        { sensorId: "MD", sensorName: "Max. Demand" },
        { sensorId: "Demand15", sensorName: "Demand15" },
        { sensorId: "Demand30", sensorName: "Demand30" },
        { sensorId: "TEST", sensorName: "TESTING" },
        { sensorId: "Testss", sensorName: "Testing" },
        { sensorId: "RSSI", sensorName: "Network Strength" }
    ]
}

const DEVICE_PROFILES = {
    INEM_STRING_DEMO: STRING_DEVICE_PROFILE
}

function getDeviceProfile(deviceId) {
    return DEVICE_PROFILES[String(deviceId || "").trim()] || null
}

module.exports = {
    getDeviceProfile
}
