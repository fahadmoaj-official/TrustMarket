import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { Application, Request, Response } from 'express'
import helmet from 'helmet'
import httpStatus from 'http-status'
import config from './app/config'
import { prisma } from './app/lib/prisma'
import { globalErrorHandler } from './app/middleware/globalErrorHandler'
import { notFound } from './app/middleware/notFound'
import { apiLimiter } from './app/middleware/rateLimit'
import { AdminRoutes } from './app/module/admin/admin.route'
import { AuthRoutes } from './app/module/auth/auth.route'
import { DisputeRoutes } from './app/module/dispute/dispute.route'
import { NotificationRoutes } from './app/module/notification/notification.route'
import { RoomRoutes } from './app/module/room/room.route'
import { UserRoutes } from './app/module/user/user.route'
import { VerificationRoutes } from './app/module/verification/verification.route'
import { getEmailProviderStatus } from './app/utils/email'

const app: Application = express()

app.set('trust proxy', 1)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))

// Build normalized CORS allowlist (handles trailing slashes automatically)
const normalizeOrigin = (url: string) => url.trim().replace(/\/+$/, '')

const defaultAllowedOrigins = [
    'https://trustmarketbd.netlify.app',
    'http://localhost:5174',
    'http://localhost:5173',
    'http://127.0.0.1:5174',
    'http://127.0.0.1:5173',
]

const envOrigins = [
    config.frontend_url || '',
    ...(process.env.ALLOWED_ORIGINS || '').split(','),
]
    .map(normalizeOrigin)
    .filter(Boolean)

const allowedOrigins = new Set([
    ...defaultAllowedOrigins.map(normalizeOrigin),
    ...envOrigins,
])

app.use(
    cors({
        origin: (origin, callback) => {
            // Allow curl / Postman / server-to-server requests with no Origin header
            if (!origin) return callback(null, true)
            const clean = normalizeOrigin(origin)
            // Allow exact matches + Netlify deploy preview subdomains
            if (allowedOrigins.has(clean) || /^https:\/\/[a-z0-9-]+--trustmarketbd\.netlify\.app$/i.test(clean)) {
                return callback(null, true)
            }
            return callback(new Error(`CORS blocked for origin: ${origin}`))
        },
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    }),
)

app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(express.json({ limit: '10mb' }))
app.use(cookieParser())

// Public health check (used by Render & Frontend live API indicator)
app.get('/api/v1/health', async (_req: Request, res: Response) => {
    try {
        await prisma.$queryRaw`SELECT 1`
        const emailStatus = getEmailProviderStatus()
        res.status(httpStatus.OK).json({
            success: true,
            status: 'connected',
            database: 'connected',
            emailProvider: emailStatus.provider,
            emailConfigured: emailStatus.configured,
            service: 'TrustMarket API v1',
            allowedOrigins: Array.from(allowedOrigins),
            timestamp: new Date().toISOString(),
        })
    } catch {
        res.status(httpStatus.SERVICE_UNAVAILABLE).json({
            success: false,
            status: 'degraded',
            database: 'disconnected',
            service: 'TrustMarket API v1',
            timestamp: new Date().toISOString(),
        })
    }
})

// General rate limit for all API routes
app.use('/api/v1', apiLimiter)

// TrustMarket REST API v1
app.use('/api/v1/auth', AuthRoutes)
app.use('/api/v1/users', UserRoutes)
app.use('/api/v1/verifications', VerificationRoutes)
app.use('/api/v1/rooms', RoomRoutes)
app.use('/api/v1/notifications', NotificationRoutes)
app.use('/api/v1/disputes', DisputeRoutes)
app.use('/api/v1/admin', AdminRoutes)

app.get('/', (_req: Request, res: Response) => {
    res.status(httpStatus.OK).json({
        success: true,
        message: 'Welcome to TrustMarket Trusted Transaction Layer API',
        version: 'v1',
        health: '/api/v1/health',
        allowedOrigins: Array.from(allowedOrigins),
    })
})

app.use(globalErrorHandler)
app.use(notFound)

export default app
