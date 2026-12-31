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

const app: Application = express()

app.set('trust proxy', 1)
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))

app.use(
    cors({
        origin: [
            config.frontend_url || 'http://localhost:5174',
            'http://localhost:5173',
            'http://127.0.0.1:5174',
            'http://127.0.0.1:5173',
        ],
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    }),
)

app.use(express.urlencoded({ extended: true, limit: '10mb' }))
app.use(express.json({ limit: '10mb' }))
app.use(cookieParser())

// Public health check (unthrottled for live frontend indicator)
app.get('/api/v1/health', async (_req: Request, res: Response) => {
    try {
        await prisma.$queryRaw`SELECT 1`
        res.status(httpStatus.OK).json({
            success: true,
            status: 'connected',
            database: 'connected',
            service: 'TrustMarket API v1',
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

// Apply general rate limiter to all API routes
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
        rateLimited: true,
        cookies: 'httpOnly + sameSite=lax',
    })
})

app.use(globalErrorHandler)
app.use(notFound)

export default app
