/** Matches a `##` or `###` heading; the profile's `#` title is not a section. */
export const HEADING = /^(#{2,3})\s+(.+?)\s*#*\s*$/

/** Matches any heading, which ends the rules of the section above it. */
export const ANY_HEADING = /^#{1,6}\s/
