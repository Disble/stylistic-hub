/** CON, PRN, AUX, NUL, COM1–9 and LPT1–9, case-insensitive, with or without an extension. */
export const RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i

/** The Unix file type bits of a zip entry's external attributes. */
export const S_IFMT = 0o170000

/** The Unix symlink file type. */
export const S_IFLNK = 0o120000
