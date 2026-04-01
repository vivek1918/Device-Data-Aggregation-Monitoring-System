const axios = require("axios")
const fs = require("fs")
const path = require("path")

function sanitizeFileName(value) {
    return String(value || "report").replace(/[^a-zA-Z0-9_-]/g, "_")
}

function normalizeTimeInput(value) {
    const trimmed = String(value || "").trim()
    if (trimmed.length === 0) {
        return ""
    }

    if (/^\d+$/.test(trimmed)) {
        return trimmed
    }

    if (/[zZ]$|[+-]\d{2}:\d{2}$/.test(trimmed)) {
        return trimmed
    }

    const normalized = trimmed.replace(" ", "T")
    const withSeconds = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(normalized)
        ? `${normalized}:00`
        : normalized

    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?$/.test(withSeconds)) {
        return new Date(`${withSeconds}+05:30`).toISOString()
    }

    throw new Error(
        "Invalid time format. Use milliseconds, full ISO, or IST format like 2026-03-16T10:30:00"
    )
}

async function resolveReachableBaseUrl(baseURLInput) {
    const preferred = (baseURLInput || "http://127.0.0.1:3000").trim()
    const candidates = [preferred]

    if (preferred.includes("localhost")) {
        candidates.push(preferred.replace("localhost", "127.0.0.1"))
    }

    for (const candidate of candidates) {
        try {
            await axios.get(`${candidate}/api/devices`, { timeout: 3000 })
            return candidate
        } catch (_error) {
            // Try the next candidate.
        }
    }

    throw new Error(
        `Could not connect to API at ${preferred}. Ensure server is running (default: http://127.0.0.1:3000).`
    )
}

function parseErrorBody(error) {
    const data = error?.response?.data
    if (!data) {
        return ""
    }

    if (Buffer.isBuffer(data)) {
        return data.toString("utf8")
    }

    if (typeof data === "object") {
        try {
            return JSON.stringify(data)
        } catch (_error) {
            return String(data)
        }
    }

    return String(data)
}

async function run() {
    try {
        const requestConfig = {
            device: process.env.DEVICE_ID || "INEM_DEMO",
            startTime: normalizeTimeInput(process.env.START_TIME || ""),
            endTime: normalizeTimeInput(process.env.END_TIME || ""),
            operator: String(process.env.OPERATOR || "all").trim().toLowerCase(),
            baseURLInput: process.env.API_BASE_URL || "http://127.0.0.1:3000",
            preview: String(process.env.PREVIEW_JSON || "true").toLowerCase() !== "false"
        }

        const baseURL = await resolveReachableBaseUrl(requestConfig.baseURLInput)
        const query = new URLSearchParams({ device: requestConfig.device })
        query.append("operator", requestConfig.operator)

        if (requestConfig.startTime) {
            query.append("StartTime", requestConfig.startTime)
        }

        if (requestConfig.endTime) {
            query.append("EndTime", requestConfig.endTime)
        }

        if (requestConfig.preview) {
            const previewUrl = `${baseURL}/api/operators?${query.toString()}`
            const previewResponse = await axios.get(previewUrl)
            const payload = previewResponse.data

            console.log("Preview:")
            console.log(`Device: ${payload.device}`)
            console.log(`Operator: ${payload.operator}`)
            if (payload.result) {
                const fullStatsCount = Object.keys(payload.result.fullDataset || {}).length
                const intervalStatsCount = Object.keys(payload.result.intervalDataset || {}).length
                console.log(`Full dataset fields: ${fullStatsCount}`)
                console.log(`Interval fields: ${intervalStatsCount}`)
            }
        }

        const statsExcelUrl = `${baseURL}/api/data/excel?${query.toString()}`
        const rawExcelUrl = `${baseURL}/api/data/excel/raw?${query.toString()}`

        const statsExcelResponse = await axios.get(statsExcelUrl, { responseType: "arraybuffer" })
        const timestamp = Date.now()
        const statsFileName = `sensor_report_operators_${sanitizeFileName(requestConfig.device)}_${timestamp}.xlsx`
        const statsFilePath = path.join(process.cwd(), statsFileName)
        fs.writeFileSync(statsFilePath, Buffer.from(statsExcelResponse.data))
        console.log(`Operators/stats Excel downloaded: ${statsFilePath}`)

        try {
            const rawExcelResponse = await axios.get(rawExcelUrl, { responseType: "arraybuffer" })
            const rawFileName = `sensor_report_raw_${sanitizeFileName(requestConfig.device)}_${timestamp}.xlsx`
            const rawFilePath = path.join(process.cwd(), rawFileName)
            fs.writeFileSync(rawFilePath, Buffer.from(rawExcelResponse.data))
            console.log(`Raw data Excel downloaded: ${rawFilePath}`)
        } catch (rawError) {
            const status = rawError?.response?.status
            const bodyText = parseErrorBody(rawError)
            if (status === 404) {
                console.error("Raw Excel endpoint not found (404). Restart API using 'node server.js' to load /api/data/excel/raw.")
            } else {
                console.error(`Raw data Excel download failed (${status || "no-status"}). ${bodyText}`)
            }
        }
    } catch (error) {
        if (error.response) {
            const bodyText = parseErrorBody(error)
            console.error("Request failed:", error.response.status, bodyText)
        } else {
            console.error("Error:", error.message)
            if (String(error.message).includes("ECONNREFUSED")) {
                console.error("Hint: Start API using 'node server.js' and use http://127.0.0.1:3000")
            }
        }
    }
}

run()