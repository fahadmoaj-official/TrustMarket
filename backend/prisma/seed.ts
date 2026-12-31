import bcrypt from 'bcryptjs'
import 'dotenv/config'
import { prisma } from '../src/app/lib/prisma'
import {
    AccountState,
    DealCategory,
    DealStatus,
    EvidenceType,
    GovApiStatus,
    NotificationType,
    Role,
    SenderRole,
    VerificationStatus,
} from '../src/generated/prisma/enums'

async function main() {
    const adminPass = await bcrypt.hash('admin123', 10)
    const userPass = await bcrypt.hash('user123', 10)

    const admin = await prisma.user.upsert({
        where: { email: 'admin@trustmarket.bd' },
        update: { emailVerified: true },
        create: {
            username: 'admin',
            name: 'Nadia Karim',
            email: 'admin@trustmarket.bd',
            emailVerified: true,
            password: adminPass,
            phone: '+880 1700-100001',
            city: 'Dhaka',
            role: Role.ADMIN,
            nidFull: '19942691234560001',
            nidMasked: '•••• •••• •••• 0001',
            verificationStatus: VerificationStatus.VERIFIED,
            verifiedAt: new Date('2025-01-01'),
            accountState: AccountState.ACTIVE,
            reliabilityScore: 100,
        },
    })

    const rafiq = await prisma.user.upsert({
        where: { email: 'rafiq@trustmarket.bd' },
        update: { emailVerified: true },
        create: {
            username: 'rafiq',
            name: 'Rafiqul Islam',
            email: 'rafiq@trustmarket.bd',
            emailVerified: true,
            password: userPass,
            phone: '+880 1711-223344',
            city: 'Dhanmondi, Dhaka',
            role: Role.USER,
            nidFull: '5519482011348842',
            nidMasked: '•••• •••• •••• 8842',
            verificationStatus: VerificationStatus.VERIFIED,
            verifiedAt: new Date('2025-03-14'),
            reliabilityScore: 96,
            successfulSales: 38,
            successfulPurchases: 9,
            disputeCount: 1,
            refundCount: 0,
            verifiedReviewsCount: 34,
            avgRating: 4.9,
        },
    })

    const mehedi = await prisma.user.upsert({
        where: { email: 'mehedi@trustmarket.bd' },
        update: { emailVerified: true },
        create: {
            username: 'mehedi',
            name: 'Mehedi Hasan',
            email: 'mehedi@trustmarket.bd',
            emailVerified: true,
            password: userPass,
            phone: '+880 1812-556677',
            city: 'Uttara, Dhaka',
            role: Role.USER,
            nidFull: '4481203948124419',
            nidMasked: '•••• •••• •••• 4419',
            verificationStatus: VerificationStatus.VERIFIED,
            verifiedAt: new Date('2025-08-09'),
            strikes: 1,
            reliabilityScore: 88,
            successfulSales: 6,
            successfulPurchases: 19,
            disputeCount: 1,
            refundCount: 1,
            verifiedReviewsCount: 15,
            avgRating: 4.7,
        },
    })

    const quickkeys = await prisma.user.upsert({
        where: { email: 'quickkeys@example.bd' },
        update: { emailVerified: true },
        create: {
            username: 'quickkeys',
            name: 'QuickKeys BD',
            email: 'quickkeys@example.bd',
            emailVerified: true,
            password: userPass,
            phone: '+880 1619-334455',
            city: 'Mirpur, Dhaka',
            role: Role.USER,
            nidFull: '6102948271639921',
            nidMasked: '•••• •••• •••• 9921',
            verificationStatus: VerificationStatus.VERIFIED,
            verifiedAt: new Date('2026-02-02'),
            strikes: 2,
            reliabilityScore: 62,
            successfulSales: 11,
            successfulPurchases: 1,
            disputeCount: 3,
            refundCount: 2,
            verifiedReviewsCount: 8,
            avgRating: 3.1,
        },
    })

    await prisma.user.upsert({
        where: { email: 'new@trustmarket.bd' },
        update: { emailVerified: true },
        create: {
            username: 'tahmid',
            name: 'Tahmid Hossain',
            email: 'new@trustmarket.bd',
            emailVerified: true,
            password: userPass,
            phone: '+880 1914-990011',
            city: 'Sylhet',
            role: Role.USER,
            verificationStatus: VerificationStatus.UNVERIFIED,
        },
    })

    const anika = await prisma.user.upsert({
        where: { email: 'anika.t@example.bd' },
        update: { emailVerified: true },
        create: {
            username: 'anika',
            name: 'Anika Tabassum',
            email: 'anika.t@example.bd',
            emailVerified: true,
            password: userPass,
            phone: '+880 1712-884920',
            city: 'Rajshahi',
            role: Role.USER,
            nidFull: '5519482011343490',
            nidMasked: '•••• •••• •••• 3490',
            verificationStatus: VerificationStatus.PENDING,
        },
    })

    const dayMs = 24 * 60 * 60 * 1000

    // Open Deal Room TM-TKT-309
    await prisma.dealRoom.upsert({
        where: { code: 'TM-TKT-309' },
        update: {},
        create: {
            code: 'TM-TKT-309',
            category: DealCategory.TICKETS,
            title: "Dhaka to Cox's Bazar AC Bus Ticket (1 Seat)",
            price: 1850,
            deliveryWindow: 'Within 15 minutes after payment',
            durationDays: 3,
            validUntil: new Date(Date.now() + 3 * dayMs),
            status: DealStatus.PROPOSAL_DRAFT,
            sellerId: rafiq.id,
            proposalFields: {
                create: [
                    { key: 'event', label: 'Route', value: "Green Line Sleeper — Dhaka to Cox's Bazar" },
                    { key: 'venue', label: 'Counter', value: 'Kamlapur Counter, Dhaka' },
                    { key: 'seatRef', label: 'Seat / PNR', value: 'Seat A2 · PNR-GL-90421', maskedUntilLocked: true },
                ],
            },
            checklistItems: {
                create: [
                    { label: 'Route, date, and bus time match the deal' },
                    { label: 'Ticket PNR and seat number are clear' },
                    { label: 'Ticket works and matches my name' },
                ],
            },
            messages: {
                create: {
                    senderName: 'TrustMarket',
                    senderRole: SenderRole.SYSTEM,
                    text: 'Open room! Verified buyers can join after a private selfie check.',
                },
            },
        },
    })

    // Delivered Room TM-SUB-881 (ready for Reveal + 6h countdown)
    const subRoom = await prisma.dealRoom.upsert({
        where: { code: 'TM-SUB-881' },
        update: {},
        create: {
            code: 'TM-SUB-881',
            category: DealCategory.SUBSCRIPTIONS,
            title: 'DesignSuite Pro — 6-Month Official Seat License',
            price: 3800,
            deliveryWindow: 'Within 2 hours of payment lock',
            durationDays: 180,
            validUntil: new Date(Date.now() + 180 * dayMs),
            status: DealStatus.DELIVERED,
            sellerId: rafiq.id,
            buyerId: mehedi.id,
            paymentMethod: 'bKash',
            paymentRef: 'BKS-884920X',
            paidAt: new Date(),
            deliveryNote: 'Official invite sent to mehedi@trustmarket.bd and key DSPRO-92K4-M18Q-BD27.',
            deliveryProofFile: 'license-invite-receipt.png',
            deliveredAt: new Date(),
            messages: {
                create: [
                    { senderName: 'TrustPay', senderRole: SenderRole.SYSTEM, text: 'Money received by TrustPay! ৳3,800 held safely via bKash.' },
                    { senderId: rafiq.id, senderName: rafiq.name, senderRole: SenderRole.SELLER, text: 'Invite sent! Click Reveal to start your 6-hour timer.' },
                ],
            },
        },
    })

    // Pending KYC for Admin review
    const kycCount = await prisma.verificationSubmission.count({ where: { userId: anika.id } })
    if (kycCount === 0) {
        await prisma.verificationSubmission.create({
            data: {
                userId: anika.id,
                fullName: anika.name,
                email: anika.email,
                phone: anika.phone,
                city: anika.city,
                nidNumber: '5519482011343490',
                nidFrontUrl: 'sim://nid-front',
                nidBackUrl: 'sim://nid-back',
                selfieCenterUrl: 'sim://face-center',
                selfieLeftUrl: 'sim://face-left',
                selfieRightUrl: 'sim://face-right',
                livenessChecks: ['Center Look & Blink', 'Left Angle', 'Right Angle'],
                matchScore: 98.4,
                govApiStatus: GovApiStatus.MATCHED,
                govApiRef: 'BD-NID-VER-992841',
                govApiCheckedAt: new Date(),
                status: VerificationStatus.PENDING,
            },
        })
    }

    // Sample Dispute between Mehedi & QuickKeys
    const disputeCount = await prisma.disputeRecord.count()
    if (disputeCount === 0) {
        await prisma.disputeRecord.create({
            data: {
                roomId: subRoom.id,
                buyerId: mehedi.id,
                sellerId: quickkeys.id,
                reason: 'License code already redeemed',
                description: 'Buyer tried activating 15 minutes after delivery and got "Code already used."',
                autoReleasedDeal: true,
                evidenceItems: {
                    create: [
                        {
                            roomId: subRoom.id,
                            submittedById: mehedi.id,
                            submittedByRole: SenderRole.BUYER,
                            submittedByName: mehedi.name,
                            label: 'Activation Error Screenshot',
                            fileName: 'already-redeemed-error.png',
                            type: EvidenceType.SCREENSHOT,
                            note: 'Shows code already used on another workspace.',
                        },
                    ],
                },
            },
        })
    }

    const notifCount = await prisma.notification.count({ where: { toUserId: mehedi.id } })
    if (notifCount === 0) {
        await prisma.notification.create({
            data: {
                toUserId: mehedi.id,
                fromName: rafiq.name,
                type: NotificationType.INVITE,
                title: 'Invited to Deal Room TM-SUB-881',
                message: 'Seller sent your DesignSuite Pro 6-month license. Click to view.',
                roomCode: 'TM-SUB-881',
            },
        })
    }

    await prisma.auditLog.create({
        data: {
            actorId: admin.id,
            actorName: admin.name,
            action: 'Database seeded with TrustMarket demo records',
            target: 'SEED',
            category: 'system',
        },
    })

    console.log('✅ TrustMarket database seeded successfully!')
}

main()
    .catch((err) => {
        console.error(err)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
