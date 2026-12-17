/** The part that tells Word which add-in to load and open as a task pane. */
export const PART = 'word/webextensions/webextension.xml'

/** The add-in id attribute of the add-in reference. */
export const REFERENCE_ID = /(<we:reference\b[^>]*\bid=")[^"]*"/

/** The version attribute of the add-in reference. */
export const REFERENCE_VERSION = /(<we:reference\b[^>]*\bversion=")[^"]*"/
