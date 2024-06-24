/** @type {import('next').NextConfig} */
const nextConfig = {
    env:{
        BACKEND_USER_URL:'http://localhost:4000/user',
        NEXTAUTH_URL:'http://localhost:3000'
    },
    reactStrictMode:false,
    output:'standalone'
}

module.exports = nextConfig
