/**
 * Accepted suggestions an unchanged flow can lose, as a share: 5 of 18. Measured with the same prompt run
 * three times over 3 parts (53 accepted: 9, 10 and 9 lost), where one part of 18 lost about 3 and two equal
 * runs differed by up to 2. Provisional: the variation of a single part was not measured on its own.
 */
export const NORMAL_LOSS = 5 / 18

/** Under this many accepted suggestions no label is given. */
export const LEAST_ACCEPTED = 15
