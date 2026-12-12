/** Why a zip is not extracted. */
export type ExtractRejection = 'bad_zip' | 'symlink' | 'reserved_name' | 'too_large'
