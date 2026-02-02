/** @type {import('next').NextConfig} */
const nextConfig = {
    allowedDevOrigins: [
        'http://localhost:3000',
        'http://192.168.0.10:3000',
        'http://gerude-set-point.local:3000'
    ]
}

module.exports = nextConfig
