import bcrypt from 'bcryptjs'
import 'dotenv/config'
import { prisma } from '../src/app/lib/prisma'
import {
    AccountState,
    DealCategory,
    DealStatus,
    DisputeResolution,
    DisputeStatus,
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
    const dayMs = 24 * 60 * 60 * 1000

    // =========================================================================
    // 1. USERS (Covers EVERY Role, KYC State, Strike Escalation & Freeze State)
    // =========================================================================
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
            strikes: 0,
            reliabilityScore: 96,
            successfulSales: 38,
            successfulPurchases: 9,
            disputeCount: 1,
            refundCount: 0,
            verifiedReviewsCount: 34,
            avgRating: 4.9,
            onlineNow: true,
        },
    })

    const sadia = await prisma.user.upsert({
        where: { email: 'sadia@trustmarket.bd' },
        update: { emailVerified: true },
        create: {
            username: 'sadia',
            name: 'Sadia Rahman',
            email: 'sadia@trustmarket.bd',
            emailVerified: true,
            password: userPass,
            phone: '+880 1722-667788',
            city: 'Agrabad, Chattogram',
            role: Role.USER,
            nidFull: '7729103847561122',
            nidMasked: '•••• •••• •••• 1122',
            verificationStatus: VerificationStatus.VERIFIED,
            verifiedAt: new Date('2025-06-20'),
            strikes: 0,
            reliabilityScore: 94,
            successfulSales: 22,
            successfulPurchases: 14,
            disputeCount: 0,
            refundCount: 0,
            verifiedReviewsCount: 20,
            avgRating: 4.8,
            onlineNow: true,
        },
    })

    // Strike 1 — Yellow Warning
    const mehedi = await prisma.user.upsert({
        where: { email: 'mehedi@trustmarket.bd' },
        update: { emailVerified: true, strikes: 1 },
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
            reliabilityScore: 84,
            successfulSales: 6,
            successfulPurchases: 19,
            disputeCount: 1,
            refundCount: 1,
            verifiedReviewsCount: 15,
            avgRating: 4.7,
            onlineNow: true,
        },
    })

    // Strike 2 — Orange Serious Warning
    const quickkeys = await prisma.user.upsert({
        where: { email: 'quickkeys@example.bd' },
        update: { emailVerified: true, strikes: 2 },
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

    // Strike 3 — Deep Red (Recommended for Permanent Ban — Admin can test Freeze!)
    const fraudwatch = await prisma.user.upsert({
        where: { email: 'fraudwatch@example.bd' },
        update: { emailVerified: true, strikes: 3, accountState: AccountState.ACTIVE },
        create: {
            username: 'fraudwatch',
            name: 'Kamal Digital Keys',
            email: 'fraudwatch@example.bd',
            emailVerified: true,
            password: userPass,
            phone: '+880 1915-778899',
            city: 'Khulna',
            role: Role.USER,
            nidFull: '3301928475618899',
            nidMasked: '•••• •••• •••• 8899',
            verificationStatus: VerificationStatus.VERIFIED,
            verifiedAt: new Date('2026-01-10'),
            strikes: 3,
            reliabilityScore: 32,
            successfulSales: 4,
            successfulPurchases: 0,
            disputeCount: 3,
            refundCount: 3,
            verifiedReviewsCount: 5,
            avgRating: 1.8,
        },
    })

    // Frozen Account — Admin can test Unfreeze / Reset Strikes!
    const banned = await prisma.user.upsert({
        where: { email: 'banned@example.bd' },
        update: { emailVerified: true, accountState: AccountState.FROZEN, strikes: 3 },
        create: {
            username: 'banned_seller',
            name: 'FakePass Hub',
            email: 'banned@example.bd',
            emailVerified: true,
            password: userPass,
            phone: '+880 1555-001122',
            city: 'Barishal',
            role: Role.USER,
            nidFull: '9102837465190011',
            nidMasked: '•••• •••• •••• 0011',
            verificationStatus: VerificationStatus.VERIFIED,
            verifiedAt: new Date('2025-11-12'),
            strikes: 3,
            accountState: AccountState.FROZEN,
            reliabilityScore: 15,
            successfulSales: 1,
            successfulPurchases: 0,
            disputeCount: 4,
            refundCount: 4,
            verifiedReviewsCount: 4,
            avgRating: 1.2,
        },
    })

    // Unverified New User — can only browse until e-KYC completed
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

    // Pending e-KYC User (BD Gov API matched)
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

    // =========================================================================
    // 2. STRIKE LOGS (Yellow 1, Orange 2, Deep Red 3)
    // =========================================================================
    const ensureStrikes = async (userId: string, entries: { strikeNum: number; reason: string }[]) => {
        const count = await prisma.strikeLog.count({ where: { userId } })
        if (count > 0) return
        for (const e of entries) {
            await prisma.strikeLog.create({
                data: { userId, adminId: admin.id, strikeNum: e.strikeNum, reason: e.reason },
            })
        }
    }

    await ensureStrikes(mehedi.id, [
        { strikeNum: 1, reason: 'Unconfirmed late claim submitted after ticket event date.' },
    ])
    await ensureStrikes(quickkeys.id, [
        { strikeNum: 1, reason: 'Delayed license key delivery beyond promised 2h window.' },
        { strikeNum: 2, reason: 'Duplicate key delivered in disputed room TM-SUB-412.' },
    ])
    await ensureStrikes(fraudwatch.id, [
        { strikeNum: 1, reason: 'Provided invalid promo key on subscription order.' },
        { strikeNum: 2, reason: 'Failed to respond inside 24h dispute evidence window.' },
        { strikeNum: 3, reason: 'Confirmed recycled software seat sold twice — recommended for permanent ban.' },
    ])
    await ensureStrikes(banned.id, [
        { strikeNum: 1, reason: 'Fake concert ticket PDF detected.' },
        { strikeNum: 2, reason: 'Repeated refusal to refund verified error claim.' },
        { strikeNum: 3, reason: 'Account frozen permanently after 3 confirmed fraud violations.' },
    ])

    // =========================================================================
    // 3. DEAL ROOMS (Covers ALL 8 DealStatus cases!)
    // =========================================================================
    // Case A: PROPOSAL_DRAFT — Open Ticket Room (Anyone verified can join + selfie)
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
                    { key: 'datetime', label: 'Date & Time', value: '12 Jan 2027 · 10:30 PM' },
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

    // Case B: PROPOSAL_DRAFT — Open Subscription Room (Sadia)
    await prisma.dealRoom.upsert({
        where: { code: 'TM-SUB-401' },
        update: {},
        create: {
            code: 'TM-SUB-401',
            category: DealCategory.SUBSCRIPTIONS,
            title: 'CloudNotes Team Seat — 1 Year License',
            price: 2200,
            deliveryWindow: 'Within 30 minutes after payment',
            durationDays: 365,
            validUntil: new Date(Date.now() + 365 * dayMs),
            status: DealStatus.PROPOSAL_DRAFT,
            sellerId: sadia.id,
            proposalFields: {
                create: [
                    { key: 'software', label: 'Software', value: 'CloudNotes Pro Team' },
                    { key: 'duration', label: 'Validity', value: '12 Months (365 Days)' },
                    { key: 'licenseKey', label: 'Seat Invite Ref', value: 'CN-TEAM-2027-X9', maskedUntilLocked: true },
                ],
            },
            checklistItems: {
                create: [
                    { label: 'Invite activates on my personal email' },
                    { label: 'Duration shows 12 months active' },
                ],
            },
            messages: {
                create: {
                    senderName: 'TrustMarket',
                    senderRole: SenderRole.SYSTEM,
                    text: 'Open license room created by @sadia.',
                },
            },
        },
    })

    // Case C: PROPOSAL_LOCKED — Ready for TrustPay Payment (bKash / SSLCommerz)
    await prisma.dealRoom.upsert({
        where: { code: 'TM-TKT-204' },
        update: {},
        create: {
            code: 'TM-TKT-204',
            category: DealCategory.TICKETS,
            title: 'Dhaka Winter Acoustic Night — 2 VIP Passes',
            price: 4500,
            deliveryWindow: 'Instant after payment',
            durationDays: 5,
            validUntil: new Date(Date.now() + 5 * dayMs),
            status: DealStatus.PROPOSAL_LOCKED,
            sellerId: rafiq.id,
            buyerId: mehedi.id,
            proposalFields: {
                create: [
                    { key: 'event', label: 'Event', value: 'Dhaka Winter Acoustic Night (2x VIP)' },
                    { key: 'venue', label: 'Venue', value: 'ICCB Hall 3, Bashundhara' },
                    { key: 'seatRef', label: 'Seat / Ref', value: 'VIP-B14, VIP-B15 · WN-44291', maskedUntilLocked: true },
                ],
            },
            checklistItems: {
                create: [
                    { label: 'Event name and date match' },
                    { label: 'Both VIP QR codes readable' },
                ],
            },
            messages: {
                create: [
                    { senderId: rafiq.id, senderName: rafiq.name, senderRole: SenderRole.SELLER, text: 'Locked both VIP passes for you.' },
                    { senderName: 'TrustMarket', senderRole: SenderRole.SYSTEM, text: 'Deal locked! Buyer can now pay via TrustPay (bKash / SSLCommerz).' },
                ],
            },
        },
    })

    // Case D: ESCROW_FUNDED — Paid via SSLCommerz, waiting for Seller delivery
    await prisma.dealRoom.upsert({
        where: { code: 'TM-SUB-772' },
        update: {},
        create: {
            code: 'TM-SUB-772',
            category: DealCategory.SUBSCRIPTIONS,
            title: 'AI Video Editor Pro — 3-Month Seat',
            price: 3100,
            deliveryWindow: 'Within 1 hour',
            durationDays: 90,
            validUntil: new Date(Date.now() + 90 * dayMs),
            status: DealStatus.ESCROW_FUNDED,
            sellerId: sadia.id,
            buyerId: rafiq.id,
            paymentMethod: 'SSLCommerz',
            paymentRef: 'SSL-904812M',
            paidAt: new Date(),
            proposalFields: {
                create: [
                    { key: 'software', label: 'Platform', value: 'CutFlow AI Studio' },
                    { key: 'duration', label: 'Validity', value: '90 Days (3 Months)' },
                    { key: 'licenseKey', label: 'Key', value: 'CFAI-90D-44821', maskedUntilLocked: true },
                ],
            },
            checklistItems: {
                create: [
                    { label: 'Pro watermark removed' },
                    { label: '90-day billing expiry verified' },
                ],
            },
            messages: {
                create: {
                    senderName: 'TrustPay',
                    senderRole: SenderRole.SYSTEM,
                    text: 'Money received by TrustPay! ৳3,100 via SSLCommerz. Seller: send item now.',
                },
            },
        },
    })

    // Case E: DELIVERED — Sealed/Blurred until Buyer clicks Reveal (6h timer)
    await prisma.dealRoom.upsert({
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
            proposalFields: {
                create: [
                    { key: 'software', label: 'Software', value: 'DesignSuite Pro Cloud' },
                    { key: 'duration', label: 'Validity', value: '6 Months (180 Days)' },
                    { key: 'licenseKey', label: 'Key / Ref', value: 'DSPRO-92K4-M18Q-BD27', maskedUntilLocked: true },
                ],
            },
            checklistItems: {
                create: [
                    { label: 'License activates cleanly on buyer account' },
                    { label: 'Plan tier matches exact locked duration' },
                    { label: 'No region lock or shared login issues' },
                ],
            },
            messages: {
                create: [
                    { senderName: 'TrustPay', senderRole: SenderRole.SYSTEM, text: 'Money received by TrustPay! ৳3,800 held safely via bKash.' },
                    { senderId: rafiq.id, senderName: rafiq.name, senderRole: SenderRole.SELLER, text: 'Invite sent! Click Reveal to start your 6-hour timer.' },
                ],
            },
        },
    })

    // Case F: COMPLETED — Happy Deal + 5★ Verified Review
    const completedRoom = await prisma.dealRoom.upsert({
        where: { code: 'TM-TKT-519' },
        update: {},
        create: {
            code: 'TM-TKT-519',
            category: DealCategory.TICKETS,
            title: "Cox's Bazar Resort Booking Transfer (2 Nights)",
            price: 9200,
            deliveryWindow: 'Same-day confirmation',
            durationDays: 14,
            validUntil: new Date(Date.now() + 14 * dayMs),
            status: DealStatus.COMPLETED,
            sellerId: rafiq.id,
            buyerId: mehedi.id,
            paymentMethod: 'SSLCommerz',
            paymentRef: 'SSL-552194Z',
            paidAt: new Date(Date.now() - 4 * dayMs),
            deliveredAt: new Date(Date.now() - 3 * dayMs),
            deliveryRevealedAt: new Date(Date.now() - 3 * dayMs),
            buyerRating: 5,
            buyerReviewComment: 'Resort desk confirmed name transfer cleanly. Zero stress!',
            closedReason: 'Buyer confirmed delivery (5★). Payment released to Seller.',
            messages: {
                create: {
                    senderName: 'TrustPay',
                    senderRole: SenderRole.SYSTEM,
                    text: 'Deal complete! ৳9,200 released to Rafiqul Islam.',
                },
            },
        },
    })

    // Case G: COMPLETED (AUTO-RELEASED & EXPIRED 3-DAY PASS — blocks fake complaints!)
    await prisma.dealRoom.upsert({
        where: { code: 'TM-SUB-102' },
        update: {},
        create: {
            code: 'TM-SUB-102',
            category: DealCategory.SUBSCRIPTIONS,
            title: 'Weekend Stream Pass — 3-Day Trial (EXPIRED)',
            price: 450,
            deliveryWindow: 'Instant',
            durationDays: 3,
            validUntil: new Date(Date.now() - 2 * dayMs),
            status: DealStatus.COMPLETED,
            autoReleased: true,
            closedReason: '6-hour inspection window expired with no complaint. Payment auto-released to Seller & closed permanently.',
            sellerId: rafiq.id,
            buyerId: mehedi.id,
            paymentMethod: 'bKash',
            paymentRef: 'BKS-102938A',
        },
    })

    // Case H: DISPUTED — Dual-party evidence active dispute
    const disputedRoom = await prisma.dealRoom.upsert({
        where: { code: 'TM-SUB-412' },
        update: {},
        create: {
            code: 'TM-SUB-412',
            category: DealCategory.SUBSCRIPTIONS,
            title: 'CloudDev Pro License — 6 Month Code',
            price: 2600,
            deliveryWindow: 'Within 1 hour',
            durationDays: 180,
            validUntil: new Date(Date.now() + 170 * dayMs),
            status: DealStatus.DISPUTED,
            sellerId: quickkeys.id,
            buyerId: mehedi.id,
            paymentMethod: 'bKash',
            paymentRef: 'BKS-412778Z',
            deliveryNote: 'Sent license key CLD-9021-X488.',
            deliveryProofFile: 'distributor-invoice.pdf',
            messages: {
                create: [
                    { senderId: quickkeys.id, senderName: quickkeys.name, senderRole: SenderRole.SELLER, text: 'Code sent to your inbox.' },
                    { senderId: mehedi.id, senderName: mehedi.name, senderRole: SenderRole.BUYER, text: 'Says code already redeemed! Opening dispute with screenshot.' },
                ],
            },
        },
    })

    // Case I: HELD — Held because seller was frozen
    await prisma.dealRoom.upsert({
        where: { code: 'TM-TKT-650' },
        update: {},
        create: {
            code: 'TM-TKT-650',
            category: DealCategory.TICKETS,
            title: 'Dhaka–Sylhet Air Ticket (Held)',
            price: 5400,
            deliveryWindow: '2 hours',
            durationDays: 7,
            validUntil: new Date(Date.now() + 7 * dayMs),
            status: DealStatus.HELD,
            sellerId: banned.id,
            buyerId: sadia.id,
            closedReason: 'Account (FakePass Hub) was frozen by Admin after 3 strikes. Activity held.',
        },
    })

    // Case J: REFUNDED — Previously resolved refund
    const refundedRoom = await prisma.dealRoom.upsert({
        where: { code: 'TM-TKT-711' },
        update: {},
        create: {
            code: 'TM-TKT-711',
            category: DealCategory.TICKETS,
            title: 'International Film Fest Pass (Refunded)',
            price: 1500,
            deliveryWindow: 'Instant',
            durationDays: 4,
            validUntil: new Date(Date.now() + 4 * dayMs),
            status: DealStatus.REFUNDED,
            sellerId: fraudwatch.id,
            buyerId: sadia.id,
            paymentMethod: 'bKash',
            paymentRef: 'BKS-711902R',
            closedReason: 'Dispute resolved — buyer refunded after invalid QR proof.',
        },
    })

    // =========================================================================
    // 4. REVIEWS, DISPUTES, VERIFICATIONS, NOTIFICATIONS & AUDIT LOGS
    // =========================================================================
    await prisma.review.upsert({
        where: { roomId: completedRoom.id },
        update: {},
        create: {
            roomId: completedRoom.id,
            fromUserId: mehedi.id,
            toUserId: rafiq.id,
            rating: 5,
            comment: 'Resort desk confirmed name transfer cleanly. Zero stress!',
            category: DealCategory.TICKETS,
        },
    })

    if ((await prisma.disputeRecord.count({ where: { roomId: disputedRoom.id } })) === 0) {
        await prisma.disputeRecord.create({
            data: {
                roomId: disputedRoom.id,
                buyerId: mehedi.id,
                sellerId: quickkeys.id,
                reason: 'License code already redeemed',
                description: 'Buyer attempted activation 15 minutes after delivery and got "Code already used."',
                status: DisputeStatus.INVESTIGATING,
                resolution: DisputeResolution.PENDING,
                evidenceItems: {
                    create: [
                        {
                            roomId: disputedRoom.id,
                            submittedById: mehedi.id,
                            submittedByRole: SenderRole.BUYER,
                            submittedByName: mehedi.name,
                            label: 'Activation Error Screenshot',
                            fileName: 'already-redeemed-error.png',
                            type: EvidenceType.SCREENSHOT,
                            note: 'Timestamp clearly shows invalid code.',
                        },
                        {
                            roomId: disputedRoom.id,
                            submittedById: quickkeys.id,
                            submittedByRole: SenderRole.SELLER,
                            submittedByName: quickkeys.name,
                            label: 'Vendor Purchase Invoice',
                            fileName: 'distributor-invoice.pdf',
                            type: EvidenceType.RECEIPT,
                            note: 'Reseller invoice dated 25 Dec 2026.',
                        },
                    ],
                },
            },
        })
    }

    if ((await prisma.disputeRecord.count({ where: { roomId: refundedRoom.id } })) === 0) {
        await prisma.disputeRecord.create({
            data: {
                roomId: refundedRoom.id,
                buyerId: sadia.id,
                sellerId: fraudwatch.id,
                reason: 'Invalid QR code at venue gate',
                description: 'Gate scanner rejected QR pass as duplicate.',
                status: DisputeStatus.RESOLVED,
                resolution: DisputeResolution.REFUND_BUYER,
                adminNote: 'Confirmed duplicate pass. Refunded buyer & issued strike to seller.',
            },
        })
    }

    if ((await prisma.verificationSubmission.count({ where: { userId: anika.id } })) === 0) {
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

    if ((await prisma.notification.count({ where: { toUserId: mehedi.id } })) === 0) {
        await prisma.notification.createMany({
            data: [
                {
                    toUserId: mehedi.id,
                    fromName: rafiq.name,
                    type: NotificationType.INVITE,
                    title: 'Invited to Deal Room TM-SUB-881',
                    message: 'Seller sent your DesignSuite Pro 6-month license. Click Reveal to check.',
                    roomCode: 'TM-SUB-881',
                },
                {
                    toUserId: mehedi.id,
                    fromName: 'TrustMarket Compliance',
                    type: NotificationType.WARNING,
                    title: 'Strike 1/3 (Yellow Warning)',
                    message: 'Unconfirmed late claim filed on expired ticket.',
                },
            ],
        })
    }

    if ((await prisma.auditLog.count({ where: { target: 'SEED-V2' } })) === 0) {
        await prisma.auditLog.createMany({
            data: [
                { actorId: admin.id, actorName: admin.name, action: 'Comprehensive TrustMarket test suite seeded', target: 'SEED-V2', category: 'system' },
                { actorId: admin.id, actorName: admin.name, action: 'Froze FakePass Hub after 3 confirmed violations', target: banned.id, category: 'security' },
                { actorName: 'TrustPay Auto-Close', action: '6h timer ended on TM-SUB-102 — auto-released ৳450', target: 'TM-SUB-102', category: 'escrow' },
            ],
        })
    }

    console.log('✅ Comprehensive TrustMarket test seed complete (9 users, 10 rooms, 2 disputes, 4 strike histories)!')
}

main()
    .catch((err) => {
        console.error(err)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
