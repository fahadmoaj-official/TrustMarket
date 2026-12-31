import { Role, VerificationStatus } from "../../../generated/prisma/enums";

export interface IRegisterPayload {
    name: string;
    username?: string;
    email: string;
    password: string;
    phone: string;
    city?: string;
}

export interface ILoginPayload {
    email: string;
    password: string;
}

export interface IRequestUser {
    userId: string;
    email: string;
    name: string;
    username: string;
    role: Role;
    verificationStatus: VerificationStatus;
}
