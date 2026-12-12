/** Reads every document the hub knows from the local server. */
export const listDocuments = () => window.hub.profiles.list()
