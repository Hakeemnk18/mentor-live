export type UserRoleValue = "admin" | "user" | "salesPerson" | "faculty";

export interface UserProps {
  id: string | null;
  name: string;
  email: string;
  role: UserRoleValue;
  password?: string | null;
  googleId?: string | null;
  isBlocked?: boolean;
  isVerified?: boolean;
  tokenVersion: number;
  facultyId?: string | null;
  passwordSetTokenHash?: string | null;
  passwordSetTokenExpiresAt?: Date | null;
}

export class User {
  public readonly id: string | null;
  public readonly name: string;
  public readonly email: string;
  public readonly role: UserRoleValue;
  public readonly password: string | null;
  public readonly googleId: string | null;
  public readonly isVerified: boolean;
  public readonly isBlocked: boolean;
  public readonly tokenVersion: number;
  public readonly facultyId: string | null;
  public readonly passwordSetTokenHash: string | null;
  public readonly passwordSetTokenExpiresAt: Date | null;

  constructor(props: UserProps) {
    this.id = props.id;
    this.name = props.name;
    this.email = props.email;

    this.role = props.role;
    this.password = props.password ?? null;

    this.googleId = props.googleId ?? null;
    this.isVerified = props.isVerified ?? false;
    this.isBlocked = props.isBlocked ?? false;
    this.tokenVersion = props.tokenVersion;
    this.facultyId = props.facultyId ?? null;
    this.passwordSetTokenHash = props.passwordSetTokenHash ?? null;
    this.passwordSetTokenExpiresAt = props.passwordSetTokenExpiresAt ?? null;
  }

  block(): User {
    return new User({ ...this, isBlocked: true });
  }

  unblock(): User {
    return new User({ ...this, isBlocked: false });
  }

  incrementTokenVersion(): User {
    return new User({
      ...this,
      tokenVersion: this.tokenVersion + 1,
    });
  }

  verify(): User {
    if (this.isVerified) {
      throw new Error("User already verified");
    }

    return new User({
      ...this,
      isVerified: true,
    });
  }

  setGoogleId(googleId: string): User {
    return new User({
      ...this,
      googleId,
      isVerified: true,
    });
  }

  changePassword(newHashedPassword: string): User {
    return new User({
      ...this,
      password: newHashedPassword,
    });
  }

  /** Store the hash of a new one-time "set password" link. Replaces any earlier link. */
  withPasswordSetToken(tokenHash: string, expiresAt: Date): User {
    return new User({ ...this, passwordSetTokenHash: tokenHash, passwordSetTokenExpiresAt: expiresAt });
  }

  /** Save the first password and make the link unusable again. */
  completePasswordSetup(hashedPassword: string): User {
    return new User({
      ...this,
      password: hashedPassword,
      isVerified: true,
      passwordSetTokenHash: null,
      passwordSetTokenExpiresAt: null,
    });
  }
}
